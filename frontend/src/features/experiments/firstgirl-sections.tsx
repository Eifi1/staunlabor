/**
 * The text below the play of "How many children until a girl?": `FirstgirlModel`, `FirstgirlComputed`, `FirstgirlTrick`.
 *
 * Apart from `firstgirl-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `firstgirl-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow, TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry } from "./exhibits";
import { BirthsView } from "./firstgirl-views";
import { RULES, expected, type Setup, type Village } from "./simulate/firstgirl";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.firstgirl.${part}.${key}`, values);
}

/** The four rules side by side, for the ceiling and the chance the reader has set: only one column does not care for the rule. */
function RulesTable({ setup }: { setup: Setup }) {
  const w = useWords("table");
  const rules = useWords("rules");
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 1, locale);
  return (
    <Table density="compact" aria-label={w("name")}>
      <TableHead>
        <TableRow>
          <TableHeaderCell>{w("rule")}</TableHeaderCell>
          <TableHeaderCell align="end">{w("size")}</TableHeaderCell>
          <TableHeaderCell align="end">{w("by_family")}</TableHeaderCell>
          <TableHeaderCell align="end">{w("by_child")}</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {RULES.map((rule) => {
          const due = expected(rule, setup.most, setup.girl_pct);
          return (
            <TableRow key={rule}>
              <TableHeaderCell scope="row" size="sm">
                {rules(rule)}
              </TableHeaderCell>
              {[due.size, 100 * due.by_family, 100 * due.by_child].map((value, i) => (
                <TableCell key={i} align="end" className="tabular-nums">
                  {n(value)}
                </TableCell>
              ))}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

export function FirstgirlModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const chance = { tex: "p", meaning: s("p") };
  const size = { tex: "E[N]", meaning: s("N") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`E[M] = p \cdot E[N]`}
        reads={m("wald")}
        symbols={[{ tex: "E[M]", meaning: s("M") }, size, chance]}
      />
      <Equation
        tex={String.raw`P(n) = (1-p)^{n-1}\, p`}
        reads={m("geometric")}
        symbols={[{ tex: "P(n)", meaning: s("P") }, { tex: "n", meaning: s("n") }, chance]}
      />
      <Equation tex={String.raw`E[N] = \frac{1}{p}`} reads={m("size")} symbols={[size, chance]} />
      <Equation
        tex={String.raw`\begin{aligned} \bar a &= \tfrac12 \cdot 1 + \tfrac14 \cdot \tfrac12 + \tfrac18 \cdot \tfrac13 + \cdots \\ &= \ln 2 \end{aligned}`}
        reads={m("own")}
        symbols={[{ tex: String.raw`\bar a`, meaning: s("a") }]}
      />
      <p>{m("siblings")}</p>
      <p>{m("ceiling")}</p>
      <p>{m("natural")}</p>
      <p>{m("couples")}</p>
      <p>{m("real")}</p>
      <p>
        {m("game_link")}{" "}
        <TextLink href={exhibitEntry("stpetersburg").path}>{t("experiments.exhibits.stpetersburg.title")}</TextLink>
      </p>
      <p>
        {m("runs_link")} <TextLink href={exhibitEntry("runs").path}>{t("experiments.exhibits.runs.title")}</TextLink>
      </p>
    </>
  );
}

export function FirstgirlComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("drawn")}</p>
      <p>{c("exact")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Why no rule moves the share: at every birth half of the children are girls, whoever comes to have that birth. */
export function FirstgirlTrick({ found, setup }: { found: Village; setup: Setup }) {
  const w = useWords("sweet");
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <BirthsView found={found} />
        <figcaption className="text-center text-caption text-muted">
          {w("caption", { families: n(setup.families) })}
        </figcaption>
      </figure>
      <p>{w("next")}</p>
      <p>{w("families")}</p>
      <RulesTable setup={setup} />
      <p>{w("table", { most: n(setup.most), chance: n(setup.girl_pct, 1) })}</p>
    </>
  );
}
