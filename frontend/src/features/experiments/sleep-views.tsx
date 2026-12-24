/**
 * The drawings of why one gets tired: `PressureView` (the sleep pressure between
 * the two thresholds, three days of the week, the sleep shaded, and the sleeper
 * up or in bed), `WeekView` (the week's sleep, a row a day), `SleepyView` (how
 * far the pressure stands above or below the mark one falls asleep at) and
 * `LengthView` (how long one sleeps, over the hour one goes to bed at, with six
 * men's sleep in Stockholm).
 *
 * Apart from `sleep-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `sleep-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/sleep.ts`); the sleeper and the bed are the drawing's own.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DAYS,
  MEASURED,
  displaced,
  lower,
  pressure,
  sleepiness,
  stretchAt,
  upper,
  type Sleeper,
  type Stretch,
} from "./simulate/sleep";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the pressure, the upper threshold, the lower one. */
const PRESSURE_HUE = 1;
const UPPER_HUE = 4;
const LOWER_HUE = 3;
/** The week's end, h, and how much of it the first view shows. */
const END = 24 * DAYS;
const WINDOW_H = 72;
/** The hour stands this far into the window while there is week on both sides. */
const LEAD_H = 44;

/** A week and its stretches, as every drawing takes them. */
interface WeekShown {
  z: Sleeper;
  stretches: readonly Stretch[];
}

/** "07:05": a clock's hour in a column of the drawing. */
export function clockOf(hour: number): string {
  const minutes = Math.round((((hour % 24) + 24) % 24) * 60) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Points of a curve over the hours from `from` to `to`, as a path. */
function pathOf(from: number, to: number, step: number, at: (t: number) => string): string {
  const n = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => `${i ? "L" : "M"}${at(from + ((to - from) * i) / n)}`).join(" ");
}

/** A line of a chart. */
function Curve({ d, hue, width = 1.8, dash }: { d: string; hue: string; width?: number; dash?: string }) {
  return <path d={d} fill="none" stroke={hue} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" />;
}

/** The sleeper up on their feet, or in bed with the eyes shut. */
function SleeperFigure({ x, y, asleep }: { x: number; y: number; asleep: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="currentColor" strokeWidth={2} fill="none" strokeLinecap="round">
      <path d="M0,4 V26 M0,20 H46 M46,13 V26" />
      {asleep ? (
        <g>
          <circle cx={9} cy={13} r={4.5} />
          <path d="M16,17 Q30,6 44,17" />
          <text x={20} y={4} fontSize={10} stroke="none" className="fill-current">
            z z
          </text>
        </g>
      ) : (
        <g>
          <circle cx={62} cy={3} r={4.5} />
          <path d="M62,8 V18 M55,12 H69 M62,18 L57,27 M62,18 L67,27" />
        </g>
      )}
    </g>
  );
}

/** The first view in its own units. */
const FRONT = { width: 400, height: 248, left: 30, right: 392, top: 40, foot: 206 };

/** The hours under the first view: midnight and noon, and each day's name. */
function Hours({ from, xOf }: { from: number; xOf: (t: number) => number }) {
  const { t } = useTranslation();
  const ticks = Array.from({ length: 2 * DAYS + 1 }, (_, i) => 12 * i).filter((h) => h >= from && h <= from + WINDOW_H);
  const names = Array.from({ length: DAYS }, (_, d) => d).filter(
    (d) => 24 * d + 12 > from + 6 && 24 * d + 12 < from + WINDOW_H - 6,
  );
  return (
    <g fontSize={9} textAnchor="middle" className="fill-current">
      {ticks.map((h) => (
        <g key={h}>
          <line x1={xOf(h)} y1={FRONT.foot} x2={xOf(h)} y2={FRONT.foot + 4} stroke="currentColor" />
          <text x={xOf(h)} y={FRONT.foot + 14}>
            {h % 24}
          </text>
        </g>
      ))}
      {names.map((d) => (
        <text key={d} x={xOf(24 * d + 12)} y={FRONT.foot + 28} fontWeight={600}>
          {t("experiments.sleep.front.day", { day: String(d + 1) })}
        </text>
      ))}
    </g>
  );
}

