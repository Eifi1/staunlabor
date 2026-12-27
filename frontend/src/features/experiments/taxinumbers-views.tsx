/**
 * The drawings of the page "How many are there, if one saw five?": `FleetView`, the taxis met, their numbers on a line and
 * the bars under it; `TownsView`, what four rules guess in a thousand towns; `GapsView`, the gaps between the numbers.
 *
 * Apart from `taxinumbers-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `taxinumbers-sections.tsx` the text below it.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BINS, TOWNS, type Reading, type Trial } from "./simulate/taxinumbers";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: a number seen, the gap added to the largest, the reader's guess, the town's own number. */
export const SEEN_HUE = 0;
export const GAP_HUE = 1;
const GUESS_HUE = 2;
export const FLEET_HUE = 3;

/** The four rules, in the engine's order; their names are `experiments.taxinumbers.rules`. */
export const RULES = ["largest", "twice", "ends", "gap"] as const;

const WIDTH = 340;
/** A line's or a chart's ends across. */
const LEFT = 12;
const RIGHT = 328;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;

/** The first round number from `value` on, for a line's end. */
function roundEnd(value: number): number {
  const ten = 10 ** Math.floor(Math.log10(Math.max(10, value)));
  return ten * ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((step) => step * ten >= value) ?? 10);
}

/** A taxi from its side, its number on the sign on its roof. */
function Taxi({ x, y, number, largest }: { x: number; y: number; number: string; largest: boolean }) {
  const hue = useChartHue();
  return (
    <g transform={`translate(${x} ${y})`} data-testid="taxi">
      <path
        d="M 3 32 V 25 Q 3 22 7 22 H 12 L 18 15 H 42 L 49 22 H 54 Q 57 22 57 26 V 32 Z"
        fill={hue(SEEN_HUE)}
        fillOpacity={largest ? 0.75 : 0.3}
        stroke={hue(SEEN_HUE)}
      />
      <circle cx={16} cy={33} r={4.5} fill="currentColor" />
      <circle cx={45} cy={33} r={4.5} fill="currentColor" />
      <rect x={11} y={0} width={38} height={15} rx={3} fill="var(--bg-surface)" stroke={hue(SEEN_HUE)} />
      <text
        x={30}
        y={11.5}
        textAnchor="middle"
        fontSize={11.5}
        fill="var(--text-primary)"
        className="font-semibold tabular-nums"
      >
        {number}
      </text>
    </g>
  );
}

/** One bar under the line: its words above it, "?" while its value is held back. */
interface Bar {
  key: "largest" | "guess" | "rule" | "fleet";
  value: number | null;
  hue: number;
}

/** Where the line, its words and the first bar stand, and the bars' pitch. */
const LINE_Y = 106;
const BARS_Y = 128;
const PITCH = 26;

/**
 * The taxis in the order they were met, their numbers on a line from 0, and on the same scale as bars the largest number, the
 * reader's guess, the rule (the largest number and, in another hue, the mean gap) and the town's own number.
 */
