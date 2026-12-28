import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MemorywireRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/memorywire";
import { ExhibitFrame } from "./exhibit-frame";
import { MemorywireComputed, MemorywireModel, MemorywireTrick } from "./memorywire-sections";
import { BendChart, WireView } from "./memorywire-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  BATH_C,
  BEND_C,
  figures,
  moment,
  SHIFT_K,
  STEPS,
  type Moment,
  type Setup,
  type WireFigures,
} from "./simulate/memorywire";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long bending, letting go and the water are drawn, in seconds. */
const SECONDS = [1.2, 1, 3] as const;
/** The preview rests at the end for this share of a step more. */
const REST = 0.5;
/** The steps' names, in their order. */
const STEP_KEYS = ["straight", "bent", "free", "bath"] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { angle_deg: n("angle_deg"), bend_c: n("bend_c"), bath_c: n("bath_c"), shift_k: n("shift_k") };
}

/**
 * The wire that remembers (`experiments.memorywire`): a wire of nickel and titanium bent, let go and laid in warm water, with the layers of its
 * crystal beside it, from the browser port (`simulate/memorywire.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function MemorywirePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.memorywire as MemorywireRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="memorywire"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.memorywire.at.wire")}</p>
          <p>{t("experiments.memorywire.at.page")}</p>
        </>
      }
      whatHappens={<MemorywireModel />}
      computed={<MemorywireComputed />}
      sweetSpot={<MemorywireTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MemorywirePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wire bent, let go and straight again in the water, again and again, for the overview. */
export function MemorywirePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.memorywire as MemorywireRequest | undefined;
  return start ? <MemorywirePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/**
 * Which sentence a finished step gets, judged by the whole degrees the reader sees. A bend that stays in the water has one of three reasons:
 * water below the alloy's range, water no warmer than the wire already was, or water so little warmer that the change is under a degree.
 */
function outcome(step: number, setup: Setup, shown: WireFigures, start: Moment): string {
  const freed = Math.round(shown.freed_deg);
  const left = Math.round(shown.left_deg);
  if (step === 0) return start.twinned < 0.005 ? "upright" : "twinned";
  if (step === 1) return shown.turned < 0.005 ? "elastic" : "turned";
  if (step === 2) return freed === 0 ? "sprang" : "stayed";
  if (freed === 0) return "was_straight";
  if (left === 0) return "remembered";
  if (left !== freed) return "partly";
  if (setup.bath_c <= shown.warm_start_c) return "too_cold";
  return setup.bath_c <= setup.bend_c ? "not_warmer" : "barely";
}

/** What has become of the wire at the step reached, or what is happening to it. */
function useStatus(setup: Setup, shown: WireFigures, step: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const start = moment(setup, 0);
  const key = Number.isInteger(step) ? outcome(step, setup, shown, start) : `moving_${STEP_KEYS[Math.ceil(step)]}`;
  return t(`experiments.memorywire.play.status.${key}`, {
    bend: n(setup.bend_c, 1),
    bath: n(setup.bath_c, 1),
    angle: n(setup.angle_deg),
    twinned: n(100 * start.twinned),
    turned: n(100 * shown.turned),
    freed: n(shown.freed_deg),
    left: n(shown.left_deg),
    from: n(shown.warm_start_c, 1),
    to: n(shown.warm_end_c, 1),
  });
}

