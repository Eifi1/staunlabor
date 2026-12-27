import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { AutopilotRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AutopilotComputed, AutopilotModel, AutopilotTrick } from "./autopilot-sections";
import { PartsView, RoadView, RunView, SET_KMH, momentAt } from "./autopilot-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/autopilot";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { D, I, LAG_S, NEAR_KMH, P, SLOPE_DEG, drive, type Cruise, type CruiseFigures } from "./simulate/autopilot";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The buttons, each a whole setting: its sentence holds for that hill and that engine only. */
const HILL = { slope_deg: 4, lag_s: 1, capped: false } as const;
const SCENES: [string, Cruise][] = [
  ["timid", { p: 0.2, i: 0, d: 0, ...HILL }],
  ["two", { p: 0.5, i: 0.1, d: 0, ...HILL }],
  ["eager", { p: 0.2, i: 0.3, d: 0, ...HILL }],
  ["three", { p: 0.5, i: 0.25, d: 0.5, ...HILL }],
  ["steep", { p: 0.5, i: 0.1, d: 0, ...HILL, slope_deg: 6 }],
];
/** Not faster than fivefold: two posts a second then pass by. */
const SPEEDS = [1, 2, 5] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview: which setting, the second it starts at, how fast it runs, and how long it rests at its end, s. */
const PREVIEW = { cruise: SCENES[2][1], from_s: 3, pace: 4, rest_s: 1.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** A gain from per cent, without the crumbs of a division. */
const fromPercent = (percent: number, bounds: readonly [number, number]) =>
  clamp(Number((percent / 100).toFixed(4)), bounds);

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.autopilot.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Three knobs hold the speed (`experiments.autopilot`): a car with cruise control meets a hill, from the browser port
 * (`simulate/autopilot.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AutopilotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.autopilot as AutopilotRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="autopilot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.autopilot.at.car")}</p>
          <p>{t("experiments.autopilot.at.you")}</p>
        </>
      }
      whatHappens={<AutopilotModel />}
      computed={<AutopilotComputed />}
      sweetSpot={<AutopilotTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AutopilotPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The car whose controller is too eager, up the hill again and again, for the overview. */
export function AutopilotPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data ? <PreviewPlay paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ paused = false }: PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const run = useMemo(() => drive(PREVIEW.cruise), []);
  const [clock, setClock] = useState(0);
  const span = run.samples[run.samples.length - 1].t_s;
  const round = (span - PREVIEW.from_s) / PREVIEW.pace + PREVIEW.rest_s;
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % round));
  const t_s = Math.min(span, PREVIEW.from_s + clock * PREVIEW.pace);
  return <RoadView cruise={PREVIEW.cruise} now={momentAt(run.samples, t_s)} />;
}

type Outcome = "out" | "swings" | "short" | "late_slow" | "late_fast" | "held" | "over" | "clean";

/** Which sentence is true of this run. */
function outcomeOf(cruise: Cruise, shown: CruiseFigures): Outcome {
  if (shown.out_s !== null) return "out";
  // One slow climb from too slow to too fast is no swinging: the speed must have changed sides at least twice.
  const both = shown.tail_kmh[0] < -NEAR_KMH && shown.tail_kmh[1] > NEAR_KMH;
  if (both && shown.sides >= 3) return "swings";
  if (cruise.i === 0) return "short";
  if (shown.back_s === null) return shown.end_kmh < 0 ? "late_slow" : "late_fast";
  if (shown.back_s === 0) return "held";
  return shown.above_kmh >= NEAR_KMH ? "over" : "clean";
}

function StatusLine({ cruise, shown }: { cruise: Cruise; shown: CruiseFigures }) {
  const { p, n } = useWords();
  const values = {
    out: n(shown.out_s ?? 0, 0),
    low: n(SET_KMH + shown.tail_kmh[0], 1),
    high: n(SET_KMH + shown.tail_kmh[1], 1),
    end: n(Math.abs(shown.end_kmh), 1),
    below: n(shown.below_kmh, 1),
    above: n(shown.above_kmh, 1),
    back: n(shown.back_s ?? 0, 1),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${outcomeOf(cruise, shown)}`, values)}
    </p>
  );
}

type Change = (change: Partial<Cruise>) => void;

function Knobs({ cruise, onChange }: { cruise: Cruise; onChange: Change }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("knob_p")}
        unit="%/(m/s)"
        value={Math.round(100 * cruise.p)}
        min={100 * P[0]}
        max={100 * P[1]}
        step={1}
        digits={0}
        hint={p("knob_p_hint")}
        onChange={(v) => onChange({ p: fromPercent(Math.round(v), P) })}
      />
      <SliderField
        label={p("knob_i")}
        unit="%/m"
        value={Number((100 * cruise.i).toFixed(2))}
        min={100 * I[0]}
        max={100 * I[1]}
        step={0.5}
        digits={1}
        hint={p("knob_i_hint")}
        onChange={(v) => onChange({ i: fromPercent(v, I) })}
      />
      <SliderField
        label={p("knob_d")}
        unit="%/(m/s²)"
        value={Math.round(100 * cruise.d)}
        min={100 * D[0]}
        max={100 * D[1]}
        step={5}
        digits={0}
        hint={p("knob_d_hint")}
        onChange={(v) => onChange({ d: fromPercent(Math.round(v), D) })}
      />
    </>
  );
}

