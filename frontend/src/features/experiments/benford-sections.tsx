/**
 * The text below the play of "The one comes first most often": `BenfordModel`,
 * `BenfordComputed`, `BenfordTrick`.
 *
 * Apart from `benford-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `benford-views.tsx` the
 * drawing. The trick's chart counts the countries at 181 units and asks the
 * port for the broken stick's exact law there.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BAR_HUE, EXACT_HUE, LAW_HUE } from "./benford-views";
import { brokenLaw, counts, law } from "./simulate/benford";
import { COUNTRIES } from "./simulate/benford-lists";

export function BenfordModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.benford.model.${key}`);
  const s = (key: string) => t(`experiments.benford.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`P(d) = \log_{10}(d + 1) - \log_{10} d = \log_{10}\left(1 + \frac{1}{d}\right), \qquad d = 1, \dots, 9`}
        reads={m("first")}
        symbols={[
          { tex: "P(d)", meaning: s("P") },
          { tex: "d", meaning: s("d") },
        ]}
      />
      <Equation
        tex={String.raw`x = s \cdot 10^{n}, \quad 1 \le s < 10: \qquad D_1(x) = d \iff \log_{10} d \le \log_{10} s < \log_{10}(d + 1)`}
        reads={m("ruler")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "s", meaning: s("s") },
          { tex: "n", meaning: s("n") },
          { tex: "D_1(x)", meaning: s("D1") },
        ]}
      />
      <p>{m("second_intro")}</p>
      <Equation
        tex={String.raw`P_2(b) = \sum_{a=1}^{9} \log_{10}\left(1 + \frac{1}{10a + b}\right), \qquad b = 0, \dots, 9`}
        reads={m("second")}
        symbols={[
          { tex: "P_2(b)", meaning: s("P2") },
          { tex: "a", meaning: s("a") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{m("unit_intro")}</p>
      <Equation
        tex={String.raw`\log_{10}(c\,x) = \log_{10} c + \log_{10} x, \qquad P\left(s < t\right) = \log_{10} t \quad (1 \le t \le 10)`}
        reads={m("unit")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "t", meaning: s("t") },
        ]}
      />
      <Equation
        tex={String.raw`f_N = \frac{\#\{\,m \le N : D_1(m) = 1\,\}}{N}, \qquad f_{10^k - 1} = \frac{1}{9}, \qquad f_{2 \cdot 10^k - 1} \to \frac{5}{9}`}
        reads={m("houses")}
        symbols={[
          { tex: "f_N", meaning: s("fN") },
          { tex: "N", meaning: s("N") },
          { tex: "k", meaning: s("k_houses") },
        ]}
      />
      <p>{m("stick_intro")}</p>
      <Equation
        tex={String.raw`L_k = U_1 U_2 \cdots U_k, \qquad P(-\ln L_k > y) = e^{-y} \sum_{i=0}^{k-1} \frac{y^i}{i!}`}
        reads={m("stick")}
        symbols={[
          { tex: "L_k", meaning: s("L"), unit: "m" },
          { tex: "U_j", meaning: s("U") },
          { tex: "k", meaning: s("k") },
          { tex: "y", meaning: s("y") },
        ]}
      />
      <p>{m("test_intro")}</p>
      <Equation
        tex={String.raw`\chi^2 = N \sum_{d} \frac{\left(\hat p_d - P(d)\right)^2}{P(d)}, \qquad p = P\left(\chi^2_f \ge \chi^2\right), \quad f = 8 \text{ or } 9`}
        reads={m("test")}
        symbols={[
          { tex: String.raw`\chi^2`, meaning: s("chi2") },
          { tex: "N", meaning: s("N_numbers") },
          { tex: String.raw`\hat p_d`, meaning: s("phat") },
          { tex: "p", meaning: s("p") },
          { tex: "f", meaning: s("f") },
        ]}
      />
      <p>{m("fraud")}</p>
    </>
  );
}

export function BenfordComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.benford.computed.${key}`);
  const s = (key: string) => t(`experiments.benford.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P(D_1 = d) = \sum_{j} \Big[ G\big((\gamma - \log_{10}(d+1) + j)\ln 10\big) - G\big((\gamma - \log_{10} d + j)\ln 10\big) \Big] \\ G(y) = e^{-y} \sum_{i=0}^{k-1} \frac{y^i}{i!} \;\; (y > 0), \quad G(y) = 1 \;\; (y \le 0), \qquad \gamma = \log_{10} c - \lfloor \log_{10} c \rfloor \end{gathered}`}
        reads={c("exact")}
        symbols={[
          { tex: "G(y)", meaning: s("G") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} p = Q(h, z), \quad h = \tfrac{f}{2}, \; z = \tfrac{\chi^2}{2} \\ Q(h, z) = 1 - \frac{e^{-z} z^{h}}{\Gamma(h + 1)} \sum_{n=0}^{\infty} \frac{z^{n}}{(h+1)(h+2)\cdots(h+n)} \quad (z < h + 1) \end{gathered}`}
        reads={c("chance")}
        symbols={[
          { tex: "Q(h, z)", meaning: s("Q") },
          { tex: "h", meaning: s("h") },
          { tex: "z", meaning: s("z") },
          { tex: String.raw`\Gamma`, meaning: s("Gamma") },
        ]}
      />
      <Equation
        tex={String.raw`L_r = \prod_{j=0}^{k-1} \left(1 - u_{50 r + j}\right), \qquad u_i \in [0, 1)`}
        reads={c("draw")}
        symbols={[
          { tex: "L_r", meaning: s("Lr"), unit: "m" },
          { tex: "u_i", meaning: s("u") },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** A decade of units in this many steps. */
const STEPS = 180;
/** The breaks whose sticks the trick draws. */
const TRICK_BREAKS = [1, 2, 3] as const;
const TRICK_HUES = [1, 2, 4] as const;

/** The share of first ones against the factor every number is multiplied by:
 *  flat for the law, near it for the countries, swinging for a stick broken
 *  once and less with every break. */
function TrickChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ones = law(1)[0];
  const rows = useMemo(
    () =>
      Array.from({ length: STEPS + 1 }, (_, i) => {
        const factor = 10 ** (i / STEPS);
        return {
          x: i / STEPS,
          law: 100 * ones,
          countries: (100 * counts(COUNTRIES, 1, factor)[0]) / COUNTRIES.length,
          ...Object.fromEntries(TRICK_BREAKS.map((k) => [`stick${k}`, 100 * brokenLaw(k, factor)[0]])),
        };
      }),
    [ones],
  );
  const k = (key: string, values?: Record<string, unknown>) => t(`experiments.benford.trick.${key}`, values);
  const series = [
    { key: "law", label: k("law"), color: hue(LAW_HUE) },
    { key: "countries", label: k("countries"), color: hue(BAR_HUE) },
    ...TRICK_BREAKS.map((b, i) => ({
      key: `stick${b}`,
      label: k("stick", { breaks: b }),
      color: hue(b === 1 ? EXACT_HUE : TRICK_HUES[i]),
      dashed: b > 1,
    })),
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: k("axis_ones"), domain: [0, 60], format: (v) => formatNumber(v, 0, locale) }]}
        x={logX({ key: "x", title: k("axis_factor"), locale })}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function BenfordTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.benford.sweet.trick")}</p>
      <p>{t("experiments.benford.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <TrickChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.benford.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
