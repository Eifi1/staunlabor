import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SilverRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/silver";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SilverComputed, SilverModel, SilverTrick } from "./silver-sections";
import { LayerView, SceneLegend, SceneView } from "./silver-views";
import { figures, type SilverFigures, type Spoon, type Way } from "./simulate/silver";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the black layer in nm, the tarnished surface in cm², the time until the layer is gone in minutes. */
const LAYER = { lowest: 10, highest: 400 } as const;
const AREA = { lowest: 10, highest: 1000 } as const;
const MINUTES = { lowest: 1, highest: 30 } as const;
/** The whole cleaning passes in ten seconds; the preview starts a tenth on. */
const RUN_S = 10;
const PREVIEW_START = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const spoonOf = ({ way, layer_nm, area_cm2, minutes }: SilverRequest): Spoon => ({ way, layer_nm, area_cm2, minutes });

/** The spoon a check case asks for, over the reader's. */
function spoonFrom(current: Spoon, setting: CheckSetting): Spoon {
  return {
    way: "foil",
    layer_nm: settingNumber(setting, "layer_nm", current.layer_nm),
    area_cm2: settingNumber(setting, "area_cm2", current.area_cm2),
    minutes: settingNumber(setting, "minutes", current.minutes),
  };
}

/**
 * The sulphur leaves, the silver stays (`experiments.silver`): a black spoon in salt water on kitchen foil, hung above it, or
 * under a polishing cloth, from the browser port (`simulate/silver.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function SilverPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.silver as SilverRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="silver"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.silver.at.black")}</p>
          <p>{t("experiments.silver.at.bath")}</p>
          <p>{t("experiments.silver.at.play")}</p>
        </>
      }
      whatHappens={<SilverModel />}
      computed={<SilverComputed />}
      sweetSpot={<SilverTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SilverPlay start={spoonOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The spoon turning from black to silver, again and again, for the overview. */
export function SilverPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.silver as SilverRequest | undefined;
  return start ? <SilverPlay start={spoonOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how much of the layer is left and where its silver is. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  way: Way,
  shown: SilverFigures,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const key = shown.part >= 1 ? `${way}_done` : way;
  const values: Record<string, string> = {
    left: n(shown.left_nm, 0),
    look: t(`experiments.silver.looks.${shown.look}`),
    silver: n(shown.silver_mg, 2),
    lost: n(shown.lost_mg, 2),
  };
  return t(`experiments.silver.play.status.${key}`, values);
}

/** The three sliders, what has happened in words, and the figures, beside the views. */
function SilverControls({
  spoon,
  onSpoon,
  shown,
}: {
  spoon: Spoon;
  onSpoon: (s: Spoon) => void;
  shown: SilverFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.silver.play.${key}`);
  return (
    <>
      <SliderField
        label={p("layer")}
        unit="nm"
        value={spoon.layer_nm}
        min={LAYER.lowest}
        max={LAYER.highest}
        step={5}
        digits={0}
        marks={[10, 100]}
        hint={p("layer_hint")}
        onChange={(v) => onSpoon({ ...spoon, layer_nm: clamp(v, LAYER.lowest, LAYER.highest) })}
      />
      <SliderField
        label={p("area")}
        unit="cm²"
        value={spoon.area_cm2}
        min={AREA.lowest}
        max={AREA.highest}
        step={10}
        digits={0}
        marks={[100]}
        hint={p("area_hint")}
        onChange={(v) => onSpoon({ ...spoon, area_cm2: clamp(v, AREA.lowest, AREA.highest) })}
      />
      <SliderField
        label={p("minutes")}
        unit="min"
        value={spoon.minutes}
        min={MINUTES.lowest}
        max={MINUTES.highest}
        step={0.5}
        digits={1}
        marks={[5]}
        hint={p("minutes_hint")}
        onChange={(v) => onSpoon({ ...spoon, minutes: clamp(v, MINUTES.lowest, MINUTES.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, spoon.way, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "left", label: p("left_tile"), value: shown.left_nm, digits: 0, unit: "nm" },
          { key: "silver", label: p("silver_tile"), value: shown.silver_mg, digits: 2, unit: "mg" },
          { key: "lost", label: p("lost_tile"), value: shown.lost_mg, digits: 2, unit: "mg" },
          { key: "sulphur", label: p("sulphur_tile"), value: shown.sulphur_mg, digits: 2, unit: "mg" },
          { key: "aluminium", label: p("aluminium_tile"), value: shown.aluminium_mg, digits: 2, unit: "mg" },
          { key: "charge", label: p("charge_tile"), value: shown.charge_c, digits: 1, unit: "C" },
          { key: "current", label: p("current_tile"), value: shown.current_ma, digits: 1, unit: "mA" },
          { key: "volts", label: p("volts_tile"), value: shown.volts, digits: 2, unit: "V" },
        ]}
      />
    </>
  );
}

function SilverPlay({ start, preview = false, paused = false }: { start: Spoon } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [spoon, setSpoon] = useState(start);
  /** How much of the time has passed, 0 to 1: it keeps its place when the minutes change. */
  const [passed, setPassed] = useState(preview ? PREVIEW_START : 0);
  const minute = passed * spoon.minutes;
  const shown = figures(spoon, minute);
  const over = passed >= 1;

  useFrameLoop(running, (dt) => {
    const next = passed + dt / RUN_S;
    // The preview begins with a black spoon again; the page stops at the end.
    setPassed(next < 1 ? next : preview ? 0 : 1);
    if (!preview && next >= 1) setRunning(false);
  });

  // A check case's "Set it up": its spoon on the foil, the layer gone.
  useCheckSetting("silver", (setting) => {
    if (preview) return false;
    setSpoon(spoonFrom(spoon, setting));
    setPassed(1);
    setRunning(false);
    return true;
  });

  const scene = <SceneView spoon={spoon} shown={shown} minute={minute} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.silver.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // The time is over: a black spoon again.
              if (on && over) setPassed(0);
              setRunning(on);
            }}
            started={passed > 0}
          />
          <RestartButton onClick={() => setPassed(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={over}
            onClick={() => {
              setPassed(1);
              setRunning(false);
            }}
          >
            {p("end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={spoon.way}
            onChange={(way: Way) => {
              setSpoon({ ...spoon, way });
              setPassed(0);
            }}
            options={[
              { value: "foil", label: p("way_foil") },
              { value: "apart", label: p("way_apart") },
              { value: "polish", label: p("way_polish") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <SceneLegend way={spoon.way} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LayerView spoon={spoon} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.silver.layer.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SilverControls spoon={spoon} onSpoon={setSpoon} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
