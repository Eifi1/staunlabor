/**
 * The drawings of "Thrown or made up?": `RowsView`, the reader's row and the
 * thrown one as fields of heads and tails, their longest runs framed once the
 * answer is out; and `StandingCharts`, the chances of every longest run and
 * every count of switches in thrown rows of the length, a person's beside
 * them, the thrown rows counted on top, and where the two rows stand.
 *
 * Apart from `runs-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `runs-sections.tsx` the
 * text below it, and this file the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HEADS,
  PEOPLE_SWITCH,
  longestChances,
  measure,
  switchChances,
  type Measures,
  type Tally,
} from "./simulate/runs";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of heads, of tails, of a framed run and of a person. */
const HEADS_HUE = 1;
export const TAILS_HUE = 3;
const RUN_HUE = 5;
export const PERSON_HUE = 4;

/** A field's pitch and size, the margin round the drawing, a row's label line and the gap between the two rows. */
const PITCH = 14;
const CELL = 12;
const MARGIN = 4;
const LABEL = 15;
const GAP = 8;

/** The fields a line: twenty for a hundred tosses and fewer, twenty-five up to two hundred. */
function columnsOf(tosses: number): number {
  return tosses <= 100 ? Math.min(20, tosses) : 25;
}

/** One row as the drawing shows it: its tosses, how many it will have, its
 *  name, and whether its longest run is framed. */
interface Drawn {
  row: string;
  tosses: number;
  label: string;
  framed: boolean;
}

/** The frame round a run that may break across lines: one box a line. */
function runBoxes(m: Measures, columns: number): { x: number; y: number; w: number }[] {
  const out: { x: number; y: number; w: number }[] = [];
  let i = m.start;
  const end = m.start + m.longest;
  while (i < end) {
    const line = Math.floor(i / columns);
    const last = Math.min(end, (line + 1) * columns);
    out.push({ x: i % columns, y: line, w: last - i });
    i = last;
  }
  return out;
}

/** One row's block: its label, a field for every toss (written ones filled,
 *  the next one dashed), and its longest run framed. */
function RowBlock({ drawn, top, columns }: { drawn: Drawn; top: number; columns: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const face = { H: t("experiments.runs.face.heads"), T: t("experiments.runs.face.tails") };
  const m = measure(drawn.row);
  const fields = Array.from({ length: drawn.tosses }, (_, i) => i);
  return (
    <g>
      <text x={MARGIN} y={top + 10} fontSize={9} fontWeight={600} className="fill-current">
        {drawn.label}
      </text>
      {fields.map((i) => {
        const x = MARGIN + (i % columns) * PITCH;
        const y = top + LABEL + Math.floor(i / columns) * PITCH;
        const toss = drawn.row[i];
        if (toss === undefined) {
          const next = i === drawn.row.length;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={CELL}
              height={CELL}
              rx={2}
              fill="none"
              stroke="currentColor"
              strokeOpacity={next ? 0.9 : 0.3}
              strokeWidth={next ? 1.2 : 0.6}
              strokeDasharray={next ? "2 1.5" : undefined}
            />
          );
        }
        return (
          <g key={i}>
            <rect x={x} y={y} width={CELL} height={CELL} rx={2} fill={hue(toss === HEADS ? HEADS_HUE : TAILS_HUE)} />
            <text x={x + CELL / 2} y={y + 8.6} fontSize={7.5} textAnchor="middle" fill="white" fontWeight={600}>
              {face[toss as "H" | "T"]}
            </text>
          </g>
        );
      })}
      {drawn.framed &&
        m.longest > 0 &&
        runBoxes(m, columns).map((b) => (
          <rect
            key={`${b.x}-${b.y}`}
            x={MARGIN + b.x * PITCH - 1.5}
            y={top + LABEL + b.y * PITCH - 1.5}
            width={b.w * PITCH - (PITCH - CELL) + 3}
            height={CELL + 3}
            rx={3}
            fill="none"
            stroke={hue(RUN_HUE)}
            strokeWidth={2}
          />
        ))}
    </g>
  );
}

/** Rows of heads and tails, one block each (the page's two, the reader's
 *  above the thrown one; the preview's one): two hues and their letters, each
 *  row's longest run framed when it asks for it. */
export function RowsView({ blocks, tosses }: { blocks: readonly Drawn[]; tosses: number }) {
  const { t } = useTranslation();
  const columns = columnsOf(tosses);
  const lines = Math.ceil(tosses / columns);
  const block = LABEL + lines * PITCH;
  const width = 2 * MARGIN + columns * PITCH - (PITCH - CELL);
  const height = 2 * MARGIN + blocks.length * block + (blocks.length - 1) * GAP;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.runs.view_rows")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {blocks.map((drawn, k) => (
        <RowBlock key={drawn.label} drawn={drawn} top={MARGIN + k * (block + GAP)} columns={columns} />
      ))}
    </svg>
  );
}

