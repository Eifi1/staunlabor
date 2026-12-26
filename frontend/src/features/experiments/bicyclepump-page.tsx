import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BicyclepumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BicyclepumpComputed, BicyclepumpModel, BicyclepumpTrick } from "./bicyclepump-sections";
import { ForceChart, PumpView, workText, type PistonAt } from "./bicyclepump-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bicyclepump";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BAR,
  BORE_MM,
  figures,
  STROKE_CM,
  TYRE_L,
  type BicyclepumpFigures,
  type Manner,
  type Rig,
} from "./simulate/bicyclepump";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a stroke takes on the page, s: down, a rest at the end, and up again. Chosen; the model knows only "at once" and "slow". */
const PACE: Readonly<Record<Manner, { down: number; rest: number; up: number }>> = {
  quick: { down: 1.2, rest: 0.4, up: 0.9 },
  slow: { down: 5, rest: 0.5, up: 1.5 },
};
/** Where a stroke stands, as a share of its time down: for a reader who asked for reduced motion, and as the preview begins. */
const STILL = 0.8;
const PREVIEW_FROM = 0.5;

const clamp = ([low, high]: readonly [number, number], v: number) => Math.min(high, Math.max(low, v));

/** The piston so many seconds after a stroke began: gently off, gently to its end, and back. */
function pistonAt(manner: Manner, seconds: number): PistonAt {
  const { down, rest, up } = PACE[manner];
  const eased = (share: number) => (1 - Math.cos(Math.PI * Math.min(1, share))) / 2;
  return seconds <= down + rest
    ? { way: eased(seconds / down), down: true }
    : { way: 1 - eased((seconds - down - rest) / up), down: false };
}

const roundOf = (manner: Manner) => PACE[manner].down + PACE[manner].rest + PACE[manner].up;

/** The pump a check case asks for, over the reader's. */
function rigFrom(current: Rig, setting: CheckSetting): Rig {
  const n = (key: "bar" | "tyre_l" | "bore_mm" | "stroke_cm") => settingNumber(setting, key, current[key]);
  const manner = setting.manner === "slow" || setting.manner === "quick" ? setting.manner : current.manner;
  return { bar: n("bar"), tyre_l: n("tyre_l"), bore_mm: n("bore_mm"), stroke_cm: n("stroke_cm"), manner };
}

/**
 * The bicycle pump gets warm (`experiments.bicyclepump`): one stroke into a tyre, over and over, too quick to lose heat or slow enough to
 * lose all of it, from the browser port (`simulate/bicyclepump.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function BicyclepumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bicyclepump as BicyclepumpRequest | undefined;
  const [chosen, setChosen] = useState<Rig | null>(null);
  const rig = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="bicyclepump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bicyclepump.at.pump")}</p>
          <p>{t("experiments.bicyclepump.at.play")}</p>
        </>
      }
      whatHappens={<BicyclepumpModel />}
      computed={<BicyclepumpComputed />}
      sweetSpot={<BicyclepumpTrick rig={rig} />}
    >
      {defaults.isPending || !rig ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BicyclepumpPlay rig={rig} onRig={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The pump at work, over and over, for the overview. */
export function BicyclepumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bicyclepump as BicyclepumpRequest | undefined;
  return start ? <BicyclepumpLoop start={start} paused={paused} /> : <PreviewPending />;
}

function BicyclepumpLoop({ start, paused = false }: { start: Rig } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW_FROM * PACE[start.manner].down);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % roundOf(start.manner)));
  return <PumpView rig={start} at={pistonAt(start.manner, clock)} />;
}

