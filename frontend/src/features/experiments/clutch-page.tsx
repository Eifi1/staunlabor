import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ClutchRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ClutchComputed, ClutchModel, ClutchTrick } from "./clutch-sections";
import { SceneView, SwingChart, WINDOW_S, type Sample } from "./clutch-views";
import { CHECKS } from "./checks/clutch";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  figures,
  periods,
  request,
  start,
  STEP_S,
  swingJ,
  throwClutch,
  type ClutchEvent,
  type ClutchFigures,
  type Rig,
  type State,
  type Wait,
} from "./simulate/clutch";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Setup = ClutchRequest;
type Side = Setup["left"];

/** Steps between two samples of the chart (50 a second), a frame's longest time, the events kept a side. */
const SAMPLE_EVERY = 20;
const LONGEST_FRAME_S = 0.1;
const KEPT_EVENTS = 12;
/** How long a throw's word stays in the status line, s. */
const SAID_S = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rigOf = (s: Setup): Rig => ({
  rod_m: s.rod_m,
  rod_kg: s.rod_kg,
  disc_kg: s.disc_kg,
  radius_m: s.radius_m,
  at_m: s.at_m,
  shape: s.shape,
  start_deg: s.start_deg,
});
const sameRig = (a: Setup, b: Setup) => JSON.stringify(rigOf(a)) === JSON.stringify(rigOf(b));
/** The share of the swing's energy a throw kept. */
const keptBy = (rig: Rig, before: State, after: State) =>
  swingJ(rig, before) > 0 ? swingJ(rig, after) / swingJ(rig, before) : 1;
/** The clutch as the reader has asked for it: thrown already, or waiting to be. */
const asked = (s: State): Side => (s.clamped !== s.waiting ? "clamped" : "free");

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Rig) => settingNumber(setting, key, current[key] as number);
  const side = (key: "left" | "right"): Side =>
    setting[key] === "clamped" ? "clamped" : setting[key] === "free" ? "free" : current[key];
  const wait = setting.wait;
  return {
    rod_m: n("rod_m"),
    rod_kg: n("rod_kg"),
    disc_kg: n("disc_kg"),
    radius_m: n("radius_m"),
    at_m: n("at_m"),
    shape: setting.shape === "ring" ? "ring" : setting.shape === "disc" ? "disc" : current.shape,
    start_deg: n("start_deg"),
    left: side("left"),
    right: side("right"),
    wait: wait === "now" || wait === "bottom" || wait === "turn" ? wait : current.wait,
  };
}

/** The two pendulums as they are stepped: their states, the time owed, the chart's samples, what happened. */
interface Sim {
  s: [State, State];
  owed: number;
  steps: number;
  samples: Sample[];
  events: [ClutchEvent[], ClutchEvent[]];
  turns: [number, number];
  /** The last throw: which side, when, what, the swing's share kept. */
  thrown: { side: 0 | 1; t: number; kind: string; kept: number } | null;
}

type Frame = Omit<Sim, "owed" | "steps">;

function fresh(rig: Rig, left: Side, right: Side): Sim {
  const s: [State, State] = [start(rig, left === "clamped"), start(rig, right === "clamped")];
  return {
    s,
    owed: 0,
    steps: 0,
    samples: [[0, rig.start_deg, rig.start_deg]],
    events: [[], []],
    turns: [0, 0],
    thrown: null,
  };
}

const frameOf = (m: Sim): Frame => ({
  s: [m.s[0], m.s[1]],
  samples: [...m.samples],
  events: [[...m.events[0]], [...m.events[1]]],
  turns: [m.turns[0], m.turns[1]],
  thrown: m.thrown,
});

/** Steps `m` on by `dt` seconds, both pendulums, the waiting clutches acting as `wait` says. */
function stepSim(rig: Rig, m: Sim, dt: number, wait: Wait): void {
  m.owed += Math.min(dt, LONGEST_FRAME_S) / STEP_S;
  const steps = Math.floor(m.owed);
  m.owed -= steps;
  for (let k = 0; k < steps; k++) {
    for (const i of [0, 1] as const) {
      const [next, happened] = advance(rig, m.s[i], STEP_S, wait);
      m.s[i] = next;
      for (const e of happened) {
        if (e[1] === "turn") m.turns[i] += 1;
        else m.thrown = { side: i, t: e[0], kind: e[1], kept: e[2] };
        m.events[i].push(e);
      }
      if (m.events[i].length > KEPT_EVENTS) m.events[i].splice(0, m.events[i].length - KEPT_EVENTS);
    }
    m.steps += 1;
    if (m.steps % SAMPLE_EVERY === 0) {
      m.samples.push([m.s[0].t_s, (m.s[0].theta_rad * 180) / Math.PI, (m.s[1].theta_rad * 180) / Math.PI]);
    }
  }
  while (m.samples.length > 1 && m.samples[0][0] < m.s[0].t_s - WINDOW_S - 1) m.samples.shift();
}

