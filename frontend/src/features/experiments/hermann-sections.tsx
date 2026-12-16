/**
 * The text below the sparkling grid's play: `HermannModel`, `HermannTrick`,
 * `HermannComputed`.
 *
 * Apart from `hermann-page.tsx` from the first line, as every page since the
 * size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `hermann-views.tsx` the drawings.
 */

import { useDeferredValue, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { DarkeningChart } from "./hermann-views";
import { eccentricityPath, type Grid } from "./simulate/hermann";

/** The symbols' words, `experiments.hermann.symbols.<key>`. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.hermann.symbols.${key}`);
}

export function HermannModel() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.hermann.model.${key}`);
  const sigmas = [
    { tex: String.raw`\sigma_c`, meaning: s("sigma_c"), unit: "°" },
    { tex: String.raw`\sigma_s`, meaning: s("sigma_s"), unit: "°" },
  ];
  const shares = { tex: String.raw`b_c, b_s`, meaning: s("b_cs") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`K(r) = \frac{e^{-r^2/2\sigma_c^2}}{2\pi\sigma_c^2} - \frac{e^{-r^2/2\sigma_s^2}}{2\pi\sigma_s^2}, \qquad \sigma_s = 4\,\sigma_c`}
        reads={m("dog")}
        symbols={[{ tex: "K", meaning: s("K"), unit: "1/°²" }, { tex: "r", meaning: s("r"), unit: "°" }, ...sigmas]}
      />
      <p>{m("field")}</p>
      <Equation
        tex={String.raw`D_c(E) = 4.5' + \bigl(1.7^\circ - 4.5'\bigr)\,\frac{E}{15^\circ}, \qquad D_c = 4k\,\sigma_c\sqrt{\frac{\ln k}{k^2 - 1}} = 4.86\,\sigma_c, \quad k = 4`}
        reads={m("size")}
        symbols={[
          { tex: "D_c", meaning: s("D_c"), unit: "°" },
          { tex: "E", meaning: s("E"), unit: "°" },
          { tex: "k", meaning: s("k") },
          sigmas[0],
        ]}
      />
      <Equation
        tex={String.raw`b_\sigma(x) = \sum_i \tfrac12\Bigl(\operatorname{erf}\frac{ip + w/2 - x}{\sqrt2\,\sigma} - \operatorname{erf}\frac{ip - w/2 - x}{\sqrt2\,\sigma}\Bigr)`}
        reads={m("lines")}
        symbols={[
          { tex: String.raw`b_\sigma`, meaning: s("b") },
          { tex: "x", meaning: s("x"), unit: "°" },
          { tex: "i", meaning: s("i") },
          { tex: "p", meaning: s("p"), unit: "°" },
          { tex: "w", meaning: s("w"), unit: "°" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`F(x, y) = \bigl(1 - b_s(x)\bigr)\bigl(1 - b_s(y)\bigr) - \bigl(1 - b_c(x)\bigr)\bigl(1 - b_c(y)\bigr)`}
        reads={m("closed")}
        symbols={[{ tex: "F", meaning: s("F") }, { tex: "x, y", meaning: s("xy"), unit: "°" }, shares]}
      />
      <Equation
        tex={String.raw`F_L = b_c - b_s, \quad F_X = (1 - b_s)^2 - (1 - b_c)^2, \quad F_L - F_X = (b_c - b_s)(b_c + b_s - 1), \quad b = \operatorname{erf}\frac{w}{2\sqrt2\,\sigma}`}
        reads={m("lone")}
        symbols={[
          { tex: "F_L, F_X", meaning: s("F_LX") },
          shares,
          { tex: "w", meaning: s("w"), unit: "°" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("fails")}</p>
    </>
  );
}

/** The trick: four arms against two, and the darkening against the distance
 *  from the gaze for the reader's grid. */
export function HermannTrick({ grid }: { grid: Grid }) {
  const { t } = useTranslation();
  const late = useDeferredValue(grid);
  const [eccentricities, darkenings] = useMemo(() => eccentricityPath(late), [late]);
  return (
    <>
      <p>{t("experiments.hermann.sweet.arms")}</p>
      <p>{t("experiments.hermann.sweet.gaze")}</p>
      <p>{t("experiments.hermann.sweet.limits")}</p>
      <p className="text-sm text-secondary">{t("experiments.hermann.sweet.chart_hint")}</p>
      <DarkeningChart eccentricities={eccentricities} darkenings={darkenings} now={grid.eccentricity_deg} />
    </>
  );
}

export function HermannComputed() {
  const { t } = useTranslation();
  const s = useSymbols();
  const c = (key: string) => t(`experiments.hermann.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\operatorname{erf} x = \frac{2}{\sqrt\pi}\,e^{-x^2}\sum_{n=0}^{\infty}\frac{2^n\,x^{2n+1}}{1\cdot3\cdots(2n+1)}`}
        reads={c("series")}
        symbols={[
          { tex: "x", meaning: s("x_erf") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("raster")}</p>
      <Equation
        tex={String.raw`c = \min\Bigl(1, \max\bigl(0, \tfrac12 - \tfrac{d}{h_n}\bigr)\Bigr), \quad \ell = 1 - (1 - c_{\uparrow})(1 - c_{\rightarrow}), \quad L = \ell, \quad L_\circ = c_d + 0.25\,\ell\,(1 - c_d)`}
        reads={c("cell")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "d", meaning: s("d"), unit: "°" },
          { tex: "h_n", meaning: s("h_n"), unit: "°" },
          { tex: String.raw`c_{\uparrow}, c_{\rightarrow}`, meaning: s("c_lines") },
          { tex: String.raw`\ell`, meaning: s("ell") },
          { tex: "c_d", meaning: s("c_d") },
          { tex: "L", meaning: s("L") },
          { tex: String.raw`L_\circ`, meaning: s("L_disc") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}
