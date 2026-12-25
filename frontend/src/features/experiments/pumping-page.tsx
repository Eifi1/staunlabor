import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PumpingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pumping";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { PumpingComputed, PumpingModel, PumpingTrick } from "./pumping-sections";
import { bobAt, SceneView, SwingChart, WINDOW_S, type Sample, type TrailPoint } from "./pumping-views";
import {
  advance,
  figures,
  LEAST_LENGTH_M,
  letOut,
  lengthOf,
  MOST_LENGTH_M,
  MOST_PULL,
  pullIn,
  start,
  STEP_S,
  tension,
  type PumpingFigures,
  type Rope,
  type State,
} from "./simulate/pumping";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Setup = PumpingRequest;
type Hand = Setup["hand"];

/** The sliders' ends: the hand's timing in °, a pull in % of the rope, the start in °. */
const TIMING = { lowest: -90, highest: 90 } as const;
const START_DEG = { lowest: 0, highest: 60 } as const;
/** Steps between two samples of the chart (50 a second), the trail's samples (a second), a frame's longest time. */
const SAMPLE_EVERY = 10;
const TRAIL = 50;
const LONGEST_FRAME_S = 0.1;
/** The preview's rest after the rope went slack, s. */
const PREVIEW_REST_S = 2;
/** The Botafumeiro's rope, a mark on the length's slider. */
const CENSER_M = 20.6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ropeOf = (s: Setup): Rope => ({
  length_m: s.length_m,
  pull: s.pull,
  start_deg: s.start_deg,
  friction: s.friction,
  timing_deg: s.timing_deg,
});

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key] as number);
  return {
    length_m: n("length_m"),
    pull: n("pull"),
    start_deg: n("start_deg"),
    friction: setting.friction === "on" ? true : setting.friction === "off" ? false : current.friction,
    timing_deg: n("timing_deg"),
    hand: setting.hand === "auto" ? "auto" : setting.hand === "own" ? "own" : current.hand,
  };
}

/** The swing as it is stepped: the state, the time owed, what the chart and the trail keep, the turns, the pulls. */
interface Sim {
  s: State;
  owed: number;
  steps: number;
  samples: Sample[];
  trail: TrailPoint[];
  turns: number[];
  pulls: number;
  slack: number | null;
  rest: number;
}

/** What a frame shows of it. */
type Frame = Omit<Sim, "owed" | "steps" | "rest">;

function fresh(rope: Rope): Sim {
  const s = start(rope);
  return {
    s,
    owed: 0,
    steps: 0,
    samples: [[0, rope.start_deg, false]],
    trail: [],
    turns: [],
    pulls: 0,
    slack: null,
    rest: 0,
  };
}

const frameOf = (m: Sim): Frame => ({
  s: m.s,
  samples: [...m.samples],
  trail: [...m.trail],
  turns: [...m.turns],
  pulls: m.pulls,
  slack: m.slack,
});

/** Steps `m` on by `dt` seconds: the automatic hand if `auto`, the chart's samples, the trail. */
function stepSim(rope: Rope, m: Sim, dt: number, auto: boolean): void {
  m.owed += Math.min(dt, LONGEST_FRAME_S) / STEP_S;
  const steps = Math.floor(m.owed);
  m.owed -= steps;
  for (let k = 0; k < steps && m.slack === null; k++) {
    const [next, happened] = advance(rope, m.s, STEP_S, auto);
    m.s = next;
    m.steps += 1;
    for (const [, kind, value] of happened) {
      if (kind === "turn") m.turns.push(value);
      else if (kind === "pull") m.pulls += 1;
      else if (kind === "slack") m.slack = value;
    }
    if (m.steps % SAMPLE_EVERY === 0 || m.slack !== null) {
      m.samples.push([m.s.t_s, (m.s.theta_rad * 180) / Math.PI, m.s.short]);
      m.trail.push(bobAt(rope, m.s));
    }
  }
  while (m.samples.length > 1 && m.samples[0][0] < m.s.t_s - WINDOW_S - 1) m.samples.shift();
  while (m.trail.length > TRAIL) m.trail.shift();
}

