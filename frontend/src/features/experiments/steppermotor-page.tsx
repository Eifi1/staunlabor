import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SteppermotorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/steppermotor";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  field,
  figures,
  finish,
  LEAST_MASS_KG,
  LEAST_RATE,
  missing,
  MOST_COUNT,
  MOST_MASS_KG,
  MOST_PULL_N,
  MOST_RATE,
  order,
  settled,
  START,
  STEP_MM,
  STEPS,
  TICK_S,
  type Drive,
  type Setup,
  type State,
  type StepperFigures,
} from "./simulate/steppermotor";
import { SIDE } from "./stage";
import { SteppermotorComputed, SteppermotorModel, SteppermotorTrick } from "./steppermotor-sections";
import { ForceChart, SceneView } from "./steppermotor-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock's paces: a turn at 500 steps a second is over in 0.4 s, too fast to see a step. */
const SPEEDS = [0.1, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

const DRIVES: readonly Drive[] = ["full", "half", "micro"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Naught, never "−0.0", for what the last digit does not show. */
const plain = (v: number) => (Math.abs(v) < 0.05 ? 0 : v);

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    drive: DRIVES.find((drive) => drive === setting.drive) ?? current.drive,
    rate: settingNumber(setting, "rate", current.rate),
    ramp: setting.ramp === "on",
    mass_kg: settingNumber(setting, "mass_kg", current.mass_kg),
    pull_n: settingNumber(setting, "pull_n", current.pull_n),
  };
}

/**
 * The motor that counts (`experiments.steppermotor`): coils switched in turn drag a printer's head step by step, and
 * only the steps are counted, from the browser port (`simulate/steppermotor.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SteppermotorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.steppermotor as SteppermotorRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="steppermotor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.steppermotor.at.printer")}</p>
          <p>{t("experiments.steppermotor.at.motor")}</p>
          <p>{t("experiments.steppermotor.at.you")}</p>
        </>
      }
      whatHappens={<SteppermotorModel />}
      computed={<SteppermotorComputed />}
      sweetSpot={<SteppermotorTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SteppermotorPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The head going a turn along and back, step by step, for the overview. */
export function SteppermotorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.steppermotor as SteppermotorRequest | undefined;
  return start ? <SteppermotorPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line says what the head does now. */
function statusKey(setup: Setup, state: State, shown: StepperFigures): string {
  const torn = shown.lag_mm === null;
  if (state.done !== state.count) return "moving";
  if (!settled(setup, state)) return torn ? "slides" : "rings";
  if (torn) return "torn";
  if (missing(setup, state) !== 0) return "lost";
  if (setup.pull_n > 0) return "sags";
  return state.count === 0 ? "start" : "right";
}

