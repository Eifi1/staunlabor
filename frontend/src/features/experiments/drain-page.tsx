import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DrainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { DrainComputed, DrainModel, DrainTrick } from "./drain-sections";
import { SceneView, SpeedChart } from "./drain-views";
import { CHECKS } from "./checks/drain";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, mostLMin, type Drain, type DrainFigures } from "./simulate/drain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the outflow in litres a minute, the swirl in cm/s, the drain and the depth in cm. */
const OUTFLOW = { lowest: 0.5, highest: 100 } as const;
const SWIRL_CM_S = { lowest: 0, highest: 15 } as const;
const DRAIN_CM = { lowest: 1, highest: 5 } as const;
const DEPTH_CM = { lowest: 10, highest: 100 } as const;
/** How fast the dots go round: real time or a tenth. */
const SPEEDS = [1, 0.1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's loop: the outflow from half the start's to twice and back, in seconds. */
const PREVIEW_LOOP_S = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The most the outflow's slider goes to for this drain and depth: its end, or what the drain takes in free fall. */
const outflowTop = (d: Drain) => Math.min(OUTFLOW.highest, Math.floor(10 * mostLMin(d)) / 10);

/** `d` with its outflow brought within what the drain takes, after its size or the depth changed. */
const fitted = (d: Drain): Drain => ({ ...d, outflow_l_min: clamp(d.outflow_l_min, 0.1, outflowTop(d)) });

/** The drain a check case asks for, over the reader's. */
function setupFrom(current: Drain, setting: CheckSetting): Drain {
  const n = (key: keyof Drain) => settingNumber(setting, key, current[key]);
  return { outflow_l_min: n("outflow_l_min"), swirl_m_s: n("swirl_m_s"), drain_m: n("drain_m"), depth_m: n("depth_m") };
}

/**
 * The bathtub vortex (`experiments.drain`): a vessel draining through its floor,
 * the funnel over the drain, from the browser port (`simulate/drain.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DrainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.drain as DrainRequest | undefined) ?? null;
  const [chosen, setDrain] = useState<Drain | null>(null);
  const drain = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="drain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.drain.at.vessel")}</p>
          <p>{t("experiments.drain.at.funnel")}</p>
          <p>{t("experiments.drain.at.valve")}</p>
        </>
      }
      whatHappens={<DrainModel />}
      computed={<DrainComputed />}
      sweetSpot={<DrainTrick drain={start} />}
    >
      {defaults.isPending || !drain ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DrainPlay drain={drain} onDrain={setDrain} />
      )}
    </ExhibitFrame>
  );
}

/** The outflow turned from half the start's up to twice and back, for the overview. */
export function DrainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.drain as DrainRequest | undefined;
  return start ? <DrainPlay drain={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how deep the funnel is and how fast the water goes round, or that air goes down. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: DrainFigures, locale: string) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.drain.play.status.${key}`, o);
  if (shown.critical_l_min === null) return s("still");
  if (shown.reaches_drain) return s("reaches", { q: formatNumber(shown.critical_l_min, 1, locale) });
  return s("funnel", {
    s: formatNumber(100 * shown.funnel_m, 1, locale),
    v: formatNumber(shown.fastest_m_s, 2, locale),
    turns: formatNumber(shown.spin_hz, 0, locale),
  });
}

/** The outflow, the swirl, the drain and the depth, what is seen and the figures, in the column beside the views. */
function DrainControls({
  drain,
  onDrain,
  shown,
}: {
  drain: Drain;
  onDrain: (next: Drain) => void;
  shown: DrainFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.drain.play.${key}`);
  const top = outflowTop(drain);
  return (
    <>
      <SliderField
        label={p("outflow")}
        unit="L/min"
        value={drain.outflow_l_min}
        min={OUTFLOW.lowest}
        max={top}
        step={0.1}
        digits={1}
        log
        marks={shown.critical_l_min !== null && shown.critical_l_min <= top ? [4, shown.critical_l_min] : [4]}
        hint={p("outflow_hint")}
        onChange={(v) => onDrain({ ...drain, outflow_l_min: clamp(v, OUTFLOW.lowest, top) })}
      />
      <SliderField
        label={p("swirl")}
        unit="cm/s"
        value={drain.swirl_m_s * 100}
        min={SWIRL_CM_S.lowest}
        max={SWIRL_CM_S.highest}
        step={0.5}
        digits={1}
        marks={[5, 11.8]}
        hint={p("swirl_hint")}
        onChange={(v) => onDrain({ ...drain, swirl_m_s: clamp(v, SWIRL_CM_S.lowest, SWIRL_CM_S.highest) / 100 })}
      />
      <SliderField
        label={p("drain")}
        unit="cm"
        value={drain.drain_m * 100}
        min={DRAIN_CM.lowest}
        max={DRAIN_CM.highest}
        step={0.1}
        digits={1}
        marks={[2, 4.4]}
        hint={p("drain_hint")}
        onChange={(v) => onDrain(fitted({ ...drain, drain_m: clamp(v, DRAIN_CM.lowest, DRAIN_CM.highest) / 100 }))}
      />
      <SliderField
        label={p("depth")}
        unit="cm"
        value={drain.depth_m * 100}
        min={DEPTH_CM.lowest}
        max={DEPTH_CM.highest}
        step={1}
        digits={0}
        marks={[50, 90]}
        hint={p("depth_hint")}
        onChange={(v) => onDrain(fitted({ ...drain, depth_m: clamp(v, DEPTH_CM.lowest, DEPTH_CM.highest) / 100 }))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "funnel", label: p("funnel"), value: 100 * shown.funnel_m, digits: 1, unit: "cm" },
          { key: "core", label: p("core"), value: 1000 * shown.core_m, digits: 1, unit: "mm" },
          { key: "fastest", label: p("fastest"), value: shown.fastest_m_s, digits: 2, unit: "m/s" },
          { key: "spin", label: p("spin"), value: shown.spin_hz, digits: 0, unit: "1/s" },
          {
            key: "critical",
            label: p("critical"),
            value: shown.critical_l_min,
            digits: 1,
            unit: "L/min",
            note: shown.critical_l_min === null ? p("never") : undefined,
          },
          { key: "pull", label: p("pull"), value: shown.strain_s, digits: 2, unit: "1/s" },
          { key: "through", label: p("through"), value: shown.drain_speed_m_s, digits: 2, unit: "m/s" },
          { key: "bucket", label: p("bucket"), value: 1000 * shown.bucket_m, digits: 2, unit: "mm" },
        ]}
      />
    </>
  );
}

