/**
 * The drawings of the heap that gets no steeper: `HeapView` (the heap in section, its slope
 * and how it stood when it was smaller), `SlopeChart` (the slope over the height, dry and
 * wet) and `TrickView` (why the weight does not count). The grid's are in
 * `sandpile-grid-views.tsx`.
 *
 * Apart from `sandpile-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 * Every number drawn is the port's (`simulate/sandpile.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LOWEST_M, SAND_DEG, slopeDeg, type Heap, type HeapFigures } from "./simulate/sandpile";
import { STAGE, VIEW_FRAME } from "./stage";

/** The highest heap the page shows, m: the slider's end and the chart's. */
export const TALLEST_M = 10;
const SAND_HUE = 3;
const WET_HUE = 0;
const PULL_HUE = 4;
const GRIP_HUE = 2;

const radians = (deg: number) => (deg * Math.PI) / 180;

/** A length as one says it: centimetres under a metre. */
export function length(m: number, locale: string): string {
  // 9.995 and more would round to 10.00.
  if (m >= 1) return `${formatNumber(m, m < 9.995 ? 2 : 1, locale)} m`;
  return `${formatNumber(100 * m, m < 0.1 ? 1 : 0, locale)} cm`;
}

/** The scene in its own units: the ground, the heap's middle, the room it has up and to each side. */
const SCENE = { width: 560, height: 250, ground: 206, cx: 280, up: 166, side: 220 };
/** Grains drawn in the heap, scattered once: how far across and how far up. */
const GRAINS = Array.from({ length: 320 }, (_, k) => [(k * 0.7548776662) % 1, (k * 0.5698402909) % 1] as const);

/** How big a heap is drawn: always larger the higher it is, never wider than the scene; units a metre. */
function scaleOf(height: number, slope: number): number {
  const far = Math.log(height / LOWEST_M) / Math.log(TALLEST_M / LOWEST_M);
  const most = Math.min(SCENE.up, SCENE.side * Math.tan(radians(Math.min(slope, 80))));
  return (most * (0.35 + 0.65 * Math.min(1, far))) / height;
}

/** Half the width of a heap `up` units high: a cone's foot, or a wall's own width. */
const halfOf = (up: number, slope: number) => (slope === 90 ? 0.45 * up : up / Math.tan(radians(slope)));

/** The heap's outline from foot to foot. */
function outline(up: number, slope: number): string {
  const { cx, ground } = SCENE;
  const half = halfOf(up, slope);
  const top = ground - up;
  if (slope === 90) return `M${cx - half},${ground} V${top} H${cx + half} V${ground}`;
  return `M${cx - half},${ground} L${cx},${top} L${cx + half},${ground}`;
}

/** A round length whose bar is some 60 to 150 units long. */
function barOf(scale: number): number {
  const power = 10 ** Math.floor(Math.log10(150 / scale));
  return [5, 2, 1].map((k) => k * power).find((m) => m * scale <= 150) ?? power;
}

/** The scale's bar under the ground. */
function ScaleBar({ scale }: { scale: number }) {
  const locale = useLocale();
  const metres = barOf(scale);
  const [right, y] = [SCENE.width - 16, SCENE.ground + 22];
  const left = right - metres * scale;
  return (
    <g stroke="currentColor" strokeWidth={1.5}>
      <path d={`M${left},${y - 4} V${y + 4} M${left},${y} H${right} M${right},${y - 4} V${y + 4}`} fill="none" />
      <text x={left - 8} y={y + 4} textAnchor="end" fontSize={13} stroke="none" className="fill-current">
        {metres >= 1 ? `${formatNumber(metres, 0, locale)} m` : `${formatNumber(100 * metres, 0, locale)} cm`}
      </text>
    </g>
  );
}

/**
 * The heap in section on a flat ground: its flanks at the slope the engine gives, the angle at
 * its foot, dashed the same heap at half and at a quarter of its height, and grains falling on
 * its top while it is poured (`falling`, the clock in seconds, or null).
 */
