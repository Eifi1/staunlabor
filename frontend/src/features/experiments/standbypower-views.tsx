/**
 * The drawings of the standby page: `YearView` and `PowerChart`.
 *
 * Apart from `standbypower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `standbypower-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/standbypower.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { KETTLE_W, YEAR_DAYS, figures, type Setup } from "./simulate/standbypower";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** An energy with three digits or so: watt-hours below one kilowatt-hour. */
export function energyText(kwh: number, locale: string): string {
  if (kwh === 0) return `0${NBSP}kWh`;
  if (kwh < 1) return `${formatNumber(1000 * kwh, 1000 * kwh < 10 ? 1 : 0, locale)}${NBSP}Wh`;
  const digits = kwh < 10 ? 2 : kwh < 100 ? 1 : 0;
  return `${formatNumber(kwh, digits, locale)}${NBSP}kWh`;
}

/** A device's power has one digit, as its slider steps; one between two steps (112 W over 44 devices) has two. */
export const powerDigits = (watts: number) => (Math.abs(10 * watts - Math.round(10 * watts)) < 1e-6 ? 1 : 2);

/** The year in its own units: three rows, a thing drawn at the left, its bar `left` to `right`; the calendar above them. */
const YEAR = { width: 360, height: 268, margin: 16, left: 74, right: 344, calendar: 32 } as const;
/** Where each row starts. The standby's is higher: a light for every device stands under its bar. */
const ROWS = { standby: 48, kettle: 134, shower: 200 } as const;
const BAR = { down: 24, high: 16 } as const;
const LIGHTS = { most: 50, down: 54, r: 2.2 } as const;
/** The colour of a standby light, the same in the light and the dark appearance. */
const GLOW = "#ef4444";

const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** A dark television with its little light, lit while anything is plugged in. */
function Television({ lit }: { lit: boolean }) {
  return (
    <g>
      <path d="M18,58 h42 v28 h-42 Z M30,94 h18 M39,86 v8" {...LINE} />
      <circle cx={54} cy={80} r={3} fill={lit ? GLOW : "currentColor"} fillOpacity={lit ? 1 : 0.3} />
    </g>
  );
}

function Kettle() {
  return (
    <path
      d="M26,150 h22 l5,32 h-32 Z M26,154 l-9,-3 l5,12 M50,154 q14,2 8,16 q-2,6 -6,6 M33,150 v-4 h8 v4 M28,190 h18"
      {...LINE}
    />
  );
}

function Shower() {
  return (
    <path
      d="M20,248 v-36 q0,-6 6,-6 h12 q6,0 6,6 v4 M32,224 q0,-8 12,-8 q12,0 12,8 Z M36,232 v5 M44,232 v5 M52,232 v5 M36,243 v5 M44,243 v5 M52,243 v5"
      {...LINE}
    />
  );
}

/** One row: its name, what it has used up by today, the year's bar in pale and as much of it as the days have filled. */
function Row({
  top,
  name,
  used,
  part,
  days,
  colour,
  testId,
}: {
  top: number;
  name: string;
  used: string;
  part: number;
  days: number;
  colour: string;
  testId: string;
}) {
  const width = (YEAR.right - YEAR.left) * part;
  return (
    <g>
      <text x={YEAR.left} y={top + 16} fontSize={13} className="fill-current">
        {name}
      </text>
      <text x={YEAR.right} y={top + 16} fontSize={13} fontWeight={600} textAnchor="end" fill="var(--text-primary)">
        {used}
      </text>
      <rect x={YEAR.left} y={top + BAR.down} width={width} height={BAR.high} fill={colour} fillOpacity={0.25} />
      <rect
        data-testid={testId}
        x={YEAR.left}
        y={top + BAR.down}
        width={(width * days) / YEAR_DAYS}
        height={BAR.high}
        fill={colour}
      />
    </g>
  );
}

