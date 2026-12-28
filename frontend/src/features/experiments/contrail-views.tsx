/**
 * The drawings of the contrail's page: `SkyView`, `HumidityChart` and `MixingChart`.
 *
 * Apart from `contrail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `contrail-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/contrail.ts`); along the
 * sky the trails are to scale, their width and the aircraft are not.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { COURSE_S, SPEED_M_S, type Behind, type ContrailFigures, type Plume, type Setup } from "./simulate/contrail";
import { STAGE, VIEW_FRAME } from "./stage";

const A_HUE = 1;
const B_HUE = 0;
const ICE_HUE = 2;
const B_DASH = "7 4";
const ICE_DASH = "2 4";

const SKY = { width: 360, height: 190, blue: "rgb(38,84,140)", white: "rgb(255,255,255)" } as const;
/** The picture is 2.4 km wide. */
const PX_M = SKY.width / 2400;
const LANES = { a: 54, b: 130 } as const;
/** A jet from below, its nose to the right and its tail at naught. */
const JET =
  "M0,-1.5 L-1,-9 L3,-9 L8,-2.5 L15,-2.8 L9,-20 L13,-20 L24,-2.8 L32,-2.2 Q36,-1 36,0 Q36,1 32,2.2 L24,2.8 L13,20 L9,20 L15,2.8 L8,2.5 L3,9 L-1,9 L0,1.5 Z";

/** The part of the sky one aircraft has crossed, and what of its trail is there now. */
function Lane({ y, name, plume, seconds }: { y: number; name: string; plume: Plume; seconds: number }) {
  const px = (time: number) => time * SPEED_M_S * PX_M;
  const tail = px(seconds);
  const young = plume.begins_s ?? 0;
  const head = tail - px(young);
  const end = plume.gone_s === null ? 0 : Math.max(0, tail - px(plume.gone_s));
  // How wide it is drawn, by its age; only the length is to scale. A trail that has left the picture is not drawn.
  const half = (x: number) => Math.min(4.5, 1.2 + (0.3 * (tail - x)) / px(1));
  return (
    <g>
      <text x={10} y={y - 27} fontSize={13} fontWeight={600} fill={SKY.white}>
        {name}
      </text>
      {plume.draws && head > end && end < SKY.width && (
        <path
          d={`M${head},${y - half(head)} L${end},${y - half(end)} V${y + half(end)} L${head},${y + half(head)} Z`}
          fill={SKY.white}
          fillOpacity={0.9}
        />
      )}
      <path d={JET} transform={`translate(${tail},${y})`} fill="rgb(214,222,232)" stroke="rgb(20,40,70)" />
    </g>
  );
}