/** The rate, the head's mass and the pull backwards. */
function SteppermotorSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.steppermotor.play.${key}`);
  return (
    <>
      <SliderField
        label={p("rate")}
        unit="/s"
        value={setup.rate}
        min={LEAST_RATE}
        max={MOST_RATE}
        step={10}
        digits={0}
        marks={[140, 500, 1250]}
        hint={p("rate_hint")}
        onChange={(v) => onSetup({ rate: clamp(v, LEAST_RATE, MOST_RATE) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={1000 * setup.mass_kg}
        min={1000 * LEAST_MASS_KG}
        max={1000 * MOST_MASS_KG}
        step={10}
        digits={0}
        marks={[300]}
        hint={p("mass_hint")}
        onChange={(v) => onSetup({ mass_kg: clamp(v / 1000, LEAST_MASS_KG, MOST_MASS_KG) })}
      />
      <SliderField
        label={p("pull")}
        unit="N"
        value={setup.pull_n}
        min={0}
        max={MOST_PULL_N}
        step={0.1}
        digits={1}
        marks={[33.8]}
        hint={p("pull_hint")}
        onChange={(v) => onSetup({ pull_n: clamp(v, 0, MOST_PULL_N) })}
      />
    </>
  );
}

/** What the head does now, in words, and what this motor can do, in numbers. */
function SteppermotorReadout({ setup, state, shown }: { setup: Setup; state: State; shown: StepperFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.steppermotor.play.${key}`, o);
  const number = (v: number, digits: number) => formatNumber(plain(v), digits, locale);
  // As the line's own two places differ: at the end stop the head stands between two of its places of rest.
  const apart = Math.abs(Math.round(field(setup, state)) - Math.round(state.q));
  const partDigits = setup.drive === "micro" ? 4 : 1;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(setup, state, shown)}`, {
          counted: number(field(setup, state), 0),
          head: number(state.q, 0),
          mm: number(state.q * STEP_MM, 1),
          apart: number(apart, 0),
          apart_mm: number(apart * STEP_MM, 1),
          sag: formatNumber(shown.lag_mm ?? 0, 2, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "speed", label: p("speed_tile"), value: shown.speed_mm_s, digits: 0, unit: "mm/s" },
          { key: "part", label: p("part"), value: shown.part_mm, digits: partDigits, unit: "mm" },
          { key: "beat", label: p("beat"), value: shown.beat_hz, digits: 0, unit: "/s", note: p("beat_note") },
          { key: "hold", label: p("hold"), value: shown.hold_n, digits: 1, unit: "N" },
          { key: "slow", label: p("slow"), value: shown.slow_n, digits: 1, unit: "N", note: p("slow_note") },
          {
            key: "lag",
            label: p("lag"),
            value: shown.lag_mm,
            digits: 3,
            unit: "mm",
            note: shown.lag_mm === null ? p("lag_none") : undefined,
          },
        ]}
      />
    </>
  );
}

/** How the windings are switched, whether it speeds up first, and how fast the clock runs. */
function SteppermotorChoices({
  setup,
  onSetup,
  speed,
  onSpeed,
}: {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
  speed: Speed;
  onSpeed: (next: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.steppermotor.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("drive")}
        labelPlacement="above"
        size="sm"
        value={setup.drive}
        onChange={(v: Drive) => onSetup({ drive: v })}
        options={DRIVES.map((drive) => ({ value: drive, label: p(`drive_${drive}`) }))}
      />
      <ToggleGroup
        label={p("ramp")}
        labelPlacement="above"
        size="sm"
        value={setup.ramp ? "on" : "off"}
        onChange={(v: string) => onSetup({ ramp: v === "on" })}
        options={[
          { value: "off", label: p("ramp_off") },
          { value: "on", label: p("ramp_on") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

/** A step, a turn on and a turn back; on a phone the row is one line, so they are numbers with their words as names. */
function OrderButtons({ state, onOrder }: { state: State; onOrder: (steps: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const busy = state.done !== state.count;
  return (
    <>
      {[1, STEPS, -STEPS].map((steps) => (
        <Button
          key={steps}
          variant={steps === STEPS ? "default" : "secondary"}
          size="sm"
          disabled={busy || (steps > 0 ? state.count >= MOST_COUNT : state.count === 0)}
          aria-label={t(`experiments.steppermotor.play.order_${steps === 1 ? "one" : steps > 0 ? "turn" : "back"}`)}
          onClick={() => onOrder(steps)}
        >
          {steps > 0 ? "+" : "−"}
          {formatNumber(Math.abs(steps), 0, locale)}
        </Button>
      ))}
    </>
  );
}

function SteppermotorPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [state, setState] = useState<State>(() => (preview ? order(START, STEPS) : START));
  const [speed, setSpeed] = useState<Speed>(0.1);
  const shown = useMemo(() => figures(setup), [setup]);
  const still = settled(setup, state);

  useFrameLoop(running && (preview || !still), (dt) => {
    // The preview goes there and back for as long as it is looked at.
    const from = preview && still ? order(state, state.count === 0 ? STEPS : -STEPS) : state;
    const ticks = Math.max(1, Math.round((Math.min(dt, MOST_FRAME_S) * speed) / TICK_S));
    setState(advance(setup, from, ticks));
  });

  /** Goes on from `from` with `next`: in motion, or for reduced motion straight to where it ends. */
  const goOn = (next: Setup, from: State) => {
    const moves = startsRunning();
    setState(moves ? from : finish(next, from));
    if (moves) setRunning(true);
  };
  const change = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    goOn(next, state);
    onSetup?.(next);
  };

  // A check case's "Set it up": its motor from the start, and the steps it asks for.
  useCheckSetting("steppermotor", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    goOn(next, order(START, Math.round(settingNumber(setting, "steps", STEPS))));
    onSetup(next);
    return true;
  });

  const scene = <SceneView setup={setup} state={state} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.steppermotor.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <OrderButtons state={state} onOrder={(steps) => goOn(setup, order(state, steps))} />
          <RunPauseButton running={running && !still} disabled={still} onRunningChange={setRunning} />
          <RestartButton onClick={() => goOn(setup, START)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SteppermotorChoices setup={setup} onSetup={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ForceChart setup={setup} state={state} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.steppermotor.chart.force_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SteppermotorSliders setup={setup} onSetup={change} />
          <SteppermotorReadout setup={setup} state={state} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
