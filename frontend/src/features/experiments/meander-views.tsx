/**
 * The drawings of the page of the river that winds: `RiverView`, `SinuosityChart`, `GrowthChart`.
 *
 * Apart from `meander-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `meander-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/meander.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MEANDERING,
  MOST_YR,
  VALLEY_M,
  figures,
  growthCurve,
  start,
  type River,
  type RiverFigures,
  type Setup,
} from "./simulate/meander";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const LINE_HUE = 4;

/** The river seen from above, in its own units: a strip for the words over the map and one under it. */
const MAP = { width: 560, height: 280, strip: 24 } as const;
/** Half the map's height at first, m; twice as wide as high, it shows the valley's whole piece once. */
const HALF_M = VALLEY_M / 4;

/** A line of the river's as an SVG path in metres, brought back by whole valleys to the computed piece: the bends
 *  move downstream for kilometres, and the piece repeats anyway. */
function path(x: readonly number[], y: readonly number[]) {
  const home = Math.floor(x[0] / VALLEY_M) * VALLEY_M;
  return x.map((at, i) => `${i ? "L" : "M"}${(at - home).toFixed(0)},${(-y[i]).toFixed(0)}`).join("");
}

/** How far from the valley's middle a line strays, m. */
const farthest = (values: readonly number[]) => values.reduce((most, v) => Math.max(most, Math.abs(v)), 0);

/**
 * The river from above, its true width on the map's scale, flowing to the right; paler the loops it has cut off, where
 * they were cut. The piece that is computed repeats left and right. The map takes in more country as the river's bends
 * reach further, so the bar says how long a kilometre is.
 */
export function RiverView({ setup, river, shown }: { setup: Setup; river: River; shown: RiverFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.meander.scene.${key}`, o);
  const lines = [...river.cut, river];
  const half = lines.reduce((most, line) => Math.max(most, farthest(line.y) + setup.width_m), HALF_M);
  const wide = 4 * half;
  // Two pieces more on either side: a line may begin in one piece and bend back into the one before.
  const copies = Array.from({ length: Math.ceil(wide / VALLEY_M) + 4 }, (_, k) => (k - 2) * VALLEY_M);
  const course = path([...river.x, river.x[0] + VALLEY_M], [...river.y, river.y[0]]);
  const loops = river.cut.map(({ x, y }) => path(x, y)).join("");
  const { width, height, strip } = MAP;
  const km = (1000 / wide) * width;
  const foot = strip + height + 16;
  return (
    <svg
      viewBox={`0 0 ${width} ${height + 2 * strip}`}
      role="img"
      aria-label={t("experiments.meander.view_river")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect y={strip} width={width} height={height} className="fill-current" fillOpacity={0.08} />
      {/* A drawing of its own in metres, which cuts off what lies outside it. */}
      <svg y={strip} width={width} height={height} viewBox={`0 ${-half} ${wide} ${2 * half}`}>
        <g fill="none" stroke={hue(WATER_HUE)} strokeWidth={setup.width_m} strokeLinejoin="round">
          {loops !== "" &&
            copies.map((aside) => (
              <path key={aside} d={loops} transform={`translate(${aside} 0)`} strokeOpacity={0.35} />
            ))}
          {copies.map((aside) => (
            <path key={aside} d={course} transform={`translate(${aside} 0)`} />
          ))}
        </g>
      </svg>
      <g fontSize={13} className="fill-current">
        <text x={8} y={16}>
          {s("year", { year: formatNumber(shown.years, 0, locale) })}
        </text>
        <text x={width - 8} y={16} textAnchor="end">
          {`${s("downstream")} →`}
        </text>
        <text x={14 + km} y={foot + 1}>
          {`${formatNumber(1, 0, locale)} km`}
        </text>
      </g>
      <path
        d={`M8,${foot - 8} v8 M8,${foot - 4} h${km.toFixed(1)} M${(8 + km).toFixed(1)},${foot - 8} v8`}
        stroke="currentColor"
        strokeWidth={1.5}
        fill="none"
      />
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 360, height: 180, left: 36, right: 346, top: 24, base: 142 } as const;

/** Upright and level axis with their words, shared by both charts. */
function Axes({ upright, level }: { upright: string; level: string }) {
  return (
    <>
      <path
        d={`M${CHART.left},${CHART.top - 4} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {upright}
        </text>
        <text x={CHART.right} y={CHART.base + 30} textAnchor="end">
          {level}
        </text>
      </g>
    </>
  );
}

