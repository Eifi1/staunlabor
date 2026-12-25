import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DockingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/docking";
import { DockingComputed, DockingModel, DockingTrick } from "./docking-sections";
import { SceneView } from "./docking-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  flyAt,
  GAP_KM,
  HEIGHT_KM,
  meetsS,
  MOST_LAPS,
  PUSH_M_S,
  type Approach,
  type DockingFigures,
  type Push,
  type State,
} from "./simulate/docking";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where a push can go, as ahead and up, and its glyph on the button. */
const WAYS = {
  ahead: { ahead: 1, up: 0, icon: ArrowRight },
  back: { ahead: -1, up: 0, icon: ArrowLeft },
  up: { ahead: 0, up: 1, icon: ArrowUp },
  down: { ahead: 0, up: -1, icon: ArrowDown },
} as const;
type Way = keyof typeof WAYS;
const WAY_KEYS = Object.keys(WAYS) as Way[];
const LAPS = [1, 2, 3] as const;

/** The clock: a lap of an hour and a half in so many seconds, and in the preview, which rests so long at the station. */
const LAP_SECONDS = 20;
const PREVIEW = { lap: 12, rest: 3 } as const;
/** Nearer, farther, higher or lower by less than this, metres, counts as the same. */
const SAME_M = 1;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const pushOf = (way: Way, m_s: number, at_s: number): Push => ({
  at_s,
  ahead_m_s: WAYS[way].ahead * m_s,
  up_m_s: WAYS[way].up * m_s,
});
/** The brake that brings the ship to the station in the laps asked. */
const brakeOf = (approach: Approach): Push => ({ at_s: 0, ahead_m_s: -figures(approach).brake_m_s, up_m_s: 0 });

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.docking.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Brake to catch up (`experiments.docking`): a ship behind a space station that the reader pushes ahead, back, up and down,
 * and its way as seen from the station, from the browser port (`simulate/docking.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DockingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.docking as DockingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="docking"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.docking.at.ship")}</p>
          <p>{t("experiments.docking.at.page")}</p>
        </>
      }
      whatHappens={<DockingModel />}
      computed={<DockingComputed />}
      sweetSpot={<DockingTrick approach={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DockingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The braked ship catching up, again and again, for the overview. */
export function DockingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.docking as DockingRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Approach } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (PREVIEW.lap + PREVIEW.rest)));
  const pushes = useMemo(() => [brakeOf(start)], [start]);
  const end = useMemo(() => meetsS(start, pushes) ?? 0, [start, pushes]);
  const seconds = Math.min(end, (clock / PREVIEW.lap) * 60 * figures(start).lap_min);
  return <SceneView approach={start} pushes={pushes} seconds={seconds} />;
}

/** What the reader flies: the ship's setting, the pushes so far, the clock, and whether the ship was stopped at the station. */
interface Flight {
  approach: Approach;
  pushes: readonly Push[];
  seconds: number;
  moored: boolean;
}

/** The flight's state and its end: the arrival, or the last lap's. */
function useFlight(start: Approach) {
  const [flight, setFlight] = useState<Flight>({ approach: start, pushes: [], seconds: 0, moored: false });
  const { approach, pushes, seconds } = flight;
  const shown = figures(approach);
  const met = useMemo(() => (pushes.length > 0 ? meetsS(approach, pushes) : null), [approach, pushes]);
  const end = met ?? MOST_LAPS * 60 * shown.lap_min;
  const over = pushes.length > 0 && seconds >= end;
  const state = flyAt(approach, pushes, [seconds])[0];
  return { flight, setFlight, shown, end, over, there: over && met !== null, state };
}

/** What the reader is told: where the ship is against the start, or how the flight ended. */
function useStatus({ approach, pushes, seconds, moored }: Flight, state: State, there: boolean, over: boolean) {
  const { p, n } = useWords();
  const [ahead, up, v, u] = state;
  const speed = n(Math.hypot(v, u), 2);
  if (pushes.length === 0) return p("status.waiting", { gap: n(approach.gap_km, 1) });
  if (there) return moored ? p("status.moored") : p("status.there", { min: n(seconds / 60, 0), v: speed });
  const away = Math.hypot(ahead, up);
  if (over) return p("status.over", { laps: String(MOST_LAPS), km: n(away / 1000, 1) });
  if (ahead > 0) return p("status.past");
  const nearer = 1000 * approach.gap_km - away;
  if (Math.abs(nearer) < SAME_M) return p("status.same");
  const side = Math.abs(up) < SAME_M ? "level" : up > 0 ? "above" : "below";
  return p(`status.${nearer > 0 ? "nearer" : "farther"}_${side}`);
}

/** The four pushes, the last one at the station, and the brake that fits. */
function DockingPushes({
  laps,
  flying,
  there,
  onPush,
  onStop,
  onFit,
  onLaps,
}: {
  laps: number;
  flying: boolean;
  there: boolean;
  onPush: (way: Way) => void;
  onStop: () => void;
  onFit: () => void;
  onLaps: (laps: number) => void;
}) {
  const { p } = useWords();
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {WAY_KEYS.map((way) => {
          const Icon = WAYS[way].icon;
          return (
            <Button key={way} size="sm" disabled={!flying} onClick={() => onPush(way)}>
              <Icon className="size-4" aria-hidden />
              {p(`push_${way}`)}
            </Button>
          );
        })}
      </div>
      <Button size="sm" disabled={!there} onClick={onStop}>
        {p("stop")}
      </Button>
      <div className="flex flex-wrap items-end gap-3">
        <ToggleGroup
          label={p("laps")}
          labelPlacement="above"
          size="sm"
          value={String(laps)}
          onChange={(v: string) => onLaps(LAPS.find((k) => String(k) === v) ?? laps)}
          options={LAPS.map((k) => ({ value: String(k), label: String(k) }))}
        />
        <Button variant="secondary" size="sm" onClick={onFit}>
          {p("fit")}
        </Button>
      </div>
    </div>
  );
}

/** The push's size, the gap and the height; the time once the ship flies. */
function DockingSliders({
  flight: { approach, pushes, seconds },
  end,
  onPushSize,
  onApproach,
  onSeconds,
}: {
  flight: Flight;
  end: number;
  onPushSize: (m_s: number) => void;
  onApproach: (change: Partial<Approach>) => void;
  onSeconds: (seconds: number) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("push")}
        unit="m/s"
        value={approach.push_m_s}
        min={PUSH_M_S[0]}
        max={PUSH_M_S[1]}
        step={0.01}
        digits={2}
        hint={p("push_hint")}
        onChange={(v) => onPushSize(clamp(v, PUSH_M_S))}
      />
      {pushes.length > 0 && (
        <SliderField
          label={p("time")}
          unit="min"
          value={seconds / 60}
          min={0}
          max={Math.ceil(end / 6) / 10}
          step={0.1}
          digits={1}
          hint={p("time_hint")}
          onChange={(v) => onSeconds(clamp(60 * v, [0, end]))}
        />
      )}
      <SliderField
        label={p("gap")}
        unit="km"
        value={approach.gap_km}
        min={GAP_KM[0]}
        max={GAP_KM[1]}
        step={0.5}
        digits={1}
        hint={p("gap_hint")}
        onChange={(v) => onApproach({ gap_km: clamp(v, GAP_KM) })}
      />
      <SliderField
        label={p("height")}
        unit="km"
        value={approach.height_km}
        min={HEIGHT_KM[0]}
        max={HEIGHT_KM[1]}
        step={10}
        digits={0}
        hint={p("height_hint")}
        onChange={(v) => onApproach({ height_km: clamp(v, HEIGHT_KM) })}
      />
    </>
  );
}

function DockingTiles({ state, spent, shown }: { state: State; spent: number; shown: DockingFigures }) {
  const { p } = useWords();
  const [ahead, up, v, u] = state;
  return (
    <Figures
      tiles={[
        { key: "ahead", label: p("ahead_tile"), value: ahead / 1000, digits: 2, unit: "km" },
        { key: "up", label: p("up_tile"), value: up, digits: 0, unit: "m" },
        { key: "speed", label: p("speed_tile"), value: Math.hypot(v, u), digits: 2, unit: "m/s" },
        { key: "spent", label: p("spent_tile"), value: spent, digits: 2, unit: "m/s" },
        { key: "brake", label: p("brake_tile"), value: shown.brake_m_s, digits: 3, unit: "m/s" },
        { key: "both", label: p("both_tile"), value: shown.both_m_s, digits: 2, unit: "m/s" },
        { key: "hurry", label: p("hurry_tile"), value: shown.hurry_m_s, digits: 1, unit: "m/s" },
        { key: "lap", label: p("lap_tile"), value: shown.lap_min, digits: 1, unit: "min" },
      ]}
    />
  );
}

/** The pushes a check case begins with. */
function pushesOf(way: number | string | undefined, approach: Approach): Push[] {
  if (way === "fit") return [brakeOf(approach)];
  const key = WAY_KEYS.find((k) => k === way);
  return key ? [pushOf(key, approach.push_m_s, 0)] : [];
}

function DockingPlay({ start }: { start: Approach }) {
  const { p } = useWords();
  const { running: wanted, setRunning } = useRunning({});
  const { flight, setFlight, shown, end, over, there, state } = useFlight(start);
  const { approach, pushes, seconds, moored } = flight;
  const status = useStatus(flight, state, there, over);
  const running = wanted && pushes.length > 0 && !over;
  const rate = (60 * shown.lap_min) / LAP_SECONDS;
  useFrameLoop(running, (dt) => setFlight((was) => ({ ...was, seconds: Math.min(end, was.seconds + dt * rate) })));

  /** A flight from the start, with these pushes; without any the ship waits. */
  const begin = (next: Approach, first: Push[]) => {
    setFlight({ approach: next, pushes: first, seconds: 0, moored: false });
    setRunning(startsRunning());
  };
  const push = (way: Way) => {
    const next = pushOf(way, approach.push_m_s, seconds);
    if (pushes.length === 0) begin(approach, [next]);
    // Turned back in time, the pushes that came later are gone.
    else setFlight({ ...flight, pushes: [...pushes.filter((given) => given.at_s <= seconds), next] });
  };
  // A check case's "Set it up": its height, gap and push, and the flight so many laps on.
  useCheckSetting("docking", (setting) => {
    const next = {
      height_km: settingNumber(setting, "height_km", approach.height_km),
      gap_km: settingNumber(setting, "gap_km", approach.gap_km),
      push_m_s: settingNumber(setting, "push_m_s", approach.push_m_s),
      laps: settingNumber(setting, "laps", approach.laps),
    };
    const flown = settingNumber(setting, "flown", 0) * 60 * figures(next).lap_min;
    setFlight({ approach: next, pushes: pushesOf(setting.way, next), seconds: flown, moored: false });
    setRunning(false);
    return true;
  });

  const given = pushes.filter((one) => one.at_s <= seconds);
  const spent = given.reduce((sum, one) => sum + Math.hypot(one.ahead_m_s, one.up_m_s), 0);
  const speed = Math.hypot(state[2], state[3]);
  const now: State = moored ? [state[0], state[1], 0, 0] : state;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={seconds > 0}
            disabled={pushes.length === 0 || over}
            onRunningChange={setRunning}
          />
          <RestartButton onClick={() => begin(approach, [])} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <DockingPushes
            laps={approach.laps}
            flying={!over}
            there={there && !moored}
            onPush={push}
            onStop={() => setFlight({ ...flight, moored: true })}
            onFit={() => begin(approach, [brakeOf(approach)])}
            onLaps={(laps) => setFlight({ ...flight, approach: { ...approach, laps } })}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView approach={approach} pushes={pushes} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DockingSliders
            flight={flight}
            end={end}
            onPushSize={(push_m_s) => setFlight({ ...flight, approach: { ...approach, push_m_s } })}
            onApproach={(change) => begin({ ...approach, ...change }, [])}
            onSeconds={(next) => {
              setRunning(false);
              setFlight({ ...flight, seconds: next, moored: false });
            }}
          />
          <DockingTiles state={now} spent={spent + (moored ? speed : 0)} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
