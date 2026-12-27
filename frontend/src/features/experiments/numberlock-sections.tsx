/**
 * The text below the combination lock's play: `NumberlockModel` (the settings, the tries both ways, the bits, a real safe lock),
 * `NumberlockComputed` (the chance after so many tries, what is left out) and `NumberlockTrick` (all or nothing, and what one more
 * wheel brings).
 *
 * Apart from `numberlock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `numberlock-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures } from "./simulate/numberlock";

/** Every symbol of the page's formulas; its meaning is `experiments.numberlock.symbols.<key>`. */
const SYMBOLS = {
  K: { tex: "K" },
  M: { tex: "M" },
  N: { tex: "N" },
  mean: { tex: String.raw`\bar n` },
  told: { tex: String.raw`\bar n_\mathrm{r}` },
  most: { tex: String.raw`n_\mathrm{r}` },
  H: { tex: "H", unit: "bit" },
  safe: { tex: String.raw`n_\mathrm{s}` },
  P: { tex: "P(k)" },
  Pr: { tex: String.raw`P_\mathrm{r}(k)` },
  k: { tex: "k" },
  A: { tex: "A(s)" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.numberlock.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.numberlock.symbols.${key}`) }))}
    />
  );
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function NumberlockModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.numberlock.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex="K = M^N" reads="model.settings" symbols={["K", "M", "N"]} />
      <Formula tex={String.raw`\bar n = \frac{K + 1}{2}`} reads="model.mean" symbols={["mean", "K"]} />
      <p>{m("told_intro")}</p>
      <Formula
        tex={String.raw`\begin{aligned} n_\mathrm{r} &= N\,M \\ \bar n_\mathrm{r} &= \frac{N\,(M + 1)}{2} \end{aligned}`}
        reads="model.told"
        symbols={["most", "told", "N", "M"]}
      />
      <Formula tex={String.raw`H = N \log_2 M`} reads="model.bits" symbols={["H", "N", "M"]} />
      <p>{m("real")}</p>
      <Formula tex={String.raw`n_\mathrm{s} = M N + N\,(N - 1) - 1`} reads="model.safe" symbols={["safe", "M", "N"]} />
      <p>{m("history")}</p>
    </>
  );
}

export function NumberlockComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.numberlock.computed.${key}`);
  return (
    <>
      <p>{c("steps")}</p>
      <Formula
        tex={String.raw`\begin{aligned} P(k) &= \frac{k}{K} \\ P_\mathrm{r}(k) &= \frac{1}{K}\sum_{s=N}^{k} A(s) \end{aligned}`}
        reads="computed.chance"
        symbols={["P", "Pr", "k", "K", "A", "N"]}
      />
      <p>{c("numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The wheels the table compares, ten positions on each. */
const COMPARED = [2, 3, 4, 5, 6];

/** What one more wheel brings: tenfold the settings, ten tries more. */
function GrowthTable() {
  const { t } = useTranslation();
  const locale = useLocale();
  const g = (key: string) => t(`experiments.numberlock.sweet.table.${key}`);
  return (
    <table className="mx-auto w-full max-w-md text-sm tabular-nums">
      <caption className="pb-1 text-caption text-muted">{g("caption")}</caption>
      <thead className="text-right text-caption text-muted">
        <tr>
          <th className="py-1 pr-3 text-left font-normal">{g("wheels")}</th>
          <th className="py-1 pr-3 font-normal">{g("whole")}</th>
          <th className="py-1 font-normal">{g("each")}</th>
        </tr>
      </thead>
      <tbody>
        {COMPARED.map((wheels) => {
          const { settings, wheels_most } = figures({ wheels, positions: 10, way: "whole", try_s: 1, seed: 0 });
          return (
            <tr key={wheels} className="border-t border-subtle text-right">
              <td className="py-1 pr-3 text-left">{formatNumber(wheels, 0, locale)}</td>
              <td className="py-1 pr-3">{formatNumber(settings, 0, locale)}</td>
              <td className="py-1">{formatNumber(wheels_most, 0, locale)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function NumberlockTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.numberlock.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("silence")}</p>
      <GrowthTable />
      <p>{s("elsewhere")}</p>
      <Linked text={s("lock_link")} exhibit="lock" />
      <Linked text={s("zero_link")} exhibit="zeroknowledge" />
    </>
  );
}
