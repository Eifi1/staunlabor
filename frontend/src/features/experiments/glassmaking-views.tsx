/**
 * The drawings of the page of glass from sand: `FurnaceView`, `NetworkView` and `ToughnessChart`.
 *
 * Apart from `glassmaking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `glassmaking-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/glassmaking.ts`);
 * the glow's shades, the heap of sand and the network's crooked lines are drawn freely.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  HEIGHT_M,
  logViscosity,
  MELTING_LOG,
  RADIUS_M,
  shares,
  SOFTENING_LOG,
  STIFF_LOG,
  TEMPERATURE,
  TRAY,
  WORKING_LOG,
  type GlassFigures,
  type Setup,
} from "./simulate/glassmaking";
import { STAGE, VIEW_FRAME } from "./stage";

const GOLDEN = (Math.sqrt(5) - 1) / 2;
/** A fixed, even scatter between 0 and 1: the same picture every time. */
const scatter = (i: number) => (i * GOLDEN) % 1;

type Shade = readonly [number, number, number];
/** The glow by temperature, °C: cold glass, the first dull red, orange, yellow, nearly white. Drawn, not computed. */
const GLOW: readonly (readonly [number, Shade])[] = [
  [500, [170, 204, 208]],
  [650, [150, 44, 28]],
  [950, [226, 98, 34]],
  [1300, [255, 190, 72]],
  [1800, [255, 240, 196]],
];
function glow(celsius: number): string {
  const next = GLOW.findIndex(([at]) => at >= celsius);
  if (next === 0) return `rgb(${GLOW[0][1].join(",")})`;
  const [[from, low], [to, high]] = [GLOW[next - 1], GLOW[next]];
  const share = (celsius - from) / (to - from);
  return `rgb(${low.map((v, i) => Math.round(v + (high[i] - v) * share)).join(",")})`;
}

const VIEW = { width: 360, height: 262, middle: 180, floor: 212 } as const;
/** Eleven units a centimetre. */
const PER_M = 1100;
const WALL = VIEW.middle - TRAY * RADIUS_M * PER_M;
const HEAP = { half: 100, height: 62, grains: 260 } as const;

/** The lump's outline, both sides, closed at its foot. */
function lumpPath(outline: GlassFigures["outline"]): string {
  const at = ([up, radius]: readonly [number, number], side: 1 | -1) =>
    `${(VIEW.middle + side * radius * PER_M).toFixed(1)},${(VIEW.floor - up * PER_M).toFixed(1)}`;
  const right = outline.map((point) => at(point, 1));
  const left = outline.map((point) => at(point, -1)).reverse();
  return `M${[...right, ...left].join(" L")} Z`;
}

/** Sand that has not melted: a heap of grains. */
function Heap({ fill }: { fill: string }) {
  const { half, height, grains } = HEAP;
  return (
    <g data-testid="heap" fill={fill} stroke="currentColor" strokeWidth={0.5}>
      {Array.from({ length: grains }, (_, i) => {
        // As many grains at each height as the heap is wide there.
        const up = 1 - Math.sqrt(1 - (i + 0.5) / grains);
        const x = VIEW.middle + (2 * scatter(i) - 1) * half * (1 - up);
        return <circle key={i} cx={x.toFixed(1)} cy={(VIEW.floor - 3 - up * height).toFixed(1)} r={3.2} />;
      })}
    </g>
  );
}

/** What lies in the tray: grains, a lump on its way down, or a pool. */
function Content({ setup, shown }: { setup: Setup; shown: GlassFigures }) {
  const fill = glow(setup.temperature_c);
  if (shown.state === "grains") return <Heap fill={fill} />;
  if (shown.state === "pool") {
    const deep = shown.height_m * PER_M;
    const width = 2 * (VIEW.middle - WALL);
    return (
      <rect
        data-testid="pool"
        x={WALL}
        y={VIEW.floor - deep}
        width={width}
        height={deep}
        fill={fill}
        stroke="currentColor"
      />
    );
  }
  return <path data-testid="lump" d={lumpPath(shown.outline)} fill={fill} stroke="currentColor" />;
}

