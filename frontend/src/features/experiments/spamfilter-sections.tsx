/**
 * The text below the play of the page on spam: `SpamfilterModel`, `SpamfilterComputed`, `SpamfilterTrick`.
 *
 * Apart from `spamfilter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `spamfilter-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry } from "./exhibits";
import { COUNTS, figures, has, WORDS } from "./simulate/spamfilter";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.spamfilter.${part}.${key}`);
}

/** The neighbours, each with the sentence that leads to it. */
const LINKS = ["bayestest", "perceptron"] as const;

/** The columns of the counts, in the engine's words. */
const KINDS = ["spam", "private", "bank"] as const;

export function SpamfilterModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const shares = [
    { tex: "p_{S,i}", meaning: s("pS") },
    { tex: "p_{G,i}", meaning: s("pG") },
    { tex: "i", meaning: s("i") },
  ];
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`p = \frac{n + 1}{N + 2}`}
        reads={m("share")}
        symbols={[
          { tex: "p", meaning: s("share") },
          { tex: "n", meaning: s("n") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <Equation
        tex={String.raw`W = \sum_i \ln \frac{p_{S,i}}{p_{G,i}}`}
        reads={m("sum")}
        symbols={[{ tex: "W", meaning: s("W") }, ...shares]}
      />
      <Equation
        tex={String.raw`P = \frac{1}{1 + e^{-W}}`}
        reads={m("chance")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "W", meaning: s("W") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("history")}</p>
      {LINKS.map((exhibit) => (
        <p key={exhibit}>
          {m(`${exhibit}_link`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

/** In how many of a hundred mails each word stood: what the filter has learnt from. */
function CountsTable() {
  const { t } = useTranslation();
  const w = useWords("computed.table");
  return (
    <figure className="space-y-1">
      <div className="overflow-x-auto">
        <table className="mx-auto text-right text-micro tabular-nums sm:text-sm">
          <thead>
            <tr>
              <th className="pr-4 text-left font-normal">{w("word")}</th>
              {KINDS.map((kind) => (
                <th key={kind} className="pl-3 font-normal">
                  {w(kind)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WORDS.map((word, i) => (
              <tr key={word}>
                <td className="pr-4 text-left">{t(`experiments.spamfilter.words.${word}`)}</td>
                {KINDS.map((kind) => (
                  <td key={kind} className="pl-3">
                    {COUNTS[kind][i]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
    </figure>
  );
}

export function SpamfilterComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("counts")}</p>
      <CountsTable />
      <p>{c("errors")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The page's first mail: click, now, account and regards, in the private mailbox. */
const FIRST = { mail: 92, mailbox: "private", learned: "own", limit_pct: 90 } as const;

/** How many times as often each word of the first mail stands in spam as in good mail, multiplied, in the reader's own numbers. */
function useOddsTex(): string {
  const locale = useLocale();
  return useMemo(() => {
    const factors = figures(FIRST)
      .weights.filter((_, i) => has(FIRST.mail, i))
      // TeX sets a space after a bare comma: in braces it is a decimal one.
      .map((w) => formatNumber(Math.exp(w), 2, locale).replace(",", "{,}"));
    return String.raw`\begin{aligned} \frac{P}{1 - P} &= ${factors.join(String.raw` \cdot `)} \\ &\approx 19 \end{aligned}`;
  }, [locale]);
}

export function SpamfilterTrick() {
  const w = useWords("sweet");
  const odds = useOddsTex();
  const s = useWords("symbols");
  return (
    <>
      <p>{w("answer")}</p>
      <Equation tex={odds} reads={w("odds")} symbols={[{ tex: "P", meaning: s("P") }]} />
      <p>{w("own")}</p>
      <p>{w("limit")}</p>
      <p>{w("naive")}</p>
    </>
  );
}
