/**
 * The drawings of the Geiger counter's page: `TapeView`, `GapChart`, `RutherfordChart`.
 *
 * Apart from `geiger-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `geiger-sections.tsx` the text below it, and this file the drawings. Every click and
 * share drawn is the port's (`simulate/geiger.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CLASS,
  CLASSES,
  MINUTE_S,
  RUTHERFORD,
  gapShares,
  intervals,
  type Counter,
  type Minute,
  type SoFar,
} from "./simulate/geiger";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the clicks, the particles lost, the longest pause. */
const CLICK_HUE = 1;
const LOST_HUE = 2;
const PAUSE_HUE = 4;

/** The tape: a counter above, then six lines of ten seconds, a legend at the foot. */
const TAPE = { width: 440, height: 290, left: 42, right: 430, top: 72, apart: 31, high: 20, legend: 280 } as const;
const ROW_S = 10;
const ROWS = MINUTE_S / ROW_S;
/** How long the lamp stays lit after a click, s. */
const FLASH_S = 0.12;

const rowOf = (t: number) => Math.min(ROWS - 1, Math.floor(t / ROW_S));
const rowTop = (row: number) => TAPE.top + row * TAPE.apart;
const alongRow = (t: number, row: number) => TAPE.left + ((t - row * ROW_S) / ROW_S) * (TAPE.right - TAPE.left);

/** A stretch of time on the tape as one bar in every line it crosses. */
function stretch(from: number, to: number) {
  const rows = [];
  for (let row = rowOf(from); row <= rowOf(to); row++) {
    const x = alongRow(Math.max(from, row * ROW_S), row);
    rows.push({ row, x, width: Math.max(0, alongRow(Math.min(to, (row + 1) * ROW_S), row) - x) });
  }
  return rows;
}

/** All strokes at these moments as one path, `high` tall from `down` below the line's top. */
const strokes = (times: number[], down: number, high: number) =>
  times.map((t) => `M${alongRow(t, rowOf(t)).toFixed(2)} ${rowTop(rowOf(t)) + down}v${high}`).join("");

/** The counter: its tube, its lamp, its number, and the time. */
function CounterBox({ clicks, seconds, lit }: { clicks: number; seconds: number; lit: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <g>
      <rect x={12} y={10} width={178} height={46} rx={7} fill="none" stroke="currentColor" strokeWidth={1.8} />
      <text x={24} y={41} fontSize={23} fontWeight={700} fill="currentColor">
        {formatNumber(clicks, 0, locale)}
      </text>
      <text x={160} y={39} fontSize={12} textAnchor="end" fill="currentColor">
        {t("experiments.geiger.scene.clicks")}
      </text>
      <circle cx={175} cy={35} r={6} fill={lit ? hue(CLICK_HUE) : "none"} stroke="currentColor" strokeWidth={1.4} />
      <rect x={190} y={22} width={86} height={22} rx={9} fill="none" stroke="currentColor" strokeWidth={1.8} />
      <line x1={190} y1={33} x2={266} y2={33} stroke="currentColor" strokeWidth={1} />
      {lit && (
        <line x1={296} y1={12} x2={240} y2={31} stroke={hue(CLICK_HUE)} strokeWidth={2.4} strokeLinecap="round" />
      )}
      <text x={TAPE.right} y={41} fontSize={20} fontWeight={700} textAnchor="end" fill="currentColor">
        {`${formatNumber(seconds, 0, locale)} s`}
      </text>
    </g>
  );
}

/** One entry of the legend: a swatch and its words. */
function Key({ x, fill, words }: { x: number; fill: string; words: string }) {
  return (
    <g>
      <rect x={x} y={TAPE.legend - 9} width={10} height={10} fill={fill} />
      <text x={x + 14} y={TAPE.legend} fontSize={11.5} fill="currentColor">
        {words}
      </text>
    </g>
  );
}

/**
 * The counter and its minute: every click a stroke on one of six lines of ten seconds, the longest pause so
 * far shaded; with a dead time, the counter's blindness after each click and the particles lost in it.
 */
