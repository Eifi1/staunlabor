import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DroneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/drone";
import { DroneComputed, DroneModel, DroneTrick } from "./drone-sections";
import { between, SceneView, ThrustChart } from "./drone-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BRAKE,
  CLIMB_M_S2,
  craft,
  GUST_S,
  ORDER_S,
  outcome,
  run,
  TILT_DEG,
  TIPPED_DEG,
  TURN_DEG_S,
  type Air,
  type Outcome,
  type Setup,
} from "./simulate/drone";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The flight is shown this many times slower than it is. */
const PACE = 4;
/** The preview rests this long at the end of a flight, s. */
const PREVIEW_REST_S = 1.5;
/** Up to this tilt, °, and this speed, m/s, the drone counts as level and as standing. */
const LEVEL_DEG = 1;
const STILL_M_S = 0.05;

/** An order of nothing, and the four buttons', each a single motion. */
const LEVEL = { pitch_deg: 0, roll_deg: 0, turn_deg_s: 0, climb_m_s2: 0 } as const;
const ORDERS: { key: string; order: Partial<Setup> }[] = [
  { key: "climb", order: { ...LEVEL, climb_m_s2: 2 } },
  { key: "pitch", order: { ...LEVEL, pitch_deg: 15 } },
  { key: "roll", order: { ...LEVEL, roll_deg: 15 } },
  { key: "turn", order: { ...LEVEL, turn_deg_s: 45 } },
];

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/** The flight a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const number = (key: keyof Setup & string, bounds: readonly [number, number]) =>
    clamp(settingNumber(setting, key, current[key] as number), bounds);
  return {
    pitch_deg: number("pitch_deg", TILT_DEG),
    roll_deg: number("roll_deg", TILT_DEG),
    turn_deg_s: number("turn_deg_s", TURN_DEG_S),
    climb_m_s2: number("climb_m_s2", CLIMB_M_S2),
    brake: number("brake", BRAKE),
    air: setting.air === "calm" ? "calm" : setting.air === "gust" ? "gust" : current.air,
  };
}

/**
 * Four propellers, four motions (`experiments.drone`): a drone's order, the four thrusts that carry it out, and the controller that keeps it
 * level, from the browser port (`simulate/drone.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DronePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.drone as DroneRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="drone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.drone.at.drone")}</p>
          <p>{t("experiments.drone.at.page")}</p>
        </>
      }
      whatHappens={<DroneModel />}
      computed={<DroneComputed />}
      sweetSpot={<DroneTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DronePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The flight forward, back to a stand and through the gust, again and again, for the overview. */
export function DronePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.drone as DroneRequest | undefined;
  return start ? <DronePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told at the clock's moment: the order's part, the gust, or how the flight ended. */
function useStatus(setup: Setup, end: Outcome, end_s: number, clock: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values?: Record<string, string>) => t(`experiments.drone.play.status.${key}`, values);
  const ended = () => {
    if (end.tipped_s !== null)
      return say("tipped", { t: formatNumber(end.tipped_s, 1, locale), deg: formatNumber(TIPPED_DEG, 0, locale) });
    if (end.sway_deg >= LEVEL_DEG) return say("sways", { deg: formatNumber(end.sway_deg, 0, locale) });
    if (end.drift_m_s >= STILL_M_S) return say("drifts", { v: formatNumber(end.drift_m_s, 1, locale) });
    return say("still", { m: formatNumber(end.away_m, 1, locale) });
  };
  const [begins, turns, ends] = ORDER_S;
  if (clock >= end_s) return ended();
  if (clock < begins) return say("ready");
  if (clock < ends) {
    if (setup.pitch_deg !== 0 || setup.roll_deg !== 0 || setup.climb_m_s2 !== 0)
      return say(clock < turns ? "first" : "second");
    return say(setup.turn_deg_s !== 0 ? "turns" : "none");
  }
  if (setup.air === "calm" || clock < GUST_S[0]) return say("after");
  return say(clock < GUST_S[1] ? "gust" : "after_gust");
}