const YEARS = [0, 100, 200, MOST_YR];

/**
 * The river's length over the valley's through the years so far: it rises as the bends grow and falls at a stroke with
 * every loop cut off; dashed the limit from which a river is called meandering.
 */
export function SinuosityChart({ past }: { past: ReadonlyArray<readonly [number, number]> }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.meander.chart.${key}`);
  const top = Math.max(4, Math.ceil(past.reduce((most, [, times]) => Math.max(most, times), 1)));
  const x = (year: number) => CHART.left + (year / MOST_YR) * (CHART.right - CHART.left);
  const y = (times: number) => CHART.base - ((times - 1) / (top - 1)) * (CHART.base - CHART.top);
  const [year, now] = past[past.length - 1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.meander.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes upright={c("axis_times")} level={c("axis_years")} />
      <line
        x1={CHART.left}
        y1={y(MEANDERING)}
        x2={CHART.right}
        y2={y(MEANDERING)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <polyline
        points={past.map(([at, times]) => `${x(at).toFixed(1)},${y(times).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(LINE_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle cx={x(year)} cy={y(now)} r={4} fill={hue(LINE_HUE)} stroke="var(--bg-surface-2)" />
      <g fontSize={10} className="fill-current">
        {Array.from({ length: top }, (_, k) => k + 1).map((times) => (
          <text key={times} x={CHART.left - 5} y={y(times) + 3} textAnchor="end">
            {formatNumber(times, 0, locale)}
          </text>
        ))}
        {YEARS.map((at) => (
          <text key={at} x={x(at)} y={CHART.base + 14} textAnchor="middle">
            {formatNumber(at, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The bends' lengths the growth is drawn for, m, and the chart's ends, per cent a year. */
const WAVES = { shortest: 1000, longest: 6000, step: 25 } as const;
const PERCENT = { lowest: -20, highest: 8 } as const;
const LENGTHS = Array.from(
  { length: (WAVES.longest - WAVES.shortest) / WAVES.step + 1 },
  (_, k) => WAVES.shortest + k * WAVES.step,
);

/**
 * How fast slight bends grow in the page's river over their length, one left and one right bend: under the level line
 * they fade, over it they grow, and one length grows fastest.
 */
export function GrowthChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.meander.trick.${key}`);
  const shown = figures(setup, start(setup));
  const x = (wave: number) =>
    CHART.left + ((wave - WAVES.shortest) / (WAVES.longest - WAVES.shortest)) * (CHART.right - CHART.left);
  const y = (percent: number) =>
    CHART.top + 14 + ((PERCENT.highest - percent) / (PERCENT.highest - PERCENT.lowest)) * (CHART.base - CHART.top - 14);
  const curve = growthCurve(setup, LENGTHS);
  const best = { x: x(shown.fastest_m), y: y(shown.growth_percent) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.meander.view_growth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes upright={c("axis_growth")} level={c("axis_length")} />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeOpacity={0.6} />
      <line
        x1={best.x}
        y1={best.y}
        x2={best.x}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <polyline
        points={curve.map((percent, k) => `${x(LENGTHS[k]).toFixed(1)},${y(percent).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(LINE_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle cx={best.x} cy={best.y} r={4} fill={hue(LINE_HUE)} stroke="var(--bg-surface-2)" />
      <g fontSize={10} className="fill-current">
        <text x={best.x + 8} y={best.y - 8}>
          {`${c("fastest")}: ${formatNumber(shown.fastest_m, 0, locale)} m`}
        </text>
        <text x={x(3300)} y={y(-9)}>
          {c("grow")}
        </text>
        <text x={x(3300)} y={y(-9) + 14}>
          {c("fade")}
        </text>
        {[0, -10, -20].map((percent) => (
          <text key={percent} x={CHART.left - 5} y={y(percent) + 3} textAnchor="end">
            {formatNumber(percent, 0, locale)}
          </text>
        ))}
        {[1000, 2000, 3000, 4000, 5000, 6000].map((wave) => (
          <text key={wave} x={x(wave)} y={CHART.base + 14} textAnchor="middle">
            {formatNumber(wave / 1000, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}
