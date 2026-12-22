/**
 * The drawings of the Game of Life's page: `FieldView` (the field of cells,
 * which a tap or a dragged mouse draws into), `CountChart` (the live cells over
 * the generations so far), `TrickView` (the R-pentomino's and the gun's counts
 * side by side) and `GliderStrip` (the glider's four steps).
 *
 * Apart from `conway-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `conway-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/conway.ts`).
 */

import { useRef, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FIELD_H, FIELD_W, run, shape, type Cell, type Verdict } from "./simulate/conway";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the live cells and the count, the R-pentomino's curve, the gun's. */
const CELL_HUE = 0;
const PENTOMINO_HUE = 1;
const GUN_HUE = 2;
/** A faint line every this many cells, to find one's way on a field of 6272. */
const BLOCK = 8;

/** The cells as one path of unit squares, `M x y h1 v1 h-1 z` each. */
const squares = (cells: readonly Cell[]) => cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");

/** The field's faint lines, every {@link BLOCK} cells across and down. */
const LINES = [
  ...Array.from({ length: FIELD_W / BLOCK - 1 }, (_, i) => `M${(i + 1) * BLOCK} 0V${FIELD_H}`),
  ...Array.from({ length: FIELD_H / BLOCK - 1 }, (_, i) => `M0 ${(i + 1) * BLOCK}H${FIELD_W}`),
].join("");

/**
 * The field, a unit a cell: on the open plane the window the page shows of it,
 * on the torus all of it. A click or a tap toggles the cell under it, a mouse
 * dragged with its button down draws cells alive; a swipe on a phone still
 * scrolls the page (the kit's `holdTouch` is for handles, and here the whole
 * drawing would be one).
 */
export function FieldView({
  cells,
  onToggle,
  onPaint,
}: {
  cells: readonly Cell[];
  onToggle?: (x: number, y: number) => void;
  onPaint?: (x: number, y: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  // A drag that drew cells ends in a click, which would toggle its last cell off again.
  const painted = useRef(false);
  const cellAt = (clientX: number, clientY: number): Cell | null => {
    const p = svg.current ? svgPoint(svg.current, clientX, clientY) : null;
    if (!p) return null;
    const [x, y] = [Math.floor(p[0]), Math.floor(p[1])];
    return x >= 0 && x < FIELD_W && y >= 0 && y < FIELD_H ? [x, y] : null;
  };
  const click = (e: MouseEvent<SVGSVGElement>) => {
    if (painted.current) {
      painted.current = false;
      return;
    }
    const c = cellAt(e.clientX, e.clientY);
    if (c && onToggle) onToggle(c[0], c[1]);
  };
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== "mouse" || e.buttons !== 1 || !onPaint) return;
    const c = cellAt(e.clientX, e.clientY);
    if (!c) return;
    painted.current = true;
    onPaint(c[0], c[1]);
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
      role={onToggle ? "group" : "img"}
      aria-label={t("experiments.conway.view_field")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onToggle ? "cursor-crosshair select-none" : ""}`}
      onClick={onToggle ? click : undefined}
      onPointerDown={() => {
        painted.current = false;
      }}
      onPointerMove={onPaint ? drag : undefined}
    >
      <path d={LINES} stroke="currentColor" strokeOpacity={0.18} strokeWidth={0.08} fill="none" />
      <path d={squares(cells)} fill={hue(CELL_HUE)} shapeRendering="crispEdges" />
    </svg>
  );
}

/** A chart's frame in its own units. */
const CHART = { width: 320, height: 150, left: 34, right: 310, base: 124, top: 10 };

/** A round top for an axis: 1, 2 or 5 times a power of ten, at least `v`. */
function roundUp(v: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  return [1, 2, 5, 10].map((m) => m * p).find((top) => top >= v) ?? 10 * p;
}

/** At most `most` points of a curve, every k-th and its last, for a polyline. */
function thinned(values: readonly number[], most = 400): [number, number][] {
  const k = Math.max(1, Math.ceil(values.length / most));
  const out: [number, number][] = [];
  for (let i = 0; i < values.length; i += k) out.push([i, values[i]]);
  if (out[out.length - 1][0] !== values.length - 1) out.push([values.length - 1, values[values.length - 1]]);
  return out;
}

/** The axes, their numbers and names, of a chart from naught to `xTop` generations and `yTop` cells. */
function Axes({ xTop, yTop, xName, yName }: { xTop: number; yTop: number; xName: string; yName: string }) {
  const locale = useLocale();
  const { left, right, base, top } = CHART;
  return (
    <>
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {[0, yTop].map((v) => (
        <text key={v} x={left - 4} y={v === 0 ? base : top + 6} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={right} y={base + 11} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(xTop, 0, locale)}
      </text>
      <text x={left} y={base + 11} fontSize={9} className="fill-current">
        0
      </text>
      <text x={(left + right) / 2} y={CHART.height - 3} fontSize={9} textAnchor="middle" className="fill-current">
        {xName}
      </text>
      <text x={4} y={7} fontSize={9} className="fill-current">
        {yName}
      </text>
    </>
  );
}

/** A curve of counts on a chart from naught to `xTop` and `yTop`. */
function Curve({
  counts,
  xTop,
  yTop,
  color,
}: {
  counts: readonly number[];
  xTop: number;
  yTop: number;
  color: string;
}) {
  const x = (g: number) => CHART.left + (g / xTop) * (CHART.right - CHART.left);
  const y = (n: number) => CHART.base - (n / yTop) * (CHART.base - CHART.top);
  const points = thinned(counts)
    .map(([g, n]) => `${x(g).toFixed(1)},${y(n).toFixed(1)}`)
    .join(" ");
  return <polyline points={points} fill="none" stroke={color} strokeWidth={1.6} />;
}

/** A dashed upright line at generation `g`, where a repeat or a settled count began. */
function Since({ g, xTop }: { g: number; xTop: number }) {
  const x = CHART.left + (g / xTop) * (CHART.right - CHART.left);
  return <line x1={x} y1={CHART.top} x2={x} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />;
}

/**
 * The live cells over the generations so far, the axis growing with them (a
 * hundred at least); dashed, the generation a verdict's repeat or settled
 * count began.
 */
export function CountChart({ counts, verdict }: { counts: readonly number[]; verdict: Verdict | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const xTop = Math.max(100, counts.length - 1);
  const yTop = roundUp(Math.max(...counts, 10));
  const since = verdict && verdict.kind !== "grows" && verdict.kind !== "dies" ? verdict.start : null;
  const c = (key: string) => t(`experiments.conway.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.conway.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes xTop={xTop} yTop={yTop} xName={c("axis_generation")} yName={c("axis_cells")} />
      {since !== null && since > 0 && <Since g={since} xTop={xTop} />}
      <Curve counts={counts} xTop={xTop} yTop={yTop} color={hue(CELL_HUE)} />
    </svg>
  );
}

