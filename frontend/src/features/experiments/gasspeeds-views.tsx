/**
 * The drawings of how fast air is: `BoxView` (the balls in their box), `SpreadView` (how many are how fast, against Maxwell's
 * curve) and `GasesChart` (three gases at one temperature). The page (`gasspeeds-page.tsx`) holds the state and the play,
 * `gasspeeds-sections.tsx` the text below it. Every number drawn is the port's (`simulate/gasspeeds.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BIN,
  density,
  figures,
  HALF_WIDTH,
  RADIUS,
  speedOf,
  TEMPERATURE_C,
  type Gas,
  type GasName,
  type Setup,
  type SpeedFigures,
} from "./simulate/gasspeeds";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 0;
const FAST_HUE = 2;
/** The one ball that wears a ring, in the middle of the box at the start. */
const RINGED = 90;

/** The box in the scene's units; `scale` is its height. */
const BOX = { width: 560, height: 240, centre: 280, top: 12, scale: 216 };

const boxX = (x: number) => BOX.centre + BOX.scale * x;
const boxY = (y: number) => BOX.top + BOX.scale * (1 - y);

/** The speed from which a ball counts as fast, the root mean square being the unit. */
const fastFrom = (setup: Setup, now: SpeedFigures) => (setup.limit * now.mean_ms) / now.rms_ms;

