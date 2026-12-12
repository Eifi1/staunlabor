/**
 * The text below the galton exhibit's play: `GaltonBuild`, `GaltonModel`, `GaltonComputed`, `GaltonTrick`.
 *
 * Apart from `galton-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `galton-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { GaltonRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { EXPECT_HUE } from "./galton-views";
import { MOST_BALLS, MOST_ROWS, figures, normal, paths, shares } from "./simulate/galton";
import { Equation } from "@eifi1/ui-kit/math";

const NORMAL_HUE = 6;

/** The tilt's slider: a share to the right from a twentieth to nineteen twentieths. */
const SHARE_MIN = 0.05;
const SHARE_MAX = 0.95;

/** The board the reader built: the defaults' without their seed, which the run keeps apart. */
export type Build = Omit<GaltonRequest, "seed">;

export function GaltonBuild({ build, onChange }: { build: Build; onChange: (next: Build) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <WidgetCard title={t("experiments.galton.change.title")} hint={t("experiments.galton.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.galton.change.rows")}
          unit=""
          value={build.rows}
          min={1}
          max={MOST_ROWS}
          step={1}
          digits={0}
          hint={t("experiments.galton.change.rows_hint")}
          onChange={(v) => onChange({ ...build, rows: Math.round(v) })}
        />
        <SliderField
          label={t("experiments.galton.change.p")}
          unit=""
          value={build.p}
          min={SHARE_MIN}
          max={SHARE_MAX}
          step={0.01}
          digits={2}
          hint={t("experiments.galton.change.p_hint")}
          onChange={(v) => onChange({ ...build, p: v })}
        />
        <SliderField
          label={t("experiments.galton.change.balls")}
          unit=""
          value={build.balls}
          min={50}
          max={MOST_BALLS}
          step={50}
          digits={0}
          hint={t("experiments.galton.change.balls_hint")}
          onChange={(v) => onChange({ ...build, balls: Math.round(v) })}
        />
      </div>
      <p className="text-sm text-secondary">
        {t("experiments.galton.change.status", {
          rows: build.rows,
          bins: build.rows + 1,
          paths: formatNumber(2 ** build.rows, 0, locale),
        })}
      </p>
    </WidgetCard>
  );
}

export function GaltonModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.galton.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.galton.model.intro")}</p>
      <Equation
        tex={String.raw`\binom{n}{k} = \frac{n!}{k!\,(n-k)!}`}
        reads={t("experiments.galton.model.paths")}
        symbols={[
          { tex: String.raw`\binom{n}{k}`, meaning: s("paths"), unit: "1" },
          { tex: "n", meaning: s("n"), unit: "1" },
          { tex: "k", meaning: s("k"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`P(k) = \binom{n}{k}\,p^k\,(1-p)^{n-k}`}
        reads={t("experiments.galton.model.binomial")}
        symbols={[
          { tex: "P(k)", meaning: s("share"), unit: "1" },
          { tex: "p", meaning: s("p"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\mu = n\,p, \qquad \sigma = \sqrt{n\,p\,(1-p)}`}
        reads={t("experiments.galton.model.moments")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`P(k) \approx \frac{1}{\sqrt{2\pi}\,\sigma}\,e^{-\frac{(k-\mu)^2}{2\sigma^2}}`}
        reads={t("experiments.galton.model.normal")}
        symbols={[{ tex: "e", meaning: s("e"), unit: "1" }]}
      />
    </>
  );
}

export function GaltonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.galton.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`P_{j+1}(k) = p\,P_j(k-1) + (1-p)\,P_j(k), \qquad P_0(0) = 1`}
        reads={c("rows")}
        symbols={[
          { tex: String.raw`P_j(k)`, meaning: c("pj"), unit: "1" },
          { tex: "j", meaning: c("j"), unit: "1" },
        ]}
      />
      <p>{c("random")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GaltonTrick({ build }: { build: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { rows, p } = build;
  const way = paths(rows);
  const peak = figures(rows, p).peak_bin;
  const chartRows = useMemo(() => {
    const s = shares(rows, p);
    const steps = (rows + 1) * 20;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const x = -0.5 + (rows + 1) * (i / steps);
      const k = Math.min(rows, Math.max(0, Math.round(x)));
      return {
        x,
        binomial: s[k] * 100,
        // The page's tilt stays inside (0, 1), where the curve is defined.
        normal: normal(rows, p, x) * 100,
      };
    });
  }, [rows, p]);
  return (
    <>
      <p>{t("experiments.galton.sweet.paths")}</p>
      <p>{t("experiments.galton.sweet.middle")}</p>
      <Figures
        tiles={[
          { key: "all", label: t("experiments.galton.sweet.all", { rows }), value: 2 ** rows, digits: 0 },
          { key: "peak", label: t("experiments.galton.sweet.peak", { bin: peak }), value: way[peak], digits: 0 },
          { key: "edge", label: t("experiments.galton.sweet.edge"), value: way[0], digits: 0 },
        ]}
      />
      <p>{t("experiments.galton.sweet.normal")}</p>
      <p className="text-sm text-secondary">{t("experiments.galton.chart.hint")}</p>
      <SeriesChart
        rows={chartRows}
        series={[
          { key: "binomial", label: t("experiments.galton.chart.binomial"), color: hue(EXPECT_HUE) },
          { key: "normal", label: t("experiments.galton.chart.normal"), color: hue(NORMAL_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.galton.chart.share")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "x", title: t("experiments.galton.chart.bin"), format: (v) => formatNumber(v, 0, locale) }}
      />
    </>
  );
}