/** The furnace: a tray with the lump in it, dashed how it was put there. `time` is the time gone, written out. */
export function FurnaceView({ setup, shown, time }: { setup: Setup; shown: GlassFigures; time: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.glassmaking.scene.${key}`, values);
  const right = 2 * VIEW.middle - WALL;
  const grains = shown.state === "grains";
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.glassmaking.view_furnace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={24} fontSize={14} fontWeight={600} className="fill-current">
        {s(`in.${setup.recipe}`)}
      </text>
      <text x={12} y={46} fontSize={14} className="fill-current">
        {s("furnace", { celsius: formatNumber(setup.temperature_c, 0, locale), time })}
      </text>
      <path
        d={`M${WALL - 9},${VIEW.floor - 24} V${VIEW.floor + 9} H${right + 9} V${VIEW.floor - 24} H${right} V${VIEW.floor} H${WALL} V${VIEW.floor - 24} Z`}
        fill="currentColor"
        fillOpacity={0.45}
      />
      <Content setup={setup} shown={shown} />
      {!grains && (
        <rect
          x={VIEW.middle - RADIUS_M * PER_M}
          y={VIEW.floor - HEIGHT_M * PER_M}
          width={2 * RADIUS_M * PER_M}
          height={HEIGHT_M * PER_M}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 4"
        />
      )}
      <path
        d={`M${right - 0.05 * PER_M},239 v10 M${right - 0.05 * PER_M},244 H${right} M${right},239 v10`}
        stroke="currentColor"
      />
      <text x={right - 0.05 * PER_M - 6} y={249} fontSize={13} textAnchor="end" className="fill-current">
        {"5\u00a0cm"}
      </text>
    </svg>
  );
}

const NET = { width: 360, height: 282, columns: 8, rows: 6, left: 40, top: 26, step: 40, down: 36 } as const;
const SILICON = "rgb(70 96 130)";
const OXYGEN = "rgb(214 72 60)";
const SODIUM = "rgb(240 180 40)";
const CALCIUM = "rgb(52 160 120)";

interface Point {
  x: number;
  y: number;
}

/** A silicon's place: the grid's, pushed a little aside, as glass has no straight rows. */
function siliconAt(column: number, row: number): Point {
  const i = row * NET.columns + column + 1;
  const push = (k: number) => 13 * (scatter(k) - 0.5);
  return { x: NET.left + column * NET.step + push(i), y: NET.top + row * NET.down + push(3 * i + 5) };
}

/** Every bridge of the drawn piece, in the fixed order in which they open. */
function bridges(): { from: Point; to: Point }[] {
  const all: { from: Point; to: Point }[] = [];
  for (let row = 0; row < NET.rows; row += 1) {
    for (let column = 0; column < NET.columns; column += 1) {
      const from = siliconAt(column, row);
      if (column + 1 < NET.columns) all.push({ from, to: siliconAt(column + 1, row) });
      if (row + 1 < NET.rows) all.push({ from, to: siliconAt(column, row + 1) });
    }
  }
  return all
    .map((bridge, i) => ({ bridge, turn: scatter(7 * i + 3) }))
    .sort((a, b) => a.turn - b.turn)
    .map(({ bridge }) => bridge);
}

const between = (a: Point, b: Point, share: number): Point => ({
  x: a.x + (b.x - a.x) * share,
  y: a.y + (b.y - a.y) * share,
});
const Dot = ({ at, r, fill }: { at: Point; r: number; fill: string }) => (
  <circle cx={at.x.toFixed(1)} cy={at.y.toFixed(1)} r={r} fill={fill} stroke="currentColor" strokeWidth={0.6} />
);
const Rod = ({ a, b }: { a: Point; b: Point }) => (
  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" strokeWidth={2} />
);

/** Two loose ends, and between them what opened the bridge: two sodium atoms or one of calcium. */
function OpenBridge({ from, to, lime }: { from: Point; to: Point; lime: boolean }) {
  const near = between(from, to, 0.27);
  const far = between(from, to, 0.73);
  const middle = between(from, to, 0.5);
  // Square to the bridge, five units either way.
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  const off = { x: (5 * (from.y - to.y)) / long, y: (5 * (to.x - from.x)) / long };
  return (
    <g data-testid="open">
      <Rod a={from} b={near} />
      <Rod a={far} b={to} />
      <Dot at={near} r={3.5} fill={OXYGEN} />
      <Dot at={far} r={3.5} fill={OXYGEN} />
      {lime ? (
        <Dot at={middle} r={5.5} fill={CALCIUM} />
      ) : (
        [1, -1].map((side) => (
          <Dot key={side} at={{ x: middle.x + side * off.x, y: middle.y + side * off.y }} r={4} fill={SODIUM} />
        ))
      )}
    </g>
  );
}

const ATOMS = [
  { key: "silicon", fill: SILICON, r: 6, x: 22, y: 242 },
  { key: "oxygen", fill: OXYGEN, r: 3.5, x: 22, y: 265 },
  { key: "sodium", fill: SODIUM, r: 4, x: 172, y: 242 },
  { key: "calcium", fill: CALCIUM, r: 5.5, x: 172, y: 265 },
] as const;

/** A piece of the network, flat: as large a share of its bridges is open as in the glass. */
export function NetworkView({ setup, shown }: { setup: Setup; shown: GlassFigures }) {
  const { t } = useTranslation();
  const all = useMemo(() => bridges(), []);
  const [soda, lime] = shares(setup);
  const open = Math.round(shown.broken_share * all.length);
  const byLime = Math.round((open * lime) / Math.max(1, soda + lime));
  const silicons = Array.from({ length: NET.columns * NET.rows }, (_, i) =>
    siliconAt(i % NET.columns, Math.floor(i / NET.columns)),
  );
  return (
    <svg
      viewBox={`0 0 ${NET.width} ${NET.height}`}
      role="img"
      aria-label={t("experiments.glassmaking.view_network")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {all.map(({ from, to }, i) =>
        i < open ? (
          <OpenBridge key={i} from={from} to={to} lime={i < byLime} />
        ) : (
          <g key={i}>
            <Rod a={from} b={to} />
            <Dot at={between(from, to, 0.5)} r={3.5} fill={OXYGEN} />
          </g>
        ),
      )}
      {silicons.map((at, i) => (
        <Dot key={i} at={at} r={6} fill={SILICON} />
      ))}
      {ATOMS.map(({ key, fill, r, x, y }) => (
        <g key={key}>
          <Dot at={{ x, y }} r={r} fill={fill} />
          <text x={x + 12} y={y + 5} fontSize={13} className="fill-current">
            {t(`experiments.glassmaking.network.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 282, left: 46, right: 344, top: 32, foot: 232, low: -1, high: 14 } as const;
const chartX = (celsius: number) =>
  CHART.left + ((CHART.right - CHART.left) * (celsius - TEMPERATURE[0])) / (TEMPERATURE[1] - TEMPERATURE[0]);
const chartY = (log: number) => CHART.foot - ((CHART.foot - CHART.top) * (log - CHART.low)) / (CHART.high - CHART.low);
/** The glass's fixed points, and where on their line the word stands clear of every curve, °C. */
const LEVELS = [
  { key: "stiff", log: STIFF_LOG, at: 640, anchor: "start" },
  { key: "soft", log: SOFTENING_LOG, at: 860, anchor: "start" },
  { key: "work", log: WORKING_LOG, at: TEMPERATURE[1], anchor: "end" },
  { key: "melt", log: MELTING_LOG, at: TEMPERATURE[0], anchor: "start" },
] as const;

/** A recipe's viscosity over the temperature, as far as the chart reaches. */
function courseOf(soda: number, lime: number): string {
  const points: string[] = [];
  for (let celsius = TEMPERATURE[0]; celsius <= TEMPERATURE[1]; celsius += 10) {
    const log = logViscosity(soda, lime, celsius);
    if (log <= CHART.high) points.push(`${chartX(celsius).toFixed(1)},${chartY(log).toFixed(1)}`);
  }
  return points.join(" ");
}

/** The axes, their numbers and words, and the lines at the glass's fixed points. */
function ChartFrame() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.glassmaking.chart.${key}`);
  return (
    <g>
      <text x={8} y={20} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {[0, 3, 6, 9, 12].map((log) => (
        <text key={log} x={CHART.left - 6} y={chartY(log) + 4} fontSize={13} textAnchor="end" className="fill-current">
          {`10${superscriptNumber(log)}`}
        </text>
      ))}
      {LEVELS.map(({ key, log, at, anchor }) => (
        <g key={key}>
          <line
            x1={CHART.left}
            y1={chartY(log)}
            x2={CHART.right}
            y2={chartY(log)}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <text
            x={chartX(at) + (anchor === "start" ? 6 : -2)}
            y={chartY(log) - 4}
            fontSize={13}
            textAnchor={anchor}
            className="fill-current"
          >
            {w(key)}
          </text>
        </g>
      ))}
      <text x={CHART.right - 2} y={chartY(10)} fontSize={13} textAnchor="end" className="fill-current">
        {w("sand")}
      </text>
      {[400, 800, 1200, 1600].map((celsius) => (
        <text
          key={celsius}
          x={chartX(celsius)}
          y={CHART.foot + 18}
          fontSize={13}
          textAnchor="middle"
          className="fill-current"
        >
          {celsius}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 10}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </g>
  );
}

/** How tough the glass is over the temperature, beside sand alone and the same soda without lime. */
export function ToughnessChart({ setup, shown }: { setup: Setup; shown: GlassFigures }) {
  const { t } = useTranslation();
  const [soda, lime] = shares(setup);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glassmaking.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame />
      <polyline points={courseOf(0, 0)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="6 4" />
      {lime > 0 && <polyline points={courseOf(soda, 0)} fill="none" stroke="currentColor" strokeWidth={1.5} />}
      <polyline points={courseOf(soda, lime)} fill="none" stroke="rgb(226 98 34)" strokeWidth={3} />
      {shown.log_viscosity <= CHART.high && (
        <circle cx={chartX(setup.temperature_c)} cy={chartY(shown.log_viscosity)} r={6} fill="currentColor" />
      )}
    </svg>
  );
}
