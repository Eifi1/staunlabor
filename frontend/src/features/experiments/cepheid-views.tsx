/**
 * The drawings of the page of the star that tells how far it is: `SceneView`
 * (the pulsating star and its light curve with the reader's span), `LawChart`,
 * `WayScale` and `LeavittChart`, with the way distances are written.
 *
 * Apart from `cepheid-page.tsx` from the first line (the size limits): the page
 * holds the state and the play, `cepheid-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/cepheid.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  absoluteMag,
  brightness,
  CALIBRATORS,
  CREST,
  LEAST_PERIOD_D,
  LEAVITT,
  leavittLine,
  MILKY_WAY_LY,
  MOST_PERIOD_D,
  OTHERWISE_LY,
  type CandleFigures,
  type Kind,
  type Setup,
} from "./simulate/cepheid";
import { STAGE, VIEW_FRAME } from "./stage";

/** How many rounds the light curve shows. */
export const ROUNDS = 2.5;
/** The star's swelling is drawn this many times too large (the caption says so). */
const SWELL = 3;
const LINE_HUE = 2;
const SPAN_HUE = 1;
const SECOND_HUE = 4;
/** The night sky and what stands on it, the same in light and dark. */
const NIGHT = { sky: "#10162b", ink: "#e8ecf7", star: "#ffdf80" } as const;
const FONT = 13;

type T = (key: string) => string;

