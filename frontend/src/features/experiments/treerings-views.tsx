/**
 * The drawings of the calendar in the wood: `MatchView`, `CalendarView`, `ChainView`.
 *
 * The page (`treerings-page.tsx`) holds the state and the play, `treerings-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/treerings.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { EDGE, indices, LAST_YEAR, NOTABLE_T, WOODS, type Match } from "./simulate/treerings";
import { STAGE, VIEW_FRAME } from "./stage";

const CALENDAR_HUE = 0;
const WOOD_HUE = 1;

type Xy = readonly [number, number];
const path = (at: readonly Xy[]) => at.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The round years, every `step`, that lie from `from` to `to` years before the living tree's last ring. */
function yearTicks(from: number, to: number, step: number): number[] {
  const first = Math.floor((LAST_YEAR - Math.max(0, from)) / step) * step;
  const ticks: number[] = [];
  for (let year = first; year >= LAST_YEAR - to; year -= step) ticks.push(year);
  return ticks;
}

/** The match in its own units: the board above, the two curves below, and the years at the foot. */
const MATCH = { width: 420, height: 248, left: 10, right: 410, board: 28, boardFoot: 64, top: 78, foot: 200 } as const;
/** So many years stand free on either side of the wood in hand; one round year in twenty is written. */
const FREE = 10;
const TICK = 20;
/** The middle of the values, ln 100, and how far from it the picture reaches. */
const MIDDLE = Math.log(100);
const SWING = 1.25;

/**
 * The wood in hand, and under it its ring widths over the calendar's, each width set against its neighbours'. The wood stays in the
 * middle and the years pass under it, the latest at the right. The board's rings are drawn as thick as they grew, so they do not stand
 * above their years; the curves do.
 */
