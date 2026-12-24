import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PupilRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pupil";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { PupilComputed, PupilModel, PupilTrick } from "./pupil-sections";
import { CurveView, EyesView } from "./pupil-views";
import { useRunning } from "./play";
import { BRIGHTEST, DARKEST, figures, type Observer, type PupilFigures } from "./simulate/pupil";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the luminance, cd/m², and the observer (age, field, eyes). */
interface Setup {
  luminance: number;
  observer: Observer;
}

/** The sliders' ranges: the field's diameter in degrees, the age in years (the formula's). */
const FIELD = { lowest: 1, highest: 60 } as const;
const AGE = { lowest: 20, highest: 83 } as const;
/** The preview's sweep: the light from the darkest to the brightest and back in 10 s, its decades a cosine. */
const SWEEP = {
  period_s: 10,
  middle: (Math.log10(DARKEST) + Math.log10(BRIGHTEST)) / 2,
  reach: (Math.log10(BRIGHTEST) - Math.log10(DARKEST)) / 2,
} as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A luminance off the log slider, to two significant digits, so the box shows 0.0032 or 3200. */
const tidy = (v: number) => clamp(Number(v.toPrecision(2)), DARKEST, BRIGHTEST);

function startOf(start: PupilRequest): Setup {
  return {
    luminance: start.luminance_cd_m2,
    observer: { age_years: start.age_years, field_deg: start.field_deg, eyes: start.eyes },
  };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const eyes = settingNumber(setting, "eyes", current.observer.eyes) === 1 ? 1 : 2;
  return {
    luminance: settingNumber(setting, "luminance_cd_m2", current.luminance),
    observer: {
      age_years: settingNumber(setting, "age_years", current.observer.age_years),
      field_deg: settingNumber(setting, "field_deg", current.observer.field_deg),
      eyes,
    },
  };
}

/** Decimals for a figure that spans decades: three significant digits. */
const digitsFor = (v: number) => Math.max(0, Math.min(5, 2 - Math.floor(Math.log10(Math.abs(v) || 1))));

/**
 * The pupil and the light (`experiments.pupil`): both eyes from the front,
 * their pupils as wide as Watson & Yellott's formula says for the light, the
 * age, the bright field and the eyes it falls in, from the browser port
 * (`simulate/pupil.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function PupilPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pupil as PupilRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="pupil"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pupil.at.mirror")}</p>
          <p>{t("experiments.pupil.at.range")}</p>
          <p>{t("experiments.pupil.at.play")}</p>
        </>
      }
      whatHappens={<PupilModel />}
      computed={<PupilComputed />}
      sweetSpot={<PupilTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PupilPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Both eyes as the light sweeps from night to noon and back, for the overview. */
export function PupilPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pupil as PupilRequest | undefined;
  return start ? <PupilPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how wide both pupils are, and how the light's decades above the night divide. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  f: PupilFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const values = {
    d: n(f.diameter_mm, 2),
    light: n(f.light_decades, 1),
    pupil: n(f.pupil_decades, 2),
    retina: n(f.retina_decades, 2),
  };
  return t(`experiments.pupil.play.status.${setup.observer.eyes === 1 ? "one" : "both"}`, values);
}

/** The sliders, what is seen and the figures, in the column beside the views. */
function PupilControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: PupilFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.pupil.play.${key}`);
  const { observer } = setup;
  const set = (next: Partial<Observer>) => onSetup({ ...setup, observer: { ...observer, ...next } });
  return (
    <>
      <SliderField
        label={p("luminance")}
        unit="cd/m²"
        value={setup.luminance}
        min={DARKEST}
        max={BRIGHTEST}
        step={0.0001}
        digits={4}
        log
        marks={[1]}
        readoutClassName="w-40"
        hint={p("luminance_hint")}
        onChange={(v) => onSetup({ ...setup, luminance: tidy(v) })}
      />
      <SliderField
        label={p("field")}
        unit="°"
        value={observer.field_deg}
        min={FIELD.lowest}
        max={FIELD.highest}
        step={1}
        digits={0}
        marks={[10, 60]}
        hint={p("field_hint")}
        onChange={(v) => set({ field_deg: clamp(v, FIELD.lowest, FIELD.highest) })}
      />
      <SliderField
        label={p("age")}
        unit={p("years")}
        value={observer.age_years}
        min={AGE.lowest}
        max={AGE.highest}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("age_hint")}
        onChange={(v) => set({ age_years: clamp(v, AGE.lowest, AGE.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "diameter", label: p("diameter"), value: shown.diameter_mm, digits: 2, unit: "mm" },
          { key: "area", label: p("area"), value: shown.area_mm2, digits: 1, unit: "mm²" },
          {
            key: "retina",
            label: p("retina"),
            value: shown.trolands,
            digits: digitsFor(shown.trolands),
            unit: "Td",
          },
          { key: "held", label: p("held"), value: shown.held_back, digits: 2, unit: "×" },
          { key: "span", label: p("span"), value: shown.span, digits: 1, unit: "×" },
          { key: "limit", label: p("limit"), value: shown.limit_span, digits: 1, unit: "×" },
        ]}
      />
    </>
  );
}

function PupilPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  // Only the preview moves on its own: the light swept, its decades a cosine from the darkest.
  useFrameLoop(preview && running, (dt) => setClock((c) => c + dt));
  const swept = preview
    ? clamp(10 ** (SWEEP.middle - SWEEP.reach * Math.cos((2 * Math.PI * clock) / SWEEP.period_s)), DARKEST, BRIGHTEST)
    : setup.luminance;
  const shown = figures(setup.observer, swept);

  // A check case's "Set it up": the case's light, field, age and eyes.
  useCheckSetting("pupil", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const eyesView = <EyesView d={shown.diameter_mm} luminance={swept} eyes={setup.observer.eyes} />;
  if (preview || !onSetup) return eyesView;

  const p = (key: string) => t(`experiments.pupil.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, luminance: DARKEST })}>
            {p("night")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, luminance: BRIGHTEST })}>
            {p("noon")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("eyes")}
            labelPlacement="above"
            size="sm"
            value={setup.observer.eyes === 1 ? "one" : "both"}
            onChange={(v: "one" | "both") =>
              onSetup({ ...setup, observer: { ...setup.observer, eyes: v === "one" ? 1 : 2 } })
            }
            options={[
              { value: "both", label: p("eyes_both") },
              { value: "one", label: p("eyes_one") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {eyesView}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurveView observer={setup.observer} luminance={setup.luminance} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pupil.curve.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PupilControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