/** The box from above: the fast balls in the other colour with a rim, one ball with a ring. */
export function BoxView({ gas, setup, now }: { gas: Gas; setup: Setup; now: SpeedFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const fast = fastFrom(setup, now);
  const radius = BOX.scale * RADIUS;
  const width = BOX.scale * HALF_WIDTH;
  const ringed = gas.balls[RINGED];
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.gasspeeds.view_box")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={BOX.centre - width}
        y={BOX.top}
        width={2 * width}
        height={BOX.scale}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {gas.balls.map((ball, i) =>
        speedOf(ball) > fast ? (
          <circle
            key={i}
            cx={boxX(ball[0])}
            cy={boxY(ball[1])}
            r={radius}
            fill={hue(FAST_HUE)}
            stroke="currentColor"
            strokeWidth={1.8}
          />
        ) : (
          <circle key={i} cx={boxX(ball[0])} cy={boxY(ball[1])} r={radius} fill={hue(BALL_HUE)} fillOpacity={0.75} />
        ),
      )}
      <circle
        cx={boxX(ringed[0])}
        cy={boxY(ringed[1])}
        r={2.3 * radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </svg>
  );
}

/** The spread's plot: `labels` is the line on which the limit is named, above the plot. */
const PLOT = { width: 560, height: 322, left: 20, right: 540, legend: 24, labels: 54, top: 66, base: 262 };
/** The axis reaches so many root mean squares of the hottest gas. */
const REACH = 3.3;
/** The plot's top against the curve's summit at the coldest; a start's single bar goes beyond it. */
const HEADROOM = 1.25;
const TICKS_MS = [50, 100, 200, 500, 1000, 2000];

/** The tick that gives the axis at most six steps. */
const tickOf = (end: number) => TICKS_MS.find((step) => end / step <= 6) ?? TICKS_MS[TICKS_MS.length - 1];

/** The axis of one gas: its end in m/s and the greatest share per m/s, the same at every temperature. */
function axisOf(setup: Setup): { end: number; most: number } {
  const [cold, hot] = TEMPERATURE_C.map((temperature_c) => figures({ ...setup, temperature_c }));
  return { end: REACH * hot.rms_ms, most: (HEADROOM * density(cold.probable_ms / cold.rms_ms)) / cold.rms_ms };
}

/** Maxwell's curve as a path, for a gas whose root mean square is `rms`. */
function curvePath(rms: number, end: number, x: (ms: number) => number, y: (share: number) => number): string {
  const points = Array.from({ length: 131 }, (_, i) => (i * end) / 130);
  return `M${points.map((ms) => `${x(ms).toFixed(1)},${y(density(ms / rms) / rms).toFixed(1)}`).join(" L")}`;
}

/** The balls' speeds as bars, each as wide as its bin; one that leaves the plot is cut and marked. */
function Bars({ gas, rms, end, most }: { gas: Gas; rms: number; end: number; most: number }) {
  const hue = useChartHue();
  const scale = (PLOT.right - PLOT.left) / end;
  const width = BIN * rms * scale;
  const room = PLOT.base - PLOT.top;
  return (
    <g>
      {gas.shares.map((share, i) => {
        const x = PLOT.left + i * width;
        const height = Math.min(room, (share / (BIN * rms) / most) * room);
        const wide = Math.min(width, PLOT.right - x) - 1.5;
        if (wide <= 0 || height < 0.2) return null;
        return (
          <g key={i}>
            <rect x={x} y={PLOT.base - height} width={wide} height={height} fill={hue(BALL_HUE)} fillOpacity={0.55} />
            {height === room && (
              <path
                d={`M${x - 3},${PLOT.top + 18} l${wide + 6},-6 M${x - 3},${PLOT.top + 25} l${wide + 6},-6`}
                stroke="var(--bg-surface-2)"
                strokeWidth={3}
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = PLOT.legend;
  return (
    <g fontSize={16}>
      <rect x={PLOT.left} y={y - 12} width={18} height={13} fill={hue(BALL_HUE)} fillOpacity={0.55} />
      <text x={PLOT.left + 25} y={y} className="fill-current">
        {t("experiments.gasspeeds.spread.balls")}
      </text>
      <line x1={300} y1={y - 5} x2={324} y2={y - 5} stroke="currentColor" strokeWidth={2.5} />
      <text x={331} y={y} className="fill-current">
        {t("experiments.gasspeeds.spread.curve")}
      </text>
    </g>
  );
}

/** How many balls are how fast, over metres a second of the gas chosen; Maxwell's curve; the limit; the ringed ball's speed. */
export function SpreadView({ gas, setup, now }: { gas: Gas; setup: Setup; now: SpeedFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { end, most } = axisOf(setup);
  const x = (ms: number) => PLOT.left + (Math.min(ms, end) / end) * (PLOT.right - PLOT.left);
  const y = (share: number) => PLOT.base - (share / most) * (PLOT.base - PLOT.top);
  const tick = tickOf(end);
  const ticks = Array.from({ length: Math.floor(end / tick) + 1 }, (_, i) => i * tick);
  const limit = setup.limit * now.mean_ms;
  const ringed = speedOf(gas.balls[RINGED]) * now.rms_ms;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.gasspeeds.view_spread")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Legend />
      <Bars gas={gas} rms={now.rms_ms} end={end} most={most} />
      <path d={curvePath(now.rms_ms, end, x, y)} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <line x1={PLOT.left} y1={PLOT.base} x2={PLOT.right} y2={PLOT.base} stroke="currentColor" />
      <g fontSize={16} className="fill-current">
        {ticks.map((ms) => (
          <g key={ms}>
            <line x1={x(ms)} y1={PLOT.base} x2={x(ms)} y2={PLOT.base + 5} stroke="currentColor" />
            <text x={x(ms)} y={PLOT.base + 24} textAnchor={ms === 0 ? "start" : "middle"}>
              {formatNumber(ms, 0, locale)}
            </text>
          </g>
        ))}
        <text x={PLOT.right} y={PLOT.height - 10} textAnchor="end">
          {t("experiments.gasspeeds.spread.axis")}
        </text>
        {limit <= end && (
          <>
            <line
              x1={x(limit)}
              y1={PLOT.labels + 6}
              x2={x(limit)}
              y2={PLOT.base}
              stroke="currentColor"
              strokeWidth={2}
              strokeDasharray="6 4"
            />
            <text
              x={Math.min(PLOT.right, Math.max(PLOT.left, x(limit)))}
              y={PLOT.labels}
              textAnchor={x(limit) > BOX.centre ? "end" : "start"}
            >
              {t("experiments.gasspeeds.spread.fast", { v: formatNumber(limit, 0, locale) })}
            </text>
          </>
        )}
      </g>
      <circle cx={x(ringed)} cy={PLOT.base} r={7} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2.5} />
    </svg>
  );
}

/** The trick's chart, in its own units: three gases at 20 °C. */
const CHART = { width: 320, height: 200, left: 16, right: 300, top: 16, base: 160, end: 4000 };
const PAGE: Omit<Setup, "gas"> = { temperature_c: 20, limit: 2, start: "equal", seed: 1 };
/** Each gas's dash, and where its name stands: m/s, and above the axis. */
const CURVES: { gas: GasName; hue: number; dash?: string; at: number; up: number }[] = [
  { gas: "nitrogen", hue: 0, at: 650, up: 122 },
  { gas: "helium", hue: 2, dash: "7 3", at: 1200, up: 68 },
  { gas: "hydrogen", hue: 1, dash: "2 3", at: 1900, up: 44 },
];

const chartX = (ms: number) => CHART.left + (ms / CHART.end) * (CHART.right - CHART.left);

/** Three gases equally warm: the lighter, the faster and the wider spread. */
export function GasesChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => CURVES.map((row) => ({ ...row, now: figures({ ...PAGE, gas: row.gas }) })), []);
  const { probable_ms, rms_ms } = rows[0].now;
  const most = density(probable_ms / rms_ms) / rms_ms;
  const y = (share: number) => CHART.base - (share / most) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.gasspeeds.view_gases")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ gas, hue: index, dash, now }) => (
        <path
          key={gas}
          d={curvePath(now.rms_ms, CHART.end, chartX, y)}
          fill="none"
          stroke={hue(index)}
          strokeWidth={2}
          strokeDasharray={dash}
        />
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        {[0, 1000, 2000, 3000, 4000].map((ms) => (
          <g key={ms}>
            <line x1={chartX(ms)} y1={CHART.base} x2={chartX(ms)} y2={CHART.base + 4} stroke="currentColor" />
            <text x={chartX(ms)} y={CHART.base + 15} textAnchor="middle">
              {formatNumber(ms, 0, locale)}
            </text>
          </g>
        ))}
        <text x={CHART.right} y={CHART.height - 8} textAnchor="end">
          {t("experiments.gasspeeds.spread.axis")}
        </text>
        {rows.map(({ gas, at, up, now }) => (
          <text key={gas} x={chartX(at)} y={CHART.base - up}>
            {t(`experiments.gasspeeds.gases.${gas}`)} {formatNumber(now.mean_ms, 0, locale)}
            {"\u00a0m/s"}
          </text>
        ))}
      </g>
    </svg>
  );
}