export function MatchView({
  wood,
  widths,
  held,
  lag,
}: {
  /** The wood's number, the living tree being 1. */
  wood: number;
  widths: readonly number[];
  /** The calendar's values, from `EDGE` years before the living tree's last ring back. */
  held: readonly number[];
  lag: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const m = (key: string, values?: Record<string, string>) => t(`experiments.treerings.match.${key}`, values);
  const { left, right, top, foot, board, boardFoot } = MATCH;
  const rings = widths.length;
  const year = (right - left) / (rings + 2 * FREE);
  const x = (back: number) => right - (back - lag + FREE) * year;
  const y = (value: number) => (top + foot) / 2 - ((value - MIDDLE) / SWING) * ((foot - top) / 2);
  const inSight = (back: number) => back >= lag - FREE && back <= lag + rings + FREE;
  const calendarLine = held
    .map((value, i): Xy => [i + EDGE, value])
    .filter(([back]) => inSight(back))
    .map(([back, value]): Xy => [x(back), y(value)]);
  const woodLine = indices(widths).map((value, i): Xy => [x(lag + EDGE + i), y(value)]);
  const bark = x(lag - 0.5);
  const pith = x(lag + rings - 0.5);
  const thickness = widths.reduce((total, width) => total + width, 0);
  const edges: number[] = [];
  widths.reduce((grown, width) => {
    edges.push(bark - ((grown + width) / thickness) * (bark - pith));
    return grown + width;
  }, 0);
  return (
    <svg
      viewBox={`0 0 ${MATCH.width} ${MATCH.height}`}
      role="img"
      aria-label={t("experiments.treerings.view_match")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={pith} y={board - 9} fontSize={14} fontWeight={600} className="fill-current">
        {m("wood", { wood: String(wood) })}
      </text>
      <text x={bark} y={board - 9} fontSize={13} textAnchor="end" className="fill-current">
        {m("last", { year: String(LAST_YEAR - lag) })}
      </text>
      <rect
        x={pith}
        y={board}
        width={bark - pith}
        height={boardFoot - board}
        fill={hue(WOOD_HUE)}
        fillOpacity={0.22}
        stroke={hue(WOOD_HUE)}
      />
      <path
        d={edges
          .slice(0, -1)
          .map((edge) => `M${edge.toFixed(1)},${board} V${boardFoot}`)
          .join(" ")}
        stroke={hue(WOOD_HUE)}
        strokeWidth={0.9}
      />
      {yearTicks(lag - FREE, lag + rings + FREE, TICK).map((tick) => {
        const at = x(LAST_YEAR - tick);
        return (
          <g key={tick}>
            <line x1={at} y1={top} x2={at} y2={foot + 4} stroke="currentColor" strokeOpacity={0.25} />
            {at > left + 14 && at < right - 14 && (
              <text x={at} y={foot + 17} fontSize={11} textAnchor="middle" className="fill-current">
                {tick}
              </text>
            )}
          </g>
        );
      })}
      <path d={path(calendarLine)} fill="none" stroke={hue(CALENDAR_HUE)} strokeWidth={1.8} />
      <path d={path(woodLine)} fill="none" stroke={hue(WOOD_HUE)} strokeWidth={1.8} />
      <Key at={left + 4} hue={hue(CALENDAR_HUE)} says={m("calendar")} />
      <Key at={(left + right) / 2} hue={hue(WOOD_HUE)} says={m("hand")} />
    </svg>
  );
}

/** What a curve's colour stands for, at the match's foot. */
function Key({ at, hue, says }: { at: number; hue: string; says: string }) {
  const y = MATCH.height - 12;
  return (
    <g>
      <line x1={at} y1={y - 4} x2={at + 18} y2={y - 4} stroke={hue} strokeWidth={3} />
      <text x={at + 24} y={y} fontSize={12} className="fill-current">
        {says}
      </text>
    </g>
  );
}

/** The whole calendar in its own units: t above, a row for each wood below. */
const WHOLE = {
  width: 420,
  height: 246,
  left: 34,
  right: 408,
  top: 26,
  foot: 122,
  rows: 134,
  row: 17,
  bar: 11,
} as const;
/** The t written at the left: naught, the limit of 1973, and the round ones. */
const T_TICKS = [0, NOTABLE_T, 10, 20] as const;

/** So many years apart are the round years written along a calendar of `span` years. */
const stepFor = (span: number) => (span <= 130 ? 20 : span <= 350 ? 50 : 100);

/**
 * The calendar from its oldest possible year to the living tree's last ring. Above, t for every position of the wood in hand, over the
 * year its last ring would have; dashed, 3.5. Below, the woods fixed so far as bars, and dashed the one in hand.
 */
export function CalendarView({
  rings,
  found,
  placed,
  hand,
}: {
  rings: number;
  /** The wood in hand at every position. */
  found: readonly Match[];
  placed: readonly number[];
  /** Where the wood in hand lies; the last one fixed, once all are. */
  hand: Match;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot, rows, row, bar } = WHOLE;
  const span = found.length - 1 + rings;
  const x = (back: number) => right - (back / span) * (right - left);
  const ts = found.map((match) => match.t);
  const high = Math.max(6, ...ts) + 0.5;
  const low = Math.min(-4, ...ts);
  const y = (value: number) => foot - ((value - low) / (high - low)) * (foot - top);
  const bars = placed.length < WOODS ? [...placed, hand.lag] : placed;
  const base = rows + WOODS * row;
  return (
    <svg
      viewBox={`0 0 ${WHOLE.width} ${WHOLE.height}`}
      role="img"
      aria-label={t("experiments.treerings.view_calendar")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={15} fontSize={12} className="fill-current">
        {t("experiments.treerings.whole.axis")}
      </text>
      {T_TICKS.filter((value) => value <= high).map((value) => (
        <g key={value}>
          <line
            x1={left}
            y1={y(value)}
            x2={right}
            y2={y(value)}
            stroke="currentColor"
            strokeOpacity={value === NOTABLE_T ? 0.9 : 0.3}
            strokeDasharray={value === NOTABLE_T ? "5 3" : undefined}
          />
          <text x={left - 5} y={y(value) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(value, value === NOTABLE_T ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {yearTicks(0, span, stepFor(span)).map((tick) => {
        const at = x(LAST_YEAR - tick);
        return (
          <g key={tick}>
            <line x1={at} y1={rows - 4} x2={at} y2={base + 2} stroke="currentColor" strokeOpacity={0.25} />
            {at > left + 12 && at < right - 8 && (
              <text x={at} y={base + 16} fontSize={11} textAnchor="middle" className="fill-current">
                {tick}
              </text>
            )}
          </g>
        );
      })}
      <path
        d={path(found.map((match): Xy => [x(match.lag), y(match.t)]))}
        fill="none"
        stroke={hue(WOOD_HUE)}
        strokeWidth={1.4}
      />
      <line
        x1={x(hand.lag)}
        y1={y(hand.t)}
        x2={x(hand.lag)}
        y2={rows + (bars.length - 1) * row}
        stroke={hue(WOOD_HUE)}
        strokeOpacity={0.6}
      />
      <circle cx={x(hand.lag)} cy={y(hand.t)} r={4.5} fill={hue(WOOD_HUE)} />
      {bars.map((lag, wood) => {
        const fixed = wood < placed.length;
        const colour = hue(fixed ? CALENDAR_HUE : WOOD_HUE);
        return (
          <g key={wood}>
            <text x={left - 10} y={rows + wood * row + 10} fontSize={12} textAnchor="end" className="fill-current">
              {wood + 1}
            </text>
            <rect
              x={x(lag + rings)}
              y={rows + wood * row}
              width={x(0) - x(rings)}
              height={bar}
              fill={colour}
              fillOpacity={fixed ? 0.5 : 0.15}
              stroke={colour}
              strokeDasharray={fixed ? undefined : "4 3"}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's drawing in its own units: four boards, each beginning where the one before is half through. */
const CHAIN = { width: 420, height: 128, right: 404, board: 150, reach: 78, top: 16, row: 27, thick: 17 } as const;

/** Why no wood need be old: each board reaches back half its length further than the one above, and where two lie over one another they
 *  show the same weather. */
export function ChainView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { right, board, reach, top, row, thick } = CHAIN;
  return (
    <svg
      viewBox={`0 0 ${CHAIN.width} ${CHAIN.height}`}
      role="img"
      aria-label={t("experiments.treerings.view_chain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1, 2, 3].map((k) => {
        const end = right - k * reach;
        const y = top + k * row;
        return (
          <g key={k}>
            {k > 0 && (
              <rect
                x={end - board + reach}
                y={y - row}
                width={board - reach}
                height={row + thick}
                fill={hue(CALENDAR_HUE)}
                fillOpacity={0.18}
              />
            )}
            <rect
              x={end - board}
              y={y}
              width={board}
              height={thick}
              fill={hue(WOOD_HUE)}
              fillOpacity={0.3}
              stroke={hue(WOOD_HUE)}
              strokeWidth={1.5}
            />
          </g>
        );
      })}
      <text x={right} y={CHAIN.height - 10} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.treerings.trick.today")}
      </text>
      <text x={16} y={top + 12} fontSize={12} className="fill-current">
        {t("experiments.treerings.trick.back")}
      </text>
    </svg>
  );
}