export function FleetView({
  numbers,
  read,
  guess,
  shown,
  fleet,
}: {
  numbers: readonly number[];
  read: Reading;
  /** The reader's guess; null where nobody guesses. */
  guess: number | null;
  /** Whether the rule and the town's number are out. */
  shown: boolean;
  /** The town's taxis; null for numbers the reader typed. */
  fleet: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number) => formatNumber(value, 0, locale);
  const bars: Bar[] = [
    { key: "largest", value: read.largest, hue: SEEN_HUE },
    ...(guess === null ? [] : [{ key: "guess" as const, value: guess, hue: GUESS_HUE }]),
    { key: "rule", value: shown ? read.estimate : null, hue: SEEN_HUE },
    ...(fleet === null ? [] : [{ key: "fleet" as const, value: shown ? fleet : null, hue: FLEET_HUE }]),
  ];
  const end = roundEnd(Math.max(1.25 * read.largest, ...bars.map((bar) => bar.value ?? 0)));
  const across = (value: number) => ((RIGHT - LEFT) * value) / end;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${BARS_Y + PITCH * bars.length + 6}`}
      role="img"
      aria-label={t("experiments.taxinumbers.view", { numbers: numbers.map(n).join("; ") })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {numbers.map((number, i) => (
        <Taxi
          key={number}
          x={8 + 66 * (i % 5)}
          y={6 + 44 * Math.floor(i / 5)}
          number={String(number)}
          largest={number === read.largest}
        />
      ))}
      <line x1={LEFT} x2={RIGHT} y1={LINE_Y} y2={LINE_Y} stroke="currentColor" />
      {numbers.map((number) => (
        <circle key={number} cx={LEFT + across(number)} cy={LINE_Y} r={3.5} fill={hue(SEEN_HUE)} />
      ))}
      <g fontSize={11} className="fill-current tabular-nums">
        <text x={LEFT} y={LINE_Y + 15}>
          0
        </text>
        <text x={RIGHT} y={LINE_Y + 15} textAnchor="end">
          {n(end)}
        </text>
      </g>
      {bars.map((bar, i) => (
        <g key={bar.key} transform={`translate(${LEFT} ${BARS_Y + PITCH * i})`}>
          <text y={9} fontSize={11.5} fill="var(--text-primary)" className="tabular-nums">
            {t(`experiments.taxinumbers.bars.${bar.key}`, { value: bar.value === null ? "?" : n(bar.value) })}
          </text>
          {bar.value !== null && (
            <rect
              y={13}
              width={across(bar.key === "rule" ? read.largest : bar.value)}
              height={7}
              fill={hue(bar.hue)}
              fillOpacity={bar.key === "rule" ? 0.45 : 1}
            />
          )}
          {bar.key === "rule" && shown && (
            <rect x={across(read.largest)} y={13} width={across(read.gap)} height={7} fill={hue(GAP_HUE)} />
          )}
        </g>
      ))}
    </svg>
  );
}

/** A rule's row: its words, its bars, the space under them. */
const ROW = { words: 15, bars: 36, all: 58 } as const;

/** What the four rules guess in a thousand towns of one size: how many guesses fall where, from 0 to twice the fleet. */
export function TownsView({ taxis, towns }: { taxis: number; towns: Trial }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number) => formatNumber(value, 0, locale);
  const most = Math.max(...towns.bars.flat());
  const wide = (RIGHT - LEFT) / BINS;
  const foot = 6 + ROW.all * RULES.length;
  const middle = (LEFT + RIGHT) / 2;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${foot + 16}`}
      role="img"
      aria-label={t("experiments.taxinumbers.view_towns", { towns: n(TOWNS), taxis: n(taxis) })}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {RULES.map((rule, i) => {
        const base = 6 + ROW.all * i + ROW.words + ROW.bars;
        const { mean, miss } = towns.rules[i];
        return (
          <g key={rule}>
            <g fontSize={11} fill="var(--text-primary)" className="tabular-nums">
              <text x={LEFT} y={base - ROW.bars - 5}>
                {t(`experiments.taxinumbers.rules.${rule}`)}
              </text>
              <text x={RIGHT} y={base - ROW.bars - 5} textAnchor="end">
                {`Ø ${n(mean)} · ± ${n(miss)}`}
              </text>
            </g>
            {towns.bars[i].map((count, bin) =>
              count === 0 ? null : (
                <rect
                  key={bin}
                  x={LEFT + bin * wide + 0.4}
                  y={base - (ROW.bars * count) / most}
                  width={wide - 0.8}
                  height={(ROW.bars * count) / most}
                  fill={hue(rule === "gap" ? GAP_HUE : SEEN_HUE)}
                />
              ),
            )}
            <line x1={LEFT} x2={RIGHT} y1={base} y2={base} stroke="currentColor" strokeOpacity={0.5} />
            <line
              x1={middle}
              x2={middle}
              y1={base - ROW.bars}
              y2={base}
              stroke={hue(FLEET_HUE)}
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
          </g>
        );
      })}
      <g fontSize={11} className="fill-current tabular-nums">
        <text x={LEFT} y={foot + 8}>
          0
        </text>
        <text x={middle} y={foot + 8} textAnchor="middle">
          {n(taxis)}
        </text>
        <text x={RIGHT} y={foot + 8} textAnchor="end">
          {n(2 * taxis)}
        </text>
      </g>
    </svg>
  );
}

/** The gaps' drawing: the bars' foot and the tallest bar. */
const GAPS = { foot: 146, tall: 112, height: 168 } as const;

/** The gap below each number seen as a bar, their mean as a line, and beyond the largest one more bar of that height. */
export function GapsView({ numbers, read }: { numbers: readonly number[]; read: Reading }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ordered = [...numbers].sort((a, b) => a - b);
  const pitch = (RIGHT - LEFT) / (ordered.length + 1);
  const wide = Math.min(30, pitch - 6);
  const up = (gap: number) => (GAPS.tall * gap) / Math.max(1, ...read.gaps);
  const at = (i: number) => LEFT + pitch * (i + 0.5);
  const mean = GAPS.foot - up(read.gap);
  /** The foot of the number over a bar: above the dashed line where that would run through it. */
  const over = (gap: number) => {
    const y = GAPS.foot - up(gap) - 5;
    return mean < y + 3 && mean > y - 12 ? mean - 5 : y;
  };
  const last = ordered.length;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${GAPS.height}`}
      role="img"
      aria-label={t("experiments.taxinumbers.view_gaps")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {read.gaps.map((gap, i) => (
        <rect
          key={ordered[i]}
          x={at(i) - wide / 2}
          y={GAPS.foot - up(gap)}
          width={wide}
          height={up(gap)}
          fill={hue(SEEN_HUE)}
        />
      ))}
      <rect
        x={at(last) - wide / 2}
        y={mean}
        width={wide}
        height={up(read.gap)}
        fill={hue(GAP_HUE)}
        fillOpacity={0.4}
        stroke={hue(GAP_HUE)}
        strokeDasharray="4 3"
      />
      <line x1={LEFT} x2={RIGHT} y1={GAPS.foot} y2={GAPS.foot} stroke="currentColor" />
      <line x1={LEFT} x2={RIGHT} y1={mean} y2={mean} stroke={hue(GAP_HUE)} strokeWidth={1.5} strokeDasharray="4 3" />
      <g fontSize={11} textAnchor="middle" fill="var(--text-primary)" className="tabular-nums">
        {read.gaps.map((gap, i) => (
          <text key={ordered[i]} x={at(i)} y={over(gap)} style={HALO}>
            {String(gap)}
          </text>
        ))}
        <text x={at(last)} y={mean - 5} style={HALO}>
          {formatNumber(read.gap, 0, locale)}
        </text>
        {ordered.map((number, i) => (
          <text key={number} x={at(i)} y={GAPS.foot + 14}>
            {String(number)}
          </text>
        ))}
        <text x={at(last)} y={GAPS.foot + 14}>
          ?
        </text>
      </g>
    </svg>
  );
}
