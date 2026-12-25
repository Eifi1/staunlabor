import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OximeterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oximeter";
import { ExhibitFrame } from "./exhibit-frame";
import { OximeterComputed, OximeterModel, OximeterTrick } from "./oximeter-sections";
import { BEATS, ClipView, ReadingChart, TraceChart, type Reads } from "./oximeter-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LAYER_MM,
  RED_THROUGH,
  SATURATION,
  VEINS,
  type Finger,
  type OximeterFigures,
} from "./simulate/oximeter";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Beats a second on the screen, a calm heart's 60 a minute. */
const BEATS_PER_S = 1;
/** Where the beat stands for a reader whose motion is off, and in the preview's first frame: at its height. */
const STILL = 0.2;
/** What the buttons set. */
const DIM = 0.0001;
const WEAK_MM = 0.02;
const MOVED = 0.4;
/** Below this the straight line strays by more than a point from the model's blood. */
const STRAIGHT_TO = 0.84;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Red light through the finger (`experiments.oximeter`): a clip shines two colours through a
 * fingertip and reads the blood's oxygen from how far each dims at a beat, from the browser port
 * (`simulate/oximeter.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults. Nothing here is measured on the visitor.
 */
export function OximeterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.oximeter as OximeterRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="oximeter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oximeter.at.clip")}</p>
          <p>{t("experiments.oximeter.at.problem")}</p>
          <p>{t("experiments.oximeter.at.you")}</p>
        </>
      }
      whatHappens={<OximeterModel />}
      computed={<OximeterComputed />}
      sweetSpot={<OximeterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OximeterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The start's finger, beat after beat, for the overview. */
export function OximeterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oximeter as OximeterRequest | undefined;
  return start ? <OximeterPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what the clip shows, what is in the arteries, and why they differ. */
function useStatus(finger: Finger, shown: OximeterFigures, reads: Reads): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const law = reads === "law";
  const values = {
    read: formatNumber(100 * (law ? shown.law : shown.calibrated), 1, locale),
    arteries: formatNumber(100 * finger.saturation, 1, locale),
  };
  const s = (key: string) => t(`experiments.oximeter.play.status.${key}`, values);
  if (finger.veins > 0) return s("veins");
  if (law) return s("law");
  if (finger.saturation < STRAIGHT_TO) return s("low");
  if (finger.red_through < RED_THROUGH[0] * 10) return s("dim");
  return s("fits");
}

/** The blood's oxygen, the beat's strength, the red light that gets through, and the veins' share. */
function OximeterSliders({ finger, onChange }: { finger: Finger; onChange: (next: Finger) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oximeter.play.${key}`);
  return (
    <>
      <SliderField
        label={p("saturation")}
        unit="%"
        value={100 * finger.saturation}
        min={100 * SATURATION[0]}
        max={100 * SATURATION[1]}
        step={0.5}
        digits={1}
        marks={[85.5, 98]}
        hint={p("saturation_hint")}
        onChange={(v) => onChange({ ...finger, saturation: clamp(v / 100, SATURATION) })}
      />
      <SliderField
        label={p("red_through")}
        unit="%"
        value={100 * finger.red_through}
        min={100 * RED_THROUGH[0]}
        max={100 * RED_THROUGH[1]}
        step={0.01}
        digits={2}
        log
        marks={[2]}
        hint={p("red_through_hint")}
        onChange={(v) => onChange({ ...finger, red_through: clamp(v / 100, RED_THROUGH) })}
      />
      <SliderField
        label={p("layer")}
        unit="mm"
        value={finger.layer_mm}
        min={LAYER_MM[0]}
        max={LAYER_MM[1]}
        step={0.01}
        digits={2}
        marks={[0.1]}
        hint={p("layer_hint")}
        onChange={(v) => onChange({ ...finger, layer_mm: clamp(v, LAYER_MM) })}
      />
      <SliderField
        label={p("veins")}
        unit="%"
        value={100 * finger.veins}
        min={100 * VEINS[0]}
        max={100 * VEINS[1]}
        step={1}
        digits={0}
        marks={[40]}
        hint={p("veins_hint")}
        onChange={(v) => onChange({ ...finger, veins: clamp(v / 100, VEINS) })}
      />
    </>
  );
}

function OximeterTiles({ shown }: { shown: OximeterFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oximeter.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "red", label: p("red_tile"), value: 100 * shown.red_swing, digits: 2, unit: "%" },
        { key: "infrared", label: p("infrared_tile"), value: 100 * shown.infrared_swing, digits: 2, unit: "%" },
        { key: "ratio", label: p("ratio_tile"), value: shown.ratio, digits: 2 },
        { key: "calibrated", label: p("calibrated_tile"), value: 100 * shown.calibrated, digits: 1, unit: "%" },
        { key: "law", label: p("law_tile"), value: 100 * shown.law, digits: 1, unit: "%" },
      ]}
    />
  );
}

/** How the clip reckons, and the settings worth trying. */
function OximeterChoices({
  start,
  finger,
  reads,
  onChange,
  onReads,
}: {
  start: Finger;
  finger: Finger;
  reads: Reads;
  onChange: (next: Finger) => void;
  onReads: (next: Reads) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oximeter.play.${key}`);
  const choices = [
    { key: "dim", next: { ...finger, red_through: DIM } },
    { key: "weak", next: { ...finger, layer_mm: WEAK_MM } },
    { key: "moved", next: { ...finger, veins: MOVED } },
    { key: "back", next: { ...start } },
  ];
  return (
    <div className={`${SIDE.top} flex flex-wrap items-end gap-2`}>
      <ToggleGroup
        label={p("reads")}
        labelPlacement="above"
        size="sm"
        value={reads}
        onChange={(v: string) => onReads(v === "law" ? "law" : "calibration")}
        options={[
          { value: "calibration", label: p("reads_calibration") },
          { value: "law", label: p("reads_law") },
        ]}
      />
      {choices.map(({ key, next }) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange(next)}>
          {p(key)}
        </Button>
      ))}
    </div>
  );
}

function OximeterPlay({ start, preview = false, paused = false }: { start: OximeterRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [finger, setFinger] = useState<Finger>(start);
  const [reads, setReads] = useState<Reads>("calibration");
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? STILL : 0));
  const shown = figures(finger);
  const status = useStatus(finger, shown, reads);

  useFrameLoop(running, (dt) => setClock((was) => (was + dt * BEATS_PER_S) % BEATS));

  // A check case's "Set it up": its finger, and how the clip reckons.
  useCheckSetting("oximeter", (setting) => {
    if (preview) return false;
    setFinger({
      saturation: settingNumber(setting, "saturation", finger.saturation),
      layer_mm: settingNumber(setting, "layer_mm", finger.layer_mm),
      red_through: settingNumber(setting, "red_through", finger.red_through),
      veins: settingNumber(setting, "veins", finger.veins),
    });
    setReads(setting.reads === "law" ? "law" : "calibration");
    return true;
  });

  const scene = <ClipView finger={finger} shown={shown} reads={reads} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.oximeter.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <OximeterChoices start={start} finger={finger} reads={reads} onChange={setFinger} onReads={setReads} />
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TraceChart finger={finger} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oximeter.trace.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ReadingChart finger={finger} shown={shown} reads={reads} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oximeter.reading.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OximeterSliders finger={finger} onChange={setFinger} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <OximeterTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
