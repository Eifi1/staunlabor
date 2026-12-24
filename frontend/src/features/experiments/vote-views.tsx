/**
 * The drawings of the page "Three counts, three winners": `BallotsView` (the six kinds of ballot and how
 * many there are of each), `CountsView` (the three counts and the duels), `WeightChart` (what each
 * destination scores by the worth of a second place) and `CirclesChart` (elections by lot).
 *
 * Apart from `vote-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DUELS, ORDERS, weighted, type Setup, type VoteFigures } from "./simulate/vote";
import { STAGE, VIEW_FRAME } from "./stage";

/** The three destinations' colours, the mountain's, the lake's and the town's. */
const HUES = [3, 1, 2] as const;
const CHOICES = [0, 1, 2] as const;

/** The destinations' names, in the order of the engine's A, B and C. */
export function useNames(): string[] {
  const { t } = useTranslation();
  return ["mountain", "lake", "town"].map((key) => t(`experiments.vote.names.${key}`));
}

function Frame({ label, height, children }: { label: string; height: number; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 560 ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {children}
    </svg>
  );
}

/** Three ballots a row: a cell's width and height, and in it the count's right edge and the paper. */
const BALLOT = {
  height: 212,
  x: 8,
  y: 10,
  across: 183,
  down: 100,
  count: 54,
  paper: 62,
  width: 118,
  tall: 88,
} as const;

/** The six orders as ballots; a kind nobody handed in is faint. */
export function BallotsView({ votes }: { votes: readonly number[] }) {
  const { t } = useTranslation();
  const names = useNames();
  const hue = useChartHue();
  const { x, y, across, down, count, paper, width, tall } = BALLOT;
  return (
    <Frame label={t("experiments.vote.view.ballots")} height={BALLOT.height}>
      {ORDERS.map((order, k) => (
        <g
          key={k}
          data-testid={`ballot-${k}`}
          transform={`translate(${x + across * (k % 3)} ${y + down * Math.floor(k / 3)})`}
          opacity={votes[k] === 0 ? 0.4 : 1}
          className="fill-current"
        >
          <text x={count} y={tall / 2 + 7} textAnchor="end" fontSize={20}>
            {votes[k]} ×
          </text>
          <rect x={paper} width={width} height={tall} rx={4} fill="var(--bg-surface)" stroke="currentColor" />
          {order.map((choice, place) => (
            <g key={place} transform={`translate(${paper} ${22 + 25 * place})`} fontSize={14}>
              <text x={8}>{place + 1}.</text>
              <circle cx={32} cy={-5} r={6} fill={hue(HUES[choice])} />
              <text x={44}>{names[choice]}</text>
            </g>
          ))}
        </g>
      ))}
    </Frame>
  );
}

/** Four panels, two a row: their size, and where a row's words, its bar and its foot stand. */
const PANEL = { height: 330, x: 10, y: 10, across: 278, down: 160, width: 262, tall: 150 } as const;
const ROW = { first: 50, down: 29, words: 12, bar: 92, longest: 104, thick: 13, foot: 138 } as const;
/** A duel's bar between its two names. */
const DUEL = { bar: 88, length: 86, thick: 7 } as const;

function Panel({ at, title, note, children }: { at: number; title: string; note: string; children: ReactNode }) {
  const { x, y, across, down, width, tall } = PANEL;
  return (
    <g
      data-testid={`panel-${at}`}
      transform={`translate(${x + across * (at % 2)} ${y + down * Math.floor(at / 2)})`}
      className="fill-current"
      fontSize={14}
    >
      <rect width={width} height={tall} rx={6} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      <text x={ROW.words} y={22} fontWeight={600}>
        {title}
      </text>
      {children}
      <text x={ROW.words} y={ROW.foot} fontSize={12.5}>
        {note}
      </text>
    </g>
  );
}

/** One count: a bar for each destination, the winner in bold with a tick; `out` is faint, with its first votes. */
function Bars({ scores, most, winner, out }: { scores: number[]; most: number; winner: number | null; out?: number }) {
  const names = useNames();
  const hue = useChartHue();
  return CHOICES.map((k) => {
    const length = (ROW.longest * scores[k]) / most;
    return (
      <g
        key={k}
        transform={`translate(0 ${ROW.first + ROW.down * k})`}
        opacity={k === out ? 0.5 : 1}
        fontWeight={k === winner ? 700 : 400}
      >
        <text x={ROW.words}>{names[k]}</text>
        <rect x={ROW.bar} y={-ROW.thick + 1} width={length} height={ROW.thick} fill={hue(HUES[k])} />
        <text x={ROW.bar + length + 6}>{`${scores[k]}${k === winner ? " ✓" : ""}`}</text>
      </g>
    );
  });
}

