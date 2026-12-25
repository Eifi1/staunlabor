/**
 * The drawings of the leap year's page: `SceneView`, `DriftChart`.
 *
 * Apart from `leapyear-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `leapyear-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/leapyear.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { useChartHue } from "@/shared/state/palette-store";
import {
  driftDays,
  figures,
  MONTH_DAYS,
  SEASON_DAYS,
  SEASONS,
  START_DAY,
  type Calendar,
  type Season,
} from "./simulate/leapyear";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the seasons as a fixed ring, the calendar as a ring that turns in it. */
const SCENE = { width: 400, height: 350, cx: 200, cy: 166 };
const RING = { outer: 150, seasons: 116, months: 76, names: 96, dot: 133, spring: 159 };
const SEASON_HUE: Record<Season, number> = { spring: 0, summer: 3, autumn: 1, winter: 2 };
/** Where each season's name stands, outside its quarter of the ring. */
const CORNER: Record<Season, { x: number; y: number; anchor: "start" | "end" }> = {
  spring: { x: 12, y: 24, anchor: "start" },
  summer: { x: 388, y: 24, anchor: "end" },
  autumn: { x: 388, y: 316, anchor: "end" },
  winter: { x: 12, y: 316, anchor: "start" },
};

/** Each month's first day and its middle, days after 21 March, from March on. */
const MONTHS = MONTH_DAYS.map((length, i) => {
  const first = MONTH_DAYS.slice(0, i).reduce((sum, days) => sum + days, 1 - START_DAY);
  return { month: ((i + 2) % 12) + 1, first, middle: first + length / 2 };
});

const dateIn = (locale: string, options: Intl.DateTimeFormatOptions, month: number, day: number) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(Date.UTC(2001, month - 1, day));

/** A date without its year, "21 March", in the reader's language. */
export function dateText(month: number, day: number, locale: string): string {
  return dateIn(locale, { day: "numeric", month: "long" }, month, day);
}

/** The point `r` from the middle where the seasons' round is `share` done: spring begins at the left, then on clockwise. */
function at(r: number, share: number): [number, number] {
  const angle = Math.PI * (1 + 2 * share);
  return [SCENE.cx + r * Math.cos(angle), SCENE.cy + r * Math.sin(angle)];
}

const xy = ([x, y]: [number, number]) => `${x.toFixed(2)},${y.toFixed(2)}`;

/** A piece of the ring between two radii, less than half a round long. */
function sector(inner: number, outer: number, from: number, to: number): string {
  return [
    `M${xy(at(outer, from))} A${outer},${outer} 0 0 1 ${xy(at(outer, to))}`,
    `L${xy(at(inner, to))} A${inner},${inner} 0 0 0 ${xy(at(inner, from))} Z`,
  ].join(" ");
}

/** The four seasons, which stay where they are, with their names in the corners. */
function SeasonRing({ yearDays }: { yearDays: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <>
      {SEASONS.map((season, i) => {
        const from = SEASON_DAYS.slice(0, i).reduce((sum, days) => sum + days, 0);
        const to = i < SEASON_DAYS.length ? from + SEASON_DAYS[i] : yearDays;
        const { x, y, anchor } = CORNER[season];
        return (
          <g key={season}>
            <path
              d={sector(RING.seasons, RING.outer, from / yearDays, to / yearDays)}
              fill={hue(SEASON_HUE[season])}
              fillOpacity={0.55}
              stroke="var(--bg-surface-2)"
              strokeWidth={1.5}
            />
            <text x={x} y={y} fontSize={14} textAnchor={anchor} className="fill-current">
              {t(`experiments.leapyear.seasons.${season}`)}
            </text>
          </g>
        );
      })}
    </>
  );
}

/** The calendar's twelve months, turned by the drift against the seasons. */
function MonthRing({ yearDays, drift }: { yearDays: number; drift: number }) {
  const locale = useLocale();
  return (
    <>
      <circle cx={SCENE.cx} cy={SCENE.cy} r={RING.seasons} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <circle cx={SCENE.cx} cy={SCENE.cy} r={RING.months} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      {MONTHS.map(({ month, first, middle }) => {
        const [ax, ay] = at(RING.months, (first - drift) / yearDays);
        const [bx, by] = at(RING.seasons, (first - drift) / yearDays);
        const [x, y] = at(RING.names, (middle - drift) / yearDays);
        return (
          <g key={month}>
            <line x1={ax} y1={ay} x2={bx} y2={by} stroke="currentColor" strokeOpacity={0.6} />
            <text x={x} y={y + 4} fontSize={12} textAnchor="middle" className="fill-current">
              {dateIn(locale, { month: "short" }, month, 1)}
            </text>
          </g>
        );
      })}
    </>
  );
}

/**
 * The seasons as a ring that stands still, the calendar as a ring inside it: where the calendar's year is too short, it
 * turns back against the seasons, and 25 December, the dot, with it. In the middle the year.
 */