/** The four buttons, the order's four sliders, the controller's brake and the air. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.drone.play.${key}`);
  const slider = (
    key: "pitch_deg" | "roll_deg" | "turn_deg_s" | "climb_m_s2" | "brake",
    bounds: readonly [number, number],
    track: { unit: string; step: number; digits: number; marks: number[] },
  ) => (
    <SliderField
      label={p(key)}
      hint={p(`${key}_hint`)}
      min={bounds[0]}
      max={bounds[1]}
      {...track}
      value={setup[key]}
      onChange={(v) => onChange({ ...setup, [key]: clamp(v, bounds) })}
    />
  );
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {ORDERS.map(({ key, order }) => (
          <Button key={key} size="sm" onClick={() => onChange(order)}>
            {p(`orders.${key}`)}
          </Button>
        ))}
      </div>
      {slider("pitch_deg", TILT_DEG, { unit: "°", step: 1, digits: 0, marks: [0] })}
      {slider("roll_deg", TILT_DEG, { unit: "°", step: 1, digits: 0, marks: [0] })}
      {slider("turn_deg_s", TURN_DEG_S, { unit: "°/s", step: 5, digits: 0, marks: [0] })}
      {slider("climb_m_s2", CLIMB_M_S2, { unit: "m/s²", step: 0.1, digits: 1, marks: [0] })}
      {slider("brake", BRAKE, { unit: "1/s", step: 0.1, digits: 1, marks: [craft().least_brake, 10] })}
      <ToggleGroup
        label={p("air")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.air}
        onChange={(air: Air) => onChange({ air })}
        options={[
          { value: "gust", label: p("air_gust") },
          { value: "calm", label: p("air_calm") },
        ]}
      />
    </>
  );
}

function Tiles({ end, turned, gust }: { end: Outcome; turned: number; gust: boolean }) {
  const { t } = useTranslation();
  const { hover_n, hover_rpm, least_brake } = craft();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.drone.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("hover", hover_n, 2, "N"),
        tile("rpm", hover_rpm, 0, "1/min"),
        tile("most", (100 * end.most_n) / hover_n, 0, "%"),
        tile("least", (100 * end.least_n) / hover_n, 0, "%"),
        tile("top", end.top_m_s, 1, "m/s"),
        tile("away", end.away_m, 1, "m"),
        tile("turned", turned, 0, "°"),
        ...(gust ? [tile("tilt", end.gust_deg, 0, "°")] : []),
        tile("brake", least_brake, 1, "1/s"),
      ]}
    />
  );
}

function DronePlay({ start, preview = false, paused = false }: { start: DroneRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const flight = useMemo(() => run(setup), [setup]);
  const end = useMemo(() => outcome(flight), [flight]);
  const last = flight[flight.length - 1];
  const status = useStatus(setup, end, last.t, clock);

  useFrameLoop(running, (dt) => {
    const next = clock + dt / PACE;
    if (preview) {
      setClock(next >= last.t + PREVIEW_REST_S / PACE ? 0 : next);
      return;
    }
    setClock(Math.min(last.t, next));
    if (next >= last.t) setRunning(false);
  });

  /** Starts, runs on or halts the clock; from the end the flight begins anew. */
  const go = (on: boolean) => {
    if (on && clock >= last.t) setClock(0);
    setRunning(on);
  };
  /** Another flight: not started yet. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setClock(0);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its flight, shown at its end.
  useCheckSetting("drone", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    const flown = run(next);
    setRunning(false);
    setSetup(next);
    setClock(flown[flown.length - 1].t);
    return true;
  });

  const shownAt = Math.min(clock, last.t);
  const scene = <SceneView now={between(flight, shownAt)} />;
  if (preview) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.drone.play.${key}`, values);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < last.t} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { pace: formatNumber(PACE, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ThrustChart flight={flight} t={shownAt} gust={setup.air === "gust"} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine>{status}</StatusLine>
          <Controls setup={setup} onChange={change} />
          <Tiles end={end} turned={last.turned_deg} gust={setup.air === "gust"} />
        </div>
      </div>
    </WidgetCard>
  );
}
