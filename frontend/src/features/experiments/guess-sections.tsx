/**
 * The text below the jar's play: `GuessModel`, `GuessComputed`, `GuessTrick`,
 * and the jars' names they and the page share.
 *
 * Apart from `guess-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `guess-views.tsx` the
 * drawings.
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
import { Figures } from "@/shared/ui/widget";
import { GALTON_MEDIAN_LB, GALTON_OX_LB, JARS, crowd, crowds, error, scatter, within } from "./simulate/guess";

/** The jars' names, in `JARS`' order: the page never names a jar by its count. */
export const JAR_NAMES = ["small", "medium", "large", "huge"] as const;

/** The name of the jar of `count`. */
export const nameOf = (count: number) => JAR_NAMES[Math.max(0, JARS.indexOf(count as (typeof JARS)[number]))];

/** The trick's crowds: a thousand of a hundred, and the share they are held to. */
export const TRICK = { size: 100, crowds: 1000, share: 0.05 } as const;

/** The trick's chart: from ten guesses to the most, at this many points a decade. */
const CHART_PER_DECADE = 24;
const CHART_DECADES = [1, 4] as const;

export function GuessModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.guess.symbols.${key}`);
  const m = (key: string) => t(`experiments.guess.model.${key}`);
  const G = { tex: "G", meaning: s("G"), unit: "1" };
  const mu = { tex: String.raw`\mu`, meaning: s("mu"), unit: "1" };
  const sigma = { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "1" };
  const J = { tex: "J", meaning: s("J"), unit: "1" };
  const b = { tex: "b", meaning: s("b"), unit: "1" };
  const n = { tex: "n", meaning: s("n"), unit: "1" };
  const sn = { tex: "s_n", meaning: s("s"), unit: "1" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\ln G \sim \mathcal{N}\!\left(\mu,\ \sigma^2\right), \qquad G = e^{\mu + \sigma z}`}
        reads={m("lognormal")}
        symbols={[G, mu, sigma, { tex: "z", meaning: s("z"), unit: "1" }]}
      />
      <p>{m("kao")}</p>
      <Equation
        tex={String.raw`\mu = 0.87 \ln J + 0.68, \qquad \sigma = 0.16 \ln J - 0.30`}
        reads={m("fit")}
        symbols={[mu, sigma, J]}
      />
      <Equation
        tex={String.raw`b = \mu - \ln J, \qquad \tilde G = e^{\mu}, \qquad \bar G = e^{\mu + \sigma^2/2}`}
        reads={m("middles")}
        symbols={[
          b,
          { tex: String.raw`\tilde G`, meaning: s("median"), unit: "1" },
          { tex: String.raw`\bar G`, meaning: s("mean"), unit: "1" },
        ]}
      />
      <p>{m("median")}</p>
      <Equation
        tex={String.raw`\ln \tilde G_n \approx \mathcal{N}\!\left(\mu,\ s_n^2\right), \qquad s_n = \sigma \sqrt{\frac{\pi}{2n}}`}
        reads={m("scatter")}
        symbols={[{ tex: String.raw`\tilde G_n`, meaning: s("median_n"), unit: "1" }, n, sn]}
      />
      <Equation
        tex={String.raw`P_{5\%} = \Phi\!\left(\frac{\ln 1.05 - b}{s_n}\right) - \Phi\!\left(\frac{\ln 0.95 - b}{s_n}\right)`}
        reads={m("within")}
        symbols={[
          { tex: String.raw`P_{5\%}`, meaning: s("P"), unit: "1" },
          { tex: String.raw`\Phi`, meaning: s("Phi") },
          b,
          sn,
        ]}
      />
    </>
  );
}