/** A distance as the page writes it: light-years, or millions of them, three digits. */
export function wayText(ly: number, t: T, locale: string): string {
  const far = ly >= 1e6;
  const unit = t(`experiments.cepheid.play.${far ? "mly" : "ly"}`);
  return `${formatSig(far ? ly / 1e6 : ly, locale, 3)} ${unit}`;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const path = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A label in the drawing's ink, with a rim of the ground's colour where a line passes behind it. */
function Label({
  x,
  y,
  anchor = "start",
  children,
}: {
  x: number;
  y: number;
  anchor?: "start" | "middle" | "end";
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={FONT}
      className="fill-current"
      stroke="var(--bg-surface-2)"
      strokeWidth={3}
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** The scene in its own units: the sky's panel, and the light curve's plot. */
const SCENE = { width: 560, height: 256, sky: 168, cx: 84, cy: 116, r: 40 } as const;
const PLOT = { left: 214, right: 546, top: 54, bottom: 208 } as const;

/** The star as large and as bright as it is just now, on the night sky. */
function StarInSky({ setup, shown, name }: { setup: Setup; shown: CandleFigures; name: string }) {
  const r = SCENE.r * (1 + SWELL * (shown.size - 1));
  const bright = clamp(0.5 - (shown.now_mag - setup.seen_mag) / Math.max(setup.range_mag, 0.1), 0, 1);
  return (
    <g>
      <rect x={8} y={8} width={SCENE.sky} height={SCENE.height - 16} rx={8} fill={NIGHT.sky} />
      <circle cx={SCENE.cx + 8} cy={SCENE.cy} r={r + 26} fill={NIGHT.star} fillOpacity={0.03 + 0.15 * bright} />
      <circle cx={SCENE.cx + 8} cy={SCENE.cy} r={r + 13} fill={NIGHT.star} fillOpacity={0.05 + 0.27 * bright} />
      <circle cx={SCENE.cx + 8} cy={SCENE.cy} r={r} fill={NIGHT.star} fillOpacity={0.5 + 0.5 * bright} />
      <circle cx={SCENE.cx + 8} cy={SCENE.cy} r={SCENE.r} fill="none" stroke={NIGHT.sky} strokeDasharray="4 4" />
      <text x={SCENE.cx + 8} y={SCENE.height - 24} textAnchor="middle" fontSize={FONT} fill={NIGHT.ink}>
        {name}
      </text>
    </g>
  );
}

/** Ticks a reader can count by: at most five over the days shown. */
function dayTicks(days: number): number[] {
  const step = [1, 2, 5, 10, 20, 50, 100].find((s) => days / s <= 5) ?? 100;
  return Array.from({ length: Math.floor(days / step) + 1 }, (_, k) => k * step);
}

/** The light over the days, and the span from the first crest to where the reader put its end. */
function LightCurve({ setup, shown }: { setup: Setup; shown: CandleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const days = ROUNDS * setup.period_d;
  const range = Math.max(setup.range_mag, 0.1);
  const x = (day: number) => PLOT.left + ((PLOT.right - PLOT.left) * day) / days;
  const y = (mag: number) => PLOT.top + ((PLOT.bottom - PLOT.top) * (mag - setup.seen_mag + range / 2)) / range;
  const at = (day: number) => y(brightness(setup, day));
  const curve = Array.from({ length: 201 }, (_, k) => (days * k) / 200).map((day) => [x(day), at(day)] as const);
  const from = CREST * setup.period_d;
  const to = Math.min(from + setup.read_d, days);
  const digits = setup.read_d < 10 ? 2 : 1;
  const span = `${formatNumber(setup.read_d, digits, locale)} ${t("experiments.cepheid.play.days")}`;
  const color = hue(SPAN_HUE);
  return (
    <g>
      <path
        d={`M${PLOT.left},${PLOT.top - 6} V${PLOT.bottom + 6} H${PLOT.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {[-0.5, 0.5].map((share) => (
        <Label key={share} x={PLOT.left - 5} y={y(setup.seen_mag + share * range) + 4} anchor="end">
          {formatNumber(setup.seen_mag + share * range, 1, locale)}
        </Label>
      ))}
      <line
        x1={PLOT.left}
        x2={PLOT.right}
        y1={y(setup.seen_mag)}
        y2={y(setup.seen_mag)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
      {dayTicks(days).map((day) => (
        <g key={day}>
          <line x1={x(day)} x2={x(day)} y1={PLOT.bottom + 6} y2={PLOT.bottom + 11} stroke="currentColor" />
          <Label x={x(day)} y={PLOT.bottom + 25} anchor="middle">
            {day}
          </Label>
        </g>
      ))}
      <Label x={PLOT.right} y={PLOT.bottom + 42} anchor="end">
        {t("experiments.cepheid.play.days")}
      </Label>
      <path d={path(curve)} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2.5} />
      <g stroke={color} strokeWidth={2}>
        <line x1={x(from)} x2={x(to)} y1={36} y2={36} strokeWidth={3} />
        <line x1={x(from)} x2={x(from)} y1={30} y2={at(from)} />
        <line x1={x(to)} x2={x(to)} y1={30} y2={at(to)} strokeDasharray={shown.fits === "next" ? undefined : "5 4"} />
      </g>
      <circle cx={x(to)} cy={at(to)} r={5} fill={color} />
      <text
        x={clamp((x(from) + x(to)) / 2, PLOT.left + 40, PLOT.right - 40)}
        y={24}
        textAnchor="middle"
        fontSize={15}
        className="fill-current font-semibold"
      >
        {span}
      </text>
      <circle cx={x(setup.day)} cy={y(shown.now_mag)} r={6} fill={NIGHT.star} stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

/** The star on the left, its light over the days on the right, the span over it. */
export function SceneView({ setup, shown, name }: { setup: Setup; shown: CandleFigures; name: string }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.cepheid.view_scene")}
    >
      <StarInSky setup={setup} shown={shown} name={name} />
      <LightCurve setup={setup} shown={shown} />
    </svg>
  );
}

/** A chart over the period, tenfold from mark to mark: its frame, its ticks and its two titles. */
const CHART = { width: 560, height: 320, left: 44, right: 546, top: 28, bottom: 272 } as const;
const chartX = (period: number) =>
  CHART.left + ((CHART.right - CHART.left) * Math.log10(period / LEAST_PERIOD_D)) / Math.log10(MOST_PERIOD_D);
/** Magnitudes on the chart's height, the bright (small) ones at the top. */
const chartY = (brightest: number, faintest: number) => (mag: number) =>
  CHART.top + ((CHART.bottom - CHART.top) * (mag - brightest)) / (faintest - brightest);

function PeriodAxes({ y, ticks, title }: { y: (mag: number) => number; ticks: number[]; title: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g>
      <path
        d={`M${CHART.left},${CHART.top - 6} V${CHART.bottom} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {ticks.map((mag) => (
        <g key={mag}>
          <line x1={CHART.left - 4} x2={CHART.left} y1={y(mag)} y2={y(mag)} stroke="currentColor" />
          <Label x={CHART.left - 7} y={y(mag) + 4} anchor="end">
            {formatNumber(mag, 0, locale)}
          </Label>
        </g>
      ))}
      {[1, 3, 10, 30, 100].map((period) => (
        <g key={period}>
          <line x1={chartX(period)} x2={chartX(period)} y1={CHART.bottom} y2={CHART.bottom + 5} stroke="currentColor" />
          <Label x={chartX(period)} y={CHART.bottom + 19} anchor="middle">
            {period}
          </Label>
        </g>
      ))}
      <Label x={6} y={14}>
        {title}
      </Label>
      <Label x={CHART.right} y={CHART.bottom + 38} anchor="end">
        {t("experiments.cepheid.chart.axis_period")}
      </Label>
    </g>
  );
}

/** Leavitt's law with the ten stars it was calibrated on, both kinds' lines, and the reader's star on it. */
export function LawChart({ setup, shown }: { setup: Setup; shown: CandleFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = chartY(-8, 1);
  const line = (kind: Kind) =>
    path([LEAST_PERIOD_D, MOST_PERIOD_D].map((period) => [chartX(period), y(absoluteMag(period, kind))] as const));
  const [px, py] = [chartX(setup.read_d), y(shown.absolute_mag)];
  const c = (key: string) => t(`experiments.cepheid.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.cepheid.view_law")}
      data-no-dock
    >
      <PeriodAxes y={y} ticks={[-8, -6, -4, -2, 0]} title={c("axis_abs")} />
      <path d={line("first")} stroke={hue(LINE_HUE)} strokeWidth={2.5} />
      <path d={line("second")} stroke={hue(SECOND_HUE)} strokeWidth={2.5} strokeDasharray="7 4" />
      <circle cx={CHART.left + 18} cy={y(-7.4) - 4} r={4} fill={hue(LINE_HUE)} />
      <Label x={CHART.left + 30} y={y(-7.4)}>
        {c("ten")}
      </Label>
      {CALIBRATORS.map(([period, mag]) => (
        <circle key={period} cx={chartX(period)} cy={y(mag)} r={4} fill={hue(LINE_HUE)} />
      ))}
      <path
        d={`M${CHART.left},${py.toFixed(1)} H${px.toFixed(1)} V${CHART.bottom}`}
        fill="none"
        stroke={hue(SPAN_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      {/* Over the first line's end and, in two rows, under the second's: the reader's dashed line runs through
          neither, at the opening span and at each of the three stars' own. */}
      <Label x={CHART.right} y={y(-7.4)} anchor="end">
        {c("first")}
      </Label>
      {c("second")
        .split(/(?<=[,，])\s*/)
        .map((words, row) => (
          <Label key={words} x={CHART.right} y={y(absoluteMag(50, "second")) + 24 + 16 * row} anchor="end">
            {words}
          </Label>
        ))}
      <circle cx={px} cy={py} r={8} fill={hue(SPAN_HUE)} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The distances' scale: tenfold from mark to mark, 10 light-years to a thousand million. */
const WAY = { width: 560, height: 122, left: 30, right: 530, y: 48, from: 1, to: 9 } as const;
const wayX = (ly: number) =>
  WAY.left + ((WAY.right - WAY.left) * (clamp(Math.log10(ly), WAY.from, WAY.to) - WAY.from)) / (WAY.to - WAY.from);

/** The result among the Milky Way's width and the Andromeda galaxy, on a scale of powers of ten. */
export function WayScale({ shown }: { shown: CandleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.cepheid.chart.${key}`);
  const x = wayX(shown.distance_ly);
  const andromeda = OTHERWISE_LY.andromeda[0];
  return (
    <svg
      viewBox={`0 0 ${WAY.width} ${WAY.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.cepheid.view_way")}
      data-no-dock
    >
      <line x1={WAY.left} x2={WAY.right} y1={WAY.y} y2={WAY.y} stroke="currentColor" />
      {Array.from({ length: WAY.to - WAY.from + 1 }, (_, k) => 10 ** (WAY.from + k)).map((ly, k) => (
        <g key={ly}>
          <line x1={wayX(ly)} x2={wayX(ly)} y1={WAY.y} y2={WAY.y + 6} stroke="currentColor" />
          {k % 2 === 0 && (
            <Label x={wayX(ly) + (k === 8 ? 24 : 0)} y={WAY.y + 21} anchor={k === 8 ? "end" : "middle"}>
              {ly >= 1e6 ? `${formatNumber(ly / 1e6, 0, locale)} ${c("million")}` : formatNumber(ly, 0, locale)}
            </Label>
          )}
        </g>
      ))}
      {[MILKY_WAY_LY, andromeda].map((ly) => (
        <line key={ly} x1={wayX(ly)} x2={wayX(ly)} y1={14} y2={WAY.y} stroke="currentColor" strokeWidth={2} />
      ))}
      <Label x={wayX(MILKY_WAY_LY) - 6} y={22} anchor="end">
        {c("milky")}
      </Label>
      <Label x={wayX(andromeda) + 6} y={22}>
        {c("andromeda")}
      </Label>
      <circle cx={x} cy={WAY.y} r={8} fill={hue(SPAN_HUE)} stroke="currentColor" strokeWidth={1.5} />
      <text
        x={clamp(x, 80, WAY.width - 80)}
        y={WAY.y + 54}
        textAnchor="middle"
        fontSize={16}
        className="fill-current font-semibold"
      >
        {wayText(shown.distance_ly, t, locale)}
      </text>
    </svg>
  );
}

/** Leavitt's 25 stars of 1912, all in one small cloud: at their brightest and at their faintest. */
export function LeavittChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = chartY(10.5, 17.5);
  const c = (key: string) => t(`experiments.cepheid.chart.${key}`);
  const lines = ([1, 2] as const).map((column) => {
    const [atOne, slope] = leavittLine(column);
    return { column, at: (period: number) => atOne + slope * Math.log10(period) };
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.cepheid.view_leavitt")}
    >
      <PeriodAxes y={y} ticks={[11, 12, 13, 14, 15, 16, 17]} title={c("axis_seen")} />
      {lines.map(({ column, at }) => (
        <g key={column}>
          <path
            d={path([LEAST_PERIOD_D, MOST_PERIOD_D].map((period) => [chartX(period), y(at(period))] as const))}
            stroke={hue(LINE_HUE)}
            strokeWidth={2}
          />
          {LEAVITT.map((row) => (
            <circle
              key={row[0]}
              cx={chartX(row[0])}
              cy={y(row[column])}
              r={4}
              fill={column === 1 ? hue(LINE_HUE) : "var(--bg-surface-2)"}
              stroke={hue(LINE_HUE)}
              strokeWidth={1.5}
            />
          ))}
        </g>
      ))}
      <Label x={chartX(12)} y={y(lines[0].at(12)) - 30} anchor="end">
        {c("brightest")}
      </Label>
      <Label x={chartX(20)} y={y(lines[1].at(20)) + 38}>
        {c("faintest")}
      </Label>
    </svg>
  );
}
