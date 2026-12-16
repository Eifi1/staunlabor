/**
 * The drawings of the random walk's page: `LineView`, `GridView`, `CubeView`.
 *
 * Apart from `wander-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `wander-sections.tsx` the
 * text below it, and this file the drawings. Each is scaled to the whole walk as
 * set, not to the step on show, so the picture holds still while the walker
 * walks.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { VIEW_FRAME } from "./stage";

/** Each walker's colour, on the charts too: the line, the town, space. */
export const DIMENSION_HUES = [1, 2, 3] as const;
/** The drawings' box: 100 × 100 units, the home at its middle. */
const BOX = 100;
const MID = BOX / 2;
/** The least reach a drawing shows, in blocks, so a short walk is not drawn huge. */
const LEAST_REACH = 4;
/** Where the line's street runs, and where its way below begins. */
const STREET_Y = 14;
const TRACE_TOP = 22;

/** The farthest the walk goes along any axis, at least `LEAST_REACH`. */
function reach(path: readonly number[][]): number {
  let most = LEAST_REACH;
  for (const point of path) for (const x of point) most = Math.max(most, Math.abs(x));
  return most;
}

/** A polyline through `points` as an SVG path. */
function polyline(points: readonly (readonly [number, number])[]): string {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`).join("");
}

/** The house the walker starts from, its foot at (x, y), `size` wide. */
function House({ x, y, size }: { x: number; y: number; size: number }) {
  const h = size / 2;
  return (
    <path
      d={`M${x - h} ${y} V${y - size * 0.6} L${x} ${y - size} L${x + h} ${y - size * 0.6} V${y} Z`}
      fill="currentColor"
      fillOpacity={0.55}
    />
  );
}

/** The walker at (x, y): a dot in the walker's colour, ringed in the frame's ink. */
function Walker({ x, y, color }: { x: number; y: number; color: string }) {
  return <circle cx={x} cy={y} r={2.2} fill={color} stroke="currentColor" strokeWidth={0.6} />;
}

interface ViewProps {
  /** The whole walk as set, the start first. */
  path: readonly number[][];
  /** The step on show. */
  step: number;
}

/** The line's way down the drawing: step `n` of `steps` at its height, the
 *  place `x` across, `most` blocks to either edge. */
function lineAt(x: number, n: number, steps: number, most: number): [number, number] {
  return [MID + (x * (MID - 6)) / most, TRACE_TOP + ((BOX - TRACE_TOP - 4) * n) / Math.max(1, steps)];
}

/**
 * The walker on the line: the street across the top with the house in its
 * middle and the walker on it; under it his way, step by step downward, and a
 * mark wherever he stood at home again.
 */
export function LineView({ path, step }: ViewProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = reach(path);
  const steps = path.length - 1;
  const shown = path.slice(0, step + 1);
  const trace = polyline(shown.map((p, n) => lineAt(p[0], n, steps, most)));
  const homes = shown.flatMap((p, n) => (n > 0 && p[0] === 0 ? [n] : []));
  const [x] = lineAt(path[step][0], step, steps, most);
  const color = hue(DIMENSION_HUES[0]);
  return (
    <svg
      viewBox={`0 0 ${BOX} ${BOX}`}
      role="img"
      aria-label={t("experiments.wander.view.line")}
      className={`aspect-square select-none ${VIEW_FRAME}`}
    >
      <path d={`M4 ${STREET_Y}H${BOX - 4}`} stroke="currentColor" strokeWidth={1.2} strokeOpacity={0.5} />
      <path
        d={`M${MID} ${TRACE_TOP}V${BOX - 4}`}
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeWidth={0.5}
        strokeDasharray="1.5 1.5"
      />
      <House x={MID} y={STREET_Y - 1} size={7} />
      <path d={trace} fill="none" stroke={color} strokeWidth={0.8} strokeLinejoin="round" />
      {homes.map((n) => (
        <circle key={n} cx={MID} cy={lineAt(0, n, steps, most)[1]} r={1.1} fill="currentColor" />
      ))}
      <Walker x={x} y={STREET_Y} color={color} />
    </svg>
  );
}

/** The street grid's lines: every block when the walk stays close, every
 *  fifth or tenth when it goes far. */
function GridLines({ most }: { most: number }) {
  const every = most <= 12 ? 1 : most <= 40 ? 5 : 10;
  const scale = (MID - 6) / most;
  const at: number[] = [];
  for (let k = -Math.floor(most / every) * every; k <= most; k += every) at.push(MID + k * scale);
  const d = at.map((v) => `M${v.toFixed(2)} 2V${BOX - 2}M2 ${v.toFixed(2)}H${BOX - 2}`).join("");
  return <path d={d} stroke="currentColor" strokeOpacity={0.15} strokeWidth={0.4} />;
}

/** A point of the town on the drawing, north up. */
function gridAt(p: readonly number[], most: number): [number, number] {
  const scale = (MID - 6) / most;
  return [MID + p[0] * scale, MID - p[1] * scale];
}

/** The walker in the town, from above: the streets, the house in the middle,
 *  his way so far and where he stands. */
export function GridView({ path, step }: ViewProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = reach(path);
  const trace = polyline(path.slice(0, step + 1).map((p) => gridAt(p, most)));
  const [x, y] = gridAt(path[step], most);
  const color = hue(DIMENSION_HUES[1]);
  return (
    <svg
      viewBox={`0 0 ${BOX} ${BOX}`}
      role="img"
      aria-label={t("experiments.wander.view.grid")}
      className={`aspect-square select-none ${VIEW_FRAME}`}
    >
      <GridLines most={most} />
      <House x={MID} y={MID + 2.5} size={6} />
      <path d={trace} fill="none" stroke={color} strokeWidth={0.8} strokeLinejoin="round" />
      <Walker x={x} y={y} color={color} />
    </svg>
  );
}

/** The view of space: turned about the vertical by `YAW`, tilted by `PITCH`,
 *  seen in perspective from `SIGHT` reaches away (nearer drew the near corner
 *  huge). */
const SIGHT = 6;
const YAW = (-35 * Math.PI) / 180;
const PITCH = (22 * Math.PI) / 180;

/** A point of space as the camera sees it, in reaches (the cube's half side):
 *  across and up, z up. */
function seen(p: readonly number[], most: number): [number, number] {
  const [x, y, z] = p.map((c) => c / most);
  const u = x * Math.cos(YAW) - y * Math.sin(YAW);
  const depth = x * Math.sin(YAW) + y * Math.cos(YAW);
  const v = z * Math.cos(PITCH) - depth * Math.sin(PITCH);
  const w = z * Math.sin(PITCH) + depth * Math.cos(PITCH);
  const f = SIGHT / (SIGHT + w);
  return [u * f, v * f];
}

/** The scale and the middle that fit the cube's eight corners, as seen, into
 *  the box with a margin of 6: every point of the walk lies inside them, and
 *  the cube looks the same for every reach. */
const FIT = (() => {
  const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => seen([x, y, z], 1))));
  const across = corners.map(([a]) => a);
  const up = corners.map(([, b]) => b);
  const [left, right, low, high] = [Math.min(...across), Math.max(...across), Math.min(...up), Math.max(...up)];
  return {
    scale: (BOX - 12) / Math.max(right - left, high - low),
    across: (left + right) / 2,
    up: (low + high) / 2,
  };
})();

/** A point of space on the drawing. */
function spaceAt(p: readonly number[], most: number): [number, number] {
  const [a, b] = seen(p, most);
  return [MID + (a - FIT.across) * FIT.scale, MID - (b - FIT.up) * FIT.scale];
}

/** The cube's twelve edges at ±`most`: along each axis, one from each corner
 *  of the square the other two span. */
function cubeEdges(most: number): string {
  const edges: string[] = [];
  for (let axis = 0; axis < 3; axis++) {
    for (const a of [-most, most]) {
      for (const b of [-most, most]) {
        const end = (sign: number) => {
          const p = [a, b];
          p.splice(axis, 0, sign * most);
          return p;
        };
        edges.push(polyline([spaceAt(end(-1), most), spaceAt(end(1), most)]));
      }
    }
  }
  return edges.join("");
}

/** The three axes through the nest, edge to edge of the cube. */
function spaceAxes(most: number): string {
  return [0, 1, 2]
    .map((axis) => {
      const end = (sign: number) => [0, 1, 2].map((k) => (k === axis ? sign * most : 0));
      return polyline([spaceAt(end(-1), most), spaceAt(end(1), most)]);
    })
    .join("");
}

/** The bird in space: a cube of the lattice drawn in perspective round the
 *  nest in its middle, the three axes through the nest, its way so far and
 *  where it flies. */
export function CubeView({ path, step }: ViewProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = reach(path);
  const trace = polyline(path.slice(0, step + 1).map((p) => spaceAt(p, most)));
  const [x, y] = spaceAt(path[step], most);
  const [hx, hy] = spaceAt([0, 0, 0], most);
  const color = hue(DIMENSION_HUES[2]);
  return (
    <svg
      viewBox={`0 0 ${BOX} ${BOX}`}
      role="img"
      aria-label={t("experiments.wander.view.space")}
      className={`aspect-square select-none ${VIEW_FRAME}`}
    >
      <path d={cubeEdges(most)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.5} />
      <path
        d={spaceAxes(most)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.2}
        strokeWidth={0.4}
        strokeDasharray="1.5 1.5"
      />
      <circle cx={hx} cy={hy} r={2} fill="currentColor" fillOpacity={0.55} />
      <path d={trace} fill="none" stroke={color} strokeWidth={0.7} strokeLinejoin="round" />
      <Walker x={x} y={y} color={color} />
    </svg>
  );
}