/** Each destination against each other one: the winner's name in bold, the bar parted by the ballots. */
function Duels({ shown }: { shown: VoteFigures }) {
  const names = useNames();
  const hue = useChartHue();
  const { bar, length, thick } = DUEL;
  return DUELS.map(([one, other], k) => {
    const [mine, theirs] = [shown.ahead[k], shown.ballots - shown.ahead[k]];
    const part = (length * mine) / shown.ballots;
    return (
      <g key={k} transform={`translate(0 ${ROW.first + ROW.down * k})`}>
        <text x={ROW.words} fontWeight={mine > theirs ? 700 : 400}>
          {names[one]}
        </text>
        <text x={PANEL.width - ROW.words} textAnchor="end" fontWeight={theirs > mine ? 700 : 400}>
          {names[other]}
        </text>
        <g fontSize={12.5}>
          <text x={bar} y={-6}>
            {mine}
          </text>
          <text x={bar + length} y={-6} textAnchor="end">
            {theirs}
          </text>
        </g>
        <rect x={bar} y={-2} width={part} height={thick} fill={hue(HUES[one])} />
        <rect x={bar + part} y={-2} width={length - part} height={thick} fill={hue(HUES[other])} />
      </g>
    );
  });
}

/** The run-off's bars: the second round where there is one, the first otherwise. */
function finalScores(f: VoteFigures): number[] {
  if (f.finalists.length === 0) return f.firsts;
  const [one, other] = f.finalists;
  // Each duel is kept from one side: of the mountain and the town, from the town's.
  const mine = other === one + 1 ? f.ahead[one] : f.ballots - f.ahead[other];
  return f.firsts.map((n, k) => (k === one ? mine : k === other ? f.ballots - mine : n));
}

/** What each panel says under its rows. */
function useNotes(f: VoteFigures): [string, string, string, string] {
  const { t } = useTranslation();
  const names = useNames();
  const n = (key: string, name?: string) => t(`experiments.vote.panel.${key}`, { name });
  const out = CHOICES.find((k) => !f.finalists.includes(k));
  const second = f.finalists.length > 0;
  const runoff = second
    ? n(f.by_runoff === null ? "final_tied" : "final", names[out ?? 0])
    : n(f.by_runoff === null ? "who_meets" : "at_once");
  return [
    n(f.by_most === null ? "tied" : "most_note"),
    runoff,
    n(f.by_points === null ? "tied" : "points_note"),
    f.champion !== null ? n("champion", names[f.champion]) : n(f.circle === 0 ? "nobody" : "circle"),
  ];
}

/** The three counts and the duels; `count` of the four panels are shown, all of them on the page. */
export function CountsView({ shown, count = 4 }: { shown: VoteFigures; count?: number }) {
  const { t } = useTranslation();
  const notes = useNotes(shown);
  const { firsts, points, ballots, finalists } = shown;
  const out = finalists.length > 0 ? CHOICES.find((k) => !finalists.includes(k)) : undefined;
  const rows = [
    <Bars key="most" scores={firsts} most={ballots} winner={shown.by_most} />,
    <Bars key="runoff" scores={finalScores(shown)} most={ballots} winner={shown.by_runoff} out={out} />,
    <Bars key="points" scores={points} most={2 * ballots} winner={shown.by_points} />,
    <Duels key="duels" shown={shown} />,
  ];
  return (
    <Frame label={t("experiments.vote.view.counts")} height={PANEL.height}>
      {(["most", "runoff", "points", "duels"] as const).slice(0, count).map((key, k) => (
        <Panel key={key} at={k} title={t(`experiments.vote.panel.${key}`)} note={notes[k]}>
          {rows[k]}
        </Panel>
      ))}
    </Frame>
  );
}

/** What each destination scores, over the worth of a second place. */
export function WeightChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const names = useNames();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.vote.chart.${key}`);
  const rows = weighted(setup).map(([worth, a, b, d]) => ({ worth, a, b, d }));
  const series = (["a", "b", "d"] as const).map((key, k) => ({ key, label: names[k], color: hue(HUES[k]) }));
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("score"), format: (v) => formatNumber(v, 0, locale), includeZero: true }]}
        x={{ key: "worth", title: c("worth"), format: (v) => formatNumber(v, 2, locale) }}
        references={[{ axis: "x", value: 0.5, label: c("points") }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

/** The share of circles among the elections drawn so far, and what it is reckoned to be, both in per cent. */
export function CirclesChart({ rows, expected }: { rows: { elections: number; share: number }[]; expected: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.vote.chart.${key}`);
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "share", label: c("share"), color: hue(4) }]}
      axes={[{ id: "y", title: c("share"), format: (v) => formatNumber(v, 0, locale), includeZero: true }]}
      x={{ key: "elections", title: c("elections"), format: (v) => formatNumber(v, 0, locale) }}
      references={[{ axis: "y", value: expected, label: c("expected") }]}
      animationMs={0}
    />
  );
}
