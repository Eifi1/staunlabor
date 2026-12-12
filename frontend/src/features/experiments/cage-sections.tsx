/**
 * The text below the cage exhibit's play: `CageModel`, `CageTrick`, `CageComputed`.
 *
 * Apart from `cage-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BARS, centreShare, homogenizedShare, relax } from "./simulate/cage";
import { Equation } from "@eifi1/ui-kit/math";

export function CageModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.cage.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.cage.model.intro")}</p>
      <Equation
        tex={String.raw`\frac{\partial^2\varphi}{\partial x^2} + \frac{\partial^2\varphi}{\partial y^2} = 0, \qquad \vec E = -\nabla\varphi`}
        reads={t("experiments.cage.model.laplace")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "V" },
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: String.raw`\vec E`, meaning: s("e"), unit: "V/m" },
        ]}
      />
      <Equation
        tex={String.raw`E(R, \theta) = 2E_0\cos\theta, \qquad E = 0 \ (r < R)`}
        reads={t("experiments.cage.model.shell")}
        symbols={[
          { tex: "E_0", meaning: s("e0"), unit: "V/m" },
          { tex: "R", meaning: s("r_cage"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\delta\varphi \propto e^{-2\pi z/a}`}
        reads={t("experiments.cage.model.ripple")}
        symbols={[
          { tex: String.raw`\delta\varphi`, meaning: s("ripple"), unit: "V" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{E_\mathrm{i}}{E_0} \approx \frac{1}{1 + \dfrac{n}{2\ln\left(R/(n\,r_\mathrm{s})\right)}}`}
        reads={t("experiments.cage.model.cage")}
        symbols={[
          { tex: String.raw`E_\mathrm{i}`, meaning: s("e_inside"), unit: "V/m" },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`r_\mathrm{s}`, meaning: s("r_bar"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The field in the middle against the bars: the grid's and Chapman, Hewett and Trefethen's. */
export function CageTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      BARS.map((n) => ({
        bars: n,
        grid: centreShare(relax(n)) * 100,
        formula: homogenizedShare(n) * 100,
      })),
    [],
  );
  return (
    <>
      <p>{t("experiments.cage.sweet.holes")}</p>
      <p>{t("experiments.cage.sweet.linear")}</p>
      <p>{t("experiments.cage.sweet.thick")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "grid", label: t("experiments.cage.sweet.grid"), color: hue(0), dot: true },
          { key: "formula", label: t("experiments.cage.sweet.formula"), color: hue(4), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.cage.sweet.middle")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "bars", title: t("experiments.cage.sweet.bars"), format: (v) => formatNumber(v, 0, locale) }}
      />
    </>
  );
}

export function CageComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.cage.symbols.${key}`);
  const c = (key: string) => t(`experiments.cage.computed.${key}`);
  return (
    <>
      <p>{c("grid")}</p>
      <Equation
        tex={String.raw`\varphi_{i,j} \leftarrow \varphi_{i,j} + \omega\left(\tfrac14\left(\varphi_{i+1,j} + \varphi_{i-1,j} + \varphi_{i,j+1} + \varphi_{i,j-1}\right) - \varphi_{i,j}\right), \qquad u = \ln\frac{r}{R}`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\varphi_{i,j}`, meaning: s("phi_ij"), unit: "V" },
          { tex: String.raw`\omega`, meaning: s("omega") },
          { tex: "u", meaning: s("u") },
        ]}
      />
      <p>{c("bars")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