export function GuessComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.guess.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`x = 2u_1 - 1,\ \ y = 2u_2 - 1,\ \ q = x^2 + y^2 < 1: \qquad z_{1,2} = (x,\ y)\,\sqrt{\frac{-2 \ln q}{q}}`}
        reads={c("polar")}
        symbols={[
          { tex: "u_1, u_2", meaning: c("u"), unit: "1" },
          { tex: "x, y", meaning: c("xy"), unit: "1" },
          { tex: "q", meaning: c("q"), unit: "1" },
          { tex: "z_{1,2}", meaning: c("z"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`G_i = \max\!\left(1,\ \left\lfloor e^{\mu + \sigma z_i} + \tfrac12 \right\rfloor\right)`}
        reads={c("round")}
        symbols={[
          { tex: "G_i", meaning: c("G_i"), unit: "1" },
          { tex: "z_i", meaning: c("z_i"), unit: "1" },
        ]}
      />
      <p>{c("stream")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** For every jar, the chance that the median lands within 5 %, from ten
 *  guesses to the most. */
function trickRows() {
  const [lo, hi] = CHART_DECADES;
  return Array.from({ length: (hi - lo) * CHART_PER_DECADE + 1 }, (_, k) => {
    const n = Math.round(10 ** (lo + k / CHART_PER_DECADE));
    const row: Record<string, number> = { x: Math.log10(n) };
    JARS.forEach((jar, i) => {
      row[JAR_NAMES[i]] = 100 * within(jar, n, TRICK.share);
    });
    return row;
  });
}

/** A thousand crowds of a hundred from `seed`: the spread of their medians'
 *  logarithms and how many land within 5 %. */
function thousandOf(jar: number, seed: number) {
  const medians = crowds(jar, TRICK.size, TRICK.crowds, seed);
  const logs = medians.map(Math.log);
  const mean = logs.reduce((a, b) => a + b, 0) / logs.length;
  const spread = Math.sqrt(logs.reduce((a, x) => a + (x - mean) ** 2, 0) / (logs.length - 1));
  const inside = medians.filter((m) => Math.abs(m / jar - 1) < TRICK.share).length;
  return { spread, inside };
}

export function GuessTrick({ jar, seed }: { jar: number; seed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => trickRows(), []);
  const thousand = useMemo(() => thousandOf(jar, seed), [jar, seed]);
  const c = crowd(jar);
  // The TeX's decimal point, whatever the language: the formula is the source's.
  const galtonOff = (100 * error(GALTON_MEDIAN_LB, GALTON_OX_LB)).toFixed(2);
  const w = (key: string) => t(`experiments.guess.sweet.${key}`);
  const series = JAR_NAMES.map((name, i) => ({
    key: name,
    label: t(`experiments.guess.jars.${name}`),
    color: hue(i + 1),
  }));
  return (
    <>
      <p>{w("cancel")}</p>
      <p className="text-sm text-secondary">{w("chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: w("value"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
        x={logX({ key: "x", title: w("people"), locale })}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <Figures
        title={t("experiments.guess.sweet.figures", { jar: t(`experiments.guess.jars.${nameOf(jar)}`) })}
        tiles={[
          { key: "lean", label: w("lean"), value: 100 * error(c.median, jar), digits: 1 },
          { key: "sigma", label: w("sigma"), value: c.sigma, digits: 3 },
          { key: "scatter", label: w("scatter"), value: scatter(jar, TRICK.size), digits: 3 },
          { key: "spread", label: w("spread"), value: thousand.spread, digits: 3 },
          { key: "chance", label: w("chance"), value: 100 * within(jar, TRICK.size, TRICK.share), digits: 1 },
          { key: "inside", label: w("inside"), value: (100 * thousand.inside) / TRICK.crowds, digits: 1 },
        ]}
      />
      <p>{w("galton")}</p>
      <Equation
        tex={String.raw`e = \frac{\hat G - J}{J} = \frac{${GALTON_MEDIAN_LB} - ${GALTON_OX_LB}}{${GALTON_OX_LB}} = ${galtonOff}\,\%`}
        reads={w("error")}
        symbols={[
          { tex: "e", meaning: w("e"), unit: "1" },
          { tex: String.raw`\hat G`, meaning: w("G_hat"), unit: "lb" },
          { tex: "J", meaning: w("J"), unit: "lb" },
        ]}
      />
      <p>{w("archive")}</p>
    </>
  );
}
