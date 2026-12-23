/**
 * The drawings of the grid of grains on the page of the heap that gets no steeper:
 * `GridView` (every cell with its grains, the last slide in another colour), `LevelChart`
 * (how full the grid is, grain after grain) and `SizesChart` (how often slides of each size
 * come, with the line fitted through them).
 *
 * Apart from `sandpile-views.tsx`, which draws the heap, for the size limits (Marcel,
 * 2026-12-11). Every number drawn is the port's (`simulate/sandpile.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { GridShown } from "./sandpile-run";
import { ENDLESS_LEVEL, FILL, FULL, fitted, shareAt } from "./simulate/sandpile";
import { STAGE, VIEW_FRAME } from "./stage";

const CELL_HUE = 0;
const SLIDE_HUE = 4;
const LEVELS = Array.from({ length: FULL }, (_, z) => z);
/** How strongly a cell with so many grains is filled. */
const INK = [0.07, 0.3, 0.58, 0.95];
const SLIDE_INK = [0.35, 0.5, 0.72, 0.95];

/** The scene in its own units: the grid's corner and side, the legend's edge. */
const SCENE = { width: 560, height: 300, x: 14, y: 10, side: 280, legend: 326 };

/** One path of all the cells with so many grains, in the last slide or not. */
function pathOf(shown: GridShown, moved: ReadonlySet<number>, level: number, inSlide: boolean): string {
  return shown.cells
    .map((z, i) =>
      z === level && moved.has(i) === inSlide ? `M${i % shown.side},${Math.floor(i / shown.side)}h1v1h-1z` : "",
    )
    .join("");
}

/** The grid from above, each cell the darker the more grains it holds, the last slide's cells in another colour. */
export function GridView({ shown }: { shown: GridShown }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.sandpile.scene.${key}`);
  const paths = useMemo(() => {
    const moved = new Set(shown.slide?.cells ?? []);
    return LEVELS.flatMap((z) =>
      [false, true].map((inSlide) => ({ z, inSlide, d: pathOf(shown, moved, z, inSlide) })),
    );
  }, [shown]);
  const { x, y, side, legend } = SCENE;
  const swatch = (row: number, fill: string, ink: number) => (
    <rect x={legend} y={52 + 28 * row} width={20} height={20} fill={fill} fillOpacity={ink} stroke="currentColor" />
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.sandpile.view_grid")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${x},${y}) scale(${side / shown.side})`} shapeRendering="crispEdges">
        {paths.map(({ z, inSlide, d }) => (
          <path
            key={`${z}${inSlide}`}
            d={d}
            fill={hue(inSlide ? SLIDE_HUE : CELL_HUE)}
            fillOpacity={(inSlide ? SLIDE_INK : INK)[z]}
          />
        ))}
      </g>
      <rect x={x} y={y} width={side} height={side} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={15} className="fill-current">
        <text x={legend} y={38}>
          {s("in_cell")}
        </text>
        {LEVELS.map((z) => (
          <text key={z} x={legend + 30} y={67 + 28 * z}>
            {z}
          </text>
        ))}
        <text x={legend + 30} y={67 + 28 * 5}>
          {s("last_slide")}
        </text>
      </g>
      {LEVELS.map((z) => (
        <g key={z}>{swatch(z, hue(CELL_HUE), INK[z])}</g>
      ))}
      {swatch(5, hue(SLIDE_HUE), SLIDE_INK[2])}
    </svg>
  );
}

/** Both charts in their own units. */
const CHART = { width: 320, height: 176, left: 36, right: 308, base: 146, top: 24 };

/** The two axes of a chart. */
function Axes() {
  return (
    <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
  );
}

/**
 * The mean number of grains in a cell over the grains fallen: it climbs straight on, then stays;
 * dashed the endless grid's 17/8, shaded where the slides are counted.
 */
