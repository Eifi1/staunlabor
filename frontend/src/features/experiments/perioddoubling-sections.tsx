/**
 * The text below the play of the road to chaos: `PerioddoublingModel`, `PerioddoublingComputed`, `PerioddoublingTrick`.
 *
 * Apart from `perioddoubling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `perioddoubling-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { forks } from "./simulate/perioddoubling";

/** The page's words, and an equation's symbol with its meaning. No symbol here has a unit: shares, factors and counts. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string) => ({ tex, meaning: t(`experiments.perioddoubling.symbols.${key}`) });
  return { p: (key: string) => t(`experiments.perioddoubling.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function PerioddoublingModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`x_{n+1} = r\,x_n\,(1 - x_n)`}
        reads={p("model.map")}
        symbols={[symbol("x_n", "xn"), symbol("x_{n+1}", "xnext"), symbol("r", "r")]}
      />
      <p>{p("model.brake")}</p>
      <Equation
        tex={String.raw`x^* = 1 - \frac{1}{r}`}
        reads={p("model.rest")}
        symbols={[symbol("x^*", "xstar"), symbol("r", "r")]}
      />
      <Equation
        tex={String.raw`m = r\,(1 - 2x^*) = 2 - r`}
        reads={p("model.slope")}
        symbols={[symbol("m", "m"), symbol("x^*", "xstar"), symbol("r", "r")]}
      />
      <Equation
        tex={String.raw`x_\pm = \frac{r + 1 \pm \sqrt{(r-3)(r+1)}}{2r}`}
        reads={p("model.pair")}
        symbols={[symbol("x_\\pm", "xpm"), symbol("r", "r")]}
      />
      <p>{p("model.on")}</p>
      <p>{p("model.windows")}</p>
      <p>{p("model.insects")}</p>
      <p>{p("model.tap")}</p>
      <Linked text={p("model.link_yeast")} exhibit="yeast" />
    </>
  );
}

export function PerioddoublingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.settle")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m_p = {} & r(1-2x_1)\cdot r(1-2x_2) \\ & \cdots r(1-2x_p) \end{aligned}`}
        reads={p("computed.cycle")}
        symbols={[symbol("m_p", "mp"), symbol("x_1,\\,\\ldots,\\,x_p", "xs"), symbol("p", "p"), symbol("r", "r")]}
      />
      <Equation
        tex={String.raw`q = \sqrt[N]{\,\prod_{n=1}^{N} |r\,(1 - 2x_n)|\,}`}
        reads={p("computed.spread")}
        symbols={[symbol("q", "q"), symbol("N", "N"), symbol("x_n", "xn"), symbol("r", "r")]}
      />
      <p>{p("computed.tree")}</p>
      <p>{p("computed.euler")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** Where every beat begins, how long its stage is, and how many times shorter than the one before. */
function ForkTable() {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = useMemo(() => forks(), []);
  const c = (key: string) => t(`experiments.perioddoubling.sweet.table.${key}`);
  const stages = at.slice(1).map((end, k) => end - at[k]);
  return (
    <table className="mx-auto w-full max-w-md text-sm tabular-nums">
      <caption className="pb-1 text-caption text-muted">{c("caption")}</caption>
      <thead className="text-right text-caption text-muted">
        <tr>
          <th className="py-1 pr-2 text-left font-normal">{c("beat")}</th>
          <th className="py-1 pr-2 font-normal">{c("from")}</th>
          <th className="py-1 pr-2 font-normal">{c("length")}</th>
          <th className="py-1 font-normal">{c("shorter")}</th>
        </tr>
      </thead>
      <tbody>
        {stages.map((length, k) => (
          <tr key={2 ** (k + 1)} className="border-t border-subtle text-right">
            <td className="py-1 pr-2 text-left">{2 ** (k + 1)}</td>
            <td className="py-1 pr-2">{formatNumber(at[k], 5, locale)}</td>
            <td className="py-1 pr-2">{formatNumber(length, 5, locale)}</td>
            <td className="py-1">{k ? formatNumber(stages[k - 1] / length, 3, locale) : "–"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PerioddoublingTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.stages")}</p>
      <ForkTable />
      <Equation
        tex={String.raw`\delta = \lim_{k\to\infty} \frac{r_k - r_{k-1}}{r_{k+1} - r_k} = 4.6692\ldots`}
        reads={p("sweet.delta")}
        symbols={[symbol("\\delta", "delta"), symbol("r_k", "rk"), symbol("k", "k")]}
      />
      <p>{p("sweet.everywhere")}</p>
      <p>{p("sweet.again")}</p>
      <Linked text={p("sweet.link_chaos")} exhibit="chaos" />
    </>
  );
}
