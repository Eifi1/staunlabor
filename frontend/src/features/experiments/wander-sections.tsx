/**
 * The text below the random walk's play: `WanderModel`, `WanderComputed`, `WanderTrick`.
 *
 * Apart from `wander-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `wander-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logAxis, logX } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DIMENSIONS, MOST_STEPS, expectedVisits, spaceVisits } from "./simulate/wander";
import { DIMENSION_HUES } from "./wander-views";

/** The trick's chart: the steps sampled 20 a decade, 1 to the most. */
const VISITS_PER_DECADE = 20;
const WHERE = ["line", "grid", "space"] as const;

export function WanderModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.wander.symbols.${key}`);
  const m = (key: string) => t(`experiments.wander.model.${key}`);
  const n = { tex: "n", meaning: s("n"), unit: "1" };
  const q1 = { tex: "q_1(2n)", meaning: s("q1"), unit: "1" };
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("line")}</p>
      <Equation
        tex={String.raw`q_1(2n) = \binom{2n}{n}\,4^{-n} \approx \frac{1}{\sqrt{\pi n}}`}
        reads={m("line_reads")}
        symbols={[q1, n]}
      />
      <p>{m("grid")}</p>
      <Equation
        tex={String.raw`q_2(2n) = q_1(2n)^2 \approx \frac{1}{\pi n}`}
        reads={m("grid_reads")}
        symbols={[{ tex: "q_2(2n)", meaning: s("q2"), unit: "1" }, q1]}
      />
      <p>{m("space")}</p>
      <Equation
        tex={String.raw`q_3(2n) = 6^{-2n} \sum_{j + k \le n} \frac{(2n)!}{\bigl(j!\,k!\,(n-j-k)!\bigr)^2}`}
        reads={m("space_reads")}
        symbols={[{ tex: "q_3(2n)", meaning: s("q3"), unit: "1" }, { tex: "j, k", meaning: s("jk"), unit: "1" }, n]}
      />
      <p>{m("renewal")}</p>
      <Equation
        tex={String.raw`q(n) = \sum_{k=1}^{n} f(k)\,q(n-k), \qquad F(N) = \sum_{k=1}^{N} f(k)`}
        reads={m("renewal_reads")}
        symbols={[
          { tex: "q(n)", meaning: s("q"), unit: "1" },
          { tex: "f(k)", meaning: s("f"), unit: "1" },
          { tex: "F(N)", meaning: s("F"), unit: "1" },
          { tex: "N", meaning: s("N"), unit: "1" },
        ]}
      />
      <p>{m("visits")}</p>
      <Equation
        tex={String.raw`U = \sum_{n \ge 0} q(n) = \frac{1}{1 - p}, \qquad p = 1 - \frac{1}{U}`}
        reads={m("visits_reads")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "1" },
          { tex: "p", meaning: s("p"), unit: "1" },
        ]}
      />
      <p>{m("polya")}</p>
      <p>{m("distance")}</p>
      <Equation
        tex={String.raw`\sqrt{\bigl\langle |\vec X_N|^2 \bigr\rangle} = \sqrt{N}`}
        reads={m("distance_reads")}
        symbols={[
          { tex: String.raw`\vec X_N`, meaning: s("X"), unit: s("blocks") },
          { tex: "N", meaning: s("N"), unit: "1" },
        ]}
      />
      <p>{m("history")}</p>
    </>
  );
}

export function WanderComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.wander.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`k = \lfloor 2d\,u_i \rfloor, \qquad \Delta\vec x_i = (-1)^k\,\vec e_{\lfloor k/2 \rfloor}`}
        reads={c("draw_reads")}
        symbols={[
          { tex: "u_i", meaning: c("ui"), unit: "1" },
          { tex: "d", meaning: c("d"), unit: "1" },
          { tex: "k", meaning: c("k"), unit: "1" },
          { tex: String.raw`\Delta\vec x_i`, meaning: c("step") },
        ]}
      />
      <p>{c("exact")}</p>
      <Equation
        tex={String.raw`n^2 a(n) = (10n^2 - 10n + 3)\,a(n-1) - 9(n-1)^2\,a(n-2), \qquad q_3(2n) = q_1(2n)\,\frac{a(n)}{9^n}`}
        reads={c("recursion_reads")}
        symbols={[
          { tex: "a(n)", meaning: c("a"), unit: "1" },
          { tex: "n", meaning: c("n"), unit: "1" },
        ]}
      />
      <p>{c("first")}</p>
      <p>{c("tail")}</p>
      <p>{c("random")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The steps the trick's chart samples: `VISITS_PER_DECADE` a decade, each once. */
function visitSteps(): number[] {
  const at = new Set<number>([MOST_STEPS]);
  for (let k = 0; k <= Math.log10(MOST_STEPS) * VISITS_PER_DECADE; k++) {
    at.add(Math.round(10 ** (k / VISITS_PER_DECADE)));
  }
  return [...at].sort((a, b) => a - b);
}

/** The expected visits home against the steps, both on logarithmic axes: the
 *  line's climb as √N, the town's as ln N, space's levelling off at U. */
function VisitsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.wander.sweet.${key}`);
  const rows = useMemo(() => {
    const visits = DIMENSIONS.map((d) => expectedVisits(d, MOST_STEPS));
    return visitSteps().map((n) => {
      const row: Record<string, number> = { x: Math.log10(n) };
      DIMENSIONS.forEach((d, i) => (row[`d${d}`] = Math.log10(visits[i][n])));
      return row;
    });
  }, []);
  const series = DIMENSIONS.map((d, i) => ({
    key: `d${d}`,
    label: t(`experiments.wander.play.${WHERE[i]}`),
    color: hue(DIMENSION_HUES[i]),
  }));
  const u = spaceVisits();
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        references={[
          { value: Math.log10(u), label: `U₃ = ${formatNumber(u, 3, locale)}`, color: hue(DIMENSION_HUES[2]) },
        ]}
        axes={[logAxis({ id: "y", title: w("visits"), locale })]}
        x={logX({ key: "x", title: t("experiments.wander.chance.steps"), locale })}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** The trick: the chance to be home falls as n^(−d/2), the visits home are
 *  its sum, and a return starts the walk afresh. */
export function WanderTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.wander.sweet.${key}`);
  return (
    <>
      <p>{w("places")}</p>
      <Equation
        tex={String.raw`q_d(2n) \approx 2\left(\frac{d}{4\pi n}\right)^{d/2}`}
        reads={w("local_reads")}
        symbols={[
          { tex: "q_d(2n)", meaning: t("experiments.wander.symbols.qd"), unit: "1" },
          { tex: "d", meaning: t("experiments.wander.computed.d"), unit: "1" },
          { tex: "n", meaning: t("experiments.wander.symbols.n"), unit: "1" },
        ]}
      />
      <p>{w("sum")}</p>
      <p className="text-sm text-secondary">{w("chart_hint")}</p>
      <VisitsChart />
      <p>{w("fresh")}</p>
    </>
  );
}
