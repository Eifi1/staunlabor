import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PotlidRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/potlid";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PotlidComputed, PotlidModel, PotlidTrick } from "./potlid-sections";
import { HobChart, PotsView, warmth } from "./potlid-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  course,
  DIAMETER_CM,
  END_MIN,
  figures,
  FILL_PCT,
  HEAT_W,
  HEIGHT_CM,
  HOLD_C,
  MINUTES,
  totalW,
  type PotlidFigures,
  type Setup,
} from "./simulate/potlid";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The ninety minutes pass in so many seconds. */
const RUN_S = 15;
/** The widest numbers of the sentences that run with the clock. */
const WIDEST = { time: "00.0", open: "00.0", covered: "00.0" };
const ROOM: Room = {
  at: "experiments.potlid.play.status",
  widest: { heating: WIDEST, lid: WIDEST, both: { time: "00.0" }, weak: WIDEST },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    hold_c: n("hold_c"),
    diameter_cm: n("diameter_cm"),
    height_cm: n("height_cm"),
    fill_pct: n("fill_pct"),
    heat_w: n("heat_w"),
    minutes: n("minutes"),
  };
}

/**
 * The lid on the pot (`experiments.potlid`): two equal pots, one with a lid, brought to a temperature and kept there, from the browser port
 * (`simulate/potlid.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PotlidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.potlid as PotlidRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="potlid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.potlid.at.kitchen")}</p>
          <p>{t("experiments.potlid.at.page")}</p>
        </>
      }
      whatHappens={<PotlidModel />}
      computed={<PotlidComputed />}
      sweetSpot={<PotlidTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PotlidPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The ninety minutes, again and again, for the overview. */
export function PotlidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.potlid as PotlidRequest | undefined;
  return start ? <PotlidLoop start={start} paused={paused} /> : <PreviewPending />;
}

function PotlidLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [minutes, setMinutes] = useState(start.minutes);
  useFrameLoop(running, (dt) => setMinutes((m) => (m + (dt * END_MIN) / RUN_S) % END_MIN));
  const setup = { ...start, minutes };
  const shown = useShown(setup);
  return <PotsView setup={setup} shown={shown} />;
}

/** The port's figures; the two courses do not depend on the clock and are worked out anew only when a slider moves. */
function useShown(setup: Setup): PotlidFigures {
  const { hold_c, diameter_cm, height_cm, fill_pct, heat_w } = setup;
  const [uncovered, covered] = useMemo(() => {
    const pots = { hold_c, diameter_cm, height_cm, fill_pct, heat_w, minutes: 0 };
    return [course(pots, false), course(pots, true)];
  }, [hold_c, diameter_cm, height_cm, fill_pct, heat_w]);
  return figures(setup, uncovered, covered);
}

/** Which of the page's sentences fits the two pots just now. */
function phaseOf({ minutes, heat_w }: Setup, { open, covered, open_losses }: PotlidFigures): string {
  const there = (reach_s: number | null) => reach_s !== null && 60 * minutes >= reach_s;
  if (minutes === 0) return "start";
  if (there(open.reach_s)) return "both";
  if (heat_w <= totalW(open_losses)) return "weak";
  return there(covered.reach_s) ? "lid" : "heating";
}

function useStatus(setup: Setup, shown: PotlidFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const values: Record<string, string> = {
    time: n(setup.minutes, 1),
    hold: n(setup.hold_c),
    open: warmth(shown.open, setup.hold_c, locale),
    covered: warmth(shown.covered, setup.hold_c, locale),
    needs: n(totalW(shown.open_losses)),
    keeps: n(totalW(shown.covered_losses)),
    times: n(shown.times, 1),
  };
  return t(`experiments.potlid.play.status.${phaseOf(setup, shown)}`, values);
}

/** The sliders after the clock's: each one's bounds are the engine's. */
const SLIDERS = [
  { key: "hold_c", unit: "°C", ends: HOLD_C, step: 1, hint: true },
  { key: "heat_w", unit: "W", ends: HEAT_W, step: 10, hint: true },
  { key: "diameter_cm", unit: "cm", ends: DIAMETER_CM, step: 1, hint: false },
  { key: "height_cm", unit: "cm", ends: HEIGHT_CM, step: 0.1, hint: false },
  { key: "fill_pct", unit: "%", ends: FILL_PCT, step: 1, hint: false },
] as const;

function Controls({
  setup,
  onTime,
  onHold,
  onChange,
}: {
  setup: Setup;
  onTime: (minutes: number) => void;
  onHold: () => void;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.potlid.play.${key}`);
  return (
    <>
      {/* The clock stands as soon as the reader is in its field, or the next frame would overwrite what is typed. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("minutes")}
          unit="min"
          value={setup.minutes}
          min={MINUTES[0]}
          max={MINUTES[1]}
          step={0.5}
          digits={1}
          onChange={(v) => onTime(clamp(v, MINUTES))}
        />
      </div>
      {SLIDERS.map(({ key, unit, ends, step, hint }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={step < 1 ? 1 : 0}
          hint={hint ? p(`${key}_hint`) : undefined}
          onChange={(v) => onChange({ [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

/** What the pots lose at the temperature asked for, way by way, and what the lid has saved by now. */
function PotlidTiles({ shown }: { shown: PotlidFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.potlid.play.tiles.${key}`);
  const { open, covered, open_losses, covered_losses } = shown;
  const watts = (key: string, value: number) => ({ key, label: w(key), value, digits: 0, unit: "W" });
  return (
    <Figures
      tiles={[
        watts("vapour", open_losses.vapour),
        watts("surface", open_losses.top),
        watts("lid", covered_losses.vapour + covered_losses.top),
        watts("wall", open_losses.wall),
        { key: "litres", label: w("litres"), value: shown.litres, digits: 1, unit: "L" },
        { key: "saved", label: w("saved"), value: Math.max(0, open.heat_wh - covered.heat_wh), digits: 0, unit: "Wh" },
      ]}
    />
  );
}

function PotlidPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  // The hobs wait until the reader starts the clock: how much the lid saves is the question.
  const { running, setRunning } = useRunning({ preview: false, paused: false, initially: false });
  const shown = useShown(setup);
  const status = useStatus(setup, shown);
  const { minutes } = setup;

  useFrameLoop(running, (dt) => {
    const next = minutes + (dt * END_MIN) / RUN_S;
    // A hair short of the end is the end.
    const over = next > END_MIN - 1e-9;
    onSetup({ ...setup, minutes: over ? END_MIN : next });
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const go = (on: boolean) => {
    if (on && minutes >= END_MIN) onSetup({ ...setup, minutes: 0 });
    setRunning(on);
  };
  /** A time set by hand stops the clock, or the next frame would overwrite it. */
  const setTime = (next: number) => {
    setRunning(false);
    onSetup({ ...setup, minutes: next });
  };

  // A check case's "Set it up": its pot and its time, at rest.
  useCheckSetting("potlid", (setting) => {
    setRunning(false);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.potlid.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={minutes > 0} onRunningChange={go} />
          <RestartButton onClick={() => onSetup({ ...setup, minutes: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PotsView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <HobChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            onTime={setTime}
            onHold={() => setRunning(false)}
            onChange={(next) => onSetup({ ...setup, ...next })}
          />
          <PotlidTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