export function SceneView({ calendar }: { calendar: Calendar }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { cx, cy, width, height } = SCENE;
  const shown = figures(calendar);
  const [dx, dy] = at(RING.dot, shown.christmas_days / calendar.year_days);
  const [ex, ey] = at(RING.seasons, shown.christmas_days / calendar.year_days);
  const [sx, sy] = at(RING.months, 0);
  const [tx, ty] = at(RING.spring, 0);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.leapyear.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SeasonRing yearDays={calendar.year_days} />
      <MonthRing yearDays={calendar.year_days} drift={shown.drift_days} />
      <line x1={sx} y1={sy} x2={tx} y2={ty} stroke="currentColor" strokeWidth={3} />
      <line x1={ex} y1={ey} x2={dx} y2={dy} stroke="currentColor" strokeWidth={2} />
      <circle cx={dx} cy={dy} r={7} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={3} />
      <text x={cx} y={cy - 12} fontSize={26} textAnchor="middle" className="fill-current">
        {String(calendar.from_year + calendar.years)}
      </text>
      <circle cx={cx} cy={cy + 6} r={4} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      <text x={cx} y={cy + 26} fontSize={13} textAnchor="middle" className="fill-current">
        {dateText(12, 25, locale)}
      </text>
      <text x={cx} y={cy + 43} fontSize={13} textAnchor="middle" className="fill-current">
        {t(`experiments.leapyear.seasons.${shown.christmas}`)}
      </text>
      <text x={cx} y={height - 10} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.leapyear.drawing.spring", { date: dateText(shown.month, shown.day, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units, and the stretches of years it shows. */
const CHART = { width: 320, height: 178, left: 38, right: 304, base: 142, top: 28 };
const STRETCHES = [40, 400, 4000];

/** The stretch of years the chart shows, and the run takes its pace from: the shortest that holds the years gone by. */
export function stretchOf(years: number): number {
  return STRETCHES.find((stretch) => years <= stretch) ?? STRETCHES[STRETCHES.length - 1];
}

/** A step of 1, 2 or 5 times a power of ten that cuts `span` into five pieces at most, a day at least. */
function stepFor(span: number): number {
  const least = Math.max(1, span / 5);
  const power = 10 ** Math.floor(Math.log10(least));
  return power * ([1, 2, 5].find((n) => n * power >= least) ?? 10);
}

/** The curve, and the days it runs between, with room for a day and a half either side of the start. */
function useCourse(calendar: Calendar, stretch: number) {
  const { rule, from_year, year_days, leap, cycle } = calendar;
  return useMemo(() => {
    const asked = { rule, from_year, year_days, leap, cycle, years: 0 };
    const course = Array.from({ length: stretch + 1 }, (_, n) => driftDays(asked, n));
    return {
      course,
      low: course.reduce((a, b) => Math.min(a, b), -1.5),
      high: course.reduce((a, b) => Math.max(a, b), 1.5),
    };
  }, [rule, from_year, year_days, leap, cycle, stretch]);
}

/** How far spring's beginning has drifted through the dates, year by year; the dot is the year shown. */
export function DriftChart({ calendar }: { calendar: Calendar }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, base, top, width, height } = CHART;
  const stretch = stretchOf(calendar.years);
  const { course, low, high } = useCourse(calendar, stretch);
  const x = (years: number) => left + (years / stretch) * (right - left);
  const y = (days: number) => base - ((days - low) / (high - low)) * (base - top);
  const line = useMemo(() => {
    const px = (n: number) => left + (n / stretch) * (right - left);
    const py = (days: number) => base - ((days - low) / (high - low)) * (base - top);
    return course.map((days, n) => `${px(n).toFixed(1)},${py(days).toFixed(1)}`).join(" ");
  }, [course, low, high, stretch, left, right, base, top]);
  const step = stepFor(high - low);
  const first = Math.ceil(low / step);
  const ticks = Array.from({ length: Math.floor(high / step) - first + 1 }, (_, i) => (first + i) * step);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.leapyear.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3" />
      <polyline points={line} fill="none" stroke={hue(0)} strokeWidth={1.5} />
      <circle
        cx={x(calendar.years)}
        cy={y(driftDays(calendar, calendar.years))}
        r={4.5}
        fill={hue(1)}
        stroke="var(--bg-surface-2)"
      />
      {ticks.map((days) => (
        <text key={days} x={left - 5} y={y(days) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${days < 0 ? "−" : ""}${Math.abs(days)}`}
        </text>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <text key={i} x={x((i * stretch) / 4)} y={base + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {calendar.from_year + (i * stretch) / 4}
        </text>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.leapyear.chart.drift")}
      </text>
      <text x={right} y={height - 7} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.leapyear.chart.year")}
      </text>
    </svg>
  );
}
