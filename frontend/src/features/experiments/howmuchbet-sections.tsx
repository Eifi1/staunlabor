/**
 * The text below the play of "Good odds, too much staked": `HowmuchbetModel`, `HowmuchbetComputed`, `HowmuchbetTrick`.
 *
 * Apart from `howmuchbet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `howmuchbet-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import {
  StaticLegend,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TextLink,
} from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { HowmuchbetRequest } from "@/shared/types/experiments";
import { exhibitEntry } from "./exhibits";
import { AVERAGE_HUE, GrowthView, MIDDLE_HUE } from "./howmuchbet-views";
import { MOST_TOSSES, REACHED_PCT, STAKED_ALL, SUBJECTS, WENT_BUST_PCT, figures } from "./simulate/howmuchbet";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.howmuchbet.${part}.${key}`, values);
}

/** The exhibits beside this one. */
const LINKED = ["ruin", "stpetersburg", "parrondo"] as const;

export function HowmuchbetModel({ chance = 60 }: { chance?: number }) {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const locale = useLocale();
  const { bits } = figures({ chance_pct: chance, share_pct: 0, tosses: 0, seed: 0 });
  const share = { tex: "f", meaning: s("f") };
  const win = { tex: "p", meaning: s("p") };
  const loss = { tex: "q", meaning: s("q") };
  const start = { tex: "M_0", meaning: s("M0") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`M = M_0\, (1 + f)^W (1 - f)^L`}
        reads={m("money")}
        symbols={[
          { tex: "M", meaning: s("M") },
          start,
          share,
          { tex: "W", meaning: s("W") },
          { tex: "L", meaning: s("L") },
        ]}
      />
      <Equation
        tex={String.raw`E = M_0\, \bigl(1 + (p - q) f\bigr)^n`}
        reads={m("average")}
        symbols={[{ tex: "E", meaning: s("E") }, start, win, loss, share, { tex: "n", meaning: s("n") }]}
      />
      <Equation
        tex={String.raw`1 + w = (1 + f)^p\, (1 - f)^q`}
        reads={m("growth")}
        symbols={[{ tex: "w", meaning: s("w") }, share, win, loss]}
      />
      <Equation
        tex={String.raw`f^* = p - q`}
        reads={m("best")}
        symbols={[{ tex: "f^*", meaning: s("best") }, win, loss]}
      />
      <Equation
        tex={String.raw`G = 1 + p \log_2 p + q \log_2 q`}
        reads={m("bits", { chance: String(chance), bits: formatNumber(bits, 4, locale) })}
        symbols={[{ tex: "G", meaning: s("G") }, win, loss]}
      />
      <p>{m("ruin")}</p>
      <p>
        {m("people", {
          subjects: String(SUBJECTS),
          bust: String(WENT_BUST_PCT),
          reached: String(REACHED_PCT),
          all: String(STAKED_ALL),
        })}
      </p>
      <p>{m("limits")}</p>
      {LINKED.map((id) => (
        <p key={id}>
          {m(`${id}_link`)} <TextLink href={exhibitEntry(id).path}>{t(`experiments.exhibits.${id}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function HowmuchbetComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("draw")}</p>
      <Equation
        tex={String.raw`P(W) = \binom{n}{W}\, p^W q^{\,n - W}`}
        reads={c("binomial")}
        symbols={[
          { tex: "P(W)", meaning: s("PW") },
          { tex: "W", meaning: s("W") },
          { tex: "n", meaning: s("n") },
          { tex: "p", meaning: s("p") },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{c("even")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Four shares beside each other after all the tosses: half the fastest, the fastest, twice it, and everything. */
function SharesTable({ chance }: { chance: number }) {
  const b = useWords("shares");
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const best = figures({ chance_pct: chance, share_pct: 0, tosses: 0, seed: 0 }).best_pct;
  const rows = [
    { key: "half", share_pct: best / 2 },
    { key: "best", share_pct: best },
    { key: "double", share_pct: 2 * best },
    { key: "all", share_pct: 100 },
  ].map((row) => ({
    ...row,
    after: figures({ chance_pct: chance, share_pct: row.share_pct, tosses: MOST_TOSSES, seed: 0 }),
  }));
  return (
    <Table density="compact" aria-label={b("table")}>
      <TableHead>
        <TableRow>
          <TableHeaderCell>{b("share")}</TableHeaderCell>
          <TableHeaderCell align="end">{b("middle")}</TableHeaderCell>
          <TableHeaderCell align="end">{b("ahead")}</TableHeaderCell>
          <TableHeaderCell align="end">{b("broke")}</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map(({ key, share_pct, after }) => (
          <TableRow key={key}>
            <TableHeaderCell scope="row" size="sm">
              {b(key, { share: String(share_pct) })}
            </TableHeaderCell>
            <TableCell align="end" className="tabular-nums">
              {n(after.middle, 0)}
            </TableCell>
            <TableCell align="end" className="tabular-nums">
              {n(after.ahead_pct, 1)}
            </TableCell>
            <TableCell align="end" className="tabular-nums">
              {n(after.broke_pct, 1)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Why a good coin ruins who stakes too much: a win and a loss do not cancel, and the more is staked the less they do. */
export function HowmuchbetTrick({ setup }: { setup: HowmuchbetRequest }) {
  const w = useWords("sweet");
  const locale = useLocale();
  const hue = useChartHue();
  const { best_pct, even_pct } = figures({ ...setup, tosses: 0 });
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <GrowthView setup={setup} />
        <StaticLegend
          entries={[
            { key: "middle", label: w("middle"), color: hue(MIDDLE_HUE), marker: "stroke" },
            { key: "average", label: w("average"), color: hue(AVERAGE_HUE), marker: "stroke", dash: "6 4" },
          ]}
        />
        <figcaption className="text-center text-caption text-muted">
          {w("caption", {
            chance: String(setup.chance_pct),
            best: String(best_pct),
            even: formatNumber(even_pct, 1, locale),
          })}
        </figcaption>
      </figure>
      <p>{w("few")}</p>
      <SharesTable chance={setup.chance_pct} />
      <p>{w("twice")}</p>
    </>
  );
}
