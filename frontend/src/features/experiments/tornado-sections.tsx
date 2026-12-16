/**
 * The text below the fire whirl's play: `TornadoModel`, `TornadoTrick`,
 * `TornadoComputed`.
 *
 * Apart from `tornado-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `tornado-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  ANGLE_MAX_DEG,
  FIT_HIGH,
  FIT_LOW,
  circulationM2S,
  circulationScaleM2S,
  figures,
  plainHeightM,
  whirlLawM,
  type Whirl,
} from "./simulate/tornado";

/** The trick's chart: rows from no swirl to the slats' 70°. */
const ROWS = 140;

/** The model step by step: the slats' circulation, the vortex, the spiral,
 *  Rayleigh's criterion and the pull, the two heights. */
export function TornadoModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.tornado.symbols.${key}`);
  const m = (key: string) => t(`experiments.tornado.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\Gamma = 2\pi R\,u\,\tan\alpha`}
        reads={m("circulation")}
        symbols={[
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "m²/s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`v(r) = \frac{\Gamma}{2\pi}\begin{cases} r/a^2 & r \le a \\ 1/r & r > a \end{cases}`}
        reads={m("vortex")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\varphi(r) = \tan\alpha\,\ln\frac{R}{r}`}
        reads={m("spiral")}
        symbols={[{ tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" }]}
      />
      <Equation
        tex={String.raw`\Phi = \frac{1}{r^3}\frac{d}{dr}(r\,v)^2 \ge 0, \qquad \Phi = 4\Omega^2 \ (r \le a), \quad \Phi = 0 \ (r > a)`}
        reads={m("rayleigh")}
        symbols={[
          { tex: String.raw`\Phi`, meaning: s("Phi"), unit: "1/s²" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`a_z = \frac{v_a^2}{a}`}
        reads={m("pull")}
        symbols={[
          { tex: "a_z", meaning: s("a_z"), unit: "m/s²" },
          { tex: "v_a", meaning: s("v_a"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`L = 0.235\,Q^{2/5} - 1.02\,D`}
        reads={m("plain")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "Q", meaning: s("Q"), unit: "kW" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`H = 3.4\,D\,\sqrt{\Gamma^*}, \qquad \Gamma^* = \frac{\Gamma}{D\sqrt{g D}}`}
        reads={m("whirl")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: String.raw`\Gamma^*`, meaning: s("Gamma_star") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
    </>
  );
}

/** The flame's height against the circulation at the page's fire: the law
 *  where it outgrows the plain flame, the measurements' range marked. */
export function TornadoTrick({ whirl }: { whirl: Whirl }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = figures(whirl);
  const plain = plainHeightM(whirl.power_kw);
  const rows = useMemo(() => {
    const most = circulationM2S(ANGLE_MAX_DEG);
    return Array.from({ length: ROWS + 1 }, (_, k) => {
      const gamma = (k / ROWS) * most;
      const law = whirlLawM(gamma);
      return { gamma, flame: 100 * Math.max(plain, law), law: 100 * law };
    });
  }, [plain]);
  const scale = circulationScaleM2S();
  const series = [
    { key: "flame", label: t("experiments.tornado.chart.flame") },
    { key: "law", label: t("experiments.tornado.chart.law"), dashed: true },
  ];
  return (
    <>
      <p>{t("experiments.tornado.sweet.mixing")}</p>
      <p>
        {t("experiments.tornado.sweet.layered", {
          swirl: formatNumber(f.core_swirl_m_s, 1, locale),
          pull: formatNumber(f.core_pull_g, 0, locale),
        })}
      </p>
      <p>{t("experiments.tornado.sweet.fit")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.tornado.sweet.chart_hint", { power: formatNumber(whirl.power_kw, 1, locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.tornado.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "gamma",
          title: `${t("experiments.tornado.chart.circulation")} (m²/s)`,
          format: (v) => formatNumber(v, 2, locale),
        }}
        references={[
          { key: "low", axis: "x", value: FIT_LOW * scale, label: t("experiments.tornado.chart.measured") },
          { key: "high", axis: "x", value: FIT_HIGH * scale },
          { key: "plain", axis: "y", value: 100 * plain, label: t("experiments.tornado.chart.plain") },
        ]}
        markers={[
          {
            x: f.circulation_m2_s,
            y: 100 * f.flame_m,
            label: t("experiments.tornado.chart.here", { angle: formatNumber(whirl.angle_deg, 0, locale) }),
          },
        ]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function TornadoComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tornado.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
