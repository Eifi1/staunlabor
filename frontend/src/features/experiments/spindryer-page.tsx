import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpindryerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spindryer";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  advance,
  DRUM_M,
  figures,
  MOST_RPM,
  START,
  STEP_S,
  type Mount,
  type Setup,
  type SpindryerFigures,
  type State,
} from "./simulate/spindryer";
import { SpindryerComputed, SpindryerModel, SpindryerTrick } from "./spindryer-sections";
import { ForceChart, SceneView, WALL_M } from "./spindryer-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the spin speed, the lump in kg, the springs in kN/m, the damping, the friction. */
const RPM = { lowest: 100, highest: MOST_RPM } as const;
const LUMP = { lowest: 0, highest: 2 } as const;
const STIFFNESS = { lowest: 2, highest: 40 } as const;
const DAMPING = { lowest: 0.05, highest: 1 } as const;
const FRICTION = { lowest: 0.1, highest: 1 } as const;
/** Real time, and a tenth of it, in which a turn can be followed. */
const SPEEDS = [1, 0.1] as const;
type Speed = (typeof SPEEDS)[number];
/** The feet slip in jerks: so long after the last one, s, the machine is still said to walk. */
const STILL_S = 0.7;
/** Between these shares of its own speed the tub is said to be in its own time. */
const OWN = { from: 0.75, to: 1.35 } as const;
/** ... where it also swings so many times as wide as at a fast spin; strong dampers keep it from that. */
const WIDE = 1.5;
/** The preview: a bolted machine at this speed, so many seconds after its start, walking. */
const PREVIEW = { rpm: 1000, begun_s: 10 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rpmOf = (omega: number) => (omega * 60) / (2 * Math.PI);

/** A run: the machine, the part of a step not yet taken, and when its feet last slipped. */
interface Run {
  machine: State;
  rest: number;
  slipped: number | null;
}

const STANDING: Run = { machine: START, rest: 0, slipped: null };

/** The run `seconds` on; at the wall the machine stands. */
function onward(setup: Setup, run: Run, seconds: number): Run {
  const due = run.rest + seconds / STEP_S;
  const steps = Math.floor(due);
  const next = advance(setup, run.machine, steps);
  const machine = { ...next, place: clamp(next.place, -WALL_M, WALL_M) };
  return { machine, rest: due - steps, slipped: next.slid > 0 ? next.t : run.slipped };
}

const atWall = (machine: State) => Math.abs(machine.place) >= WALL_M;

const setupOf = (start: SpindryerRequest): Setup => ({
  mount: start.mount,
  rpm: start.rpm,
  unbalance_kg: start.unbalance_kg,
  stiffness_kn_m: start.stiffness_kn_m,
  damping: start.damping,
  friction: start.friction,
  tub_kg: start.tub_kg,
});

/** The machine a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "mount">) => settingNumber(setting, key, current[key]);
  return {
    mount: setting.mount === "bolted" || setting.mount === "springs" ? setting.mount : current.mount,
    rpm: n("rpm"),
    unbalance_kg: n("unbalance_kg"),
    stiffness_kn_m: n("stiffness_kn_m"),
    damping: n("damping"),
    friction: n("friction"),
    tub_kg: n("tub_kg"),
  };
}

/**
 * The washing machine that walks (`experiments.spindryer`): a drum with a wet
 * lump on one side, bolted to its cabinet or on springs, run up to its spin
 * speed by the browser port (`simulate/spindryer.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpindryerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.spindryer as SpindryerRequest | undefined;
  const start = sent ? setupOf(sent) : null;
  return (
    <ExhibitFrame
      exhibit="spindryer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spindryer.at.machine")}</p>
          <p>{t("experiments.spindryer.at.play")}</p>
        </>
      }
      whatHappens={<SpindryerModel />}
      computed={<SpindryerComputed />}
      sweetSpot={<SpindryerTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpindryerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A bolted machine on its walk, over and over, for the overview. */
export function SpindryerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.spindryer as SpindryerRequest | undefined;
  return sent ? (
    <WalkingPreview setup={{ ...setupOf(sent), mount: "bolted", rpm: PREVIEW.rpm }} paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function WalkingPreview({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [begun] = useState(() => onward(setup, STANDING, PREVIEW.begun_s));
  const [run, setRun] = useState(begun);
  useFrameLoop(running, (dt) => setRun(atWall(run.machine) ? begun : onward(setup, run, dt)));
  return <SceneView setup={setup} machine={run.machine} speed={1} />;
}

/** Whether the tub turns near its own speed and swings clearly wider than the `m_u·R/m` of a fast spin. */
function inOwnTime(setup: Setup, rpm: number, now: SpindryerFigures): boolean {
  const share = rpm / now.own_rpm;
  const fast_mm = (1000 * setup.unbalance_kg * DRUM_M) / setup.tub_kg;
  return setup.mount === "springs" && share > OWN.from && share < OWN.to && now.swing_mm > WIDE * fast_mm;
}

/** Which sentence says what the machine does now. */
function stateOf(setup: Setup, run: Run): string {
  const { machine, slipped } = run;
  const rpm = rpmOf(machine.omega);
  if (atWall(machine)) return "wall";
  if (machine.t === 0) return "still";
  if (setup.unbalance_kg === 0) return "even";
  const now = figures(setup, clamp(rpm, 0, MOST_RPM));
  if (slipped !== null && machine.t - slipped < STILL_S) return now.lifts ? "jumps" : "walks";
  if (inOwnTime(setup, rpm, now)) return "own";
  if (Math.abs(rpm - setup.rpm) > 1) return rpm < setup.rpm ? "faster" : "slower";
  return "stands";
}

/** The spin speed, the lump, the feet's grip and, on springs, how stiff they are and how well damped. */
function SpindryerSliders({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: SpindryerFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spindryer.play.${key}`);
  const bolted = setup.mount === "bolted";
  return (
    <>
      <SliderField
        label={p("rpm")}
        unit={p("rpm_unit")}
        value={setup.rpm}
        min={RPM.lowest}
        max={RPM.highest}
        step={1}
        digits={0}
        readoutClassName="w-36"
        marks={bolted ? [] : [shown.own_rpm]}
        hint={p("rpm_hint")}
        onChange={(v) => onSetup({ ...setup, rpm: clamp(v, RPM.lowest, RPM.highest) })}
      />
      <SliderField
        label={p("lump")}
        unit="kg"
        value={setup.unbalance_kg}
        min={LUMP.lowest}
        max={LUMP.highest}
        step={0.05}
        digits={2}
        marks={[0.5]}
        hint={p("lump_hint")}
        onChange={(v) => onSetup({ ...setup, unbalance_kg: clamp(v, LUMP.lowest, LUMP.highest) })}
      />
      <SliderField
        label={p("friction")}
        unit=""
        value={setup.friction}
        min={FRICTION.lowest}
        max={FRICTION.highest}
        step={0.05}
        digits={2}
        marks={[0.3]}
        hint={p("friction_hint")}
        onChange={(v) => onSetup({ ...setup, friction: clamp(v, FRICTION.lowest, FRICTION.highest) })}
      />
      <SliderField
        label={p("damping")}
        unit=""
        value={setup.damping}
        min={DAMPING.lowest}
        max={DAMPING.highest}
        step={0.01}
        digits={2}
        marks={[0.1, 0.7]}
        disabled={bolted}
        hint={p("damping_hint")}
        onChange={(v) => onSetup({ ...setup, damping: clamp(v, DAMPING.lowest, DAMPING.highest) })}
      />
      <SliderField
        label={p("stiffness")}
        unit="kN/m"
        value={setup.stiffness_kn_m}
        min={STIFFNESS.lowest}
        max={STIFFNESS.highest}
        step={0.5}
        digits={1}
        marks={[10]}
        disabled={bolted}
        hint={p("stiffness_hint")}
        onChange={(v) => onSetup({ ...setup, stiffness_kn_m: clamp(v, STIFFNESS.lowest, STIFFNESS.highest) })}
      />
    </>
  );
}

/** What the machine does in words, and the figures at the spin speed that is set. */
function SpindryerReadout({ setup, run, shown }: { setup: Setup; run: Run; shown: SpindryerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.spindryer.play.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const springs = setup.mount === "springs";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${stateOf(setup, run)}`, {
          force: n(shown.force_n),
          hold: n(shown.hold_n),
          wall: n(100 * WALL_M),
        })}
      </p>
      <Figures
        title={p("figures", { rpm: n(setup.rpm) })}
        tiles={[
          { key: "pull", label: p("pull_tile"), value: shown.pull_n, digits: 0, unit: "N" },
          { key: "kg", label: p("kg_tile"), value: shown.pull_kg, digits: 0, unit: "kg" },
          { key: "force", label: p("force_tile"), value: shown.force_n, digits: 0, unit: "N" },
          { key: "hold", label: p("hold_tile"), value: shown.hold_n, digits: 0, unit: "N" },
          {
            key: "slips",
            label: p("slips_tile"),
            value: shown.slips_from_rpm,
            digits: 0,
            unit: p("rpm_unit"),
            note: shown.slips_from_rpm === null ? p("never") : undefined,
          },
          { key: "swing", label: p("swing_tile"), value: shown.swing_mm, digits: 1, unit: "mm" },
          {
            key: "own",
            label: p("own_tile"),
            value: springs ? shown.own_rpm : null,
            digits: 0,
            unit: p("rpm_unit"),
            note: springs ? undefined : p("no_springs"),
          },
          { key: "dry", label: p("dry_tile"), value: shown.dryness_g, digits: 0, unit: "×" },
          {
            key: "moisture",
            label: p("moisture_tile"),
            value: shown.moisture,
            digits: 0,
            unit: "%",
            note: shown.moisture === null ? p("not_listed") : undefined,
          },
        ]}
      />
    </>
  );
}

function SpindryerPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const [run, setRun] = useState(STANDING);
  const [speed, setSpeed] = useState<Speed>(1);
  const { running, setRunning } = useRunning({});
  const shown = figures(setup, setup.rpm);

  useFrameLoop(running, (dt) => {
    const next = onward(setup, run, dt * speed);
    setRun(next);
    if (atWall(next.machine)) setRunning(false);
  });

  /** Another machine: it starts from where the first one stood. */
  const anew = (next: Setup) => {
    setSetup(next);
    setRun(STANDING);
    setRunning(startsRunning());
  };
  /** Run, and from the wall back to the start first: there is nowhere to go on to. */
  const go = (next: boolean) => {
    if (next && atWall(run.machine)) setRun(STANDING);
    setRunning(next);
  };

  // A check case's "Set it up": its machine, from a standstill.
  useCheckSetting("spindryer", (setting) => {
    anew(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.spindryer.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={run.machine.t > 0 && !atWall(run.machine)} />
          <RestartButton onClick={() => setRun(STANDING)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("mount")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.mount}
            onChange={(v: Mount) => anew({ ...setup, mount: v })}
            options={[
              { value: "springs", label: p("mounts.springs") },
              { value: "bolted", label: p("mounts.bolted") },
            ]}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} machine={run.machine} speed={speed} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ForceChart setup={setup} rpm={clamp(rpmOf(run.machine.omega), 0, MOST_RPM)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spindryer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpindryerSliders setup={setup} onSetup={setSetup} shown={shown} />
          <SpindryerReadout setup={setup} run={run} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
