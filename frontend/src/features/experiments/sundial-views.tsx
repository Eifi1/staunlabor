/**
 * The drawings of the standing sundial's page: `DialView`, the dial from above;
 * and the words for a date and a clock's time the page and its sections share.
 *
 * Apart from `sundial-page.tsx` as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `sundial-sections.tsx`
 * the text below it, and this file the drawing.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { useChartHue } from "@/shared/state/palette-store";
import { hourPoint, dateOffsetM, monthStart, type DayPoint, type Dial, type Reading } from "./simulate/sundial";
import { VIEW_FRAME } from "./stage";

/** The view, px; the dial's middle in its middle. The ellipse's half-width
 *  takes `FILL` of the half-view, so the hour labels fit outside it. */
const VIEW = { width: 320, height: 250 } as const;
const FILL = 0.74;
/** The hour marks drawn: true local time, 4 to 20 h. */
const HOURS = Array.from({ length: 17 }, (_, i) => i + 4);
/** Where the hour labels stand: this far out, in half-widths. */
const LABEL_OUT = 1.13;
/** The person seen from above, m: small, so the date scale's labels beside
 *  the place stay readable. */
const HEAD_M = 0.09;

export const SUN_HUE = 1;
export const SHADOW_HUE = 0;

/** A day of the year as the reader writes a date: "21. Juni 2026". */
export function dateText(year: number, day: number, locale: string, withYear = true): string {
  const at = Date.UTC(year, 0, day);
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(at);
}

/** A month's short name in the reader's language. */
function monthShort(month: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(Date.UTC(2026, month - 1, 1));
}

/** Hours as a clock shows them, "13:07": to the nearest minute, 24:00 as 0:00. */
export function clockText(hours: number): string {
  const minutes = Math.round((((hours % 24) + 24) % 24) * 60) % 1440;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

/** A span of minutes as hours and minutes, "1 h 27 min", or "25 min". */
export function spanText(minutes: number): string {
  const whole = Math.round(Math.abs(minutes));
  const h = Math.floor(whole / 60);
  return h > 0 ? `${h} h ${whole % 60} min` : `${whole} min`;
}

/** The scale of dates: a tick where the person stands on each month's first,
 *  at its true noon, the first half's months on the west side, the second's
 *  on the east. */
function DateScale({ dial, curve, year, at }: { dial: Dial; curve: DayPoint[]; year: number; at: AtFn }) {
  const locale = useLocale();
  const ticks = Array.from({ length: 12 }, (_, m) => {
    const point = curve[monthStart(year, m + 1) - 1];
    return { month: m + 1, y: dateOffsetM(dial, point.declination_deg) };
  });
  const [lowX, lowY] = at(0, dateOffsetM(dial, -23.44));
  const [, highY] = at(0, dateOffsetM(dial, 23.44));
  return (
    <g fontSize={7.5} fill="currentColor">
      <line x1={lowX} y1={lowY} x2={lowX} y2={highY} stroke="currentColor" strokeWidth={1.2} />
      {ticks.map(({ month, y }) => {
        const side = month <= 6 ? -1 : 1;
        const [x, py] = at(0, y);
        return (
          <g key={month}>
            <line x1={x} y1={py} x2={x + side * 5} y2={py} stroke="currentColor" />
            <text x={x + side * 7} y={py + 2.5} textAnchor={side < 0 ? "end" : "start"} opacity={0.8}>
              {monthShort(month, locale)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

type AtFn = (x: number, y: number) => [number, number];

/** The hour marks on the ellipse and their numbers outside it. */
function HourMarks({ dial, at }: { dial: Dial; at: AtFn }) {
  const outer = { ...dial, half_width_m: dial.half_width_m * LABEL_OUT };
  return (
    <g fontSize={9} fill="currentColor">
      {HOURS.map((hour) => {
        const [x, y] = at(...hourPoint(dial, 15 * (hour - 12)));
        const [lx, ly] = at(...hourPoint(outer, 15 * (hour - 12)));
        return (
          <g key={hour}>
            <circle cx={x} cy={y} r={2.2} />
            <text x={lx} y={ly + 3} textAnchor="middle">
              {hour}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The Sun's direction at the frame's edge, a small disc there, its rays to
 *  the dial's middle faint. */
function SunMark({ azimuthDeg, colour }: { azimuthDeg: number; colour: string }) {
  const a = (azimuthDeg * Math.PI) / 180;
  const x = VIEW.width / 2 + 0.44 * VIEW.width * Math.sin(a);
  const y = VIEW.height / 2 - 0.42 * VIEW.height * Math.cos(a);
  return (
    <g>
      <line
        x1={x}
        y1={y}
        x2={VIEW.width / 2}
        y2={VIEW.height / 2}
        stroke={colour}
        strokeDasharray="2 4"
        opacity={0.6}
      />
      <circle cx={x} cy={y} r={8} fill={colour} />
    </g>
  );
}

/**
 * The dial from above, north up: the hour marks on their ellipse, the scale
 * of dates along the north–south line, the person standing on the day's place
 * and the shadow of the raised hand; where its line crosses the ellipse, the
 * time it reads, ringed. With the Sun down, the person stands without one.
 */
export function DialView({
  dial,
  reading,
  curve,
  year,
}: {
  dial: Dial;
  reading: Reading;
  curve: DayPoint[];
  year: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const k = (FILL * VIEW.width) / 2 / dial.half_width_m;
  const at: AtFn = (x, y) => [VIEW.width / 2 + x * k, VIEW.height / 2 - y * k];
  const depth = dial.half_width_m * Math.sin((dial.latitude_deg * Math.PI) / 180);
  const [fx, fy] = at(0, reading.foot_m);
  const tip = reading.tip && at(...reading.tip);
  const crossing = reading.crossing && at(...reading.crossing);
  const compass = (key: string, x: number, y: number) => (
    <text x={x} y={y} fontSize={10} fontWeight={600} fill="currentColor" textAnchor="middle">
      {t(`experiments.sundial.compass.${key}`)}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.sundial.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {compass("n", VIEW.width / 2, 12)}
      {compass("s", VIEW.width / 2, VIEW.height - 5)}
      {compass("w", 9, VIEW.height / 2 + 4)}
      {compass("e", VIEW.width - 9, VIEW.height / 2 + 4)}
      <ellipse
        cx={VIEW.width / 2}
        cy={VIEW.height / 2}
        rx={dial.half_width_m * k}
        ry={depth * k}
        fill="currentColor"
        fillOpacity={0.06}
        stroke="currentColor"
        strokeOpacity={0.45}
      />
      <HourMarks dial={dial} at={at} />
      <DateScale dial={dial} curve={curve} year={year} at={at} />
      {reading.shadow_m !== null && <SunMark azimuthDeg={reading.azimuth_deg} colour={hue(SUN_HUE)} />}
      {crossing && tip && (
        <g className="text-primary" stroke="currentColor" strokeLinecap="round">
          {!reading.reaches && (
            <line x1={tip[0]} y1={tip[1]} x2={crossing[0]} y2={crossing[1]} strokeDasharray="3 3" opacity={0.6} />
          )}
          <line x1={fx} y1={fy} x2={tip[0]} y2={tip[1]} strokeWidth={5} opacity={0.55} />
          <circle cx={crossing[0]} cy={crossing[1]} r={7} fill="none" stroke={hue(SHADOW_HUE)} strokeWidth={2.5} />
        </g>
      )}
      <circle cx={fx} cy={fy} r={HEAD_M * k} className="text-primary" fill="currentColor" />
    </svg>
  );
}