/**
 * The pendulum with a free disc (`experiments.clutch`): two equal pendulums
 * side by side, each with a disc on an axle that a clutch clamps to the rod or
 * lets turn freely, from the browser port (`simulate/clutch.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ClutchPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start_ = (defaults.data?.clutch as ClutchRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start_;
  return (
    <ExhibitFrame
      exhibit="clutch"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.clutch.at.rig")}</p>
          <p>{t("experiments.clutch.at.do")}</p>
          <p>{t("experiments.clutch.at.question")}</p>
        </>
      }
      whatHappens={<ClutchModel />}
      computed={<ClutchComputed />}
      sweetSpot={<ClutchTrick rig={setup ? rigOf(setup) : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ClutchPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's two pendulums swinging apart, for the overview. */
export function ClutchPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start_ = defaults.data?.clutch as ClutchRequest | undefined;
  return start_ ? <ClutchPlay setup={start_} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: a clutch waiting, a throw just made, or how far the free one is ahead. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, frame: Frame, locale: string) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.clutch.play.status.${key}`, o);
  const sideWord = (i: 0 | 1) => t(`experiments.clutch.play.side.${i === 0 ? "left" : "right"}`);
  const waiting = ([0, 1] as const).find((i) => frame.s[i].waiting);
  if (waiting !== undefined) return s("waiting", { side: sideWord(waiting) });
  const thrown = frame.thrown;
  if (thrown && frame.s[0].t_s - thrown.t < SAID_S) {
    const pct = formatNumber(100 * thrown.kept, 1, locale);
    const rpm = formatNumber((Math.abs(frame.s[thrown.side].spin_rad_s) * 60) / (2 * Math.PI), 1, locale);
    return s(thrown.kind, { side: sideWord(thrown.side), pct, rpm });
  }
  const [left, right] = frame.s;
  if (left.clamped === right.clamped) return s(left.clamped ? "both_clamped" : "both_free");
  const free = left.clamped ? 1 : 0;
  const lead = (frame.turns[free] - frame.turns[1 - free]) / 2;
  if (lead <= 0) return s("start", { side: sideWord(free as 0 | 1) });
  return s("ahead", { side: sideWord(free as 0 | 1), n: formatNumber(lead, 1, locale) });
}

/** The two clutches, when a thrown one acts, and the disc's shape, above the views. */
function ClutchChoices({
  setup,
  states,
  onSide,
  onSetup,
}: {
  setup: Setup;
  states: readonly [State, State];
  onSide: (i: 0 | 1, v: Side) => void;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.clutch.play.${key}`);
  const sides: { value: Side; label: string }[] = [
    { value: "free", label: p("free") },
    { value: "clamped", label: p("clamped") },
  ];
  return (
    <div className="flex flex-wrap items-end gap-3">
      {([0, 1] as const).map((i) => (
        <ToggleGroup
          key={i}
          label={p(i === 0 ? "left_disc" : "right_disc")}
          labelPlacement="above"
          size="sm"
          value={asked(states[i])}
          onChange={(v: Side) => onSide(i, v)}
          options={sides}
        />
      ))}
      <ToggleGroup
        label={p("wait")}
        labelPlacement="above"
        size="sm"
        value={setup.wait}
        onChange={(v: Wait) => onSetup({ ...setup, wait: v })}
        options={[
          { value: "now", label: p("wait_now") },
          { value: "bottom", label: p("wait_bottom") },
          { value: "turn", label: p("wait_turn") },
        ]}
      />
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        value={setup.shape}
        onChange={(v: Setup["shape"]) => onSetup({ ...setup, shape: v })}
        options={[
          { value: "disc", label: p("shape_disc") },
          { value: "ring", label: p("shape_ring") },
        ]}
      />
    </div>
  );
}

