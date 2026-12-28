import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { InkthreadRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/inkthread";
import { ExhibitFrame } from "./exhibit-frame";
import { InkthreadComputed, InkthreadModel, InkthreadTrick } from "./inkthread-sections";
import { LossChart, PipeView } from "./inkthread-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { outcome, STRAIGHT_BELOW, type Flow, type Inflow, type Outcome } from "./simulate/inkthread";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const WIDTH_MM = { lowest: 5, highest: 50 } as const;
const SPEED_M_S = { lowest: 0.02, highest: 1 } as const;
const WATER_C = { lowest: 10, highest: 50 } as const;
const INFLOWS: readonly Inflow[] = ["ordinary", "calm"];
/** The buttons' speeds, m/s: in the page's pipe straight, in patches and torn. */
const SPEEDS = [
  ["slow", 0.05],
  ["faster", 0.15],
  ["fast", 0.3],
] as const;
/** The preview goes through the three speeds, torn first, so many seconds each. */
const PREVIEW_SPEEDS = [0.3, 0.05, 0.15];
const PREVIEW_S = 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How many lengths of the pipe the drawn water goes in a second: faster for faster water, but by the square root, or it would blur. */
const pace = (speed: number) => 0.05 * Math.sqrt(speed / 0.05);

/** The flow a check case asks for, over the reader's. */
function flowFrom(current: Flow, setting: CheckSetting): Flow {
  return {
    width_mm: settingNumber(setting, "width_mm", current.width_mm),
    speed_m_s: settingNumber(setting, "speed_m_s", current.speed_m_s),
    water_c: settingNumber(setting, "water_c", current.water_c),
    inflow: INFLOWS.find((inflow) => inflow === setting.inflow) ?? current.inflow,
  };
}

/** What the thread does, and what it would take to change that. */
function useStatus(shown: Outcome): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string>) => t(`experiments.inkthread.play.status.${key}`, values);
  const re = formatNumber(shown.reynolds, 0, locale);
  const edge = formatNumber(shown.straight_to_m_s, 3, locale);
  if (shown.state === "patches") {
    return say("patches", { re, edge, high: formatNumber(shown.torn_from_m_s, 3, locale) });
  }
  if (shown.torn_pa_m !== null && shown.state === "torn") {
    return say("torn", { re, times: formatNumber(shown.torn_pa_m / shown.straight_pa_m, 1, locale) });
  }
  return say(shown.reynolds < STRAIGHT_BELOW ? "straight" : "calm", { re, edge });
}

/**
 * The thread in the pipe tears (`experiments.inkthread`): a thread of ink in a glass pipe, straight in slow water and torn in fast, from the
 * browser port (`simulate/inkthread.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function InkthreadPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.inkthread as InkthreadRequest | undefined) ?? null;
  const [chosen, setFlow] = useState<Flow | null>(null);
  const flow = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="inkthread"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.inkthread.at.pipe")}</p>
          <p>{t("experiments.inkthread.at.tap")}</p>
          <p>{t("experiments.inkthread.at.reynolds")}</p>
        </>
      }
      whatHappens={<InkthreadModel />}
      computed={<InkthreadComputed />}
      sweetSpot={<InkthreadTrick />}
    >
      {defaults.isPending || !flow ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <InkthreadPlay flow={flow} onFlow={setFlow} />
      )}
    </ExhibitFrame>
  );
}

/** The thread torn, straight and in patches, in turn, for the overview. */
export function InkthreadPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.inkthread as InkthreadRequest | undefined;
  return start ? <InkthreadPlay flow={start} preview paused={paused} /> : <PreviewPending />;
}

