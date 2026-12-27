/**
 * The drawings of the page on the three knobs that hold the speed: `RoadView` (the car on its hill and its speed on a scale),
 * `PartsView` (what each part asks of the throttle at this moment), `RunView` (speed and throttle over the whole minute) and
 * `TrickView` (the same hill with one, two and three parts). Every number drawn is the port's (`simulate/autopilot.ts`). The page
 * (`autopilot-page.tsx`) holds the state and the play, `autopilot-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BEND_S,
  FOOT_S,
  NEAR_KMH,
  RUN_S,
  SET_M_S,
  drive,
  type Cruise,
  type Drive,
  type Sample,
} from "./simulate/autopilot";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** Kilometres an hour in a metre a second. */
export const KMH = 3.6;
/** The speed that is set, km/h. */
export const SET_KMH = KMH * SET_M_S;
/** The hues of the car and its speed, of the throttle, and of the third curve in the trick's chart. */
const HUES = { speed: 0, gas: 1, third: 2 } as const;

/** The run at `t_s`, between the two moments written down around it. */
export function momentAt(samples: Sample[], t_s: number): Sample {
  const last = samples.length - 1;
  const k = Math.min(last, Math.floor(t_s / samples[1].t_s));
  const from = samples[k];
  if (k === last) return from;
  const to = samples[k + 1];
  const share = Math.min(1, Math.max(0, (t_s - from.t_s) / (to.t_s - from.t_s)));
  const mix = (name: keyof Sample) => from[name] + share * (to[name] - from[name]);
  return {
    t_s,
    speed_m_s: mix("speed_m_s"),
    way_m: mix("way_m"),
    p: mix("p"),
    i: mix("i"),
    d: mix("d"),
    throttle: mix("throttle"),
  };
}

/** The road in its own units: pixels a metre, where the car stands, the metres drawn behind and before it, and the posts. */
const ROAD = { width: 360, height: 200, scale: 2, carX: 130, carY: 158, behind: 70, before: 120, posts_m: 50 } as const;
/** The speed's scale above it, km/h. */
const SCALE = { left: 30, right: 330, y: 62, least: 40, most: 100, ticks: [40, 60, 80, 100] } as const;
/** Where the road begins to rise, m: at the set speed until then; and how long the bend is. */
const FOOT_M = SET_M_S * FOOT_S;
const BEND_M = SET_M_S * BEND_S;

/** The road's height, m, `way` metres on. */
function heightAt(way: number, rise: number): number {
  const beyond = way - FOOT_M;
  if (beyond <= 0) return 0;
  return beyond < BEND_M ? (rise * beyond * beyond) / (2 * BEND_M) : rise * (beyond - BEND_M / 2);
}

/** A car seen from the side, its wheels on the origin. */
function Car({ colour }: { colour: string }) {
  return (
    <>
      <path d="M-27,-6 V-14 L-15,-16 L-8,-26 H10 L18,-16 L27,-13 V-6 Z" fill={colour} />
      <path d="M-10,-17 L-5,-23 H0 V-17 Z M3,-17 V-23 H9 L13,-17 Z" fill="var(--bg-surface-2)" />
      {[-16, 16].map((x) => (
        <circle key={x} cx={x} cy={-5} r={5} fill="currentColor" stroke="var(--bg-surface-2)" />
      ))}
    </>
  );
}

function SpeedScale({ kmh, colour }: { kmh: number; colour: string }) {
  const locale = useLocale();
  const x = (v: number) => SCALE.left + ((v - SCALE.least) / (SCALE.most - SCALE.least)) * (SCALE.right - SCALE.left);
  const at = Math.min(SCALE.most, Math.max(SCALE.least, kmh));
  return (
    <>
      <line x1={SCALE.left} x2={SCALE.right} y1={SCALE.y} y2={SCALE.y} stroke="currentColor" strokeWidth={2} />
      <g fontSize={11} textAnchor="middle" className="fill-current">
        {SCALE.ticks.map((v) => (
          <g key={v}>
            <line x1={x(v)} x2={x(v)} y1={SCALE.y} y2={SCALE.y + 6} stroke="currentColor" />
            <text x={x(v)} y={SCALE.y + 20}>
              {formatNumber(v, 0, locale)}
            </text>
          </g>
        ))}
        <path d={`M${x(SET_KMH)},${SCALE.y - 8} l-5,-8 h10 Z`} />
        <text x={x(SET_KMH)} y={SCALE.y - 21}>
          {`${formatNumber(SET_KMH, 0, locale)}${NBSP}km/h`}
        </text>
      </g>
      <circle cx={x(at)} cy={SCALE.y} r={7} fill={colour} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
    </>
  );
}