/** The card's row: the dots' run, twice and half the outflow, and the outflow that takes the funnel to the floor. */
function DrainActions({
  drain,
  onDrain,
  shown,
  running,
  setRunning,
}: {
  drain: Drain;
  onDrain: (next: Drain) => void;
  shown: DrainFigures;
  running: boolean;
  setRunning: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.drain.play.${key}`);
  const top = outflowTop(drain);
  const q = drain.outflow_l_min;
  // The first tenth of a litre a minute, the slider's step, at which the funnel
  // reaches the floor: set to the outflow itself, rounding left it a hair short.
  const critical = shown.critical_l_min === null ? null : Math.ceil(10 * shown.critical_l_min) / 10;
  const set = (outflow: number) => onDrain({ ...drain, outflow_l_min: outflow });
  return (
    <>
      <RunPauseButton running={running} onRunningChange={setRunning} />
      <Button
        variant="secondary"
        size="sm"
        aria-label={p("half")}
        disabled={q / 2 < OUTFLOW.lowest}
        onClick={() => set(q / 2)}
      >
        ÷2
      </Button>
      <Button variant="secondary" size="sm" aria-label={p("double")} disabled={2 * q > top} onClick={() => set(2 * q)}>
        ×2
      </Button>
      <Button
        size="sm"
        disabled={critical === null || critical > top || critical < OUTFLOW.lowest}
        onClick={() => critical !== null && set(critical)}
      >
        {p("to_floor")}
      </Button>
    </>
  );
}

function DrainPlay({
  drain,
  onDrain,
  preview = false,
  paused = false,
}: { drain: Drain; onDrain?: (next: Drain) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(0.1);
  // The preview turns the outflow from half the start's to twice and back.
  const shownDrain = preview
    ? { ...drain, outflow_l_min: drain.outflow_l_min * 2 ** Math.sin((2 * Math.PI * clock) / PREVIEW_LOOP_S) }
    : drain;
  const shown = figures(shownDrain);

  useFrameLoop(running, (dt) => setClock((c) => c + dt * (preview ? 1 : speed)));

  // A check case's "Set it up": its outflow, swirl, drain and depth.
  useCheckSetting("drain", (setting) => {
    if (preview || !onDrain) return false;
    onDrain(setupFrom(drain, setting));
    return true;
  });

  const scene = <SceneView drain={shownDrain} shown={shown} clock={preview ? clock * 0.1 : clock} />;
  if (preview || !onDrain) return scene;

  const p = (key: string) => t(`experiments.drain.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<DrainActions drain={drain} onDrain={onDrain} shown={shown} running={running} setRunning={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart drain={drain} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.drain.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <DrainControls drain={drain} onDrain={onDrain} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