export function HeapView({ heap, shown, falling }: { heap: Heap; shown: HeapFigures; falling: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, ground } = SCENE;
  const slope = shown.slope_deg;
  const scale = scaleOf(heap.height_m, slope);
  const up = heap.height_m * scale;
  const half = halfOf(up, slope);
  const colour = hue(heap.cohesion_pa > 0 ? WET_HUE : SAND_HUE);
  const smaller = [0.5, 0.25].filter((part) => part * heap.height_m >= LOWEST_M);
  const arc = 34;
  const a = radians(slope);
  const foot = cx - half;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.sandpile.view_heap")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`${outline(up, slope)} Z`} fill={colour} fillOpacity={0.22} stroke={colour} strokeWidth={2} />
      <g fill={colour} fillOpacity={0.7}>
        {GRAINS.map(([across, high], k) => {
          const v = slope === 90 ? high : 1 - Math.sqrt(1 - high);
          const reach = slope === 90 ? half : half * (1 - v);
          return <circle key={k} cx={cx + (2 * across - 1) * reach * 0.97} cy={ground - v * up * 0.97 - 1} r={1.3} />;
        })}
      </g>
      <g fill="none" stroke="currentColor" strokeDasharray="5 4" strokeWidth={1.3}>
        {smaller.map((part) => (
          <path key={part} d={outline(up * part, slopeDeg({ ...heap, height_m: heap.height_m * part }))} />
        ))}
      </g>
      <line x1={0} y1={ground} x2={SCENE.width} y2={ground} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${foot + arc},${ground} A${arc},${arc} 0 0 0 ${foot + arc * Math.cos(a)},${ground - arc * Math.sin(a)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={foot - 8} y={ground - 10} textAnchor="end" fontSize={16} fontWeight={700} className="fill-current">
        {`${formatNumber(slope, 1, locale)}°`}
      </text>
      {falling !== null &&
        [0, 1, 2, 3, 4].map((k) => {
          const way = (falling * 1.7 + k / 5) % 1;
          return <circle key={k} cx={cx + (k % 3) - 1} cy={(ground - up) * way * way} r={2.2} fill={colour} />;
        })}
      <text x={12} y={ground + 27} fontSize={14} className="fill-current">
        {t("experiments.sandpile.scene.high", { height: length(heap.height_m, locale) })}
      </text>
      <ScaleBar scale={scale} />
    </svg>
  );
}

/** The slope's chart in its own units. */
const CHART = { width: 320, height: 176, left: 30, right: 308, base: 146, top: 24 };
const CHART_STEPS = 160;

/**
 * The steepest slope over the heap's height, on a logarithmic scale: the dry sand's level line
 * (dashed), the reader's sand, which stands as a wall at first if it is wet, and the heap shown.
 */