/** The car on its way up the hill at this moment, and its speed. */
export function RoadView({ cruise, now }: { cruise: Cruise; now: Sample }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rise = Math.tan((cruise.slope_deg * Math.PI) / 180);
  const here = heightAt(now.way_m, rise);
  const place = (way: number): [number, number] => [
    ROAD.carX + ROAD.scale * (way - now.way_m),
    ROAD.carY - ROAD.scale * (heightAt(way, rise) - here),
  ];
  const line = Array.from({ length: (ROAD.behind + ROAD.before) / 5 + 1 }, (_, k) =>
    place(now.way_m - ROAD.behind + 5 * k)
      .map((v) => v.toFixed(2))
      .join(","),
  );
  const first = Math.ceil((now.way_m - ROAD.behind) / ROAD.posts_m);
  const last = Math.floor((now.way_m + ROAD.before) / ROAD.posts_m);
  const posts = Array.from({ length: last - first + 1 }, (_, k) => (first + k) * ROAD.posts_m);
  const tilt = (Math.atan((heightAt(now.way_m + 1, rise) - heightAt(now.way_m - 1, rise)) / 2) * 180) / Math.PI;
  const kmh = KMH * now.speed_m_s;
  return (
    <svg
      viewBox={`0 0 ${ROAD.width} ${ROAD.height}`}
      role="img"
      aria-label={t("experiments.autopilot.view_road")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={14} y={26} fontSize={18} fontWeight={600} className="fill-current">
        {`${formatNumber(kmh, 1, locale)}${NBSP}km/h`}
      </text>
      <text x={346} y={24} fontSize={14} textAnchor="end" className="fill-current">
        {`${formatNumber(now.t_s, 0, locale)}${NBSP}s`}
      </text>
      <SpeedScale kmh={kmh} colour={hue(HUES.speed)} />
      {posts.map((way) => {
        const [x, y] = place(way);
        return <line key={way} x1={x} x2={x} y1={y} y2={y - 16} stroke="currentColor" strokeWidth={3} />;
      })}
      <polygon
        points={`${line.join(" ")} ${ROAD.width + 20},${ROAD.height + 5} -20,${ROAD.height + 5}`}
        fill="currentColor"
        fillOpacity={0.15}
      />
      <polyline points={line.join(" ")} fill="none" stroke="currentColor" strokeWidth={3} />
      <g transform={`translate(${ROAD.carX},${ROAD.carY - 1.5}) rotate(${(-tilt).toFixed(2)})`}>
        <Car colour={hue(HUES.speed)} />
      </g>
      <text x={346} y={190} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.autopilot.chart.slope", { slope: formatNumber(cruise.slope_deg, 1, locale) })}
      </text>
    </svg>
  );
}

/** The parts' bars in their own units, per cent of full throttle. */
const BARS = { width: 360, height: 156, zero: 165, scale: 0.9, least: -50, most: 150, row: 25, top: 8 } as const;

/** What the level needs, what each part adds, and the throttle that comes of it, at this moment. */
export function PartsView({ level, now }: { level: number; now: Sample }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (percent: number) => BARS.zero + BARS.scale * Math.min(BARS.most, Math.max(BARS.least, percent));
  const rows: [string, number][] = [
    [t("experiments.autopilot.chart.level"), level],
    ["P", now.p],
    ["I", now.i],
    ["D", now.d],
    [t("experiments.autopilot.chart.gas_sum"), now.throttle],
  ];
  const foot = BARS.top + BARS.row * rows.length;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.autopilot.view_parts")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 100].map((percent) => (
        <g key={percent}>
          <line
            x1={x(percent)}
            x2={x(percent)}
            y1={BARS.top}
            y2={foot}
            stroke="currentColor"
            strokeDasharray={percent ? "4 3" : undefined}
          />
          <text x={x(percent)} y={foot + 15} fontSize={11} textAnchor="middle" className="fill-current">
            {`${percent}${NBSP}%`}
          </text>
        </g>
      ))}
      {rows.map(([name, share], k) => {
        const y = BARS.top + BARS.row * k;
        // Plus naught: a hair under naught reads 0, not −0.
        const percent = Math.round(100 * share) + 0;
        const sum = k === rows.length - 1;
        return (
          <g key={name} fontSize={13} fontWeight={sum ? 600 : undefined} className="fill-current">
            <text x={10} y={y + 17}>
              {name}
            </text>
            <rect
              x={Math.min(x(0), x(100 * share))}
              y={y + 5}
              width={Math.abs(x(100 * share) - x(0))}
              height={BARS.row - 10}
              fill={hue(sum ? HUES.gas : HUES.speed)}
            />
            <text x={350} y={y + 17} textAnchor="end">
              {`${formatNumber(percent, 0, locale)}${NBSP}%`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The run's chart in its own units: the speed above, the throttle below. */
const CHART = { width: 360, height: 246, left: 42, right: 346 } as const;
const SPEED = { top: 28, base: 132 } as const;
const GAS = { top: 166, base: 206 } as const;
/** How far the speed's panel reaches to both sides of the set speed, km/h: the first that holds the run. */
const REACH_KMH = [5, 10, 20, 35] as const;

const chartX = (t_s: number) => CHART.left + (t_s / RUN_S) * (CHART.right - CHART.left);
const gasY = (share: number) => GAS.base - share * (GAS.base - GAS.top);

function RunAxes({ reach }: { reach: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const middle = (SPEED.top + SPEED.base) / 2;
  const marks: [number, string][] = [
    [SPEED.top, formatNumber(SET_KMH + reach, 0, locale)],
    [middle, formatNumber(SET_KMH, 0, locale)],
    [SPEED.base, formatNumber(SET_KMH - reach, 0, locale)],
    [GAS.top, "100"],
    [GAS.base, "0"],
  ];
  return (
    <>
      {[SPEED, GAS].map(({ top, base }) => (
        <g key={top} fill="none" stroke="currentColor">
          <path d={`M${CHART.left},${top} V${base} H${CHART.right}`} />
          <line x1={chartX(FOOT_S)} x2={chartX(FOOT_S)} y1={top} y2={base} strokeOpacity={0.6} strokeDasharray="2 3" />
        </g>
      ))}
      <line x1={CHART.left} x2={CHART.right} y1={middle} y2={middle} stroke="currentColor" strokeDasharray="5 3" />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.autopilot.chart.speed")}
        </text>
        <text x={8} y={154}>
          {t("experiments.autopilot.chart.gas")}
        </text>
        <text x={chartX(FOOT_S) + 4} y={SPEED.top + 9}>
          {t("experiments.autopilot.chart.foot")}
        </text>
        {marks.map(([y, text]) => (
          <text key={y} x={CHART.left - 9} y={y + 4} textAnchor="end">
            {text}
          </text>
        ))}
        {[0, 10, 20, 30, 40, 50, 60].map((s) => (
          <text key={s} x={chartX(s)} y={GAS.base + 15} textAnchor="middle">
            {s}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.autopilot.chart.time")}
        </text>
      </g>
    </>
  );
}

/** Speed and throttle over the whole run, and where the car is now. */
export function RunView({ run, now }: { run: Drive; now: Sample }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const furthest = Math.max(run.figures.below_kmh, run.figures.above_kmh);
  const reach = REACH_KMH.find((r) => r >= furthest) ?? REACH_KMH[REACH_KMH.length - 1];
  const middle = (SPEED.top + SPEED.base) / 2;
  const speedY = (m_s: number) => middle - ((KMH * m_s - SET_KMH) / reach) * (middle - SPEED.top);
  const line = (y: (s: Sample) => number) =>
    run.samples.map((s) => `${chartX(s.t_s).toFixed(2)},${y(s).toFixed(2)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.autopilot.view_run")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <RunAxes reach={reach} />
      <g fill="none" strokeWidth={2.5} strokeLinejoin="round">
        <polyline points={line((s) => speedY(s.speed_m_s))} stroke={hue(HUES.speed)} />
        <polyline points={line((s) => gasY(s.throttle))} stroke={hue(HUES.gas)} />
      </g>
      <g stroke="var(--bg-surface-2)">
        <circle cx={chartX(now.t_s)} cy={speedY(now.speed_m_s)} r={5} fill={hue(HUES.speed)} />
        <circle cx={chartX(now.t_s)} cy={gasY(now.throttle)} r={5} fill={hue(HUES.gas)} />
      </g>
    </svg>
  );
}

/** The trick's chart in its own units: half a minute, the deviation in km/h. */
const TRICK = {
  width: 360,
  height: 238,
  left: 36,
  right: 346,
  top: 28,
  base: 178,
  until_s: 30,
  least: -5,
  most: 3,
} as const;
/** The same hill with one part, two and three: the gains the text beside the chart speaks of. */
const HILL = { slope_deg: 4, lag_s: 1, capped: false } as const;
const PARTS: { key: string; cruise: Cruise; hue: number; dash?: string; at: number }[] = [
  { key: "one", cruise: { p: 0.5, i: 0, d: 0, ...HILL }, hue: HUES.third, dash: "2 4", at: 36 },
  { key: "two", cruise: { p: 0.5, i: 0.25, d: 0, ...HILL }, hue: HUES.gas, dash: "7 4", at: 134 },
  { key: "three", cruise: { p: 0.5, i: 0.25, d: 0.5, ...HILL }, hue: HUES.speed, at: 238 },
];
const trickX = (t_s: number) => TRICK.left + (t_s / TRICK.until_s) * (TRICK.right - TRICK.left);
const trickY = (kmh: number) =>
  TRICK.base - ((kmh - TRICK.least) / (TRICK.most - TRICK.least)) * (TRICK.base - TRICK.top);

/** What each further part adds: the speed's way off the set one on the same hill. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(
    () =>
      PARTS.map(({ cruise }) =>
        drive(cruise)
          .samples.filter((s) => s.t_s <= TRICK.until_s)
          .map((s) => `${trickX(s.t_s).toFixed(2)},${trickY(KMH * s.speed_m_s - SET_KMH).toFixed(2)}`)
          .join(" "),
      ),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.autopilot.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={TRICK.left}
        width={TRICK.right - TRICK.left}
        y={trickY(NEAR_KMH)}
        height={trickY(-NEAR_KMH) - trickY(NEAR_KMH)}
        fill="currentColor"
        fillOpacity={0.1}
      />
      <path d={`M${TRICK.left},${TRICK.top} V${TRICK.base} H${TRICK.right}`} fill="none" stroke="currentColor" />
      <line x1={TRICK.left} x2={TRICK.right} y1={trickY(0)} y2={trickY(0)} stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.autopilot.chart.off")}
        </text>
        {[-4, -2, 0, 2].map((kmh) => (
          <text key={kmh} x={TRICK.left - 6} y={trickY(kmh) + 4} textAnchor="end">
            {formatNumber(kmh, 0, locale)}
          </text>
        ))}
        {[0, 10, 20, 30].map((s) => (
          <text key={s} x={trickX(s)} y={TRICK.base + 15} textAnchor="middle">
            {s}
          </text>
        ))}
        <text x={TRICK.right} y={TRICK.base + 31} textAnchor="end">
          {t("experiments.autopilot.chart.time")}
        </text>
        {PARTS.map(({ key, hue: colour, dash, at }) => (
          <g key={key}>
            <line
              x1={at}
              x2={at + 26}
              y1={226}
              y2={226}
              stroke={hue(colour)}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            <text x={at + 32} y={230}>
              {t(`experiments.autopilot.chart.${key}`)}
            </text>
          </g>
        ))}
      </g>
      <g fill="none" strokeWidth={2.5} strokeLinejoin="round">
        {PARTS.map(({ key, hue: colour, dash }, k) => (
          <polyline key={key} points={curves[k]} stroke={hue(colour)} strokeDasharray={dash} />
        ))}
      </g>
    </svg>
  );
}
