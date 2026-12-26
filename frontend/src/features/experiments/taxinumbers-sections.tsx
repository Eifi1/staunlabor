/**
 * The text below the play of "How many are there, if one saw five?": `TaxinumbersModel`, `TaxinumbersComputed`,
 * `TaxinumbersTrick`.
 *
 * Apart from `taxinumbers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `taxinumbers-views.tsx` the drawings.
 */

import { useMemo } from "react";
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
  seriesLegendEntries,
} from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { exhibitEntry } from "./exhibits";
import { HISTORY, MOST_SEEN, exact, type Reading } from "./simulate/taxinumbers";
import { FLEET_HUE, GAP_HUE, GapsView, RULES, SEEN_HUE } from "./taxinumbers-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.taxinumbers.${part}.${key}`, values);
}

/** The symbols several formulas share. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    taxis: { tex: "N", meaning: s("N") },
    seen: { tex: "k", meaning: s("k") },
    largest: { tex: "m", meaning: s("m") },
    guess: { tex: String.raw`\hat N`, meaning: s("guess") },
  };
}

/** Tanks built in three months: by serial numbers, by the usual intelligence, by the records. */
function HistoryTable() {
  const h = useWords("history");
  const locale = useLocale();
  const month = (year: number, of: number) =>
    new Date(Date.UTC(year, of - 1, 1)).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <Table density="compact" aria-label={h("table")}>
      <TableHead>
        <TableRow>
          <TableHeaderCell>{h("month")}</TableHeaderCell>
          <TableHeaderCell align="end">{h("numbers")}</TableHeaderCell>
          <TableHeaderCell align="end">{h("agents")}</TableHeaderCell>
          <TableHeaderCell align="end">{h("records")}</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {HISTORY.map(([year, of, ...counts]) => (
          <TableRow key={year}>
            <TableHeaderCell scope="row" size="sm">
              {month(year, of)}
            </TableHeaderCell>
            {counts.map((count, i) => (
              <TableCell key={i} align="end" className="tabular-nums">
                {formatNumber(count, 0, locale)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function TaxinumbersModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const { s, taxis, seen, largest, guess } = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\mathrm{E}(m) = \frac{k}{k+1}\,(N+1)`}
        reads={m("expected")}
        symbols={[{ tex: String.raw`\mathrm{E}(m)`, meaning: s("Em") }, seen, taxis]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \hat N &= m + \frac{m-k}{k} \\ &= m + \frac{m}{k} - 1 \end{aligned}`}
        reads={m("rule")}
        symbols={[guess, largest, seen]}
      />
      <Equation
        tex={String.raw`\sigma = \sqrt{\frac{(N-k)(N+1)}{k\,(k+2)}}`}
        reads={m("spread")}
        symbols={[{ tex: String.raw`\sigma`, meaning: s("sigma") }, taxis, seen]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{m}{N}\cdot\frac{m-1}{N-1}\cdots\frac{m-k+1}{N-k+1} \\ \ge \frac{1}{20} \end{gathered}`}
        reads={m("limit")}
        symbols={[largest, taxis, seen]}
      />
      <p>{m("history")}</p>
      <HistoryTable />
      <p>{m("sober")}</p>
      <p>{m("turing")}</p>
      <p>{m("real")}</p>
      <p>
        {m("guess_link")} <TextLink href={exhibitEntry("guess").path}>{t("experiments.exhibits.guess.title")}</TextLink>
      </p>
      <p>
        {m("album_link")} <TextLink href={exhibitEntry("album").path}>{t("experiments.exhibits.album.title")}</TextLink>
      </p>
    </>
  );
}

export function TaxinumbersComputed() {
  const c = useWords("computed");
  const { s, taxis } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`z = \lfloor (N - j)\,u \rfloor + 1`}
        reads={c("draw")}
        symbols={[{ tex: "z", meaning: s("z") }, taxis, { tex: "j", meaning: s("j") }, { tex: "u", meaning: s("u") }]}
      />
      <p>{c("towns")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The four rules' typical miss against the taxis seen. */
function MissChart({ taxis }: { taxis: number }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: MOST_SEEN }, (_, i) => {
        const [largest, twice, ends, gap] = exact(taxis, i + 1).map((rule) => rule.miss);
        return { x: i + 1, largest, twice, ends, gap };
      }),
    [taxis],
  );
  const colours = { largest: SEEN_HUE, twice: 2, ends: FLEET_HUE, gap: GAP_HUE };
  const series = RULES.map((rule) => ({
    key: rule,
    label: t(`experiments.taxinumbers.rules.${rule}`),
    color: hue(colours[rule]),
    // The largest number alone and the two ends all but coincide: one of them is dashed.
    dashed: rule === "ends",
  }));
  const whole = (value: number) => formatNumber(value, 0, locale);
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: w("miss"), includeZero: true, format: whole }]}
        x={{ key: "x", title: w("seen"), format: whole }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

export function TaxinumbersTrick({
  numbers,
  read,
  taxis,
}: {
  numbers: readonly number[];
  read: Reading;
  /** The taxis in each of the thousand towns. */
  taxis: number;
}) {
  const w = useWords("sweet");
  const locale = useLocale();
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <GapsView numbers={numbers} read={read} />
        <figcaption className="text-center text-caption text-muted">{w("gaps")}</figcaption>
      </figure>
      <p>{w("why")}</p>
      <p>{w("small")}</p>
      <p>{w("compare")}</p>
      <p className="text-sm text-secondary">{w("chart", { taxis: formatNumber(taxis, 0, locale) })}</p>
      <MissChart taxis={taxis} />
    </>
  );
}
