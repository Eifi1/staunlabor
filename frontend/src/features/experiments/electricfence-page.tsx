import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { ElectricfenceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/electricfence";
import { ElectricfenceComputed, ElectricfenceModel, ElectricfenceTrick } from "./electricfence-sections";
import { ChargeChart, CurrentChart, FenceScene, LineKey } from "./electricfence-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BODY_OHM, ENERGY_J, VOLTAGE_KV, figures, type Fence, type FenceFigures } from "./simulate/electricfence";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A frame counts for this much at most, s: a tab that slept does not catch up. */
const LONGEST_FRAME_S = 0.1;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** The most the charge is of the line, in whole percent: what is under the line is never called 100. */
const percent = ({ nearest }: FenceFigures) =>
  nearest < 1 ? Math.min(99, Math.round(100 * nearest)) : Math.round(100 * nearest);

/**
 * The electric fence (`experiments.electricfence`): an energizer that ticks once a second, a hand on the wire or not, the
 * pulse's current over fractions of a millisecond and its charge against the line from which fibrillation sets in, the
 * mains beside it; from the browser port (`simulate/electricfence.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function ElectricfencePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electricfence as ElectricfenceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="electricfence"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.electricfence.at.fence")}</p>
          <p>{t("experiments.electricfence.at.page")}</p>
          <p>{t("experiments.electricfence.at.model")}</p>
        </>
      }
      whatHappens={<ElectricfenceModel />}
      computed={<ElectricfenceComputed />}
      sweetSpot={<ElectricfenceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FencePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The fence ticking, a hand on the wire, for the overview. */
export function ElectricfencePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electricfence as ElectricfenceRequest | undefined;
  return start ? <FencePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: nobody touches it, the pulse and how near the line it comes, or that it goes over. */
function useStatus(fence: Fence, touching: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(fence);
  const key = !touching ? "away" : shown.nearest < 1 ? "under" : "over";
  return t(`experiments.electricfence.play.status.${key}`, {
    kv: formatNumber(fence.voltage_kv, 1, locale),
    amps: formatNumber(shown.peak_a, 1, locale),
    ms: formatNumber(shown.duration_ms, 2, locale),
    charge: formatNumber(shown.charge_mc, 2, locale),
    share: formatNumber(percent(shown), 0, locale),
  });
}

function FenceSliders({ fence, onChange }: { fence: Fence; onChange: (next: Partial<Fence>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.electricfence.play.${key}`);
  return (
    <>
      <SliderField
        label={p("voltage")}
        unit="kV"
        value={fence.voltage_kv}
        min={VOLTAGE_KV[0]}
        max={VOLTAGE_KV[1]}
        step={0.5}
        digits={1}
        hint={p("voltage_hint")}
        onChange={(v) => onChange({ voltage_kv: clamp(v, VOLTAGE_KV) })}
      />
      <SliderField
        label={p("energy")}
        unit="J"
        value={fence.energy_j}
        min={ENERGY_J[0]}
        max={ENERGY_J[1]}
        step={0.1}
        digits={1}
        hint={p("energy_hint")}
        onChange={(v) => onChange({ energy_j: clamp(v, ENERGY_J) })}
      />
      <SliderField
        label={p("body")}
        unit="Ω"
        value={fence.body_ohm}
        min={BODY_OHM[0]}
        max={BODY_OHM[1]}
        step={50}
        digits={0}
        marks={[500]}
        hint={p("body_hint")}
        onChange={(v) => onChange({ body_ohm: clamp(v, BODY_OHM) })}
      />
    </>
  );
}

function FenceTiles({ fence }: { fence: Fence }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.electricfence.play.${key}`);
  const shown = figures(fence);
  return (
    <Figures
      tiles={[
        { key: "peak", label: p("peak"), value: shown.peak_a, digits: 1, unit: "A" },
        { key: "touched", label: p("touched"), value: shown.touched_kv, digits: 1, unit: "kV" },
        { key: "duration", label: p("duration"), value: shown.duration_ms, digits: 2, unit: "ms" },
        { key: "charge", label: p("charge"), value: shown.charge_mc, digits: 2, unit: "mC" },
        { key: "given", label: p("given"), value: shown.body_j, digits: 1, unit: "J" },
        { key: "nearest", label: p("nearest"), value: percent(shown), digits: 0, unit: "%" },
      ]}
    />
  );
}

/** Both charts, each with what its lines mean. */
function FenceCharts({ fence }: { fence: Fence }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.electricfence.${key}`);
  const fenced = { name: p("chart.fence"), colour: hue(0) };
  const mains = { name: p("chart.socket"), colour: hue(1), dashed: true };
  return (
    <>
      <figure className="space-y-1" data-no-dock>
        <CurrentChart fences={[fence]} label={p("view_current")} mains />
        <figcaption className="text-center text-caption text-muted">{p("chart.current_caption")}</figcaption>
      </figure>
      <figure className="space-y-1" data-no-dock>
        <ChargeChart fence={fence} />
        <figcaption className="space-y-1 text-center text-caption text-muted">
          <LineKey names={[fenced, mains, { name: p("chart.line"), colour: "currentColor" }]} />
          <span className="block">{p("chart.charge_caption")}</span>
        </figcaption>
      </figure>
    </>
  );
}

function FencePlay({ start, preview = false, paused = false }: { start: ElectricfenceRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [fence, setFence] = useState<Fence>(start);
  const [touching, setTouching] = useState(true);
  /** How much of the second since the last pulse has gone. */
  const [phase, setPhase] = useState(0);
  const status = useStatus(fence, touching);

  useFrameLoop(running, (dt) => setPhase((at) => (at + Math.min(LONGEST_FRAME_S, dt)) % 1));

  // A check case's "Set it up": its fence, a hand on the wire.
  useCheckSetting("electricfence", (setting) => {
    if (preview) return false;
    setFence({
      voltage_kv: settingNumber(setting, "voltage_kv", start.voltage_kv),
      energy_j: settingNumber(setting, "energy_j", start.energy_j),
      body_ohm: settingNumber(setting, "body_ohm", start.body_ohm),
    });
    setTouching(true);
    return true;
  });

  const scene = <FenceScene fence={fence} touching={touching} phase={phase} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.electricfence.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("hand")}
            labelPlacement="above"
            size="sm"
            value={touching ? "on" : "off"}
            onChange={(v: "on" | "off") => setTouching(v === "on")}
            options={[
              { value: "on", label: p("hand_on") },
              { value: "off", label: p("hand_off") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.electricfence.scene.caption")}
            </figcaption>
          </figure>
          <FenceCharts fence={fence} />
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FenceSliders fence={fence} onChange={(next) => setFence({ ...fence, ...next })} />
          <FenceTiles fence={fence} />
        </div>
      </div>
    </WidgetCard>
  );
}
