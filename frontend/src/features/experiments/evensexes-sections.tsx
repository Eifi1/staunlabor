/**
 * The text below the play of as many males as females: `EvensexesModel`, `EvensexesComputed`, `EvensexesTrick`.
 *
 * Apart from `evensexes-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `evensexes-views.tsx` the drawings.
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
import { FEMALE_HUE, MALE_HUE, WorthChart } from "./evensexes-views";
import { exhibitEntry } from "./exhibits";
import { figShare, type Setup } from "./simulate/evensexes";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.evensexes.${part}.${key}`, values);
}

/** The neighbours, each with the sentence that leads to it. */
const LINKS = ["firstgirl", "drift"] as const;
/** The mothers in one fig that the table lists. */
const MOTHERS = [1, 2, 5, 20] as const;

/** The best share of sons for some numbers of mothers in one fig. */
function FigTable() {
  const w = useWords("table");
  const locale = useLocale();
  return (
    <Table density="compact" aria-label={w("name")}>
      <TableHead>
        <TableRow>
          <TableHeaderCell>{w("mothers")}</TableHeaderCell>
          <TableHeaderCell align="end">{w("sons")}</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {MOTHERS.map((mothers) => (
          <TableRow key={mothers}>
            <TableHeaderCell scope="row" size="sm">
              {formatNumber(mothers, 0, locale)}
            </TableHeaderCell>
            <TableCell align="end" className="tabular-nums">
              {formatNumber(100 * figShare(mothers), 1, locale)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function EvensexesModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const share = { tex: "x", meaning: s("x") };
  const son = { tex: "s", meaning: s("s") };
  const daughter = { tex: "d", meaning: s("d") };
  const balance = { tex: "x^*", meaning: s("balance") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`M\,s = F\,d = N`}
        reads={m("same")}
        symbols={[
          { tex: "M", meaning: s("M") },
          { tex: "F", meaning: s("F") },
          { tex: "N", meaning: s("N") },
          son,
          daughter,
        ]}
      />
      <Equation
        tex={String.raw`s = \frac{1}{x}, \quad d = \frac{1}{1 - x}`}
        reads={m("each")}
        symbols={[son, daughter, share]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \frac{s}{k} &= d \\ x^* &= \frac{1}{1 + k} \end{aligned}`}
        reads={m("cost")}
        symbols={[son, daughter, { tex: "k", meaning: s("k") }, balance]}
      />
      <p>{m("spreads")}</p>
      <p>{m("chromosomes")}</p>
      <Equation
        tex={String.raw`x^* = \frac{n - 1}{2n} \cdot \frac{4n - 2}{4n - 1}`}
        reads={m("fig")}
        symbols={[balance, { tex: "n", meaning: s("n") }]}
      />
      <FigTable />
      <p>{m("wasps")}</p>
      {LINKS.map((exhibit) => (
        <p key={exhibit}>
          {m(`${exhibit}_link`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function EvensexesComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("herd")}</p>
      <p>{c("pace")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Why the rarer sex pays, for the cost the reader has set. */
export function EvensexesTrick({ setup }: { setup: Setup }) {
  const w = useWords("sweet");
  const l = useWords("legend");
  const hue = useChartHue();
  const locale = useLocale();
  const stroke = "stroke" as const;
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("harem")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <WorthChart cost={setup.cost} />
        <StaticLegend
          entries={[
            { key: "son", label: l("son"), color: hue(MALE_HUE), marker: stroke },
            { key: "daughter", label: l("daughter"), color: hue(FEMALE_HUE), marker: stroke },
          ]}
        />
        <figcaption className="text-center text-caption text-muted">
          {w("caption", { cost: formatNumber(setup.cost, 1, locale) })}
        </figcaption>
      </figure>
      <p>{w("herd")}</p>
      <p>{w("flies")}</p>
    </>
  );
}
