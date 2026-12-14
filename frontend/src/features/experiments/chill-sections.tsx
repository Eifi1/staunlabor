/**
 * The text below the felt temperature's play: `ChillModel`, `ChillTrick`,
 * `ChillComputed`.
 *
 * Apart from `chill-page.tsx` since the size limits (Marcel, 2026-12-11): the
 * page holds the state and the play, `chill-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CALMEST_WIND_KMH, STRONGEST_WIND_KMH, face, limitFeltC, windChillC, type Chill } from "./simulate/chill";

export const INDEX_HUE = 0;
export const MODEL_HUE = 4;

export function ChillModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.chill.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.chill.model.intro")}</p>
      <Equation
        tex={String.raw`T_\text{wc} = 13.12 + 0.6215\,T - 11.37\,V^{0.16} + 0.3965\,T\,V^{0.16}`}
        reads={t("experiments.chill.model.index")}
        symbols={[
          { tex: String.raw`T_\text{wc}`, meaning: s("t_wc"), unit: "°C" },
          { tex: "T", meaning: s("t"), unit: "°C" },
          { tex: "V", meaning: s("v"), unit: "km/h" },
        ]}
      />
      <Equation
        tex={String.raw`Q = \frac{T_i - T}{R + 1/(h_c + h_r)}, \qquad T_s = T_i - R\,Q`}
        reads={t("experiments.chill.model.path")}
        symbols={[
          { tex: "Q", meaning: s("q"), unit: "W/m²" },
          { tex: "T_i", meaning: s("t_i"), unit: "°C" },
          { tex: "R", meaning: s("r"), unit: "m²·K/W" },
          { tex: "h_c", meaning: s("h_c"), unit: "W/(m²·K)" },
          { tex: "h_r", meaning: s("h_r"), unit: "W/(m²·K)" },
          { tex: "T_s", meaning: s("t_s"), unit: "°C" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} h_c = \frac{\text{Nu}\,k}{D}, \qquad \text{Re} = \frac{v\,D}{\nu}, \qquad v = \frac{2}{3}\,\frac{V}{3.6} + 1.34 \\ \text{Nu} = 0.3 + \frac{0.62\,\text{Re}^{1/2}\,\text{Pr}^{1/3}}{\left[1 + (0.4/\text{Pr})^{2/3}\right]^{1/4}} \left[1 + \left(\frac{\text{Re}}{282\,000}\right)^{5/8}\right]^{4/5} \end{gathered}`}
        reads={t("experiments.chill.model.convection")}
        symbols={[
          { tex: String.raw`\text{Nu}`, meaning: s("nu") },
          { tex: String.raw`\text{Re}`, meaning: s("re") },
          { tex: String.raw`\text{Pr}`, meaning: s("pr") },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
          { tex: "D", meaning: s("d"), unit: "m" },
          { tex: "v", meaning: s("v_face"), unit: "m/s" },
          { tex: String.raw`\nu`, meaning: s("nu_air"), unit: "m²/s" },
        ]}
      />
      <Equation
        tex={String.raw`h_r = \varepsilon\,\sigma\,(T_s + T)\,(T_s^2 + T^2)`}
        reads={t("experiments.chill.model.radiation")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("epsilon") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "W/(m²·K⁴)" },
          { tex: "T_s, T", meaning: s("t_kelvin"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`(h_{c0} + h_{r0})\,(T_s - T_\text{f}) = Q`}
        reads={t("experiments.chill.model.felt")}
        symbols={[
          { tex: String.raw`h_{c0}, h_{r0}`, meaning: s("h_0"), unit: "W/(m²·K)" },
          { tex: String.raw`T_\text{f}`, meaning: s("t_f"), unit: "°C" },
        ]}
      />
      <p>{t("experiments.chill.model.differ")}</p>
    </>
  );
}

/** The trick's chart: the felt temperature against the wind, every km/h from naught. */
const TRICK_STEP_KMH = 1;

export function ChillTrick({ chill }: { chill: Chill }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const air = chill.air_c;
  const limit = limitFeltC(air);
  const rows = useMemo(
    () =>
      Array.from({ length: STRONGEST_WIND_KMH / TRICK_STEP_KMH + 1 }, (_, k) => {
        const v = k * TRICK_STEP_KMH;
        return {
          v,
          model: face(air, v).felt_c,
          ...(v >= CALMEST_WIND_KMH ? { index: windChillC(air, v) } : {}),
        };
      }),
    [air],
  );
  const series = [
    { key: "index", label: t("experiments.chill.trick.index"), color: hue(INDEX_HUE) },
    { key: "model", label: t("experiments.chill.trick.model"), color: hue(MODEL_HUE), dash: 1 },
  ];
  return (
    <>
      <p>{t("experiments.chill.sweet.thermometer")}</p>
      <p>{t("experiments.chill.sweet.limit")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.chill.sweet.chart_hint", {
          air: formatNumber(air, 0, locale),
          limit: formatNumber(limit, 1, locale),
        })}
      </p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.chill.trick.felt")} (°C)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{
          key: "v",
          title: `${t("experiments.chill.trick.wind")} (km/h)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ key: "limit", axis: "y", value: limit, label: t("experiments.chill.trick.limit") }]}
        markers={[{ x: chill.wind_kmh, y: windChillC(air, chill.wind_kmh), label: t("experiments.chill.trick.here") }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function ChillComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.chill.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
