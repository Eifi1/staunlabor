/**
 * The text below Newton's cannon's play: `OrbitTrick` with its chart, `OrbitModel`,
 * `OrbitComputed`.
 *
 * Apart from `orbit-page.tsx` since the page reached the size limit (2026-12-17,
 * when the row's actions came to show their icon alone on a phone): the page holds
 * the state, the play and the drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { circularSpeedMS, EARTH_RADIUS_M, escapeSpeedMS, FAR_M, farSideM, type Cannon } from "./simulate/orbit";

/** The hues of the ball and its path, and of the trick's two lines. */
export const HUE = { ball: 0, low: 6, high: 2 } as const;

/** The trick's chart: how low and how high the path goes, fired level at
 *  each speed from the reader's mountain, from a dropped ball to the escape. */
const CHART_SPEEDS = 160;
/** The chart's top: the picture's edge. */
const CHART_TOP_KM = (FAR_M - EARTH_RADIUS_M) / 1000;

export function OrbitTrick({ c }: { c: Cannon | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const height = c?.height_m ?? null;
  const chart = useMemo(() => {
    if (height === null) return null;
    const escape = escapeSpeedMS(height);
    const rows = Array.from({ length: CHART_SPEEDS }, (_, i) => {
      const v = (escape * i) / CHART_SPEEDS;
      const r0 = EARTH_RADIUS_M + height;
      const far = farSideM({ height_m: height, speed_m_s: v }) ?? Infinity;
      const high = (Math.max(r0, far) - EARTH_RADIUS_M) / 1000;
      return {
        v: v / 1000,
        low: (Math.min(r0, far) - EARTH_RADIUS_M) / 1000,
        high: high <= CHART_TOP_KM ? high : null,
      };
    });
    const series = [
      { key: "high", label: t("experiments.orbit.chart.high"), color: hue(HUE.high) },
      { key: "low", label: t("experiments.orbit.chart.low"), color: hue(HUE.low) },
    ];
    return (
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[
            {
              id: "y",
              title: `${t("experiments.orbit.chart.height")} (km)`,
              format: (v) => formatNumber(v, 0, locale),
              domain: [-EARTH_RADIUS_M / 1000, CHART_TOP_KM],
            },
          ]}
          x={{
            key: "v",
            title: `${t("experiments.orbit.chart.speed")} (km/s)`,
            format: (v) => formatNumber(v, 1, locale),
          }}
          references={[
            { axis: "y", value: 0, label: t("experiments.orbit.chart.ground") },
            { axis: "x", value: circularSpeedMS(height) / 1000, label: t("experiments.orbit.chart.circle") },
          ]}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.orbit.chart.caption", { km: formatNumber(height / 1000, 0, locale) })}
        </figcaption>
      </figure>
    );
  }, [height, t, hue, locale]);
  if (!chart) return <LoadingState className="py-6" label={t("common.loading")} />;
  return (
    <>
      <p>{t("experiments.orbit.sweet.fall")}</p>
      <p>{t("experiments.orbit.sweet.lands")}</p>
      {chart}
      <p>{t("experiments.orbit.sweet.ellipse")}</p>
    </>
  );
}

export function OrbitModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.orbit.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.orbit.model.intro")}</p>
      <Equation
        tex={String.raw`a = \frac{GM}{r^2}`}
        reads={t("experiments.orbit.model.gravity")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "GM", meaning: s("gm"), unit: "m³/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{v_c^2}{r} = \frac{GM}{r^2} \quad\Rightarrow\quad v_c = \sqrt{\frac{GM}{r}}`}
        reads={t("experiments.orbit.model.circle")}
        symbols={[{ tex: "v_c", meaning: s("vc"), unit: "m/s" }]}
      />
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{r^3}{GM}}`}
        reads={t("experiments.orbit.model.period")}
        symbols={[{ tex: "T", meaning: s("t"), unit: "s" }]}
      />
      <Equation
        tex={String.raw`\varepsilon = \tfrac12\,v^2 - \frac{GM}{r}`}
        reads={t("experiments.orbit.model.energy")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "J/kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`v_e = \sqrt{\frac{2\,GM}{r}} = \sqrt{2}\;v_c`}
        reads={t("experiments.orbit.model.escape")}
        symbols={[{ tex: "v_e", meaning: s("ve"), unit: "m/s" }]}
      />
    </>
  );
}

/** How the engine computes the shot: two coordinates, stepped together. */
export function OrbitComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.orbit.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ddot x = -\frac{GM\,x}{r^3}, \qquad \ddot y = -\frac{GM\,y}{r^3}, \qquad r = \sqrt{x^2 + y^2}`}
        reads={t("experiments.orbit.computed.system")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "GM", meaning: s("gm"), unit: "m³/s²" },
        ]}
      />
      <p>{t("experiments.orbit.computed.left_out")}</p>
    </>
  );
}
