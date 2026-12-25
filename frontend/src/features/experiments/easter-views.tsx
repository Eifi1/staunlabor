/**
 * The drawings of Easter's page: `SceneView` with its `SceneKey`, `CycleChart`, `OftenChart`.
 *
 * Apart from `easter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `easter-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/easter.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { useChartHue } from "@/shared/state/palette-store";
import { CYCLE, cycle, figures, often, ROUND_YEARS, weekdayOf, type Easter } from "./simulate/easter";
import { STAGE, VIEW_FRAME } from "./stage";

/** The calendar sheet in its own units: seven weeks from Monday to Sunday under two lines of heading. */
const SHEET = { width: 400, height: 352, left: 11, top: 50, cell: { width: 54, height: 42 }, weeks: 7 };
/** The sheet begins with the week of 19 March, the earliest start of spring by the sky. */
const FIRST_DAY = -2;
/** 1 April, days after 21 March, and the last day on which Easter may fall. */
const APRIL = 11;
const LAST_DAY = 35;

const HUE = { moon: 1, easter: 0 } as const;
const MINUTE_MS = 60_000;

/** The date so many days after 21 March of `year`, fractions of a day its hours, in the reader's language. */
export function dateText(year: number, day: number, locale: string, options: Intl.DateTimeFormatOptions): string {
  const moment = Math.round(Date.UTC(year, 2, 21) / MINUTE_MS + day * 24 * 60) * MINUTE_MS;
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(moment);
}

type MarkKind = "spring" | "moon" | "easter" | "sky_moon" | "sky_easter";
const MARKS: MarkKind[] = ["spring", "moon", "easter", "sky_moon", "sky_easter"];

/** An egg round a point, its blunt end below. */
function eggPath(x: number, y: number, r: number): string {
  return `M${x - r},${y + 0.2 * r} C${x - r},${y - 0.6 * r} ${x - 0.5 * r},${y - 1.25 * r} ${x},${y - 1.25 * r} S${x + r},${y - 0.6 * r} ${x + r},${y + 0.2 * r} A${r},${r} 0 0 1 ${x - r},${y + 0.2 * r} Z`;
}

/** The rule's marks filled and large, behind the day's number; the sky's as small outlines. */
function Mark({ kind, x, y, r }: { kind: MarkKind; x: number; y: number; r: number }) {
  const hue = useChartHue();
  const filled = { fillOpacity: 0.45, strokeWidth: 1.5 };
  const open = { fill: "var(--bg-surface-2)", strokeWidth: 2 };
  switch (kind) {
    case "spring":
      return <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={3} fill="none" stroke="currentColor" />;
    case "moon":
      return <circle cx={x} cy={y} r={r} fill={hue(HUE.moon)} stroke={hue(HUE.moon)} {...filled} />;
    case "easter":
      return <path d={eggPath(x, y, r)} fill={hue(HUE.easter)} stroke={hue(HUE.easter)} {...filled} />;
    case "sky_moon":
      return <circle cx={x} cy={y} r={r} stroke={hue(HUE.moon)} {...open} />;
    case "sky_easter":
      return <path d={eggPath(x, y, r)} stroke={hue(HUE.easter)} {...open} />;
  }
}

/** What the marks on the sheet mean. */
export function SceneKey() {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {MARKS.map((kind) => (
        <li key={kind} className="flex items-center gap-1.5">
          <svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden="true" data-no-dock>
            <Mark kind={kind} x={10} y={10} r={kind.startsWith("sky") ? 5 : 7} />
          </svg>
          {t(`experiments.easter.key.${kind}`)}
        </li>
      ))}
    </ul>
  );
}

function Cell({ x, y, faint, month, day, children }: CellProps) {
  const { width, height } = SHEET.cell;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill="none" stroke="currentColor" strokeOpacity={0.25} />
      {children}
      {month && (
        <text x={x + 4} y={y + 11} fontSize={10.5} className="fill-current">
          {month}
        </text>
      )}
      <text
        x={x + width / 2}
        y={y + 31}
        fontSize={15}
        textAnchor="middle"
        className="fill-current"
        fillOpacity={faint ? 0.45 : 1}
      >
        {day}
      </text>
    </g>
  );
}

interface CellProps {
  x: number;
  y: number;
  /** A day on which neither full moon nor Easter may fall. */
  faint: boolean;
  /** The month's short name, on the sheet's first day and a month's first. */
  month?: string;
  day: string;
  children: ReactNode;
}