export function TapeView({ run, counter, seen, now }: { run: Minute; counter: Counter; seen: SoFar; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clicks = run.clicks.filter((at) => at <= now);
  const lost = run.lost.filter((at) => at <= now);
  const last = clicks[clicks.length - 1];
  // Evenly laid, no pause is the longest: they differ by the last binary digit.
  const uneven = seen.longest_s !== null && seen.shortest_s !== null && seen.longest_s > 1.001 * seen.shortest_s;
  const pause = uneven ? seen.longest_s : null;
  const from = seen.longest_from_s;
  const dead = counter.dead_ms / 1000;
  return (
    <svg
      viewBox={`0 0 ${TAPE.width} ${TAPE.height}`}
      role="img"
      aria-label={t("experiments.geiger.view_tape")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <CounterBox clicks={seen.clicks} seconds={now} lit={last !== undefined && now - last < FLASH_S} />
      {from !== null && pause !== null && (
        <g fill={hue(PAUSE_HUE)} fillOpacity={0.35}>
          {stretch(from, from + pause).map(({ row, x, width }) => (
            <rect key={row} x={x} y={rowTop(row)} width={width} height={TAPE.high} />
          ))}
        </g>
      )}
      {dead > 0 && lost.length > 0 && (
        <g fill="currentColor" fillOpacity={0.18}>
          {clicks.flatMap((at) =>
            stretch(at, Math.min(MINUTE_S, at + dead)).map(({ row, x, width }) => (
              <rect key={`${at}-${row}`} x={x} y={rowTop(row)} width={width} height={TAPE.high} />
            )),
          )}
        </g>
      )}
      {Array.from({ length: ROWS }, (_, row) => (
        <g key={row}>
          <text x={TAPE.left - 7} y={rowTop(row) + 15} fontSize={11.5} textAnchor="end" fill="currentColor">
            {`${formatNumber(row * ROW_S, 0, locale)} s`}
          </text>
          <line
            x1={TAPE.left}
            y1={rowTop(row) + TAPE.high}
            x2={TAPE.right}
            y2={rowTop(row) + TAPE.high}
            stroke="currentColor"
            strokeOpacity={0.4}
          />
        </g>
      ))}
      <path
        d={strokes(clicks, 0, TAPE.high)}
        stroke={hue(CLICK_HUE)}
        strokeWidth={counter.rate_s > 8 ? 1.1 : 2}
        fill="none"
      />
      <path d={strokes(lost, TAPE.high + 1, 6)} stroke={hue(LOST_HUE)} strokeWidth={1.6} fill="none" />
      {pause !== null && (
        <Key
          x={TAPE.left}
          fill={hue(PAUSE_HUE)}
          words={t("experiments.geiger.scene.pause", { seconds: formatNumber(pause, 1, locale) })}
        />
      )}
      {lost.length > 0 && (
        <Key
          x={246}
          fill={hue(LOST_HUE)}
          words={t("experiments.geiger.scene.lost", { n: formatNumber(lost.length, 0, locale) })}
        />
      )}
    </svg>
  );
}

/** The two bar charts: their frame, and what stands on it. */
const CHART = { width: 320, height: 196, left: 34, right: 310, base: 158, top: 22 } as const;
const WORDS = { fontSize: 10, fill: "currentColor" } as const;

interface Bars {
  /** What was counted, one bar each. */
  counts: readonly number[];
  /** What chance makes of it, a dot over each bar. */
  chance: number[];
  /** The upright axis's end and its marks. */
  most: number;
  marks: number[];
}

/** Bars for what was counted and a dotted line for chance, on a common upright axis; its feet are the caller's. */
function BarChart({
  bars,
  label,
  axis,
  foot,
  counted,
  chance,
  children,
}: {
  bars: Bars;
  label: string;
  axis: string;
  foot: string;
  counted: string;
  chance: string;
  children: (at: (bar: number) => number) => ReactNode;
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const wide = (CHART.right - CHART.left) / bars.counts.length;
  /** The left edge of a bar. */
  const at = (bar: number) => CHART.left + bar * wide;
  const y = (count: number) => CHART.base - (count / bars.most) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={13} {...WORDS}>
        {axis}
      </text>
      {bars.marks.map((mark) => (
        <g key={mark}>
          <line
            x1={CHART.left}
            y1={y(mark)}
            x2={CHART.right}
            y2={y(mark)}
            stroke="currentColor"
            strokeOpacity={mark === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 4} y={y(mark) + 3.5} textAnchor="end" {...WORDS}>
            {formatNumber(mark, 0, locale)}
          </text>
        </g>
      ))}
      {bars.counts.map((count, bar) => (
        <rect
          key={bar}
          x={at(bar) + 1.5}
          y={y(count)}
          width={wide - 3}
          height={CHART.base - y(count)}
          fill={hue(CLICK_HUE)}
          fillOpacity={0.6}
        />
      ))}
      <polyline
        points={bars.chance.map((count, bar) => `${at(bar + 0.5).toFixed(1)},${y(count).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {bars.chance.map((count, bar) => (
        <circle key={bar} cx={at(bar + 0.5)} cy={y(count)} r={2.6} fill="currentColor" />
      ))}
      <rect x={206} y={30} width={9} height={9} fill={hue(CLICK_HUE)} fillOpacity={0.6} />
      <text x={220} y={38.5} {...WORDS}>
        {counted}
      </text>
      <circle cx={210.5} cy={51} r={2.6} fill="currentColor" />
      <text x={220} y={54.5} {...WORDS}>
        {chance}
      </text>
      {children(at)}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 8} textAnchor="middle" {...WORDS}>
        {foot}
      </text>
    </svg>
  );
}

/** The smallest of 1, 2, 5, 10, 20 … that is at least `value` and at least 5. */
function niceEnd(value: number): number {
  const ten = 10 ** Math.floor(Math.log10(Math.max(5, value)));
  return [1, 2, 5, 10].map((k) => k * ten).find((end) => end >= Math.max(5, value)) ?? 10 * ten;
}

/** How many gaps there were of each length so far, in mean gaps, beside what chance makes of as many. */
export function GapChart({ counts, counter, meanGapS }: { counts: number[]; counter: Counter; meanGapS: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.geiger.chart.${key}`, o);
  const gaps = counts.reduce((a, b) => a + b, 0);
  const chance = gapShares(counter).map((share) => share * gaps);
  const most = niceEnd(Math.max(...counts, ...chance));
  return (
    <BarChart
      bars={{ counts, chance, most, marks: [0, most] }}
      label={t("experiments.geiger.view_gaps")}
      axis={c("axis")}
      foot={c("foot", { seconds: formatNumber(meanGapS, 2, locale) })}
      counted={c("counted")}
      chance={c("chance")}
    >
      {(at) =>
        Array.from({ length: CLASSES * CLASS + 1 }, (_, gap) => (
          <g key={gap}>
            <line x1={at(gap / CLASS)} y1={CHART.base} x2={at(gap / CLASS)} y2={CHART.base + 4} stroke="currentColor" />
            <text x={at(gap / CLASS)} y={CHART.base + 15} textAnchor="middle" {...WORDS}>
              {formatNumber(gap, 0, locale)}
            </text>
          </g>
        ))
      }
    </BarChart>
  );
}

/** Rutherford and Geiger's count of 1910: the intervals with 0, 1, 2 … particles, beside what chance makes of them. */
export function RutherfordChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.geiger.trick.${key}`);
  return (
    <BarChart
      bars={{ counts: RUTHERFORD, chance: intervals(RUTHERFORD), most: 600, marks: [0, 200, 400, 600] }}
      label={t("experiments.geiger.view_trick")}
      axis={c("axis")}
      foot={c("foot")}
      counted={c("counted")}
      chance={c("chance")}
    >
      {(at) =>
        RUTHERFORD.map((_, n) => (
          <text key={n} x={at(n + 0.5)} y={CHART.base + 13} textAnchor="middle" {...WORDS}>
            {formatNumber(n, 0, locale)}
          </text>
        ))
      }
    </BarChart>
  );
}