/** Both aircraft from below, side by side at one height, and the lines they have drawn so far. */
export function SkyView({ setup, shown }: { setup: Setup; shown: ContrailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const name = (which: "A" | "B", pct: number) =>
    t("experiments.contrail.scene.jet", { which, n: formatNumber(pct, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t("experiments.contrail.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SKY.width} height={SKY.height} fill={SKY.blue} />
      <Lane y={LANES.a} name={name("A", setup.a_pct)} plume={shown.a} seconds={setup.seconds} />
      <Lane y={LANES.b} name={name("B", setup.b_pct)} plume={shown.b} seconds={setup.seconds} />
      <path d={`M10,172 v8 M10,176 h${500 * PX_M} m0,-4 v8`} stroke={SKY.white} strokeWidth={1.5} fill="none" />
      <text x={18 + 500 * PX_M} y={181} fontSize={13} fill={SKY.white}>
        {"500\u00a0m"}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 46, right: 346, top: 62, foot: 212 } as const;
const across = (share: number) => CHART.left + (CHART.right - CHART.left) * share;
const upTo = (value: number, most: number) => CHART.foot - ((CHART.foot - CHART.top) * value) / most;
/** Where the legend's entries stand: two in a row. */
const ROWS = [
  [12, 20],
  [96, 20],
  [12, 41],
  [190, 41],
] as const;
/** The steps between two ticks: the finest that divides the axis into five at most. */
const TICK_STEPS = [5, 10, 20, 25, 50, 100, 200] as const;

interface Entry {
  text: string;
  stroke: string;
  dash?: string;
}

interface Tick {
  at: number;
  text: string;
}

/** A chart's axes with their ticks, its legend, and what is drawn in it. */
function Chart({
  label,
  most,
  ticks,
  axis,
  legend,
  children,
}: {
  label: string;
  most: number;
  ticks: readonly Tick[];
  axis: string;
  legend: readonly Entry[];
  children: ReactNode;
}) {
  const locale = useLocale();
  const step = TICK_STEPS.find((s) => most / s <= 5) ?? 200;
  const levels = Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {levels.map((value) => (
        <g key={value}>
          <line
            x1={CHART.left}
            y1={upTo(value, most)}
            x2={CHART.right}
            y2={upTo(value, most)}
            stroke="currentColor"
            strokeOpacity={value === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={upTo(value, most) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(value, 0, locale)}
          </text>
        </g>
      ))}
      {children}
      {legend.map(({ text, stroke, dash }, i) => (
        <g key={text}>
          <line
            x1={ROWS[i][0]}
            y1={ROWS[i][1] - 4}
            x2={ROWS[i][0] + 24}
            y2={ROWS[i][1] - 4}
            stroke={stroke}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <text x={ROWS[i][0] + 31} y={ROWS[i][1]} fontSize={13} className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {ticks.map(({ at, text }) => (
        <g key={text}>
          <line x1={at} y1={CHART.foot} x2={at} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={at} y={CHART.foot + 19} fontSize={13} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <text x={196} y={CHART.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
        {axis}
      </text>
    </svg>
  );
}

const timeX = (seconds: number) => across(Math.log(seconds / COURSE_S[0]) / Math.log(COURSE_S[1] / COURSE_S[0]));
const TIMES = [0.1, 1, 10, 100] as const;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** How humid each exhaust is, second by second behind the engine: over water, and where ice is saturated. */
export function HumidityChart({ shown }: { shown: ContrailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.contrail.${key}`);
  const most = Math.max(125, 1.05 * shown.a.peak_pct, 1.05 * shown.b.peak_pct);
  const curve = ({ course }: Plume) => line(course.map((b) => [timeX(b.seconds), upTo(b.humidity_pct, most)]));
  // Over melting point there is no ice; the two aircraft's curves are one to the eye.
  const ice = shown.b.course
    .filter((b) => b.air_c <= 0)
    .map((b) => [timeX(b.seconds), upTo(b.ice_at_pct, most)] as const);
  return (
    <Chart
      label={w("view_humidity")}
      most={most}
      ticks={TIMES.map((s) => ({ at: timeX(s), text: formatNumber(s, s < 1 ? 1 : 0, locale) }))}
      axis={w("chart.axis_time")}
      legend={[
        { text: "A", stroke: hue(A_HUE) },
        { text: "B", stroke: hue(B_HUE), dash: B_DASH },
        { text: w("chart.water"), stroke: "currentColor" },
        { text: w("chart.ice"), stroke: hue(ICE_HUE), dash: ICE_DASH },
      ]}
    >
      <line
        x1={CHART.left}
        y1={upTo(100, most)}
        x2={CHART.right}
        y2={upTo(100, most)}
        stroke="currentColor"
        strokeWidth={2}
      />
      <polyline points={line(ice)} fill="none" stroke={hue(ICE_HUE)} strokeWidth={3} strokeDasharray={ICE_DASH} />
      <polyline points={curve(shown.a)} fill="none" stroke={hue(A_HUE)} strokeWidth={3} />
      <polyline points={curve(shown.b)} fill="none" stroke={hue(B_HUE)} strokeWidth={3} strokeDasharray={B_DASH} />
    </Chart>
  );
}

/** How many kelvins of the mixing lines the chart shows, and how much it leaves at the cold end. */
const WINDOW_K = { cold: 2, warm: 22 } as const;

/** Vapour pressure against temperature: each exhaust's straight way down to the air, and the curve it must cross. */
export function MixingChart({ shown }: { shown: ContrailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.contrail.${key}`);
  const coldest = shown.air_c - WINDOW_K.cold;
  const x = (c: number) => across((c - coldest) / (WINDOW_K.cold + WINDOW_K.warm));
  const near = (plume: Plume) => plume.course.filter((b) => b.air_c <= shown.air_c + WINDOW_K.warm);
  const full = (b: Behind) => (100 * b.vapour_pa) / b.humidity_pct;
  const air = shown.b.course[shown.b.course.length - 1];
  const lines = [shown.a, shown.b].flatMap((plume) => near(plume).map((b) => b.vapour_pa));
  // In warm air both lines stay far below the curve: room for its lower end at least.
  const most = Math.max(1.05 * Math.max(...lines), 1.3 * full(air));
  const way = (plume: Plume) => line(near(plume).map((b) => [x(b.air_c), upTo(b.vapour_pa, most)]));
  const curve = near(shown.b).filter((b) => full(b) <= most);
  const warmest = Math.floor((shown.air_c + WINDOW_K.warm) / 5) * 5;
  const ticks = [3, 2, 1, 0].map((k) => warmest - 5 * k).filter((c) => c >= coldest);
  return (
    <Chart
      label={w("view_mixing")}
      most={most}
      ticks={ticks.map((c) => ({ at: x(c), text: formatNumber(c, 0, locale) }))}
      axis={w("chart.axis_air")}
      legend={[
        { text: "A", stroke: hue(A_HUE) },
        { text: "B", stroke: hue(B_HUE), dash: B_DASH },
        { text: w("chart.water"), stroke: "currentColor" },
      ]}
    >
      <polyline
        points={line(curve.map((b) => [x(b.air_c), upTo(full(b), most)]))}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <polyline points={way(shown.a)} fill="none" stroke={hue(A_HUE)} strokeWidth={3} />
      <polyline points={way(shown.b)} fill="none" stroke={hue(B_HUE)} strokeWidth={3} strokeDasharray={B_DASH} />
      <circle cx={x(air.air_c)} cy={upTo(air.vapour_pa, most)} r={5} className="fill-current" />
    </Chart>
  );
}
