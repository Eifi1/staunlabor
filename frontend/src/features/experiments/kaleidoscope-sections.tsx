/**
 * The text below the kaleidoscope exhibit's play: `KaleidoscopeModel`, `KaleidoscopeTrick`, `KaleidoscopeComputed`.
 *
 * Apart from `kaleidoscope-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `kaleidoscope-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANGLE, BLOCK_HUES, LIGHT_HUE } from "./kaleidoscope-views";
import { extremes } from "./simulate/kaleidoscope";

/** The trick's chart: the angle from the page's least to 180°, by this step, °. */
const CHART_STEP_DEG = 1;

export function KaleidoscopeModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.kaleidoscope.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.kaleidoscope.model.intro")}</p>
      <Equation
        tex={String.raw`\varphi' = 2\beta - \varphi, \qquad r' = r`}
        reads={t("experiments.kaleidoscope.model.reflect")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\varphi'`, meaning: s("phi_out"), unit: "°" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: "r, r'", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\varphi'' = 2\alpha - (-\varphi) = \varphi + 2\alpha`}
        reads={t("experiments.kaleidoscope.model.turn")}
        symbols={[
          { tex: String.raw`\varphi''`, meaning: s("phi_twice"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\varphi_k = 2k\alpha \pm \theta`}
        reads={t("experiments.kaleidoscope.model.images")}
        symbols={[
          { tex: String.raw`\varphi_k`, meaning: s("phi_k"), unit: "°" },
          { tex: "k", meaning: s("k"), unit: "1" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{t("experiments.kaleidoscope.model.unfold")}</p>
      <Equation
        tex={String.raw`-180^\circ < \varphi < 0^\circ \quad\text{or}\quad \alpha < \varphi < \alpha + 180^\circ`}
        reads={t("experiments.kaleidoscope.model.there")}
        symbols={[{ tex: String.raw`\varphi`, meaning: s("phi_unfolded"), unit: "°" }]}
      />
      <Equation
        tex={String.raw`N = \frac{360^\circ}{\alpha} - 1`}
        reads={t("experiments.kaleidoscope.model.count")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "1" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{t("experiments.kaleidoscope.model.odd")}</p>
      <p>{t("experiments.kaleidoscope.model.eye")}</p>
    </>
  );
}

export function KaleidoscopeTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: Math.round((ANGLE.max - ANGLE.min) / CHART_STEP_DEG) + 1 }, (_, i) => {
        const angle = ANGLE.min + i * CHART_STEP_DEG;
        const [fewest, most] = extremes(angle);
        return { angle, fewest, most, rule: 360 / angle - 1 };
      }),
    [],
  );
  return (
    <>
      <p>{t("experiments.kaleidoscope.sweet.unfold")}</p>
      <p>{t("experiments.kaleidoscope.sweet.closed")}</p>
      <p>{t("experiments.kaleidoscope.sweet.between")}</p>
      <p className="text-sm text-secondary">{t("experiments.kaleidoscope.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "most", label: t("experiments.kaleidoscope.sweet.chart.most"), color: hue(BLOCK_HUES[0]), step: true },
          {
            key: "fewest",
            label: t("experiments.kaleidoscope.sweet.chart.fewest"),
            color: hue(BLOCK_HUES[1]),
            step: true,
          },
          { key: "rule", label: t("experiments.kaleidoscope.sweet.chart.rule"), color: hue(LIGHT_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: t("experiments.kaleidoscope.sweet.chart.images"),
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "angle",
          title: `${t("experiments.kaleidoscope.sweet.chart.angle")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}

export function KaleidoscopeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.kaleidoscope.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("sight")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
