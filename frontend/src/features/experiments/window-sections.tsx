/**
 * The text below the window exhibit's play: `WindowModel`, `WindowTrick`, `WindowComputed`.
 *
 * Apart from `window-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `window-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { seenDeg, transmitted, type Pool } from "./simulate/window";

const SEEN_HUE = 0;
const STRAIGHT_HUE = 5;
const LET_IN_HUE = 2;

export function WindowModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.window.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.window.model.intro")}</p>
      <Equation
        tex={String.raw`\sin\alpha = n\,\sin\theta, \qquad \alpha = 90^\circ - \varepsilon`}
        reads={t("experiments.window.model.snell")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "n", meaning: s("n"), unit: "1" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\sin\theta_c = \frac{1}{n}`}
        reads={t("experiments.window.model.critical")}
        symbols={[{ tex: String.raw`\theta_c`, meaning: s("theta_c"), unit: "°" }]}
      />
      <Equation
        tex={String.raw`r = d\,\tan\theta_c`}
        reads={t("experiments.window.model.radius")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{t("experiments.window.model.squeeze")}</p>
      <Equation
        tex={String.raw`T = 1 - \tfrac12\,(R_s + R_p), \quad R_s = \left(\frac{\cos\alpha - n\cos\theta}{\cos\alpha + n\cos\theta}\right)^2, \quad R_p = \left(\frac{\cos\theta - n\cos\alpha}{\cos\theta + n\cos\alpha}\right)^2`}
        reads={t("experiments.window.model.fresnel")}
        symbols={[
          { tex: "T", meaning: s("t"), unit: "1" },
          { tex: "R_s, R_p", meaning: s("r_sp"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`R_0 = \left(\frac{n - 1}{n + 1}\right)^2`}
        reads={t("experiments.window.model.normal")}
        symbols={[{ tex: "R_0", meaning: s("r0"), unit: "1" }]}
      />
      <Equation
        tex={String.raw`x = (d + H)\,\tan\theta, \qquad \theta > \theta_c`}
        reads={t("experiments.window.model.mirror")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "H", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`n(\lambda) = n_D + B\left(\frac{1}{\lambda^2} - \frac{1}{\lambda_D^2}\right)`}
        reads={t("experiments.window.model.cauchy")}
        symbols={[
          { tex: String.raw`n(\lambda)`, meaning: s("n_lambda"), unit: "1" },
          { tex: "n_D", meaning: s("n_d"), unit: "1" },
          { tex: "B", meaning: s("b"), unit: "nm²" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
          { tex: String.raw`\lambda_D`, meaning: s("lambda_d"), unit: "nm" },
        ]}
      />
      <p>{t("experiments.window.model.colours")}</p>
    </>
  );
}

/** Where the sky is seen under water over its elevation, against where it
 *  stands without the water, and the light the surface lets in. */
export function WindowTrick({ pool }: { pool: Pool }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: 91 }, (_, e) => ({
        e,
        seen: seenDeg(pool.index, e),
        straight: 90 - e,
        light: 100 * transmitted(pool.index, e),
      })),
    [pool.index],
  );
  return (
    <>
      <p>{t("experiments.window.sweet.trick")}</p>
      <p>{t("experiments.window.sweet.rim")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.window.chart.hint", { index: formatNumber(pool.index, 3, locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "seen", label: t("experiments.window.chart.seen"), color: hue(SEEN_HUE), axis: "angle" },
          {
            key: "straight",
            label: t("experiments.window.chart.straight"),
            color: hue(STRAIGHT_HUE),
            axis: "angle",
            dashed: true,
          },
          { key: "light", label: t("experiments.window.chart.light"), color: hue(LET_IN_HUE), axis: "light" },
        ]}
        axes={[
          {
            id: "angle",
            title: `${t("experiments.window.chart.angle")} (°)`,
            orientation: "left",
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
          {
            id: "light",
            title: `${t("experiments.window.chart.light")} (%)`,
            orientation: "right",
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "e",
          title: `${t("experiments.window.chart.elevation")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}

export function WindowComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.window.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("colour")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
