import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LighthouseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lighthouse";
import { ExhibitFrame } from "./exhibit-frame";
import { LighthouseComputed, LighthouseModel, LighthouseTrick } from "./lighthouse-sections";
import { FaceView, LensView } from "./lighthouse-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, RANGES, type LensFigures, type Look } from "./simulate/lighthouse";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The buttons: what each changes of the page's start. */
const PICTURES: readonly { key: string; change: Partial<Look> }[] = [
  { key: "whole", change: { steps: 1 } },
  { key: "eleven", change: {} },
  { key: "clear", change: { steps: 1, murk_percent: 0 } },
];
const SLIDERS: readonly { key: keyof Look; unit: string; step: number; digits: number }[] = [
  { key: "steps", unit: "", step: 1, digits: 0 },
  { key: "angle_deg", unit: "°", step: 0.1, digits: 1 },
  { key: "focal_mm", unit: "mm", step: 10, digits: 0 },
  { key: "edge_mm", unit: "mm", step: 0.5, digits: 1 },
  { key: "murk_percent", unit: "%", step: 1, digits: 0 },
  { key: "flame_mm", unit: "mm", step: 1, digits: 0 },
];
/** The preview: the steps it goes through, and how long each stands, s; it begins at the page's eleven. */
const PREVIEW_STEPS = [11, 11, 11, 1, 2, 3, 5, 8] as const;
const PREVIEW_STEP_S = 1.1;

/** A value inside its slider; steps are whole. */
function within(key: keyof Look, value: number): number {
  const [low, high] = RANGES[key];
  const held = Math.min(high, Math.max(low, value));
  return key === "steps" ? Math.round(held) : held;
}

/** What a check case asks for, over the page's. */
function lookFrom(current: Look, setting: CheckSetting): Look {
  const next = { ...current };
  for (const key of Object.keys(RANGES) as (keyof Look)[])
    next[key] = within(key, settingNumber(setting, key, current[key]));
  return next;
}

/** Digits by size: 405, 3.6, 0.12. */
const digitsOf = (value: number) => (value >= 9.95 ? 0 : value >= 0.995 ? 1 : 2);

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.lighthouse.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The lens in steps (`experiments.lighthouse`): a lighthouse's lens cut into rings, its weight and its beam, from the browser port
 * (`simulate/lighthouse.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LighthousePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lighthouse as LighthouseRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lighthouse"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lighthouse.at.tower")}</p>
          <p>{t("experiments.lighthouse.at.you")}</p>
        </>
      }
      whatHappens={<LighthouseModel />}
      computed={<LighthouseComputed />}
      sweetSpot={<LighthouseTrick look={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LighthousePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lens cut into more and more steps, for the overview. */
export function LighthousePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lighthouse as LighthouseRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Look } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (PREVIEW_STEPS.length * PREVIEW_STEP_S)));
  const steps = PREVIEW_STEPS[Math.min(PREVIEW_STEPS.length - 1, Math.floor(clock / PREVIEW_STEP_S))];
  const look = useMemo(() => ({ ...start, steps }), [start, steps]);
  return <LensView look={look} />;
}

/** What the steps make of the glass and of the beam. */
function Verdict({ look, shown }: { look: Look; shown: LensFigures }) {
  const { p, n } = useWords();
  const sized = (value: number) => n(value, digitsOf(value));
  const values = {
    steps: n(look.steps, 0),
    kg: sized(shown.kg),
    whole: sized(shown.whole_kg),
    cm: n(shown.whole_mm / 10, 1),
    gain: sized(shown.gain),
    was: sized(shown.whole_gain),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(look.steps === 1 ? "status.whole" : "status.cut", values)}
    </p>
  );
}

function Tiles({ shown }: { shown: LensFigures }) {
  const { p, n } = useWords();
  const tile = (key: string, value: number, digits: number, unit: string, note?: Record<string, string>) => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits,
    unit,
    note: p(`tiles.${key}_note`, note),
  });
  return (
    <Figures
      tiles={[
        tile("weight", shown.kg, digitsOf(shown.kg), "kg", { saved: n(shown.saved_percent, 0) }),
        tile("thickest", shown.thickest_mm / 10, 1, "cm", { whole: n(shown.whole_mm / 10, 1) }),
        tile("gain", shown.gain, digitsOf(shown.gain), "×", {
          whole: n(shown.whole_gain, digitsOf(shown.whole_gain)),
        }),
        tile("lost", shown.lost_percent, 0, "%"),
        tile("slope", shown.slope_deg, 1, "°"),
        tile("beam", shown.beam_deg, 1, "°"),
        tile("caught", shown.caught_percent, 1, "%"),
      ]}
    />
  );
}

function LighthousePlay({ start }: { start: Look }) {
  const { p } = useWords();
  const [look, setLook] = useState<Look>(start);
  const shown = useMemo(() => figures(look), [look]);

  useCheckSetting("lighthouse", (setting) => {
    setLook(lookFrom(look, setting));
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PICTURES.map(({ key, change }) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => setLook({ ...start, ...change })}>
              {p(`pictures.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <LensView look={look} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <FaceView look={look} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("face_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Verdict look={look} shown={shown} />
          {SLIDERS.map(({ key, unit, step, digits }) => (
            <SliderField
              key={key}
              label={p(`sliders.${key}`)}
              hint={p(`sliders.${key}_hint`)}
              unit={unit}
              value={look[key]}
              min={RANGES[key][0]}
              max={RANGES[key][1]}
              step={step}
              digits={digits}
              onChange={(v) => setLook({ ...look, [key]: within(key, v) })}
            />
          ))}
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