/** The sliders, what the thread does and the figures, in the column beside the views. */
function InkthreadControls({ flow, shown, onFlow }: { flow: Flow; shown: Outcome; onFlow: (next: Flow) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.inkthread.play.${key}`);
  const status = useStatus(shown);
  const tile = (key: string, value: number | null, digits: number, unit: string, note?: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
    note,
  });
  const edge = shown.straight_to_m_s;
  return (
    <>
      <SliderField
        label={p("speed")}
        hint={p("speed_hint")}
        unit="m/s"
        min={SPEED_M_S.lowest}
        max={SPEED_M_S.highest}
        step={0.001}
        digits={3}
        log
        marks={edge > SPEED_M_S.lowest && edge < SPEED_M_S.highest ? [edge] : []}
        value={flow.speed_m_s}
        // To a thousandth, as the readout writes it: the logarithmic track gives more digits.
        onChange={(v) =>
          onFlow({ ...flow, speed_m_s: Math.round(1000 * clamp(v, SPEED_M_S.lowest, SPEED_M_S.highest)) / 1000 })
        }
      />
      <SliderField
        label={p("width")}
        unit="mm"
        min={WIDTH_MM.lowest}
        max={WIDTH_MM.highest}
        step={0.1}
        digits={1}
        value={flow.width_mm}
        onChange={(v) => onFlow({ ...flow, width_mm: clamp(v, WIDTH_MM.lowest, WIDTH_MM.highest) })}
      />
      <SliderField
        label={p("water")}
        hint={p("water_hint")}
        unit="°C"
        min={WATER_C.lowest}
        max={WATER_C.highest}
        step={1}
        digits={0}
        value={flow.water_c}
        onChange={(v) => onFlow({ ...flow, water_c: Math.round(clamp(v, WATER_C.lowest, WATER_C.highest)) })}
      />
      <p className="min-h-[3lh] text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          tile("reynolds", shown.reynolds, 0, ""),
          tile("edge", edge, 3, "m/s"),
          tile("litres", shown.litres_min, 2, "l/min"),
          tile("viscosity", shown.viscosity_mpa_s, 2, "mPa·s"),
          tile("loss_straight", shown.straight_pa_m, 1, "Pa/m"),
          tile("loss_torn", shown.torn_pa_m, 1, "Pa/m", shown.torn_pa_m === null ? p("loss_torn_note") : undefined),
        ]}
      />
    </>
  );
}

function InkthreadPlay({
  flow: set,
  onFlow,
  preview = false,
  paused = false,
}: { flow: Flow; onFlow?: (next: Flow) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  /** How far the water has gone, in lengths of the pipe drawn, and for the preview how long it runs, s. */
  const [way, setWay] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const turn = PREVIEW_SPEEDS[Math.floor(elapsed / PREVIEW_S) % PREVIEW_SPEEDS.length];
  const flow = preview ? { ...set, speed_m_s: turn } : set;
  const shown = outcome(flow);

  useFrameLoop(running, (dt) => {
    setWay((before) => before + dt * pace(flow.speed_m_s));
    if (preview) setElapsed((before) => before + dt);
  });

  // A check case's "Set it up": its pipe and its water.
  useCheckSetting("inkthread", (setting) => {
    if (preview || !onFlow) return false;
    onFlow(flowFrom(flow, setting));
    return true;
  });

  const scene = <PipeView flow={flow} shown={shown} way={way} />;
  if (preview || !onFlow) return scene;

  const p = (key: string) => t(`experiments.inkthread.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={way > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("inflow")}
            labelPlacement="above"
            size="sm"
            value={flow.inflow}
            onChange={(inflow: Inflow) => onFlow({ ...flow, inflow })}
            options={INFLOWS.map((value) => ({ value, label: p(`inflows.${value}`) }))}
          />
          <div className="flex flex-wrap gap-2">
            {SPEEDS.map(([key, speed]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => onFlow({ ...flow, speed_m_s: speed })}>
                {p(`speeds.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LossChart flow={flow} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.inkthread.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <InkthreadControls flow={flow} shown={shown} onFlow={onFlow} />
        </div>
      </div>
    </WidgetCard>
  );
}
