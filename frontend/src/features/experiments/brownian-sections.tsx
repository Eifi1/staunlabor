/**
 * The text below the brownian exhibit's play: `BrownianModel`, `BrownianComputed`, `BrownianTrick`.
 *
 * Apart from `brownian-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `brownian-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { BrownianRequest } from "@/shared/types";
import { Figures } from "@/shared/ui/widget";
import { COLDEST_C, WARMEST_C, diffusionUm2S, spreadUm } from "./simulate/brownian";
import { Equation } from "@eifi1/ui-kit/math";

export const LINE_HUE = 4;
const HEAT_HUE = 6;

/** The droplet and the water the reader set: the defaults' without their seed,
 *  which the run keeps apart. */
export type Build = Omit<BrownianRequest, "seed">;

export function BrownianModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.brownian.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.brownian.model.intro")}</p>
      <Equation
        tex={String.raw`\langle x^2 \rangle = 2\,D\,t`}
        reads={t("experiments.brownian.model.squares")}
        symbols={[
          { tex: String.raw`\langle x^2 \rangle`, meaning: s("squares"), unit: "µm²" },
          { tex: "x", meaning: s("x"), unit: "µm" },
          { tex: "D", meaning: s("D"), unit: "µm²/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`D = \frac{k_\mathrm{B}\,T}{6\pi\,\eta\,r}`}
        reads={t("experiments.brownian.model.diffusion")}
        symbols={[
          { tex: String.raw`k_\mathrm{B}`, meaning: s("kB"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\eta = A\,e^{B/(T - C)}`}
        reads={t("experiments.brownian.model.viscosity")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "mPa·s" },
          { tex: "B", meaning: s("B"), unit: "K" },
          { tex: "C", meaning: s("C"), unit: "K" },
        ]}
      />
      <p>{t("experiments.brownian.model.history")}</p>
    </>
  );
}

export function BrownianComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.brownian.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`x_{j+1} = x_j + \sqrt{2\,D\,\Delta t}\;\xi_j`}
        reads={c("step")}
        symbols={[
          { tex: "x_j", meaning: c("xj"), unit: "µm" },
          { tex: String.raw`\Delta t`, meaning: c("dt"), unit: "s" },
          { tex: String.raw`\xi_j`, meaning: c("xi"), unit: "1" },
        ]}
      />
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`\overline{x^2} = \frac{1}{2N}\sum_{i=1}^{N}\left(x_i^2 + y_i^2\right), \qquad \sigma_{\overline{x^2}} = \frac{2\,D\,t}{\sqrt{N}}`}
        reads={c("measured")}
        symbols={[
          { tex: String.raw`\overline{x^2}`, meaning: c("mean"), unit: "µm²" },
          { tex: "N", meaning: c("n"), unit: "1" },
          { tex: "x_i, y_i", meaning: c("xy"), unit: "µm" },
          { tex: String.raw`\sigma_{\overline{x^2}}`, meaning: c("error"), unit: "µm²" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BrownianTrick({ build }: { build: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { radius_um: radius, celsius } = build;
  const chartRows = useMemo(() => {
    // D as it is, and as it would be if the water stayed as thick as at 20 °C
    // and only k_B·T grew: D(20 °C)·T/T(20 °C).
    const at20 = diffusionUm2S(radius, 20);
    return Array.from({ length: WARMEST_C - COLDEST_C + 1 }, (_, i) => {
      const c = COLDEST_C + i;
      return { c, full: diffusionUm2S(radius, c), heat: (at20 * (c + 273.15)) / (20 + 273.15) };
    });
  }, [radius]);
  return (
    <>
      <p>{t("experiments.brownian.sweet.root")}</p>
      <Figures
        tiles={[1, 4, 16].map((seconds) => ({
          key: `s${seconds}`,
          label: t("experiments.brownian.sweet.after", { seconds }),
          value: spreadUm(radius, celsius, seconds),
          digits: 2,
          unit: "µm",
        }))}
      />
      <p>{t("experiments.brownian.sweet.warm")}</p>
      <p className="text-sm text-secondary">{t("experiments.brownian.chart.heat_hint")}</p>
      <SeriesChart
        rows={chartRows}
        series={[
          { key: "full", label: t("experiments.brownian.chart.full"), color: hue(LINE_HUE) },
          { key: "heat", label: t("experiments.brownian.chart.heat"), color: hue(HEAT_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.brownian.chart.diffusion")} (µm²/s)`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "c",
          title: `${t("experiments.brownian.chart.celsius")} (°C)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}