/** The two thresholds with their words, over the hours shown. */
function Thresholds({
  z,
  from,
  at,
  xOf,
  yOf,
}: {
  z: Sleeper;
  from: number;
  at: (t: number, s: number) => string;
  xOf: (t: number) => number;
  yOf: (s: number) => number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const to = from + WINDOW_H;
  // Under the lower wave's crest, the only place no curve crosses: two in the
  // afternoon of the first day with room for the word.
  const crest = 24 * Math.ceil((from - 6) / 24) + 14;
  return (
    <g fontSize={9}>
      <Curve d={pathOf(from, to, 0.5, (x) => at(x, upper(z, x)))} hue={hue(UPPER_HUE)} />
      <Curve d={pathOf(from, to, 0.5, (x) => at(x, lower(z, x)))} hue={hue(LOWER_HUE)} />
      <text x={FRONT.left + 4} y={yOf(1) + 9} fill={hue(UPPER_HUE)}>
        {t("experiments.sleep.front.upper")}
      </text>
      <text x={xOf(crest)} y={yOf(0) - 4} textAnchor="middle" fill={hue(LOWER_HUE)}>
        {t("experiments.sleep.front.lower")}
      </text>
    </g>
  );
}

/**
 * The sleep pressure over three days, climbing while awake and falling in sleep
 * (shaded), between the threshold one falls asleep at and the one one wakes at:
 * thick up to the hour now, thin after it; at the top the day, the hour and the
 * sleeper.
 */
export function PressureView({ z, stretches, hour }: WeekShown & { hour: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const from = Math.min(Math.max(hour - LEAD_H, 0), END - WINDOW_H);
  const to = from + WINDOW_H;
  const { width, height, left, right, top, foot } = FRONT;
  const xOf = (h: number) => left + ((h - from) / WINDOW_H) * (right - left);
  const yOf = (s: number) => foot - s * (foot - top);
  const at = (h: number, s: number) => `${xOf(h).toFixed(1)},${yOf(s).toFixed(1)}`;
  const curve = (a: number, b: number) =>
    stretches
      .filter((x) => x.end > a && x.start < b)
      .map((x) => pathOf(Math.max(a, x.start), Math.min(b, x.end), 0.5, (h) => at(h, pressure(z, stretches, h))))
      .join(" ");
  const now = pressure(z, stretches, hour);
  const day = Math.min(DAYS, Math.floor(hour / 24) + 1);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.sleep.view_front")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {stretches
        .filter((x) => x.asleep && x.end > from && x.start < to)
        .map((x) => (
          <rect
            key={x.start}
            x={xOf(Math.max(from, x.start))}
            y={top}
            width={xOf(Math.min(to, x.end)) - xOf(Math.max(from, x.start))}
            height={foot - top}
            fill={hue(PRESSURE_HUE)}
            fillOpacity={0.14}
          />
        ))}
      <line x1={left} y1={foot} x2={right} y2={foot} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={foot} stroke="currentColor" />
      {[0, 0.5, 1].map((s) => (
        <text key={s} x={left - 3} y={yOf(s) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(100 * s, 0, locale)}
        </text>
      ))}
      <Hours from={from} xOf={xOf} />
      <Thresholds z={z} from={from} at={at} xOf={xOf} yOf={yOf} />
      <Curve d={curve(hour, to)} hue={hue(PRESSURE_HUE)} width={1.2} dash="3 3" />
      <Curve d={curve(from, hour)} hue={hue(PRESSURE_HUE)} width={2.8} />
      <line x1={xOf(hour)} y1={top} x2={xOf(hour)} y2={foot} stroke="currentColor" strokeOpacity={0.5} />
      <circle cx={xOf(hour)} cy={yOf(now)} r={5} fill={hue(PRESSURE_HUE)} />
      <text x={8} y={18} fontSize={14} fontWeight={600} className="fill-current">
        {t("experiments.sleep.front.now", { day: String(day), clock: clockOf(hour) })}
      </text>
      <text x={8} y={32} fontSize={10} fill={hue(PRESSURE_HUE)}>
        {t("experiments.sleep.front.pressure", { s: formatNumber(100 * now, 0, locale) })}
      </text>
      <SleeperFigure x={310} y={7} asleep={stretchAt(stretches, hour).asleep} />
    </svg>
  );
}

/** The week's rows in their own units. */
const ROWS = { width: 400, height: 176, left: 44, right: 390, top: 8, row: 21 };

/** The runs of quarter hours awake with the pressure above the upper threshold:
 *  one is kept awake, by oneself or by work. */