/** Where the charts' axes run: the longest runs from 1 until thrown rows and a
 *  person's are both past their last thousandth, the switches four and a half
 *  spreads either side of the thrown and the person's means. */
function longestRange(tosses: number, marks: Marks): number {
  const thrown = longestChances(tosses);
  const person = longestChances(tosses, PEOPLE_SWITCH);
  let last = Math.min(tosses, Math.max(12, (marks.mine ?? 0) + 1, (marks.thrown ?? 0) + 1));
  for (let x = 0; x <= tosses; x++) if (thrown[x] > 1e-3 || person[x] > 1e-3) last = Math.max(last, x);
  return last;
}

function switchRange(tosses: number, marks: Marks): [number, number] {
  const pairs = Math.max(tosses - 1, 0);
  const spread = 4.5 * Math.sqrt(pairs) * 0.5;
  const shown = [marks.mine, marks.thrown].filter((m): m is number => m !== null);
  const low = Math.max(0, Math.min(Math.floor(pairs / 2 - spread), ...shown.map((m) => m - 2)));
  const high = Math.min(pairs, Math.max(Math.ceil(pairs * PEOPLE_SWITCH + spread), ...shown.map((m) => m + 6)));
  return [low, high];
}

/** What a chart marks: the two rows' values, where known. */
interface Marks {
  mine: number | null;
  thrown: number | null;
}

function StandingChart({
  rows,
  marks,
  axisTitle,
  counted,
  person,
}: {
  rows: { x: number; thrown: number; person: number; rows?: number }[];
  marks: Marks;
  axisTitle: string;
  counted: boolean;
  person: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.runs.stand.${key}`);
  const series = [
    { key: "thrown", label: s("series_thrown"), color: hue(TAILS_HUE), type: "bar" as const },
    ...(person
      ? [{ key: "person", label: s("series_person"), color: hue(PERSON_HUE), dashed: true, curve: "linear" as const }]
      : []),
    ...(counted
      ? [{ key: "rows", label: s("series_rows"), color: hue(RUN_HUE), dot: true, curve: "linear" as const }]
      : []),
  ];
  const references = [
    ...(marks.mine === null ? [] : [{ key: "mine", axis: "x", value: marks.mine, label: s("mark_mine") }]),
    ...(marks.thrown === null ? [] : [{ key: "thrown", axis: "x", value: marks.thrown, label: s("mark_thrown") }]),
  ];
  return (
    <div className="space-y-1">
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: s("axis_share"), format: (v) => formatNumber(v, 0, locale), includeZero: true }]}
        x={{ type: "category", key: "x", title: axisTitle }}
        references={references}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </div>
  );
}

/** The chances of every longest run and every count of switches in thrown rows
 *  of `tosses`, in per cent, a person's who switches six times in ten beside
 *  them (`person`), the counted rows' shares when there are any, and the rows'
 *  marks. */
export function StandingCharts({
  tosses,
  tally,
  person,
  longest,
  switches,
}: {
  tosses: number;
  tally: Tally | null;
  person: boolean;
  longest: Marks;
  switches: Marks;
}) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.runs.stand.${key}`);
  const counted = tally !== null && tally.rows > 0;
  // The marks as plain numbers, so the rows are worked out again only when one moves.
  const { mine: longMine, thrown: longThrown } = longest;
  const { mine: switchMine, thrown: switchThrown } = switches;
  const runRows = useMemo(() => {
    const thrown = longestChances(tosses);
    const people = longestChances(tosses, PEOPLE_SWITCH);
    const length = longestRange(tosses, { mine: longMine, thrown: longThrown });
    return Array.from({ length }, (_, i) => ({
      x: i + 1,
      thrown: 100 * thrown[i + 1],
      person: 100 * people[i + 1],
    }));
  }, [tosses, longMine, longThrown]);
  const switchRows = useMemo(() => {
    const thrown = switchChances(tosses);
    const people = switchChances(tosses, PEOPLE_SWITCH);
    const [low, high] = switchRange(tosses, { mine: switchMine, thrown: switchThrown });
    return Array.from({ length: high - low + 1 }, (_, i) => ({
      x: low + i,
      thrown: 100 * thrown[low + i],
      person: 100 * people[low + i],
    }));
  }, [tosses, switchMine, switchThrown]);
  const share = (counts: readonly number[], x: number) => (counted ? (100 * (counts[x] ?? 0)) / tally.rows : undefined);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <StandingChart
        rows={runRows.map((r) => ({ ...r, rows: share(tally?.longest ?? [], r.x) }))}
        marks={longest}
        axisTitle={s("axis_longest")}
        counted={counted}
        person={person}
      />
      <StandingChart
        rows={switchRows.map((r) => ({ ...r, rows: share(tally?.switches ?? [], r.x) }))}
        marks={switches}
        axisTitle={s("axis_switches")}
        counted={counted}
        person={person}
      />
    </div>
  );
}
