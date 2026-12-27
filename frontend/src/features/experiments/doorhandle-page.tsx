import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { DoorhandleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/doorhandle";
import { DoorhandleComputed, DoorhandleModel, DoorhandleTrick } from "./doorhandle-sections";
import { LineKey, SparkView, VoltageChart, WalkScene, endS, sparkS, voltText } from "./doorhandle-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BODY_PF,
  LEAK_GOHM,
  STEPS,
  STEP_S,
  STEP_UC,
  figures,
  type ShockFigures,
  type Walk,
} from "./simulate/doorhandle";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A frame counts for this much at most, s: a tab that slept does not catch up. */
const LONGEST_FRAME_S = 0.1;
/** The preview starts so many steps before the door, and waits so long before it starts over, s. */
const PREVIEW = { steps_left: 3, rest_s: 1 } as const;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/**
 * The shock from the door handle (`experiments.doorhandle`): a walk over a carpet, the voltage it leaves, the spark between
 * finger and handle; from the browser port (`simulate/doorhandle.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function DoorhandlePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.doorhandle as DoorhandleRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="doorhandle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.doorhandle.at.door")}</p>
          <p>{t("experiments.doorhandle.at.page")}</p>
          <p>{t("experiments.doorhandle.at.model")}</p>
        </>
      }
      whatHappens={<DoorhandleModel />}
      computed={<DoorhandleComputed />}
      sweetSpot={<DoorhandleTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DoorhandlePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The last steps to the door and the spark, over and over, for the overview. */
export function DoorhandlePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.doorhandle as DoorhandleRequest | undefined;
  return start ? <DoorhandleLoop start={start} paused={paused} /> : <PreviewPending />;
}

function DoorhandleLoop({ start, paused = false }: { start: Walk } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState((start.steps - PREVIEW.steps_left) * STEP_S);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (endS(start) + PREVIEW.rest_s)));
  return <WalkScene walk={start} at={clock} />;
}

/** What the reader is told: the voltage at the door, whether a spark jumps, and what of the charge can be felt. */
function useStatus(walk: Walk, shown: ShockFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.doorhandle.play.status.${key}`, values);
  const spark =
    shown.gap_mm > 0
      ? p("spark", { volts: voltText(shown.voltage_kv, locale), gap: formatNumber(shown.gap_mm, 2, locale) })
      : p("no_spark", { volts: voltText(shown.voltage_kv, locale) });
  return `${p("steps", { steps: formatNumber(walk.steps, 0, locale) })} ${spark} ${p(shown.level)}`;
}

interface Controls {
  walk: Walk;
  onChange: (change: Partial<Walk>) => void;
}

function WalkSliders({ walk, onChange }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.doorhandle.play.${key}`);
  return (
    <>
      <SliderField
        label={p("steps")}
        unit=""
        value={walk.steps}
        min={STEPS[0]}
        max={STEPS[1]}
        step={1}
        digits={0}
        hint={p("steps_hint")}
        onChange={(v) => onChange({ steps: clamp(Math.round(v), STEPS) })}
      />
      <SliderField
        label={p("step_charge")}
        unit="µC"
        value={walk.step_uc}
        min={STEP_UC[0]}
        max={STEP_UC[1]}
        step={0.01}
        digits={2}
        hint={p("step_charge_hint")}
        onChange={(v) => onChange({ step_uc: clamp(v, STEP_UC) })}
      />
      <SliderField
        label={p("leak")}
        unit="GΩ"
        value={walk.leak_gohm}
        min={LEAK_GOHM[0]}
        max={LEAK_GOHM[1]}
        step={0.1}
        digits={1}
        log
        hint={p("leak_hint")}
        onChange={(v) => onChange({ leak_gohm: clamp(v, LEAK_GOHM) })}
      />
      <SliderField
        label={p("body")}
        unit="pF"
        value={walk.body_pf}
        min={BODY_PF[0]}
        max={BODY_PF[1]}
        step={10}
        digits={0}
        hint={p("body_hint")}
        onChange={(v) => onChange({ body_pf: clamp(v, BODY_PF) })}
      />
    </>
  );
}

/** A small value in the unit a thousand times smaller. */
const scaled = (value: number, digits: number, unit: string, smaller: string) =>
  value < 0.1 ? { value: 1000 * value, digits: 1, unit: smaller } : { value, digits, unit };

function ShockTiles({ shown }: { shown: ShockFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.doorhandle.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "voltage", label: p("voltage"), ...scaled(shown.voltage_kv, 1, "kV", "V") },
        { key: "charge", label: p("charge"), ...scaled(shown.charge_uc, 2, "µC", "nC") },
        { key: "energy", label: p("energy"), ...scaled(shown.energy_mj, 1, "mJ", "µJ") },
        {
          key: "gap",
          label: p("gap"),
          value: shown.gap_mm > 0 ? shown.gap_mm : null,
          digits: 2,
          unit: "mm",
          note: shown.gap_mm > 0 ? undefined : p("no_gap"),
        },
        { key: "peak", label: p("peak"), ...scaled(shown.peak_a, 1, "A", "mA") },
        { key: "tau", label: p("tau"), value: shown.tau_ns, digits: 0, unit: "ns" },
        { key: "leaks", label: p("leaks"), ...scaled(shown.leak_s, 1, "s", "ms") },
      ]}
    />
  );
}

/** The voltage over the steps, with what its line and its band mean. */
function WalkChart({ walk, at }: { walk: Walk; at: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.doorhandle.chart.${key}`);
  return (
    <figure className="space-y-1" data-no-dock>
      <VoltageChart walk={walk} at={at} />
      <figcaption className="space-y-1 text-center text-caption text-muted">
        <LineKey
          names={[
            { name: p("body"), colour: hue(0) },
            { name: p("felt"), colour: hue(1), wide: true },
          ]}
        />
        <span className="block">{p("caption")}</span>
      </figcaption>
    </figure>
  );
}

function DoorhandlePlay({ start }: { start: Walk }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [walk, setWalk] = useState<Walk>(start);
  /** Seconds since the first step. */
  const [at, setAt] = useState(0);
  const shown = figures(walk);
  const status = useStatus(walk, shown);
  const end = endS(walk);

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, at + Math.min(LONGEST_FRAME_S, dt));
    setAt(next);
    if (next >= end) setRunning(false);
  });

  /** Another walk: the picture stands still at the moment the spark jumps, so the slider's work is seen at once. */
  const change = (next: Partial<Walk>) => {
    const changed = { ...walk, ...next };
    setWalk(changed);
    setAt(sparkS(changed));
    setRunning(false);
  };
  const run = (on: boolean) => {
    if (on && at >= end) setAt(0);
    setRunning(on);
  };
  const again = () => {
    setAt(0);
    setRunning(startsRunning());
  };

  // A check case's "Set it up": its walk, at the spark.
  useCheckSetting("doorhandle", (setting) => {
    change({
      steps: settingNumber(setting, "steps", start.steps),
      step_uc: settingNumber(setting, "step_uc", start.step_uc),
      leak_gohm: settingNumber(setting, "leak_gohm", start.leak_gohm),
      body_pf: settingNumber(setting, "body_pf", start.body_pf),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.doorhandle.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={at > 0 && at < end} onRunningChange={run} />
          <RestartButton onClick={again} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <WalkScene walk={walk} at={at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.doorhandle.scene.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <SparkView walk={walk} at={at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.doorhandle.scene.spark_caption")}
            </figcaption>
          </figure>
          <WalkChart walk={walk} at={at} />
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <WalkSliders walk={walk} onChange={change} />
          <ShockTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