/** The sliders, the status and the figures, in the column beside the views. */
function ClutchControls({
  setup,
  onSetup,
  frame,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  frame: Frame;
  shown: ClutchFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.clutch.play.${key}`, o);
  const set = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  const measured = (i: 0 | 1) => periods(frame.events[i]).at(-1) ?? null;
  return (
    <>
      <SliderField
        label={p("radius")}
        unit="cm"
        value={setup.radius_m * 100}
        min={5}
        max={50}
        step={1}
        digits={0}
        marks={[35]}
        hint={p("radius_hint")}
        onChange={(v) => set({ radius_m: clamp(v, 5, 50) / 100 })}
      />
      <SliderField
        label={p("at")}
        unit="cm"
        value={setup.at_m * 100}
        min={5}
        max={setup.rod_m * 100}
        step={1}
        digits={0}
        marks={[50, Math.round(shown.fastest_clamped_m * 100)]}
        hint={p("at_hint")}
        onChange={(v) => set({ at_m: clamp(v, 5, setup.rod_m * 100) / 100 })}
      />
      <SliderField
        label={p("disc_mass")}
        unit="kg"
        value={setup.disc_kg}
        min={0.5}
        max={10}
        step={0.01}
        digits={2}
        marks={[3]}
        hint={p("disc_mass_hint")}
        onChange={(v) => set({ disc_kg: clamp(v, 0.5, 10) })}
      />
      <SliderField
        label={p("rod_mass")}
        unit="kg"
        value={setup.rod_kg}
        min={0}
        max={5}
        step={0.01}
        digits={2}
        marks={[0, 0.5]}
        hint={p("rod_mass_hint")}
        onChange={(v) => set({ rod_kg: clamp(v, 0, 5) })}
      />
      <SliderField
        label={p("start")}
        unit="°"
        value={setup.start_deg}
        min={5}
        max={90}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("start_hint")}
        onChange={(v) => set({ start_deg: clamp(v, 5, 90) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, frame, locale)}
      </p>
      <Figures
        tiles={[
          { key: "free", label: p("period_free"), value: shown.free_period_s, digits: 3, unit: "s" },
          { key: "clamped", label: p("period_clamped"), value: shown.clamped_period_s, digits: 3, unit: "s" },
          { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 3, unit: "×" },
          { key: "own", label: p("own"), value: 100 * shown.own_share, digits: 1, unit: "%" },
          { key: "free_length", label: p("length_free"), value: 100 * shown.free_length_m, digits: 1, unit: "cm" },
          {
            key: "clamped_length",
            label: p("length_clamped"),
            value: 100 * shown.clamped_length_m,
            digits: 1,
            unit: "cm",
          },
          {
            key: "left",
            label: p("measured_left"),
            value: measured(0),
            digits: 3,
            unit: "s",
            note: p("measured_note"),
          },
          {
            key: "right",
            label: p("measured_right"),
            value: measured(1),
            digits: 3,
            unit: "s",
            note: p("measured_note"),
          },
          { key: "after", label: p("after"), value: shown.after_deg, digits: 2, unit: "°", note: p("after_note") },
          { key: "heat", label: p("heat"), value: frame.s[0].lost_j + frame.s[1].lost_j, digits: 3, unit: "J" },
        ]}
      />
    </>
  );
}

function ClutchPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const rig = rigOf(setup);
  const sim = useRef<Sim>(fresh(rig, setup.left, setup.right));
  const [frame, setFrame] = useState<Frame>(() => frameOf(fresh(rig, setup.left, setup.right)));
  const { rod_m, rod_kg, disc_kg, radius_m, at_m, shape, start_deg } = setup;
  const shown = useMemo(
    () => figures({ rod_m, rod_kg, disc_kg, radius_m, at_m, shape, start_deg }),
    [rod_m, rod_kg, disc_kg, radius_m, at_m, shape, start_deg],
  );

  useFrameLoop(running, (dt) => {
    stepSim(rig, sim.current, dt, setup.wait);
    setFrame(frameOf(sim.current));
  });

  /** Back to both let go at rest, with `next`'s rig and clutches. */
  const restart = (next: Setup) => {
    sim.current = fresh(rigOf(next), next.left, next.right);
    setFrame(frameOf(sim.current));
  };
  /** A change to the rig starts both again; a clutch set to act at once acts on a throw still waiting. */
  const change = (next: Setup) => {
    if (!sameRig(next, setup)) restart(next);
    else if (next.wait === "now" && next.wait !== setup.wait) {
      const m = sim.current;
      m.s = [0, 1].map((i) => (m.s[i].waiting ? throwClutch(rig, m.s[i]) : m.s[i])) as [State, State];
      setFrame(frameOf(m));
    }
    onSetup?.(next);
  };
  /** The reader's hand on one clutch's lever; the restart keeps what it asked for. */
  const onSide = (i: 0 | 1, v: Side) => {
    const m = sim.current;
    const before = m.s[i];
    if (asked(before) === v) return;
    m.s[i] = request(rig, before, setup.wait);
    if (m.s[i].clamped !== before.clamped) {
      m.thrown = {
        side: i,
        t: before.t_s,
        kind: m.s[i].clamped ? "clamp" : "release",
        kept: keptBy(rig, before, m.s[i]),
      };
    }
    setFrame(frameOf(m));
    onSetup?.({ ...setup, [i === 0 ? "left" : "right"]: v });
  };

  // A check case's "Set it up": its rig and clutches, let go at once; the left lever moved if it says so.
  useCheckSetting("clutch", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    restart(next);
    if (setting.lever === "left") sim.current.s[0] = request(rigOf(next), sim.current.s[0], next.wait);
    setFrame(frameOf(sim.current));
    onSetup(next);
    setRunning(true);
    return true;
  });

  const scene = <SceneView rig={rig} states={frame.s} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.clutch.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => restart(setup)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ClutchChoices setup={setup} states={frame.s} onSide={onSide} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The scene sticks on a phone, the chart docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              {scene}
              <SwingChart samples={frame.samples} now={frame.s[0].t_s} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ClutchControls setup={setup} onSetup={change} frame={frame} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