/** How the year fills three bars, all on one scale: the longest reaches the edge on the last day. */
export function YearView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.standbypower.scene.${key}`, values);
  const shown = figures(setup);
  const year = figures({ ...setup, days: YEAR_DAYS });
  const longest = Math.max(year.standby_kwh, year.kettle_kwh, year.shower_kwh);
  const part = (kwh: number) => (longest > 0 ? kwh / longest : 0);
  const one = (value: number) => formatNumber(value, 1, locale);
  const power = formatNumber(setup.power_w, powerDigits(setup.power_w), locale);
  const gap = (YEAR.right - YEAR.left) / LIGHTS.most;
  const lit = setup.off_h < 24;
  const gone = YEAR.margin + ((YEAR.right - YEAR.margin) * setup.days) / YEAR_DAYS;
  return (
    <svg
      viewBox={`0 0 ${YEAR.width} ${YEAR.height}`}
      role="img"
      aria-label={t("experiments.standbypower.view_year")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={YEAR.margin} y={22} fontSize={13} className="fill-current">
        {s("day", { day: formatNumber(setup.days, 0, locale) })}
      </text>
      <path d={`M${YEAR.margin},${YEAR.calendar} H${YEAR.right}`} {...LINE} strokeOpacity={0.3} />
      <path d={`M${YEAR.margin},${YEAR.calendar} H${gone}`} {...LINE} />
      <Television lit={lit && setup.devices > 0} />
      <Kettle />
      <Shower />
      <Row
        top={ROWS.standby}
        name={s("standby", { devices: formatNumber(setup.devices, 0, locale), power })}
        used={energyText(shown.standby_kwh, locale)}
        part={part(year.standby_kwh)}
        days={setup.days}
        colour={GLOW}
        testId="standby"
      />
      {Array.from({ length: setup.devices }, (_, k) => (
        <circle
          key={k}
          data-testid="light"
          cx={YEAR.left + (k + 0.5) * gap}
          cy={ROWS.standby + LIGHTS.down}
          r={LIGHTS.r}
          fill={lit ? GLOW : "currentColor"}
          fillOpacity={lit ? 1 : 0.4}
        />
      ))}
      <Row
        top={ROWS.kettle}
        name={s("kettle", { litres: one(setup.kettle_l) })}
        used={energyText(shown.kettle_kwh, locale)}
        part={part(year.kettle_kwh)}
        days={setup.days}
        colour={hue(0)}
        testId="kettle"
      />
      <Row
        top={ROWS.shower}
        name={s("shower", { minutes: one(setup.shower_min) })}
        used={energyText(shown.shower_kwh, locale)}
        part={part(year.shower_kwh)}
        days={setup.days}
        colour={hue(2)}
        testId="shower"
      />
    </svg>
  );
}

/** The chart in its own units: how long something runs in a day along, its power up, each step ten times the last. */
const CHART = { width: 360, height: 290, left: 56, right: 306, top: 30, base: 238 } as const;
/** The axes' ends: 0.1 minutes to a whole day, 0.05 W to 50 kW. */
const TIME = { least: 0.1, most: 1440 } as const;
const POWER = { least: 0.05, most: 50_000 } as const;
/** A line for each of these energies, kWh a year. */
const ENERGIES = [1, 10, 100, 1000, 10_000] as const;
/** Kilowatt-hours a year as watts times minutes a day. */
const wattMinutes = (kwh: number) => (kwh * 1000 * 60) / YEAR_DAYS;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

const along = (minutes: number) =>
  CHART.left + (Math.log(minutes / TIME.least) / Math.log(TIME.most / TIME.least)) * (CHART.right - CHART.left);
const up = (watts: number) =>
  CHART.base - (Math.log(watts / POWER.least) / Math.log(POWER.most / POWER.least)) * (CHART.base - CHART.top);

function Dot({
  minutes,
  watts,
  colour,
  left,
  children,
}: {
  minutes: number;
  watts: number;
  colour: string;
  left?: boolean;
  children: ReactNode;
}) {
  // Nothing runs, nothing to show: naught has no place on such a scale.
  if (minutes <= 0 || watts <= 0) return null;
  const [x, y] = [along(minutes), up(watts)];
  return (
    <g>
      <circle cx={x} cy={y} r={6} fill={colour} stroke="var(--text-primary)" />
      <text
        x={left ? x - 11 : x + 11}
        y={y + 4}
        fontSize={13}
        textAnchor={left ? "end" : "start"}
        fill="var(--text-primary)"
        {...HALO}
      >
        {children}
      </text>
    </g>
  );
}

/** The axes with their numbers, and a slanting line for each energy with its number at the right. */
function Scales() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.standbypower.chart.${key}`, values);
  const times = [
    { minutes: 1, text: c("minutes", { value: "1" }) },
    { minutes: 10, text: c("minutes", { value: "10" }) },
    { minutes: 60, text: c("hours", { value: "1" }) },
    { minutes: 1440, text: c("hours", { value: "24" }) },
  ];
  const powers = [
    { watts: 1, text: `1${NBSP}W` },
    { watts: 100, text: `100${NBSP}W` },
    { watts: 10_000, text: `10${NBSP}kW` },
  ];
  return (
    <g fontSize={12} className="fill-current">
      {ENERGIES.map((kwh) => {
        const from = Math.max(TIME.least, wattMinutes(kwh) / POWER.most);
        const last = up(wattMinutes(kwh) / TIME.most);
        return (
          <g key={kwh}>
            <path
              d={`M${along(from).toFixed(2)},${up(wattMinutes(kwh) / from).toFixed(2)} L${CHART.right},${last.toFixed(2)}`}
              stroke="currentColor"
              strokeOpacity={0.5}
              strokeDasharray="4 4"
            />
            <text x={CHART.right + 9} y={last + 4}>
              {formatNumber(kwh, 0, locale)}
            </text>
          </g>
        );
      })}
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right} V${CHART.top}`}
        fill="none"
        stroke="currentColor"
      />
      {powers.map(({ watts, text }) => (
        <text key={watts} x={CHART.left - 6} y={up(watts) + 4} textAnchor="end">
          {text}
        </text>
      ))}
      {times.map(({ minutes, text }) => (
        <text key={minutes} x={along(minutes)} y={CHART.base + 17} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={8} y={18}>
        {c("up")}
      </text>
      <text x={CHART.width - 8} y={18} textAnchor="end">
        {c("energy")}
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 40} textAnchor="middle">
        {c("along")}
      </text>
    </g>
  );
}

/** Power over time on scales of tenfold steps: what lies on one slanting line uses the same energy. */
export function PowerChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shown = figures(setup);
  const name = (key: string) => t(`experiments.standbypower.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.standbypower.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Scales />
      <Dot minutes={setup.shower_min} watts={shown.shower_w} colour={hue(2)}>
        {name("shower")}
      </Dot>
      <Dot minutes={shown.kettle_min} watts={KETTLE_W} colour={hue(0)}>
        {name("kettle")}
      </Dot>
      <Dot minutes={(24 - setup.off_h) * 60} watts={shown.standby_w} colour={GLOW} left>
        {name("standby")}
      </Dot>
    </svg>
  );
}