function Surroundings({ cruise, onChange }: { cruise: Cruise; onChange: Change }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("slope")}
        unit="°"
        value={cruise.slope_deg}
        min={SLOPE_DEG[0]}
        max={SLOPE_DEG[1]}
        step={0.5}
        digits={1}
        hint={p("slope_hint")}
        onChange={(v) => onChange({ slope_deg: clamp(v, SLOPE_DEG) })}
      />
      <SliderField
        label={p("lag")}
        unit="s"
        value={cruise.lag_s}
        min={LAG_S[0]}
        max={LAG_S[1]}
        step={0.1}
        digits={1}
        hint={p("lag_hint")}
        onChange={(v) => onChange({ lag_s: clamp(v, LAG_S) })}
      />
      <ToggleGroup
        label={p("capped")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={cruise.capped ? "back" : "on"}
        onChange={(which: string) => onChange({ capped: which === "back" })}
        options={["on", "back"].map((which) => ({ value: which, label: p(`capped_${which}`) }))}
      />
    </>
  );
}

function Tiles({ shown }: { shown: CruiseFigures }) {
  const { p, n } = useWords();
  const edge = 100 * shown.edge_i;
  return (
    <Figures
      tiles={[
        { key: "below", label: p("below_tile"), value: shown.below_kmh, digits: 1, unit: "km/h" },
        { key: "above", label: p("above_tile"), value: shown.above_kmh, digits: 1, unit: "km/h" },
        {
          key: "back",
          label: p("back_tile"),
          value: shown.back_s,
          digits: 1,
          unit: "s",
          note: shown.back_s === null ? p("back_never") : p("back_note"),
        },
        {
          key: "regain",
          label: p("regain_tile"),
          value: shown.regain_s,
          digits: 1,
          unit: "s",
          note: shown.regain_s === null ? p("regain_never") : p("back_note"),
        },
        {
          key: "need",
          label: p("need_tile"),
          value: 100 * shown.need,
          digits: 0,
          unit: "%",
          note: p("need_note", { level: n(100 * shown.level, 0) }),
        },
        { key: "full", label: p("full_tile"), value: shown.full_s, digits: 1, unit: "s" },
        {
          key: "edge",
          label: p("edge_tile"),
          value: edge,
          digits: edge < 10 ? 1 : 0,
          unit: "%/m",
          note: shown.edge_i > I[1] ? p("edge_beyond") : undefined,
        },
      ]}
    />
  );
}

/** A check case's setting. */
function cruiseFrom(was: Cruise, setting: CheckSetting): Cruise {
  return {
    p: clamp(settingNumber(setting, "p", was.p), P),
    i: clamp(settingNumber(setting, "i", was.i), I),
    d: clamp(settingNumber(setting, "d", was.d), D),
    slope_deg: clamp(settingNumber(setting, "slope_deg", was.slope_deg), SLOPE_DEG),
    lag_s: clamp(settingNumber(setting, "lag_s", was.lag_s), LAG_S),
    capped: settingNumber(setting, "capped", 0) === 1,
  };
}

function AutopilotPlay({ start }: { start: Cruise }) {
  const { p } = useWords();
  // The car waits on the level until the reader lets it drive.
  const { running, setRunning } = useRunning({ initially: false });
  const [cruise, setCruise] = useState<Cruise>(start);
  const [speed, setSpeed] = useState<Speed>(5);
  /** Since the run began, s. */
  const [clock, setClock] = useState(0);
  const run = useMemo(() => drive(cruise), [cruise]);
  const span = run.samples[run.samples.length - 1].t_s;
  const now = momentAt(run.samples, clock);

  useFrameLoop(running, (dt) => {
    const next = Math.min(span, clock + dt * speed);
    setClock(next);
    if (next >= span) setRunning(false);
  });

  /** Run and Pause; a run that has ended begins anew. */
  const go = (on: boolean) => {
    if (on && clock >= span) setClock(0);
    setRunning(on);
  };
  /** Another setting: the car is back on the level and waits. */
  const change: Change = (next) => {
    setCruise((was) => ({ ...was, ...next }));
    setClock(0);
    setRunning(false);
  };
  /** One of the buttons, and the car drives. */
  const scene = (next: Cruise) => {
    change(next);
    setRunning(true);
  };

  useCheckSetting("autopilot", (setting) => {
    change(cruiseFrom(cruise, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < span} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {SCENES.map(([key, next]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => scene(next)}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <RoadView cruise={cruise} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption_road")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <RunView run={run} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption_run")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <PartsView level={run.figures.level} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption_parts")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine cruise={cruise} shown={run.figures} />
          <Knobs cruise={cruise} onChange={change} />
          <Surroundings cruise={cruise} onChange={change} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Tiles shown={run.figures} />
        </div>
      </div>
    </WidgetCard>
  );
}
