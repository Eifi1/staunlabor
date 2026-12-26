import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IgnitionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ignition";
import { ExhibitFrame } from "./exhibit-frame";
import { IgnitionComputed, IgnitionModel, IgnitionTrick } from "./ignition-sections";
import { CoilScene, FillingChart, VoltageChart, voltage } from "./ignition-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BREAK_US, CLOSED_MS, GAP_MM, TURNS, figures, type Setup } from "./simulate/ignition";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A frame counts for this much at most, s: a tab that slept does not catch up. */
const LONGEST_FRAME_S = 0.1;
/** One round of the drawing, s: fill, break off, look at what came of it. */
const ROUND_S = 6;
/** The round starts with the switch open and the voltage's swing over, so that a page at rest shows what came of it. */
const START_PHASE = 0.8;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/**
 * The ignition coil (`experiments.ignition`): a switch that lets the battery's current grow in a coil and breaks it off, the
 * voltage that comes of it at a spark gap, how long the break takes, the turns and the gap in the reader's hand; from the browser
 * port (`simulate/ignition.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function IgnitionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ignition as IgnitionRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="ignition"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ignition.at.coil")}</p>
          <p>{t("experiments.ignition.at.page")}</p>
          <p>{t("experiments.ignition.at.model")}</p>
        </>
      }
      whatHappens={<IgnitionModel />}
      computed={<IgnitionComputed />}
      sweetSpot={<IgnitionTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IgnitionPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The coil filling and breaking off, for the overview. */
export function IgnitionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ignition as IgnitionRequest | undefined;
  return start ? <IgnitionPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: when the spark jumps, or how far the voltage stays below what the gap needs. */
function useStatus(setup: Setup): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { peak_v, needed_v, spark_us } = figures(setup);
  // Two voltages that differ never read the same.
  const digits = voltage(peak_v, locale) === voltage(needed_v, locale) ? 3 : 1;
  const values: Record<string, string> = {
    peak: voltage(peak_v, locale, digits),
    needed: voltage(needed_v, locale, digits),
    us: formatNumber(spark_us ?? 0, 0, locale),
  };
  return t(`experiments.ignition.play.status.${spark_us === null ? "none" : "spark"}`, values);
}

function IgnitionSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ignition.play.${key}`);
  return (
    <>
      <SliderField
        label={p("break")}
        unit="µs"
        value={setup.break_us}
        min={BREAK_US[0]}
        max={BREAK_US[1]}
        step={1}
        digits={0}
        log
        hint={p("break_hint")}
        onChange={(v) => onChange({ break_us: clamp(Math.round(v), BREAK_US) })}
      />
      <SliderField
        label={p("closed")}
        unit="ms"
        value={setup.closed_ms}
        min={CLOSED_MS[0]}
        max={CLOSED_MS[1]}
        step={0.1}
        digits={1}
        hint={p("closed_hint")}
        onChange={(v) => onChange({ closed_ms: clamp(v, CLOSED_MS) })}
      />
      <SliderField
        label={p("turns")}
        unit=""
        value={setup.turns}
        min={TURNS[0]}
        max={TURNS[1]}
        step={1}
        digits={0}
        marks={[80]}
        hint={p("turns_hint")}
        onChange={(v) => onChange({ turns: clamp(Math.round(v), TURNS) })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={setup.gap_mm}
        min={GAP_MM[0]}
        max={GAP_MM[1]}
        step={0.5}
        digits={1}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_mm: clamp(v, GAP_MM) })}
      />
    </>
  );
}

function IgnitionTiles({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ignition.play.${key}`);
  const shown = figures(setup);
  const small = Math.round(shown.peak_v) < 1000;
  return (
    <Figures
      tiles={[
        { key: "amps", label: p("amps"), value: shown.amps, digits: 1, unit: "A" },
        { key: "energy", label: p("energy"), value: shown.energy_mj, digits: 0, unit: "mJ" },
        { key: "primary", label: p("primary"), value: shown.primary_v, digits: 0, unit: "V" },
        {
          key: "peak",
          label: p("peak"),
          value: small ? shown.peak_v : shown.peak_v / 1000,
          digits: small ? 0 : 1,
          unit: small ? "V" : "kV",
        },
        { key: "reach", label: p("reach"), value: shown.reach_mm, digits: 2, unit: "mm" },
        { key: "closing", label: p("closing"), value: shown.closing_v, digits: 0, unit: "V" },
      ]}
    />
  );
}

function IgnitionPlay({ start, preview = false, paused = false }: { start: IgnitionRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [phase, setPhase] = useState(START_PHASE);
  const status = useStatus(setup);

  useFrameLoop(running, (dt) => setPhase((at) => (at + Math.min(LONGEST_FRAME_S, dt) / ROUND_S) % 1));

  // A check case's "Set it up": its switch, its coil and its gap.
  useCheckSetting("ignition", (setting) => {
    if (preview) return false;
    setSetup({
      closed_ms: settingNumber(setting, "closed_ms", start.closed_ms),
      break_us: settingNumber(setting, "break_us", start.break_us),
      turns: settingNumber(setting, "turns", start.turns),
      gap_mm: settingNumber(setting, "gap_mm", start.gap_mm),
    });
    return true;
  });

  const scene = <CoilScene setup={setup} phase={phase} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.ignition.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("scene.caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <FillingChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("chart.filling_caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <VoltageChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("chart.voltage_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <IgnitionSliders setup={setup} onChange={(next) => setSetup({ ...setup, ...next })} />
          <IgnitionTiles setup={setup} />
        </div>
      </div>
    </WidgetCard>
  );
}