/** The R-pentomino's and the gun's live cells on the open plane, side by side, 1103 dashed. */
export function TrickView({ pentomino, gun, settles }: { pentomino: number[]; gun: number[]; settles: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const xTop = pentomino.length - 1;
  const yTop = roundUp(Math.max(...pentomino, ...gun));
  const c = (key: string) => t(`experiments.conway.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.conway.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes xTop={xTop} yTop={yTop} xName={c("axis_generation")} yName={c("axis_cells")} />
      <Since g={settles} xTop={xTop} />
      <Curve counts={pentomino} xTop={xTop} yTop={yTop} color={hue(PENTOMINO_HUE)} />
      <Curve counts={gun} xTop={xTop} yTop={yTop} color={hue(GUN_HUE)} />
    </svg>
  );
}

/** The trick's two curves named in their hues, under the chart. */
export function TrickKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const keys = [
    ["pentomino", PENTOMINO_HUE],
    ["gun", GUN_HUE],
  ] as const;
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {keys.map(([key, h]) => (
        <li key={key} className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2 w-4 rounded-sm" style={{ background: hue(h) }} />
          {t(`experiments.conway.trick.${key}`)}
        </li>
      ))}
    </ul>
  );
}

/** A glider's box: four cells across and down, the glider's start in its top left. */
const BOX = 5;
const GAP = 1.5;

/**
 * The glider at generations 0 to 4, each in a box of its own: after two it is
 * mirrored, after four itself again, a cell down and to the right; the cell it
 * started from marked in each.
 */
export function GliderStrip() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const glider = shape("glider");
  const steps = Array.from({ length: 5 }, (_, g) => run(glider, false, g).cells);
  const width = 5 * BOX + 4 * GAP;
  return (
    <svg
      viewBox={`-0.5 -0.5 ${width + 1} ${BOX + 3}`}
      role="img"
      aria-label={t("experiments.conway.view_glider")}
      className={`${VIEW_FRAME} mx-auto block max-w-md`}
    >
      {steps.map((cells, g) => {
        const x0 = g * (BOX + GAP);
        return (
          <g key={g} transform={`translate(${x0} 0)`}>
            <rect width={BOX} height={BOX} fill="none" stroke="currentColor" strokeWidth={0.06} />
            <rect x={0} y={0} width={1} height={1} fill="currentColor" fillOpacity={0.15} />
            <path d={squares(cells)} fill={hue(CELL_HUE)} shapeRendering="crispEdges" />
            <text x={BOX / 2} y={BOX + 1.9} fontSize={1.3} textAnchor="middle" className="fill-current">
              {g}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