function overdue(z: Sleeper, stretches: readonly Stretch[]): [number, number][] {
  const runs: [number, number][] = [];
  for (let i = 0; i < 4 * END; i++) {
    const h = i / 4;
    // Half a point and more: at the moment of falling asleep it is naught.
    const now = stretchAt(stretches, h);
    if (now.asleep || sleepiness(z, stretches, h) < 0.005) continue;
    const last = runs[runs.length - 1];
    // Not into the sleep that ends it.
    const on = Math.min(h + 0.25, now.end);
    if (last && last[1] === h) last[1] = on;
    else runs.push([h, on]);
  }
  return runs;
}

/** A piece of the week as bars in its days' rows. */
function Bars({ from, to, hue, thick }: { from: number; to: number; hue: string; thick: number }) {
  const bars: ReactNode[] = [];
  for (let d = Math.floor(from / 24); 24 * d < to; d++) {
    const a = Math.max(from, 24 * d) - 24 * d;
    const b = Math.min(to, 24 * d + 24) - 24 * d;
    const scale = (ROWS.right - ROWS.left) / 24;
    bars.push(
      <rect
        key={d}
        x={ROWS.left + a * scale}
        y={ROWS.top + d * ROWS.row + (ROWS.row - thick) / 2}
        width={Math.max(0, b - a) * scale}
        height={thick}
        fill={hue}
      />,
    );
  }
  return <>{bars}</>;
}

/**
 * The whole week, a row a day from midnight to midnight: the sleep as thick
 * bars, as a thin one the hours awake with the pressure above the threshold one
 * would fall asleep at, and the hour now.
 */
export function WeekView({ z, stretches, hour }: WeekShown & { hour: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const foot = ROWS.top + DAYS * ROWS.row;
  const xOf = (h: number) => ROWS.left + (h / 24) * (ROWS.right - ROWS.left);
  const now = Math.min(hour, END - 0.01);
  const row = ROWS.top + Math.floor(now / 24) * ROWS.row;
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.sleep.view_week")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 6, 12, 18, 24].map((h) => (
        <g key={h}>
          <line x1={xOf(h)} y1={ROWS.top} x2={xOf(h)} y2={foot} stroke="currentColor" strokeOpacity={0.3} />
          <text x={xOf(h)} y={foot + 14} fontSize={9} textAnchor="middle" className="fill-current">
            {h}
          </text>
        </g>
      ))}
      {Array.from({ length: DAYS }, (_, d) => (
        <text key={d} x={4} y={ROWS.top + d * ROWS.row + 14} fontSize={9} className="fill-current">
          {t("experiments.sleep.front.day", { day: String(d + 1) })}
        </text>
      ))}
      {stretches
        .filter((x) => x.asleep)
        .map((x) => (
          <Bars key={x.start} from={x.start} to={x.end} hue={hue(PRESSURE_HUE)} thick={13} />
        ))}
      {overdue(z, stretches).map(([from, to]) => (
        <Bars key={from} from={from} to={to} hue={hue(UPPER_HUE)} thick={4} />
      ))}
      <line
        x1={xOf(now % 24)}
        y1={row + 1}
        x2={xOf(now % 24)}
        y2={row + ROWS.row - 1}
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </svg>
  );
}

/** The two smaller charts' frame in their own units. */
const SMALL = { width: 340, height: 200, left: 32, right: 330, top: 20, foot: 168 };