function BicyclepumpSliders({ rig, onChange }: { rig: Rig; onChange: (next: Partial<Rig>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bicyclepump.play.${key}`);
  return (
    <>
      <SliderField
        label={p("bar")}
        unit="bar"
        value={rig.bar}
        min={BAR[0]}
        max={BAR[1]}
        step={0.1}
        digits={1}
        hint={p("bar_hint")}
        onChange={(v) => onChange({ bar: clamp(BAR, v) })}
      />
      <SliderField
        label={p("tyre")}
        unit="L"
        value={rig.tyre_l}
        min={TYRE_L[0]}
        max={TYRE_L[1]}
        step={0.1}
        digits={1}
        hint={p("tyre_hint")}
        onChange={(v) => onChange({ tyre_l: clamp(TYRE_L, v) })}
      />
      <SliderField
        label={p("bore")}
        unit="mm"
        value={rig.bore_mm}
        min={BORE_MM[0]}
        max={BORE_MM[1]}
        step={1}
        digits={0}
        hint={p("bore_hint")}
        onChange={(v) => onChange({ bore_mm: clamp(BORE_MM, v) })}
      />
      <SliderField
        label={p("stroke")}
        unit="cm"
        value={rig.stroke_cm}
        min={STROKE_CM[0]}
        max={STROKE_CM[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ stroke_cm: clamp(STROKE_CM, v) })}
      />
    </>
  );
}

function tilesOf(p: (key: string) => string, shown: BicyclepumpFigures): Tile[] {
  return [
    { key: "hot", label: p("hot_tile"), value: shown.hot_c, digits: 0, unit: "°C" },
    { key: "force", label: p("force_tile"), value: shown.force_n, digits: 0, unit: "N" },
    { key: "air", label: p("air_tile"), value: shown.stroke_cm3, digits: 0, unit: "cm³" },
    // The last stroke counts whole; a whole number up to rounding stays one.
    { key: "strokes", label: p("strokes_tile"), value: Math.ceil(shown.strokes - 1e-6), digits: 0 },
    { key: "total", label: p("total_tile"), value: shown.total_j, digits: 0, unit: "J" },
    { key: "metal", label: p("metal_tile"), value: shown.metal_k, digits: 1, unit: "°C" },
  ];
}

/** What this stroke does, in words: how hot the air gets, and what it costs the hand beside the other kind of stroke. */
function useStatus(rig: Rig, shown: BicyclepumpFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const quick = rig.manner === "quick";
  return t(`experiments.bicyclepump.play.status.${rig.manner}`, {
    celsius: formatNumber(shown.hot_c, 0, locale),
    work: workText(quick ? shown.quick_j : shown.slow_j, locale),
    other: workText(quick ? shown.slow_j : shown.quick_j, locale),
  });
}

function BicyclepumpPlay({ rig, onRig }: { rig: Rig; onRig: (next: Rig) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bicyclepump.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState(() => (startsRunning() ? 0 : STILL * PACE[rig.manner].down));
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % roundOf(rig.manner)));
  const shown = figures(rig);
  const status = useStatus(rig, shown);
  const at = pistonAt(rig.manner, clock);

  /** The other kind of stroke begins at its start; standing still, late in the stroke, where the air is hottest. */
  const change = (manner: Manner) => {
    onRig({ ...rig, manner });
    setClock(running ? 0 : STILL * PACE[manner].down);
  };

  // A check case's "Set it up": its tyre and pump, late in the stroke, standing still.
  useCheckSetting("bicyclepump", (setting) => {
    const next = rigFrom(rig, setting);
    onRig(next);
    setClock(STILL * PACE[next.manner].down);
    setRunning(false);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("manner")}
            labelPlacement="above"
            size="sm"
            value={rig.manner}
            onChange={(v: Manner) => change(v)}
            options={[
              { value: "quick", label: p("quick") },
              { value: "slow", label: p("slow") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PumpView rig={rig} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ForceChart rig={rig} at={at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bicyclepump.chart.force_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <BicyclepumpSliders rig={rig} onChange={(next) => onRig({ ...rig, ...next })} />
          <Figures tiles={tilesOf(p, shown)} />
        </div>
      </div>
    </WidgetCard>
  );
}
