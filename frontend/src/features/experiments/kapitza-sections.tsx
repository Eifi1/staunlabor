/**
 * The text below the kapitza exhibit's play: `KapitzaBuild`, `KapitzaModel`, `KapitzaComputed`, `KapitzaTrick`.
 *
 * Apart from `kapitza-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `kapitza-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, StaticLegend, seriesLegendEntries, useDebounce } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import {
  effectivePotential,
  kapitzaFrequencyHz,
  leastFrequencyHz,
  MAX_SHARE,
  multipliers,
  ownFrequencyHz,
  slowRateTop,
  swingUpBandHz,
  type KapitzaPendulum,
} from "./simulate/kapitza";
import { TO_RAD } from "./simulate/python";
import { Equation } from "@eifi1/ui-kit/math";

const GRAVITY_HUE = 0;
const SHAKE_HUE = 4;
const SUM_HUE = 2;

export function KapitzaBuild({ k, onChange }: { k: KapitzaPendulum; onChange: (next: KapitzaPendulum) => void }) {
  const { t } = useTranslation();
  return (
    <WidgetCard title={t("experiments.kapitza.change.title")} hint={t("experiments.kapitza.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.kapitza.change.length")}
          unit="cm"
          value={k.length_m * 100}
          min={10}
          max={50}
          step={1}
          digits={0}
          onChange={(v) =>
            onChange({ ...k, length_m: v / 100, amplitude_m: Math.min(k.amplitude_m, MAX_SHARE * (v / 100)) })
          }
        />
        <SliderField
          label={t("experiments.kapitza.change.damping")}
          unit="1/s"
          value={k.damping_per_s}
          min={0}
          max={2}
          step={0.05}
          digits={2}
          onChange={(v) => onChange({ ...k, damping_per_s: v })}
        />
      </div>
    </WidgetCard>
  );
}

export function KapitzaModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.kapitza.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.kapitza.model.intro")}</p>
      <Equation
        tex={String.raw`\ddot\theta = -\frac{g + a\,\omega^2\cos\omega t}{l}\,\sin\theta - c\,\dot\theta`}
        reads={t("experiments.kapitza.model.motion")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`U = m\,g\,l\left(-\cos\theta + \frac{a^2\omega^2}{4\,g\,l}\,\sin^2\theta\right)`}
        reads={t("experiments.kapitza.model.potential")}
        symbols={[
          { tex: "U", meaning: s("u"), unit: "J" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`a^2\omega^2 > 2\,g\,l, \qquad \Omega^2 = \frac{a^2\omega^2}{2\,l^2} - \frac{g}{l}`}
        reads={t("experiments.kapitza.model.bound")}
        symbols={[{ tex: String.raw`\Omega`, meaning: s("big_omega"), unit: "1/s" }]}
      />
    </>
  );
}

export function KapitzaComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.kapitza.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{pmatrix}\varphi\\ \dot\varphi\end{pmatrix}_{t+T} = M \begin{pmatrix}\varphi\\ \dot\varphi\end{pmatrix}_{t}, \qquad \lvert \operatorname{tr} M \rvert < 1 + \det M, \qquad \det M = e^{-cT}`}
        reads={c("floquet")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: c("phi"), unit: "rad" },
          { tex: "T", meaning: c("t"), unit: "s" },
          { tex: "M", meaning: c("m") },
        ]}
      />
    </>
  );
}

/** Kapitza's potential over a whole turn, at this many points. */
const POTENTIAL_POINTS = 181;

export function KapitzaTrick({ k }: { k: KapitzaPendulum | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Asked again only once the sliders have held still: the least drive is
  // forty periods' worth of halvings.
  const settled = useDebounce(k, 300, { key: JSON.stringify(k) });
  const figures = useMemo(() => {
    if (!settled) return null;
    const least = leastFrequencyHz(settled);
    const kapitza = kapitzaFrequencyHz(settled);
    return {
      least,
      kapitza,
      gap: least !== null && kapitza !== null ? (least / kapitza - 1) * 100 : null,
      band: swingUpBandHz(settled),
      own: ownFrequencyHz(settled),
      rate: settled.frequency_hz > 0 ? slowRateTop(settled) : null,
      // The larger multiplier's size: above 1, the top does not hold.
      multiplier: settled.frequency_hz > 0 ? multipliers(settled, "top")[0] : null,
    };
  }, [settled]);
  if (!k || !figures) return <LoadingState className="py-6" label={t("common.loading")} />;
  // Per unit mass, J/kg, from the bottom: 0° hanging, 180° upright in the middle.
  const rows = Array.from({ length: POTENTIAL_POINTS }, (_, i) => {
    const deg = (360 * i) / (POTENTIAL_POINTS - 1);
    const theta = deg * TO_RAD;
    const gravity = effectivePotential({ ...k, amplitude_m: 0 }, theta);
    return { deg, gravity, shaking: effectivePotential(k, theta) - gravity, sum: effectivePotential(k, theta) };
  });
  const series = [
    { key: "gravity", label: t("experiments.kapitza.chart.gravity"), color: hue(GRAVITY_HUE) },
    { key: "shaking", label: t("experiments.kapitza.chart.shaking"), color: hue(SHAKE_HUE) },
    { key: "sum", label: t("experiments.kapitza.chart.sum"), color: hue(SUM_HUE) },
  ];
  return (
    <>
      <p>{t("experiments.kapitza.sweet.potential")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.kapitza.chart.potential")} (J/kg)`,
            format: (v) => formatNumber(v, 2, locale),
          },
        ]}
        x={{
          key: "deg",
          title: `${t("experiments.kapitza.chart.angle")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ axis: "x", value: 180 }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <p>{t("experiments.kapitza.sweet.approach")}</p>
      <Figures
        tiles={[
          { key: "least", label: t("experiments.kapitza.figures.least"), value: figures.least, digits: 2, unit: "Hz" },
          {
            key: "kapitza",
            label: t("experiments.kapitza.figures.kapitza"),
            value: figures.kapitza,
            digits: 2,
            unit: "Hz",
          },
          { key: "gap", label: t("experiments.kapitza.figures.gap"), value: figures.gap, digits: 3, unit: "%" },
          {
            key: "wobble",
            label: t("experiments.kapitza.figures.wobble"),
            value: figures.rate ? (2 * Math.PI) / figures.rate : null,
            digits: 2,
            unit: "s",
          },
          {
            key: "multiplier",
            label: t("experiments.kapitza.figures.multiplier"),
            value: figures.multiplier,
            digits: 4,
          },
        ]}
      />
      <p>
        {figures.band
          ? t("experiments.kapitza.sweet.band", {
              own: formatNumber(figures.own, 2, locale),
              low: formatNumber(figures.band[0], 2, locale),
              high: formatNumber(figures.band[1], 2, locale),
            })
          : t("experiments.kapitza.sweet.no_band", { own: formatNumber(figures.own, 2, locale) })}
      </p>
    </>
  );
}
