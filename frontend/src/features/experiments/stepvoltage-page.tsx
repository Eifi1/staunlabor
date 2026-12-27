import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { StepvoltageRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stepvoltage";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  COW_M,
  CURRENT_KA,
  DISTANCE_M,
  figures,
  SPAN_M,
  STRIDE_M,
  TOGETHER_M,
  type Stance,
  type StepFigures,
} from "./simulate/stepvoltage";
import { SIDE } from "./stage";
import { StepvoltageComputed, StepvoltageModel, StepvoltageTrick } from "./stepvoltage-sections";
import { GroundView, StepChart } from "./stepvoltage-views";
import { HOOVES_M, volts, voltsText } from "./stepvoltage-volts";
import { useExperimentsDefaults } from "./use-experiments";

/** Who stands there: how far apart the feet are, m. */
const WHOS = { together: TOGETHER_M, stride: STRIDE_M, cow: COW_M };
type Who = keyof typeof WHOS;
const WHO_NAMES = Object.keys(WHOS) as Who[];

/** The grounds to choose from, ohm metres: the mean values of German Wikipedia's "Erdungswiderstand". */
const SOILS = { bog: 30, humus: 100, gravel: 1000, rock: 2000 };
type Soil = keyof typeof SOILS;
const SOIL_NAMES = Object.keys(SOILS) as Soil[];

/** The preview: from a step towards the strike onto the circle round it and back, in seconds. */
const PREVIEW_TURN_S = 10;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The lightning in the ground (`experiments.stepvoltage`): the voltage between two feet near a strike, from the browser port
 * (`simulate/stepvoltage.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StepvoltagePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stepvoltage as StepvoltageRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="stepvoltage"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stepvoltage.at.meadow")}</p>
          <p>{t("experiments.stepvoltage.at.page")}</p>
        </>
      }
      whatHappens={<StepvoltageModel />}
      computed={<StepvoltageComputed />}
      sweetSpot={<StepvoltageTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StepvoltagePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A stride turning slowly from the way to the strike onto the circle round it and back, for the overview. */
export function StepvoltagePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stepvoltage as StepvoltageRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Stance } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const angle = 45 * (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_TURN_S));
  return <GroundView stance={{ ...start, angle_deg: clamp(angle, ANGLE_DEG) }} />;
}

/** The stance a check case asks for, over the reader's. */
function stanceFrom(was: Stance, setting: CheckSetting): Stance {
  const n = (key: keyof Stance) => settingNumber(setting, key, was[key]);
  return {
    current_ka: n("current_ka"),
    resistivity_ohm_m: n("resistivity_ohm_m"),
    distance_m: n("distance_m"),
    span_m: n("span_m"),
    angle_deg: n("angle_deg"),
  };
}

type Change = (change: Partial<Stance>) => void;

/** Who stands there, and on what ground. */
function StanceToggles({ stance, onChange }: { stance: Stance; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stepvoltage.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("who")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={WHO_NAMES.find((name) => WHOS[name] === stance.span_m) ?? ""}
        onChange={(v: string) => {
          const next = WHO_NAMES.find((name) => name === v);
          if (next) onChange({ span_m: WHOS[next] });
        }}
        options={WHO_NAMES.map((name) => ({ value: name as string, label: p(`whos.${name}`) }))}
      />
      <ToggleGroup
        label={p("soil")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={SOIL_NAMES.find((name) => SOILS[name] === stance.resistivity_ohm_m) ?? ""}
        onChange={(v: string) => {
          const next = SOIL_NAMES.find((name) => name === v);
          if (next) onChange({ resistivity_ohm_m: SOILS[next] });
        }}
        options={SOIL_NAMES.map((name) => ({ value: name as string, label: p(`soils.${name}`) }))}
      />
    </>
  );
}

/** How far away, how far apart the feet, turned how, and how strong the stroke. */
function StanceSliders({ stance, onChange }: { stance: Stance; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stepvoltage.play.${key}`);
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="m"
        value={stance.distance_m}
        min={DISTANCE_M[0]}
        max={DISTANCE_M[1]}
        step={1}
        digits={0}
        marks={[20]}
        onChange={(v) => onChange({ distance_m: clamp(v, DISTANCE_M) })}
      />
      <SliderField
        label={p("span")}
        unit="m"
        value={stance.span_m}
        min={SPAN_M[0]}
        max={SPAN_M[1]}
        step={0.1}
        digits={1}
        marks={[TOGETHER_M, STRIDE_M, COW_M]}
        hint={p("span_hint")}
        // To the centimetre: a slider's 0.6000000000000001 would not be the button's stride.
        onChange={(v) => onChange({ span_m: clamp(Math.round(v * 100) / 100, SPAN_M) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={stance.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={5}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("current")}
        unit="kA"
        value={stance.current_ka}
        min={CURRENT_KA[0]}
        max={CURRENT_KA[1]}
        step={5}
        digits={0}
        marks={[30]}
        hint={p("current_hint")}
        onChange={(v) => onChange({ current_ka: clamp(v, CURRENT_KA) })}
      />
    </>
  );
}

/** Which sentence says what stands between the feet. */
function statusOf(stance: Stance): string {
  if (stance.angle_deg === ANGLE_DEG[1]) return "circle";
  if (stance.span_m === TOGETHER_M) return "together";
  return stance.span_m > HOOVES_M ? "cow" : "person";
}

function StepvoltageTiles({ shown }: { shown: StepFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stepvoltage.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "step", label: p("step_tile"), ...volts(shown.step_v) },
        { key: "together", label: p("together_tile"), ...volts(shown.together_v) },
        { key: "near", label: p("near_tile"), ...volts(shown.near_v) },
        { key: "far", label: p("far_tile"), ...volts(shown.far_v) },
      ]}
    />
  );
}

function StepvoltagePlay({ start }: { start: Stance }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [stance, setStance] = useState<Stance>(start);
  const change: Change = (next) => setStance((was) => ({ ...was, ...next }));
  const shown = figures(stance);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.stepvoltage.play.${key}`, o);

  // A check case's "Set it up": the stroke, the ground and the feet it was worked out for.
  useCheckSetting("stepvoltage", (setting) => {
    setStance(stanceFrom(stance, setting));
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <StanceToggles stance={stance} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <GroundView stance={stance} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <StepChart stance={stance} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stepvoltage.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusOf(stance)}`, {
              step: voltsText(shown.step_v, locale),
              together: voltsText(shown.together_v, locale),
            })}
          </p>
          <StanceSliders stance={stance} onChange={change} />
          <StepvoltageTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