export function SlopeChart({ heap, shown }: { heap: Heap; shown: HeapFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wide = CHART.right - CHART.left;
  const span = Math.log(TALLEST_M / LOWEST_M);
  const x = (h: number) => CHART.left + (Math.log(h / LOWEST_M) / span) * wide;
  const y = (deg: number) => CHART.base - (deg / 90) * (CHART.base - CHART.top);
  const heights = Array.from({ length: CHART_STEPS + 1 }, (_, i) => LOWEST_M * Math.exp((span * i) / CHART_STEPS));
  const points = heights.map((h) => `${x(h).toFixed(1)},${y(slopeDeg({ ...heap, height_m: h })).toFixed(1)}`);
  const colour = hue(heap.cohesion_pa > 0 ? WET_HUE : SAND_HUE);
  const c = (key: string) => t(`experiments.sandpile.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sandpile.view_slope")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <g fontSize={9} className="fill-current">
        {[0, 30, 60, 90].map((deg) => (
          <text key={deg} x={CHART.left - 4} y={y(deg) + 3} textAnchor="end">
            {`${deg}°`}
          </text>
        ))}
        {[0.02, 0.1, 1, 10].map((h) => (
          <text key={h} x={x(h)} y={CHART.base + 12} textAnchor={h === 10 ? "end" : "middle"}>
            {h < 1 ? `${formatNumber(100 * h, 0, locale)} cm` : `${formatNumber(h, 0, locale)} m`}
          </text>
        ))}
        <text x={4} y={11}>
          {c("axis_slope")}
        </text>
        <text x={CHART.right} y={CHART.height - 4} textAnchor="end">
          {c("axis_height")}
        </text>
        <text x={CHART.right - 12} y={y(heap.repose_deg) + 12} textAnchor="end">
          {`${c("dry")} ${formatNumber(heap.repose_deg, 1, locale)}°`}
        </text>
      </g>
      <line
        x1={CHART.left}
        y1={y(heap.repose_deg)}
        x2={CHART.right}
        y2={y(heap.repose_deg)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={points.join(" ")} fill="none" stroke={colour} strokeWidth={2.2} />
      <circle cx={x(Math.min(heap.height_m, TALLEST_M))} cy={y(shown.slope_deg)} r={4.5} fill={colour} />
    </svg>
  );
}

/** The trick's drawing: one slope, a small and a large block on it. */
const TRICK = { width: 320, height: 176, foot: 26, base: 158, long: 300 };

/** A block on the slope at `along` from its foot, `edge` units wide, with its pull and its grip. */
function Block({ along, edge, name }: { along: number; edge: number; name: string }) {
  const hue = useChartHue();
  const middle = -edge / 2;
  const arm = edge * 0.95;
  const from = edge / 2 + 2;
  return (
    <g transform={`translate(${along},0)`}>
      <rect x={-edge / 2} y={-edge} width={edge} height={edge} fill={hue(SAND_HUE)} fillOpacity={0.45} stroke="none" />
      <g strokeWidth={3}>
        <line
          x1={-from}
          y1={middle}
          x2={-from - arm}
          y2={middle}
          stroke={hue(PULL_HUE)}
          markerEnd="url(#sandpile-pull)"
        />
        <line
          x1={from}
          y1={middle}
          x2={from + arm}
          y2={middle}
          stroke={hue(GRIP_HUE)}
          markerEnd="url(#sandpile-grip)"
        />
      </g>
      <text x={0} y={middle + 4} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/**
 * Why the size does not count: at the angle of repose a small block and one with four times its
 * weight lie on the same slope; each is pulled down as hard as friction can hold it, and both
 * arrows grow alike.
 */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { foot, base, long } = TRICK;
  const a = radians(SAND_DEG);
  const top = 206;
  const s = (key: string) => t(`experiments.sandpile.trick.${key}`);
  const heads = [
    ["pull", PULL_HUE],
    ["grip", GRIP_HUE],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.sandpile.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <defs>
        {heads.map(([key, h]) => (
          <marker
            key={key}
            id={`sandpile-${key}`}
            viewBox="0 0 8 8"
            refX={6}
            refY={4}
            markerWidth={3.6}
            markerHeight={3.6}
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill={hue(h)} />
          </marker>
        ))}
      </defs>
      <path
        d={`M${foot},${base} H${long} L${foot + top * Math.cos(a)},${base - top * Math.sin(a)} Z`}
        fill={hue(SAND_HUE)}
        fillOpacity={0.15}
      />
      <g transform={`translate(${foot},${base}) rotate(${-SAND_DEG})`}>
        <line x1={0} y1={0} x2={top} y2={0} stroke="currentColor" strokeWidth={2} />
        <Block along={42} edge={18} name="1" />
        <Block along={132} edge={36} name="4" />
      </g>
      <line x1={foot - 14} y1={base} x2={long + 8} y2={base} stroke="currentColor" strokeWidth={2} />
      <text x={foot + 40} y={base - 8} fontSize={11} className="fill-current">
        {`${SAND_DEG}°`}
      </text>
      <g fontSize={11} fontWeight={700}>
        <text x={12} y={20} fill={hue(PULL_HUE)}>
          {s("pull")}
        </text>
        <text x={12} y={36} fill={hue(GRIP_HUE)}>
          {s("grip")}
        </text>
      </g>
    </svg>
  );
}
