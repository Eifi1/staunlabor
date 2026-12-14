/**
 * The text below the blind spot's play: `BlindspotModel`, `BlindspotTrick`, `BlindspotComputed`.
 *
 * Apart from `blindspot-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the cards, `blindspot-views.tsx`
 * the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SPOT_HUE } from "./blindspot-views";
import { figures, type BlindSpot } from "./simulate/blindspot";

/** The trick's chart: the separations it runs over, mm, and its step. */
const CHART_MM = { min: 20, max: 150, step: 2 };

export function BlindspotModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.blindspot.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.blindspot.model.intro")}</p>
      <Equation
        tex={String.raw`\theta = \arctan\frac{s}{d}, \qquad d_0 = \frac{s}{\tan\theta_0} \approx 3.6\,s`}
        reads={t("experiments.blindspot.model.angle")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "d", meaning: s("d"), unit: "mm" },
          { tex: "d_0", meaning: s("d0"), unit: "mm" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`c = a\sqrt{1 - \left(\frac{\varphi_0}{b}\right)^2} = 2.52^\circ`}
        reads={t("experiments.blindspot.model.ellipse")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "°" },
          { tex: "a", meaning: s("a"), unit: "°" },
          { tex: "b", meaning: s("b"), unit: "°" },
          { tex: String.raw`\varphi_0`, meaning: s("phi0"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`d_\text{near} = \frac{s + r}{\tan(\theta_0 + c)}, \qquad d_\text{far} = \frac{s - r}{\tan(\theta_0 - c)}`}
        reads={t("experiments.blindspot.model.range")}
        symbols={[
          { tex: String.raw`d_\text{near}`, meaning: s("near"), unit: "mm" },
          { tex: String.raw`d_\text{far}`, meaning: s("far"), unit: "mm" },
          { tex: "r", meaning: s("r"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`D_\text{max} = 2s\,\frac{T_+ - T_-}{T_+ + T_-}, \qquad T_\pm = \tan(\theta_0 \pm c)`}
        reads={t("experiments.blindspot.model.largest")}
        symbols={[
          { tex: String.raw`D_\text{max}`, meaning: s("largest"), unit: "mm" },
          { tex: String.raw`T_\pm`, meaning: s("tangents") },
        ]}
      />
      <Equation
        tex={String.raw`m = \frac{85.60\ \text{mm}}{w}`}
        reads={t("experiments.blindspot.model.card")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "mm/px" },
          { tex: "w", meaning: s("w"), unit: "px" },
        ]}
      />
    </>
  );
}

/** Where the dot vanishes and over which range, against the separation, cm;
 *  no range (a hole in its lines) where the dot is too wide ever to vanish. */
function rangeRows(b: BlindSpot): Record<string, number>[] {
  const count = Math.round((CHART_MM.max - CHART_MM.min) / CHART_MM.step);
  return Array.from({ length: count + 1 }, (_, i) => {
    const separation = CHART_MM.min + i * CHART_MM.step;
    const shown = figures({ ...b, separation_mm: separation, dot_mm: Math.min(b.dot_mm, separation - 1) });
    const row: Record<string, number> = { separation: separation / 10, vanish: shown.vanish_mm / 10 };
    if (shown.near_mm !== null && shown.far_mm !== null) {
      row.near = shown.near_mm / 10;
      row.far = shown.far_mm / 10;
    }
    return row;
  });
}

export function BlindspotTrick({ b }: { b: BlindSpot }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => rangeRows(b), [b]);
  return (
    <>
      <p>{t("experiments.blindspot.sweet.trick")}</p>
      <p>{t("experiments.blindspot.sweet.range")}</p>
      <p>{t("experiments.blindspot.sweet.spread")}</p>
      <p className="text-sm text-secondary">{t("experiments.blindspot.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "vanish", label: t("experiments.blindspot.sweet.vanish"), color: hue(0) },
          { key: "near", label: t("experiments.blindspot.sweet.near"), color: hue(SPOT_HUE), dashed: true },
          { key: "far", label: t("experiments.blindspot.sweet.far"), color: hue(SPOT_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.blindspot.sweet.distance")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "separation",
          title: `${t("experiments.blindspot.sweet.separation")} (cm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ axis: "x", value: b.separation_mm / 10, label: t("experiments.blindspot.sweet.now") }]}
      />
    </>
  );
}

export function BlindspotComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.blindspot.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("card")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
