/**
 * The drawings of the page on Mars time: `ClocksView`, `BandView`, `CountView`. The page holds the state and the play,
 * `marsday-sections.tsx` the text below it. Every hour drawn is the port's (`simulate/marsday.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  FIRST_SOL,
  LAST_SOL,
  NIGHT_FROM_H,
  NIGHT_TO_H,
  SOL_D,
  type MarsdayFigures,
  type Setup,
} from "./simulate/marsday";
import { STAGE, VIEW_FRAME } from "./stage";

const MARS_HUE = 1;
const OFFICE_HUE = 0;

/** A clock's time, "16:05", of hours of any size. */
export function clockText(hours: number): string {
  const minutes = ((Math.round(hours * 60) % 1440) + 1440) % 1440;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

/** An office's zone as it is written, "UTC−7" or "UTC+5:30". */
function zoneText(zone: number): string {
  const size = Math.abs(zone);
  const minutes = Math.round((size % 1) * 60);
  return `UTC${zone < 0 ? "−" : "+"}${Math.floor(size)}${minutes > 0 ? `:${String(minutes).padStart(2, "0")}` : ""}`;
}

/** The two dials side by side: their middles, the dial, the shift's arc and the digits. */
const DIALS = { width: 360, height: 222, y: 104, mars: 92, office: 268, dial: 70, arc: 61, digits: 42 };
const DIGITS = [12, 18, 24, 6] as const;

/** A place on a 24-hour dial: noon at the top, the hours clockwise. */
function onDial(x: number, hour: number, radius: number): [number, number] {
  const turn = ((hour - 12) / 24) * 2 * Math.PI;
  return [x + radius * Math.sin(turn), DIALS.y - radius * Math.cos(turn)];
}

const at = ([x, y]: [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The way along the dial from one hour on, `length` hours long. */
function arc(x: number, from: number, length: number, radius: number): string {
  const big = length > 12 ? 1 : 0;
  return `${at(onDial(x, from, radius))} A${radius},${radius} 0 ${big} 1 ${at(onDial(x, from + length, radius))}`;
}

function Dial({
  x,
  title,
  start,
  length,
  hue,
}: {
  x: number;
  title: string;
  start: number;
  length: number;
  hue: string;
}) {
  const { t } = useTranslation();
  const { y, dial, digits } = DIALS;
  const night = (NIGHT_TO_H - NIGHT_FROM_H + 24) % 24;
  const [hx, hy] = onDial(x, start, dial - 4);
  return (
    <g>
      <path d={`M${x},${y} L${arc(x, NIGHT_FROM_H, night, dial)} Z`} fill="currentColor" fillOpacity={0.2} />
      <circle cx={x} cy={y} r={dial} fill="none" stroke="currentColor" />
      <path d={`M${arc(x, start, length, DIALS.arc)}`} fill="none" stroke={hue} strokeWidth={11} strokeOpacity={0.8} />
      <line x1={x} y1={y} x2={hx} y2={hy} stroke={hue} strokeWidth={3} strokeLinecap="round" />
      <circle cx={x} cy={y} r={4} fill={hue} />
      <g className="fill-current" textAnchor="middle">
        {DIGITS.map((hour) => {
          const [dx, dy] = onDial(x, hour, digits);
          return (
            <text
              key={hour}
              x={dx}
              y={dy + 4}
              fontSize={12}
              stroke="var(--bg-surface-2)"
              strokeWidth={3}
              paintOrder="stroke"
            >
              {hour}
            </text>
          );
        })}
        <text x={x} y={20} fontSize={12} fontWeight={600}>
          {title}
        </text>
        <text x={x} y={196} fontSize={17} fontWeight={600}>
          {clockText(start)}
        </text>
        <text x={x} y={212} fontSize={12}>
          {t("experiments.marsday.clocks.until", { time: clockText(start + length) })}
        </text>
      </g>
    </g>
  );
}

/** The shift on the rover's clock, where it never moves, and on the office's, where it slides. */
export function ClocksView({ setup, shown }: { setup: Setup; shown: MarsdayFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.marsday.clocks.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${DIALS.width} ${DIALS.height}`}
      role="img"
      aria-label={t("experiments.marsday.view_clocks")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Dial x={DIALS.mars} title={c("mars")} start={setup.shift_h} length={setup.length_h} hue={hue(MARS_HUE)} />
      <Dial
        x={DIALS.office}
        title={c("office", { zone: zoneText(setup.zone_h) })}
        start={shown.start_h}
        length={shown.length_h}
        hue={hue(OFFICE_HUE)}
      />
      <text x={DIALS.width / 2} y={196} fontSize={12} textAnchor="middle" className="fill-current">
        {c("sol", { sol: String(setup.sol) })}
      </text>
    </svg>
  );
}

const BAND = { width: 360, height: 252, left: 34, right: 346, top: 28, base: 212 };
const SOL_MARKS = [1, 20, 40, 60, 80] as const;
const HOUR_MARKS = [0, 6, 12, 18, 24] as const;
const hourX = (hour: number) => BAND.left + (hour / 24) * (BAND.right - BAND.left);
const solY = (sol: number) => BAND.top + 2 + ((sol - FIRST_SOL) / (LAST_SOL - FIRST_SOL)) * (BAND.base - BAND.top - 4);

/** One shift as a bar, cut at midnight and carried on from the left. */
function Shift({ start, length, y, thick }: { start: number; length: number; y: number; thick: number }) {
  const over = start + length - 24;
  return (
    <>
      <rect
        x={hourX(start)}
        y={y - thick / 2}
        width={hourX(Math.min(24, start + length)) - hourX(start)}
        height={thick}
      />
      {over > 0 && <rect x={hourX(0)} y={y - thick / 2} width={hourX(over) - hourX(0)} height={thick} />}
    </>
  );
}

/** Every sol's shift over the office's clock, one under the other: a band that slides to the right; the sol shown is dark. */
export function BandView({ setup, shown }: { setup: Setup; shown: MarsdayFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { shift_h, length_h, zone_h } = setup;
  const rows = useMemo(
    () =>
      Array.from({ length: LAST_SOL - FIRST_SOL + 1 }, (_, k) => {
        const sol = FIRST_SOL + k;
        return { sol, start: figures({ sol, shift_h, length_h, zone_h }).start_h };
      }),
    [shift_h, length_h, zone_h],
  );
  const b = (key: string) => t(`experiments.marsday.band.${key}`);
  const height = BAND.base - BAND.top;
  return (
    <svg
      viewBox={`0 0 ${BAND.width} ${BAND.height}`}
      role="img"
      aria-label={t("experiments.marsday.view_band")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="currentColor" fillOpacity={0.15}>
        <rect x={hourX(0)} y={BAND.top} width={hourX(NIGHT_TO_H) - hourX(0)} height={height} />
        <rect x={hourX(NIGHT_FROM_H)} y={BAND.top} width={hourX(24) - hourX(NIGHT_FROM_H)} height={height} />
      </g>
      <g fill={hue(OFFICE_HUE)} fillOpacity={0.4}>
        {rows.map(({ sol, start }) => (
          <Shift key={sol} start={start} length={shown.length_h} y={solY(sol)} thick={1.5} />
        ))}
      </g>
      <g fill={hue(OFFICE_HUE)}>
        <Shift start={shown.start_h} length={shown.length_h} y={solY(setup.sol)} thick={6} />
      </g>
      <rect
        x={BAND.left}
        y={BAND.top}
        width={BAND.right - BAND.left}
        height={height}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <g fontSize={11} className="fill-current">
        <text x={BAND.left - 5} y={18} textAnchor="end">
          {b("sol")}
        </text>
        <text x={hourX(NIGHT_TO_H / 2)} y={18} textAnchor="middle">
          {b("night")}
        </text>
        {SOL_MARKS.map((sol) => (
          <text key={sol} x={BAND.left - 5} y={solY(sol) + 4} textAnchor="end">
            {sol}
          </text>
        ))}
        {HOUR_MARKS.map((hour) => (
          <text key={hour} x={hourX(hour)} y={BAND.base + 14} textAnchor="middle">
            {hour}
          </text>
        ))}
        <text x={(BAND.left + BAND.right) / 2} y={BAND.height - 8} textAnchor="middle">
          {b("axis")}
        </text>
      </g>
    </svg>
  );
}

/** Days above, sols below, along one line of 38 days. */
const COUNT = { width: 360, height: 104, left: 18, right: 342, line: 52, tick: 14, days: 38 };
const DAY_MARKS = [0, 10, 20, 30, 37];
const COUNT_SOL_MARKS = [0, 10, 20, 30, 36];
const dayX = (day: number) => COUNT.left + (day / COUNT.days) * (COUNT.right - COUNT.left);

function Ticks({
  last,
  size,
  marks,
  up,
  hue,
}: {
  last: number;
  size: number;
  marks: number[];
  up: boolean;
  hue: string;
}) {
  const locale = useLocale();
  const sign = up ? -1 : 1;
  return (
    <>
      <g stroke={hue} strokeWidth={2}>
        {Array.from({ length: last + 1 }, (_, k) => (
          <line
            key={k}
            x1={dayX(k * size)}
            x2={dayX(k * size)}
            y1={COUNT.line}
            y2={COUNT.line + sign * (marks.includes(k) ? COUNT.tick + 4 : COUNT.tick)}
          />
        ))}
      </g>
      <g fontSize={11} textAnchor="middle" className="fill-current">
        {marks.map((k) => (
          <text key={k} x={dayX(k * size)} y={up ? COUNT.line - 22 : COUNT.line + 30}>
            {formatNumber(k, 0, locale)}
          </text>
        ))}
      </g>
    </>
  );
}

/** Why the shift comes round: 37 days and 36 sols are almost the same stretch of time. */
export function CountView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.marsday.sweet.${key}`);
  return (
    <svg
      viewBox={`0 0 ${COUNT.width} ${COUNT.height}`}
      role="img"
      aria-label={t("experiments.marsday.view_count")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ticks last={37} size={1} marks={DAY_MARKS} up hue={hue(OFFICE_HUE)} />
      <Ticks last={36} size={SOL_D} marks={COUNT_SOL_MARKS} up={false} hue={hue(MARS_HUE)} />
      <line x1={COUNT.left} x2={COUNT.right} y1={COUNT.line} y2={COUNT.line} stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={COUNT.left - 6} y={14}>
          {w("days")}
        </text>
        <text x={COUNT.left - 6} y={COUNT.height - 6}>
          {w("sols")}
        </text>
      </g>
    </svg>
  );
}