/**
 * The pendulum pumped by its rope (`experiments.pumping`): a bob on a rope over
 * a pulley, the reader's hand or an automatic one pulling it in and letting it
 * out, from the browser port (`simulate/pumping.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PumpingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pumping as PumpingRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="pumping"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pumping.at.rope")}</p>
          <p>{t("experiments.pumping.at.pull")}</p>
          <p>{t("experiments.pumping.at.question")}</p>
        </>
      }
      whatHappens={<PumpingModel />}
      computed={<PumpingComputed />}
      sweetSpot={<PumpingTrick rope={setup ? ropeOf(setup) : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PumpingPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The automatic hand pumping the page's pendulum until the rope goes slack, again and again, for the overview. */
export function PumpingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pumping as PumpingRequest | undefined;
  return start ? <PumpingPlay setup={{ ...start, hand: "auto" }} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: at rest, slack, the swing growing or dying, or let go. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, frame: Frame, locale: string) {
  const n = (v: number) => formatNumber(v, 1, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.pumping.play.status.${key}`, values);
  if (frame.slack !== null) return s("slack", { deg: n(Math.abs(frame.slack)) });
  if (frame.s.theta_rad === 0 && frame.s.omega_rad_s === 0) return s("rest");
  const [before, last] = frame.turns.slice(-2);
  if (frame.turns.length < 2)
    return s("start", { deg: n(last ?? before ?? (Math.abs(frame.s.theta_rad) * 180) / Math.PI) });
  if (last > before + 0.01) return s("growing", { from: n(before), to: n(last) });
  if (last < before - 0.01) return s("shrinking", { from: n(before), to: n(last) });
  return s("steady", { deg: n(last) });
}

/** Who pulls and whether the swing loses energy, above the views. */
function PumpingChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pumping.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("hand")}
        labelPlacement="above"
        size="sm"
        value={setup.hand}
        onChange={(v: Hand) => onSetup({ ...setup, hand: v })}
        options={[
          { value: "own", label: p("hand_own") },
          { value: "auto", label: p("hand_auto") },
        ]}
      />
      <ToggleGroup
        label={p("friction")}
        labelPlacement="above"
        size="sm"
        value={setup.friction ? "on" : "off"}
        onChange={(v: "on" | "off") => onSetup({ ...setup, friction: v === "on" })}
        options={[
          { value: "on", label: p("friction_on") },
          { value: "off", label: p("friction_off") },
        ]}
      />
    </div>
  );
}

/** The sliders, the status and the figures, in the column beside the views. */
function PumpingControls({
  setup,
  onSetup,
  frame,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  frame: Frame;
  shown: PumpingFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.pumping.play.${key}`, o);
  const set = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  const rope = ropeOf(setup);
  const amplitude = frame.turns.length ? frame.turns[frame.turns.length - 1] : setup.start_deg;
  return (
    <>
      <SliderField
        label={p("timing")}
        unit="°"
        value={setup.timing_deg}
        min={TIMING.lowest}
        max={TIMING.highest}
        step={5}
        digits={0}
        marks={[-90, -45, 0, 45, 90]}
        disabled={setup.hand !== "auto"}
        hint={p("timing_hint")}
        onChange={(v) => set({ timing_deg: clamp(v, TIMING.lowest, TIMING.highest) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={setup.pull * 100}
        min={0}
        max={MOST_PULL * 100}
        step={0.5}
        digits={1}
        marks={[100 * shown.threshold_pull, 5]}
        hint={p("share_hint", { cm: formatNumber(setup.pull * setup.length_m * 100, 1, locale) })}
        onChange={(v) => set({ pull: clamp(v, 0, MOST_PULL * 100) / 100 })}
      />
      <SliderField
        label={p("length")}
        unit="m"
        value={setup.length_m}
        min={LEAST_LENGTH_M}
        max={MOST_LENGTH_M}
        step={0.01}
        digits={2}
        log
        marks={[2, CENSER_M]}
        hint={p("length_hint")}
        onChange={(v) => set({ length_m: clamp(v, LEAST_LENGTH_M, MOST_LENGTH_M) })}
      />
      <SliderField
        label={p("start")}
        unit="°"
        value={setup.start_deg}
        min={START_DEG.lowest}
        max={START_DEG.highest}
        step={1}
        digits={0}
        marks={[0, 10]}
        hint={p("start_hint")}
        onChange={(v) => set({ start_deg: clamp(v, START_DEG.lowest, START_DEG.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, frame, locale)}
      </p>
      <Figures
        tiles={[
          { key: "amplitude", label: p("amplitude"), value: amplitude, digits: 1, unit: "°" },
          { key: "rope", label: p("rope_tile"), value: lengthOf(rope, frame.s.short), digits: 2, unit: "m" },
          { key: "tension", label: p("tension"), value: tension(rope, frame.s), digits: 2, unit: p("weights") },
          { key: "pulls", label: p("pulls"), value: frame.pulls, digits: 0 },
          { key: "work", label: p("work"), value: frame.s.work_j_kg, digits: 2, unit: "J/kg" },
          { key: "spin", label: p("spin"), value: shown.spin, digits: 3, unit: "×" },
          { key: "gain", label: p("gain"), value: shown.gain, digits: 3, unit: "×" },
          {
            key: "timing",
            label: p("timing_gain"),
            value: shown.timing_gain,
            digits: 3,
            unit: "×",
            note: p("timing_note", { rule: formatNumber(shown.timing_rule, 3, locale) }),
          },
          { key: "period", label: p("period"), value: shown.period_long_s, digits: 2, unit: "s" },
          {
            key: "threshold",
            label: p("threshold"),
            value: setup.friction ? 100 * shown.threshold_pull : null,
            digits: 2,
            unit: "%",
            note: setup.friction ? undefined : p("no_threshold"),
          },
        ]}
      />
    </>
  );
}

function PumpingPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const rope = ropeOf(setup);
  const sim = useRef<Sim>(fresh(rope));
  const [frame, setFrame] = useState<Frame>(() => frameOf(fresh(rope)));
  // The timing's gain steps a small swing: once per rope, not per frame.
  const { length_m, pull, start_deg, friction, timing_deg } = setup;
  const shown = useMemo(
    () => figures({ length_m, pull, start_deg, friction, timing_deg }),
    [length_m, pull, start_deg, friction, timing_deg],
  );

  useFrameLoop(running, (dt) => {
    const m = sim.current;
    if (preview && m.slack !== null) {
      m.rest += dt;
      if (m.rest > PREVIEW_REST_S) sim.current = fresh(rope);
      setFrame(frameOf(sim.current));
      return;
    }
    stepSim(rope, m, dt, setup.hand === "auto");
    setFrame(frameOf(m));
    if (m.slack !== null && !preview) setRunning(false);
  });

  /** Back to the bob let go at rest, with `next`'s rope. */
  const restart = (next: Rope) => {
    sim.current = fresh(next);
    setFrame(frameOf(sim.current));
  };
  /** A change to the rope starts it again; who pulls, and when, carries on. */
  const change = (next: Setup) => {
    const same = next.length_m === setup.length_m && next.pull === setup.pull;
    if (!same || next.start_deg !== setup.start_deg || next.friction !== setup.friction) restart(ropeOf(next));
    onSetup?.(next);
  };
  /** The reader's own hand: the rope in, or out again. */
  const toggle = () => {
    const m = sim.current;
    if (m.slack !== null) return;
    m.s = m.s.short ? letOut(rope, m.s) : pullIn(rope, m.s);
    if (m.s.short) m.pulls += 1;
    setFrame(frameOf(m));
    setRunning(true);
  };

  // A check case's "Set it up": its rope and hand, let go at once.
  useCheckSetting("pumping", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    restart(ropeOf(next));
    onSetup(next);
    setRunning(true);
    return true;
  });

  const amplitude = frame.turns.length ? frame.turns[frame.turns.length - 1] : setup.start_deg;
  const scene = (
    <SceneView rope={rope} s={frame.s} amplitudeDeg={amplitude} trail={frame.trail} slack={frame.slack !== null} />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.pumping.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => restart(rope)} onRunningChange={setRunning} />
          <Button variant="accent" size="sm" disabled={setup.hand !== "own" || frame.slack !== null} onClick={toggle}>
            {p(frame.s.short ? "give" : "pull")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <PumpingChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The scene sticks on a phone, the chart docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              {scene}
              <SwingChart samples={frame.samples} now={frame.s.t_s} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PumpingControls setup={setup} onSetup={change} frame={frame} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
