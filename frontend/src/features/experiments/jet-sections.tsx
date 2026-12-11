/**
 * The text below the jet exhibit's play: `JetBuild`, `JetModel`, `JetTrick`, `JetComputed`.
 *
 * Apart from `jet-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `jet-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { stillIn } from "./jet-views";
import { BINS, figuresOf, landingM, reflectance, type Beam, type Jet } from "./simulate/jet";
import { Equation } from "@eifi1/ui-kit/math";

const HOLE = { min: 0.002, max: 0.01 } as const;
const CHART_POINTS = 91;
const LIGHT_HUE = 2;
const SHARE_HUE = 0;

/** A beam as traced, with the build and the tilt it was traced for. */
export interface Traced {
  jet: Jet;
  tilt: number;
  light: Beam;
}

export function JetBuild({ jet, traced, onChange }: { jet: Jet; traced: Traced; onChange: (next: Jet) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { light } = traced;
  const shown = figuresOf(traced.jet, light);
  const rows = useMemo(() => {
    const land = landingM(traced.jet);
    return stillIn(light).map((share, j) => ({ cm: (land * 100 * j) / BINS, share: share * 100 }));
  }, [light, traced]);
  return (
    <WidgetCard title={t("experiments.jet.change.title")} hint={t("experiments.jet.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.jet.change.hole")}
          unit="mm"
          value={jet.hole_m * 1000}
          min={HOLE.min * 1000}
          max={HOLE.max * 1000}
          step={0.1}
          digits={1}
          hint={t("experiments.jet.change.hole_hint")}
          onChange={(v) => onChange({ ...jet, hole_m: v / 1000 })}
        />
        <SliderField
          label={t("experiments.jet.change.drop")}
          unit="cm"
          value={jet.drop_m * 100}
          min={10}
          max={100}
          step={1}
          digits={0}
          hint={t("experiments.jet.change.drop_hint")}
          onChange={(v) => onChange({ ...jet, drop_m: v / 100 })}
        />
        <SliderField
          label={t("experiments.jet.change.index")}
          unit=""
          value={jet.index}
          min={1.2}
          max={1.6}
          step={0.001}
          digits={3}
          hint={t("experiments.jet.change.index_hint")}
          onChange={(v) => onChange({ ...jet, index: v })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "landing",
            label: t("experiments.jet.figures.landing"),
            value: shown.landing_m * 100,
            digits: 1,
            unit: "cm",
          },
          { key: "hits", label: t("experiments.jet.figures.hits"), value: shown.middle_hits, digits: 0 },
        ]}
      />
      <p className="text-sm text-secondary">{t("experiments.jet.chart.inside_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "share", label: t("experiments.jet.chart.inside"), color: hue(LIGHT_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.jet.chart.inside")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "cm",
          title: `${t("experiments.jet.chart.along")} (cm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </WidgetCard>
  );
}

export function JetModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.jet.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.jet.model.intro")}</p>
      <Equation
        tex={String.raw`v = \sqrt{2 g h}`}
        reads={t("experiments.jet.model.torricelli")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`y = -\frac{g\,x^2}{2 v^2} = -\frac{x^2}{4h}, \qquad R = \frac{v^2}{g} = 2h`}
        reads={t("experiments.jet.model.parabola")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "R", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`n \sin\theta = \sin\theta_t`}
        reads={t("experiments.jet.model.snell")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "1" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\theta_t`, meaning: s("theta_t"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\sin\theta_c = \frac{1}{n}`}
        reads={t("experiments.jet.model.critical")}
        symbols={[{ tex: String.raw`\theta_c`, meaning: s("theta_c"), unit: "°" }]}
      />
      <Equation
        tex={String.raw`R_F = \tfrac12\left[\left(\frac{n\cos\theta - \cos\theta_t}{n\cos\theta + \cos\theta_t}\right)^2 + \left(\frac{n\cos\theta_t - \cos\theta}{n\cos\theta_t + \cos\theta}\right)^2\right]`}
        reads={t("experiments.jet.model.fresnel")}
        symbols={[{ tex: "R_F", meaning: s("r_f"), unit: "1" }]}
      />
    </>
  );
}

/** The share a water surface reflects from inside, over the angle a ray meets it at: the jump to all of it. */
export function JetTrick({ jet }: { jet: Jet }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS }, (_, k) => {
        const deg = k;
        return { deg, share: 100 * reflectance(jet.index, Math.cos((deg * Math.PI) / 180)) };
      }),
    [jet.index],
  );
  return (
    <>
      <p>{t("experiments.jet.sweet.grazing")}</p>
      <p>{t("experiments.jet.sweet.bend")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.jet.chart.reflected_hint", { index: formatNumber(jet.index, 3, locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={[{ key: "share", label: t("experiments.jet.chart.reflected"), color: hue(SHARE_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.jet.chart.reflected")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "deg",
          title: `${t("experiments.jet.chart.incidence")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}

export function JetComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.jet.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