/** The bend, the wire's and the water's temperature, and the alloy. */
function Controls({
  setup,
  onBend,
  onEdit,
}: {
  setup: Setup;
  onBend: (angle: number) => void;
  onEdit: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.memorywire.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={5}
        digits={0}
        marks={[90, 180]}
        hint={p("angle_hint")}
        onChange={(v) => onBend(clamp(v, ANGLE_DEG))}
      />
      <SliderField
        label={p("bath")}
        unit="°C"
        value={setup.bath_c}
        min={BATH_C[0]}
        max={BATH_C[1]}
        step={1}
        digits={1}
        hint={p("bath_hint")}
        onChange={(v) => onEdit({ bath_c: clamp(v, BATH_C) })}
      />
      <SliderField
        label={p("bend")}
        unit="°C"
        value={setup.bend_c}
        min={BEND_C[0]}
        max={BEND_C[1]}
        step={1}
        digits={1}
        hint={p("bend_hint")}
        onChange={(v) => onEdit({ bend_c: clamp(v, BEND_C) })}
      />
      <SliderField
        label={p("shift")}
        unit="K"
        value={setup.shift_k}
        min={SHIFT_K[0]}
        max={SHIFT_K[1]}
        step={1}
        digits={0}
        hint={p("shift_hint")}
        onChange={(v) => onEdit({ shift_k: clamp(v, SHIFT_K) })}
      />
    </>
  );
}

/** The wire in figures: what is left of its bend, what bends it, and where this alloy straightens. */
function WireTiles({ shown }: { shown: WireFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.memorywire.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "freed", label: w("freed"), value: shown.freed_deg, digits: 0, unit: "°" },
        { key: "left", label: w("left"), value: shown.left_deg, digits: 0, unit: "°" },
        { key: "from", label: w("from"), value: shown.warm_start_c, digits: 1, unit: "°C" },
        { key: "to", label: w("to"), value: shown.warm_end_c, digits: 1, unit: "°C" },
        { key: "strain", label: w("strain"), value: 100 * shown.strain, digits: 1, unit: "%" },
        { key: "radius", label: w("radius"), value: shown.radius_mm, digits: 1, unit: "mm" },
        { key: "start", label: w("start"), value: shown.start_mpa, digits: 0, unit: "MPa" },
        { key: "stress", label: w("stress"), value: shown.stress_mpa, digits: 0, unit: "MPa" },
      ]}
    />
  );
}

/** The step a moment `dt` later on the way to `goal`; a hair short of it counts as there. */
function onward(step: number, dt: number, goal: number): number {
  const next = step + dt / SECONDS[Math.min(STEPS - 1, Math.floor(step))];
  return next > goal - 1e-6 ? goal : next;
}

function MemorywirePlay({ start, preview = false, paused = false }: { start: MemorywireRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The wire waits until the reader bends it: whether it stays bent is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const [goal, setGoal] = useState(STEPS);
  const step = Math.min(STEPS, clock);
  const now = moment(setup, step);
  const shown = figures(setup);
  const status = useStatus(setup, shown, step);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock(clock >= STEPS + REST ? 0 : onward(clock, dt, STEPS + REST));
      return;
    }
    const next = onward(step, dt, goal);
    setClock(next);
    if (next >= goal) setRunning(false);
  });

  /** Goes to a step: forward it is seen, back or for a reader who asked for reduced motion it is there at once. */
  const go = (to: number) => {
    const seen = to > step && startsRunning();
    setGoal(to);
    if (!seen) setClock(to);
    setRunning(seen);
  };
  /** Starts or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    if (on) {
      setGoal(STEPS);
      if (step >= STEPS) setClock(0);
    }
    setRunning(on);
  };
  /** A bend set by hand is seen at once: a straight wire is bent by it. */
  const bendTo = (angle_deg: number) => {
    setRunning(false);
    if (step < 1) setClock(1);
    setSetup({ ...setup, angle_deg });
  };

  // A check case's "Set it up": its wire, bent, let go and out of the water.
  useCheckSetting("memorywire", (setting) => {
    if (preview) return false;
    setRunning(false);
    setClock(STEPS);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <WireView setup={setup} now={now} step={step} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.memorywire.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={step > 0} onRunningChange={run} />
          <RestartButton
            onClick={() => {
              setClock(0);
              setGoal(STEPS);
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("steps")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(Math.ceil(step))}
            onChange={(to: string) => go(Number(to))}
            options={STEP_KEYS.map((key, i) => ({ value: String(i), label: p(`step.${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <BendChart setup={setup} shown={shown} step={step} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls setup={setup} onBend={bendTo} onEdit={(next) => setSetup({ ...setup, ...next })} />
          <WireTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