export function LevelChart({ shown }: { shown: GridShown }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.sandpile.chart.${key}`);
  const full = FILL * shown.side ** 2;
  const span = Math.max(1.6 * full, shown.grains);
  const x = (n: number) => CHART.left + (n / span) * (CHART.right - CHART.left);
  const y = (level: number) => CHART.base - (level / 3) * (CHART.base - CHART.top);
  const points = [...shown.trace, [shown.grains, shown.level]].map(([n, l]) => `${x(n).toFixed(1)},${y(l).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sandpile.view_level")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect
        x={x(full)}
        y={CHART.top}
        width={CHART.right - x(full)}
        height={CHART.base - CHART.top}
        fill={hue(CELL_HUE)}
        fillOpacity={0.1}
      />
      <Axes />
      <line
        x1={CHART.left}
        y1={y(ENDLESS_LEVEL)}
        x2={CHART.right}
        y2={y(ENDLESS_LEVEL)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={points.join(" ")} fill="none" stroke={hue(CELL_HUE)} strokeWidth={2.2} />
      <circle cx={x(shown.grains)} cy={y(shown.level)} r={4} fill={hue(CELL_HUE)} />
      <g fontSize={9} className="fill-current">
        {[0, 1, 2, 3].map((z) => (
          <text key={z} x={CHART.left - 5} y={y(z) + 3} textAnchor="end">
            {z}
          </text>
        ))}
        <text x={CHART.left + 5} y={y(ENDLESS_LEVEL) - 5}>
          {`${c("endless")} ${formatNumber(ENDLESS_LEVEL, 3, locale)}`}
        </text>
        <text x={x(full)} y={CHART.base + 12} textAnchor="middle">
          {formatNumber(full, 0, locale)}
        </text>
        <text x={4} y={11}>
          {c("axis_level")}
        </text>
        <text x={CHART.right} y={CHART.height - 4} textAnchor="end">
          {c("axis_grains")}
        </text>
      </g>
    </svg>
  );
}

/** The share's lowest decade on the sizes' chart. */
const LEAST = -6;

/**
 * How large a share of all slides has a given size, both on logarithmic scales, a point for every
 * doubling; the line fitted through the points up to a quarter of the cells.
 */
export function SizesChart({ shown }: { shown: GridShown }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.sandpile.chart.${key}`);
  const most = 5;
  const x = (s: number) => CHART.left + (Math.log10(s) / most) * (CHART.right - CHART.left);
  const y = (p: number) => CHART.base - ((Math.log10(p) - LEAST) / -LEAST) * (CHART.base - CHART.top);
  const points = shown.bins.map((_, k) => shareAt(shown.bins, k)).filter((p) => p !== null);
  const line = fitted(shown.bins, shown.side);
  const at = (s: number) => (line ? Math.exp(line[1]) * s ** -line[0] : 0);
  const end = shown.side ** 2 / 4;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sandpile.view_sizes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes />
      {line && (
        <line x1={x(1)} y1={y(at(1))} x2={x(end)} y2={y(at(end))} stroke="currentColor" strokeWidth={1.5} />
      )}
      <g fill={hue(SLIDE_HUE)}>
        {points.map(([s, p]) => (
          <circle key={s} cx={x(s)} cy={Math.min(CHART.base, y(p))} r={3.6} />
        ))}
      </g>
      <g fontSize={9} className="fill-current">
        {[0, 1, 2, 3, 4, 5].map((d) => (
          <text key={d} x={x(10 ** d)} y={CHART.base + 12} textAnchor={d === most ? "end" : "middle"}>
            {formatNumber(10 ** d, 0, locale)}
          </text>
        ))}
        {[0, -2, -4, -6].map((d) => (
          <text key={d} x={CHART.left - 4} y={y(10 ** d) + 3} textAnchor="end">
            10
            <tspan dy={-3} fontSize={7}>
              {d === 0 ? "0" : `−${-d}`}
            </tspan>
          </text>
        ))}
        {line && (
          <text x={(x(1) + x(end)) / 2 + 12} y={y(at(Math.sqrt(end))) - 8}>
            {`τ = ${formatNumber(line[0], 2, locale)}`}
          </text>
        )}
        <text x={4} y={11}>
          {c("axis_share")}
        </text>
        <text x={CHART.right} y={CHART.height - 4} textAnchor="end">
          {c("axis_size")}
        </text>
        {points.length === 0 && (
          <text x={(CHART.left + CHART.right) / 2} y={(CHART.top + CHART.base) / 2} textAnchor="middle" fontSize={11}>
            {c("not_yet")}
          </text>
        )}
      </g>
    </svg>
  );
}