/** The year's calendar sheet from the week of 19 March on, with the rule's full moon and Easter and the sky's. */
export function SceneView({ easter }: { easter: Easter }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { year } = easter;
  const shown = figures(easter);
  const { left, top, cell, weeks, width, height } = SHEET;
  const first = FIRST_DAY - ((weekdayOf(year, FIRST_DAY) + 6) % 7);
  const days = Array.from({ length: 7 * weeks }, (_, i) => first + i);
  const at: Record<MarkKind, number> = {
    spring: 0,
    moon: shown.moon_day,
    easter: shown.easter_day,
    sky_moon: Math.floor(shown.sky_moon),
    sky_easter: shown.sky_easter,
  };
  const word = (day: number, options: Intl.DateTimeFormatOptions) => dateText(year, day, locale, options);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.easter.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left} y={24} fontSize={21} className="fill-current">
        {String(year)}
      </text>
      <text x={width - left} y={24} fontSize={16} textAnchor="end" className="fill-current">
        {t("experiments.easter.drawing.easter", { date: word(shown.easter_day, { day: "numeric", month: "long" }) })}
      </text>
      {days.slice(0, 7).map((day, i) => (
        <text
          key={day}
          x={left + (i + 0.5) * cell.width}
          y={top - 7}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {word(day, { weekday: "short" })}
        </text>
      ))}
      {days.map((day, i) => {
        const x = left + (i % 7) * cell.width;
        const y = top + Math.floor(i / 7) * cell.height;
        const month = i === 0 || day === APRIL ? word(day, { month: "short" }) : undefined;
        return (
          <Cell
            key={day}
            x={x}
            y={y}
            faint={day < 0 || day > LAST_DAY}
            month={month}
            day={String(new Date(Date.UTC(year, 2, 21 + day)).getUTCDate())}
          >
            {day === at.spring && (
              <rect
                x={x + 2}
                y={y + 2}
                width={cell.width - 4}
                height={cell.height - 4}
                rx={3}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
              />
            )}
            {day === at.moon && <Mark kind="moon" x={x + 27} y={y + 26} r={14} />}
            {day === at.easter && <Mark kind="easter" x={x + 27} y={y + 26} r={13} />}
            {day === at.sky_moon && <Mark kind="sky_moon" x={x + 46} y={y + 10} r={5} />}
            {day === at.sky_easter && <Mark kind="sky_easter" x={x + 46} y={y + 10} r={5} />}
          </Cell>
        );
      })}
    </svg>
  );
}

/** Both charts' frame, in its own units. */
const CHART = { width: 360, height: 212, left: 52, right: 348, top: 14, base: 178 };
/** The dates written at the axes, days after 21 March: 21 March, 1, 11 and 25 April. */
const TICKS = [0, APRIL, 21, LAST_DAY];

function Axes() {
  const { left, right, top, base } = CHART;
  return (
    <>
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
    </>
  );
}

/** The 19 years of the cycle: the rule's full moon going back eleven days or on nineteen, and Easter after it. */
export function CycleChart({ easter }: { easter: Easter }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, width, height } = CHART;
  const years = cycle(easter.year);
  const first = easter.year - (easter.year % CYCLE);
  const step = (right - left) / CYCLE;
  const x = (year: number) => left + (year - first + 0.5) * step;
  const y = (day: number) => base - 6 - (day / LAST_DAY) * (base - top - 12);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.easter.view_cycle")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={x(easter.year) - step / 2}
        y={top}
        width={step}
        height={base - top}
        fill="currentColor"
        fillOpacity={0.15}
      />
      <Axes />
      <polyline
        points={years.map((one) => `${x(one.year).toFixed(1)},${y(one.moon_day).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(HUE.moon)}
        strokeOpacity={0.6}
      />
      {years.map((one) => (
        <g key={one.year}>
          <circle cx={x(one.year)} cy={y(one.moon_day)} r={3.5} fill={hue(HUE.moon)} />
          <path d={eggPath(x(one.year), y(one.easter_day), 3.8)} fill={hue(HUE.easter)} />
        </g>
      ))}
      {TICKS.map((day) => (
        <text key={day} x={left - 5} y={y(day) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {dateText(easter.year, day, locale, { day: "numeric", month: "short" })}
        </text>
      ))}
      {[0, 6, 12, 18].map((place) => (
        <text key={place} x={x(first + place)} y={base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {String(first + place)}
        </text>
      ))}
      <text x={right} y={height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.easter.chart.year")}
      </text>
    </svg>
  );
}

/** How often Easter falls on each of the 35 dates, per cent of the years; the year's own date full. */
export function OftenChart({ easter }: { easter: Easter }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, width, height } = CHART;
  const shown = figures(easter);
  const step = (right - left) / LAST_DAY;
  const x = (day: number) => left + (day - 0.5) * step;
  const y = (percent: number) => base - (percent / 4) * (base - top - 8);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.easter.view_often")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {often().map((count, i) => {
        const percent = (100 * count) / ROUND_YEARS;
        return (
          <rect
            key={i}
            x={x(i + 1) - step / 2 + 0.7}
            y={y(percent)}
            width={step - 1.4}
            height={base - y(percent)}
            fill={hue(HUE.easter)}
            fillOpacity={i + 1 === shown.easter_day ? 1 : 0.45}
          />
        );
      })}
      <Axes />
      {[1, 2, 3, 4].map((percent) => (
        <text key={percent} x={left - 5} y={y(percent) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {`${percent} %`}
        </text>
      ))}
      {[1, APRIL, 21, LAST_DAY].map((day) => (
        <text
          key={day}
          x={day === LAST_DAY ? right + 4 : x(day)}
          y={base + 14}
          fontSize={10}
          textAnchor={day === LAST_DAY ? "end" : "middle"}
          className="fill-current"
        >
          {dateText(easter.year, day, locale, { day: "numeric", month: "short" })}
        </text>
      ))}
      <text x={right} y={height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.easter.chart.date")}
      </text>
    </svg>
  );
}
