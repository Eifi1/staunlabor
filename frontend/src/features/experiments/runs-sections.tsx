/**
 * The text below the play of "Thrown or made up?": `RunsModel`, `RunsComputed`, `RunsTrick`.
 *
 * Apart from `runs-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `runs-views.tsx` the
 * rows and the charts beside them.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PERSON_HUE, TAILS_HUE } from "./runs-views";
import { PAGE_TOSSES, PEOPLE_SWITCH, RULE_RUN, longestBelow } from "./simulate/runs";

export function RunsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.runs.model.${key}`);
  const s = (key: string) => t(`experiments.runs.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} A_n(x) = \sum_{j=0}^{x} A_{n-1-j}(x) \;\; (n > x) \\ A_n(x) = 2^n \;\; (n \le x) \\ F_n(x) = \frac{A_n(x)}{2^n} \end{gathered}`}
        reads={m("recursion")}
        symbols={[
          { tex: "A_n(x)", meaning: s("A") },
          { tex: "F_n(x)", meaning: s("F") },
          { tex: "n", meaning: s("n") },
          { tex: "x", meaning: s("x") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{m("either")}</p>
      <Equation
        tex={String.raw`F'_n(x) = P(L_n \le x) = F_{n-1}(x - 1)`}
        reads={m("shift")}
        symbols={[
          { tex: "F'_n(x)", meaning: s("Fprime") },
          { tex: "L_n", meaning: s("L") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{E}\,R_n \approx \log_2\frac{n}{2} + \frac{\gamma}{\ln 2} - \frac{1}{2} \\ \approx \log_2 n - \frac{2}{3}, \qquad \sigma \approx 1.873 \end{gathered}`}
        reads={m("typical")}
        symbols={[
          { tex: String.raw`\mathrm{E}\,R_n`, meaning: s("ER") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
        ]}
      />
      <p>{m("switches")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P(S = s) = \binom{n-1}{s}\, a^{s} (1-a)^{n-1-s} \\ a = \tfrac{1}{2}: \quad \bar S = \frac{n-1}{2}, \quad \sigma_S = \frac{\sqrt{n-1}}{2} \end{gathered}`}
        reads={m("binomial")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "s", meaning: s("s") },
          { tex: "a", meaning: s("a") },
          { tex: String.raw`\bar S`, meaning: s("Sbar") },
          { tex: String.raw`\sigma_S`, meaning: s("sigmaS") },
        ]}
      />
      <Equation
        tex={String.raw`P(A) = \frac{r - 1}{n - 1} = \frac{S}{n - 1}`}
        reads={m("alternation")}
        symbols={[
          { tex: "P(A)", meaning: s("PA") },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <p>{m("person")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P(L_n \le x) = Q_{n-1}(x-1), \qquad p = 1 - a \\ Q_m(x) = \sum_{j=0}^{x} p^{j}(1-p)\, Q_{m-1-j}(x) \end{gathered}`}
        reads={m("weighted")}
        symbols={[
          { tex: "Q_m(x)", meaning: s("Q") },
          { tex: "m", meaning: s("m") },
          { tex: "p", meaning: s("p") },
        ]}
      />
    </>
  );
}

export function RunsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.runs.computed.${key}`);
  const s = (key: string) => t(`experiments.runs.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} Q_k = Q_{k-1} - (1-p)\,p^{x+1}\,Q_{k-x-2} \\ (k \ge x+2), \qquad Q_{x+1} = 1 - p^{x+1} \\ Q_k = 1 \;\; (k \le x) \end{gathered}`}
        reads={c("recursion")}
        symbols={[
          { tex: "Q_k", meaning: s("Qk") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`w_i = \begin{cases} 1 & u_i < \tfrac{1}{2} \\ 0 & u_i \ge \tfrac{1}{2} \end{cases}, \qquad u_i \in [0, 1)`}
        reads={c("draw")}
        symbols={[
          { tex: "w_i", meaning: s("w") },
          { tex: "u_i", meaning: s("u") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** The chance of a run of six or more against the row's length, thrown and a
 *  person's who switches six times in ten: 80.7 % against 45.6 % at a hundred. */
function TrickChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const out: { x: number; thrown: number; person: number }[] = [];
    for (let n = PAGE_TOSSES[0]; n <= PAGE_TOSSES[1]; n++) {
      out.push({
        x: n,
        thrown: 100 * (1 - longestBelow(n, RULE_RUN - 1)),
        person: 100 * (1 - longestBelow(n, RULE_RUN - 1, PEOPLE_SWITCH)),
      });
    }
    return out;
  }, []);
  const k = (key: string) => t(`experiments.runs.trick.${key}`);
  const series = [
    { key: "thrown", label: k("thrown"), color: hue(TAILS_HUE) },
    { key: "person", label: k("person"), color: hue(PERSON_HUE), dashed: true },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: k("axis_chance"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "x", title: k("axis_tosses"), format: (v) => formatNumber(v, 0, locale) }}
        references={[{ key: "hundred", axis: "x", value: 100, label: "100" }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function RunsTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.runs.sweet.trick")}</p>
      <p>{t("experiments.runs.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <TrickChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.runs.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