/** The frame of a small chart: its axes, ticks and words. */
function Axes({
  xs,
  ys,
  xOf,
  yOf,
  xWord,
  yWord,
}: {
  xs: readonly { at: number; word: string }[];
  ys: readonly number[];
  xOf: (v: number) => number;
  yOf: (v: number) => number;
  xWord: string;
  yWord: string;
}) {
  const locale = useLocale();
  return (
    <g fontSize={9} className="fill-current">
      <line x1={SMALL.left} y1={SMALL.foot} x2={SMALL.right} y2={SMALL.foot} stroke="currentColor" />
      <line x1={SMALL.left} y1={SMALL.top} x2={SMALL.left} y2={SMALL.foot} stroke="currentColor" />
      {ys.map((v) => (
        <text key={v} x={SMALL.left - 4} y={yOf(v) + 3} textAnchor="end">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {xs.map((x) => (
        <text key={x.at} x={xOf(x.at)} y={SMALL.foot + 12} textAnchor="middle">
          {x.word}
        </text>
      ))}
      <text x={SMALL.right} y={SMALL.height - 5} textAnchor="end">
        {xWord}
      </text>
      <text x={4} y={11}>
        {yWord}
      </text>
    </g>
  );
}

/**
 * How sleepy one is over the week: the pressure less the upper threshold, in
 * points, while awake. Above the line one would nod off if let; every day it
 * sinks again as the inner clock lifts the threshold.
 */
export function SleepyView({ z, stretches, hour }: WeekShown & { hour: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const high = 50;
  const low = -70;
  const xOf = (h: number) => SMALL.left + (h / END) * (SMALL.right - SMALL.left);
  const yOf = (p: number) => SMALL.foot - ((p - low) / (high - low)) * (SMALL.foot - SMALL.top);
  const at = (h: number) => `${xOf(h).toFixed(1)},${yOf(100 * sleepiness(z, stretches, h)).toFixed(1)}`;
  const awake = stretches.filter((x) => !x.asleep);
  // The stretch's last moment belongs to the next one: a hair before it.
  const lines = awake.map((x) => pathOf(x.start, x.end - 1e-6, 0.5, at)).join(" ");
  const up = !stretchAt(stretches, hour).asleep;
  return (
    <svg
      viewBox={`0 0 ${SMALL.width} ${SMALL.height}`}
      role="img"
      aria-label={t("experiments.sleep.view_sleepy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={Array.from({ length: DAYS }, (_, d) => ({ at: 24 * d + 12, word: String(d + 1) }))}
        ys={[-50, 0, 50]}
        xOf={xOf}
        yOf={yOf}
        xWord={t("experiments.sleep.sleepy.axis_day")}
        yWord={t("experiments.sleep.sleepy.axis_points")}
      />
      <rect
        x={SMALL.left}
        y={yOf(high)}
        width={SMALL.right - SMALL.left}
        height={yOf(0) - yOf(high)}
        fill={hue(UPPER_HUE)}
        fillOpacity={0.1}
      />
      <line x1={SMALL.left} y1={yOf(0)} x2={SMALL.right} y2={yOf(0)} stroke={hue(UPPER_HUE)} strokeWidth={1.8} />
      <text x={SMALL.right - 2} y={yOf(high) + 10} fontSize={9} textAnchor="end" fill={hue(UPPER_HUE)}>
        {t("experiments.sleep.sleepy.over")}
      </text>
      <Curve d={lines} hue={hue(PRESSURE_HUE)} width={2.2} />
      <line x1={xOf(hour)} y1={SMALL.top} x2={xOf(hour)} y2={SMALL.foot} stroke="currentColor" strokeOpacity={0.5} />
      {up && <circle cx={xOf(hour)} cy={yOf(100 * sleepiness(z, stretches, hour))} r={4.5} fill={hue(PRESSURE_HUE)} />}
    </svg>
  );
}

/** Hours awake before the sleep, from an ordinary evening's 16 to the next one's 40. */
const AWAKE = Array.from({ length: 73 }, (_, i) => 16 + i / 3);

/**
 * How long one sleeps, over the hour one goes to bed at after 16 to 40 hours
 * awake: the model's curve, and as dots six men in Stockholm who slept until
 * they woke by themselves.
 */
export function LengthView({ z }: { z: Sleeper }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const lengths = displaced(z, AWAKE);
  const high = Math.max(14, Math.ceil(Math.max(...lengths)));
  const xOf = (h: number) => SMALL.left + 8 + ((h - 16) / 24) * (SMALL.right - SMALL.left - 16);
  const yOf = (h: number) => SMALL.foot - (h / high) * (SMALL.foot - SMALL.top);
  const line = AWAKE.map((h, i) => `${i ? "L" : "M"}${xOf(h).toFixed(1)},${yOf(lengths[i]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${SMALL.width} ${SMALL.height}`}
      role="img"
      aria-label={t("experiments.sleep.view_length")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={MEASURED.map(([h]) => ({ at: h, word: String((h + 7) % 24) }))}
        ys={[0, 4, 8, 12]}
        xOf={xOf}
        yOf={yOf}
        xWord={t("experiments.sleep.length.axis_bed")}
        yWord={t("experiments.sleep.length.axis_hours")}
      />
      <Curve d={line} hue={hue(PRESSURE_HUE)} width={2.4} />
      {MEASURED.map(([h, minutes]) => (
        <circle key={h} cx={xOf(h)} cy={yOf(minutes / 60)} r={3.4} className="fill-current" stroke="none" />
      ))}
    </svg>
  );
}
