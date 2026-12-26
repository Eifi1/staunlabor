/**
 * The text below the play of "What is this game worth?": `StpetersburgModel`, `StpetersburgComputed`, `StpetersburgTrick`.
 *
 * Apart from `stpetersburg-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `stpetersburg-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow, TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry } from "./exhibits";
import { BID, BUFFON, WORLD, bankValue, buffonMean, type Run } from "./simulate/stpetersburg";
import { StepsView } from "./stpetersburg-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.stpetersburg.${part}.${key}`, values);
}

/** Buffon's games by their length: what they paid, how many he counted, how many a fair coin gives on average. */
function BuffonTable() {
  const b = useWords("buffon");
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const games = BUFFON.reduce((sum, count) => sum + count, 0);
  return (
    <Table density="compact" aria-label={b("table")}>
      <TableHead>
        <TableRow>
          <TableHeaderCell>{b("paid")}</TableHeaderCell>
          <TableHeaderCell align="end">{b("counted")}</TableHeaderCell>
          <TableHeaderCell align="end">{b("expected")}</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {[...BUFFON, 0].map((count, i) => (
          <TableRow key={i}>
            <TableHeaderCell scope="row" size="sm">
              {i < BUFFON.length ? n(2 ** i) : b("more")}
            </TableHeaderCell>
            <TableCell align="end" className="tabular-nums">
              {n(count)}
            </TableCell>
            <TableCell align="end" className="tabular-nums">
              {n(games / 2 ** Math.min(i + 1, BUFFON.length))}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function StpetersburgModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const locale = useLocale();
  const tosses = { tex: "n", meaning: s("n") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} E &= \tfrac12 \cdot 2 + \tfrac14 \cdot 4 + \tfrac18 \cdot 8 + \cdots \\ &= 1 + 1 + 1 + \cdots \end{aligned}`}
        reads={m("endless")}
        symbols={[{ tex: "E", meaning: s("E") }]}
      />
      <Equation
        tex={String.raw`\bar x \approx \log_2 N`}
        reads={m("feller")}
        symbols={[
          { tex: String.raw`\bar x`, meaning: s("mean") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <Equation
        tex={String.raw`E_W = L + \frac{W}{2^L}`}
        reads={m("bank", { world: formatNumber(bankValue(WORLD), 0, locale) })}
        symbols={[
          { tex: "E_W", meaning: s("EW") },
          { tex: "W", meaning: s("W") },
          { tex: "L", meaning: s("L") },
        ]}
      />
      <Equation
        tex={String.raw`\sum_{n=1}^{\infty} \frac{1}{2^n} \ln\frac{w + 2^n - c}{w} = 0`}
        reads={m("utility")}
        symbols={[{ tex: "w", meaning: s("w") }, { tex: "c", meaning: s("c") }, tosses]}
      />
      <p>{m("open")}</p>
      <p>{m("people", { bid: formatNumber(BID, 2, locale) })}</p>
      <p>{m("history")}</p>
      <p>{m("buffon", { mean: formatNumber(buffonMean(), 1, locale) })}</p>
      <BuffonTable />
      <p>
        {m("ruin_link")} <TextLink href={exhibitEntry("ruin").path}>{t("experiments.exhibits.ruin.title")}</TextLink>
      </p>
      <p>
        {m("runs_link")} <TextLink href={exhibitEntry("runs").path}>{t("experiments.exhibits.runs.title")}</TextLink>
      </p>
    </>
  );
}

export function StpetersburgComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`x = 2^n`}
        reads={c("draw")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("price")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Why the average has no end, and what the games played so far say about it. */
export function StpetersburgTrick({ series, games }: { series: Run; games: number }) {
  const w = useWords("sweet");
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <StepsView series={series} games={games} />
        <figcaption className="text-center text-caption text-muted">
          {w("caption", { games: n(games), first: n((2 * series.counts[0]) / games, 2) })}
        </figcaption>
      </figure>
      <p>{w("why")}</p>
      <p>{w("rare")}</p>
      <p>{w("many")}</p>
    </>
  );
}
