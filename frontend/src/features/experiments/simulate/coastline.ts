/**
 * How long is a coast, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/coastline_length.py` (the coasts, the dividers' walk, Richardson's law and the page's
 * figures), held to it by `simulate.test.ts`.
 *
 * Why here: the walk is redrawn as the reader pulls the stride. Not ported: the page's start, which comes with the defaults. A
 * change to the model is made in Python first.
 */

import { BRITAIN_KM, NORTH_EAST } from "./coastline-outline";

export type Point = readonly [number, number];
export type Shape = "britain" | "west" | "snowflake" | "circle";

export const SHAPES: readonly Shape[] = ["britain", "west", "snowflake", "circle"];
export const RULER_KM: readonly [number, number] = [10, 400];
export const START: readonly [number, number] = [0, 95];
export const RULERS: readonly number[] = [10, 15, 20, 30, 40, 60, 80, 120, 160, 240, 320];
export const SIDE_KM = 540;
export const STAGE = 5;
const ACROSS_KM = 500;
const CORNERS = 720;
const SLACK = 1e-9;
const NAUGHT_KM = 1e-6;

/** The engine's `Setup`: the coast, the dividers' stride, where the walk begins. */
export interface Setup {
  shape: Shape;
  ruler_km: number;
  start: number;
}

/** The engine's `Figures`. */
export interface CoastlineFigures {
  steps: number;
  rest_km: number;
  length_km: number;
  lengths_km: number[];
  dimension: number;
  factor_km: number;
  halving_pct: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (!SHAPES.includes(setup.shape)) throw new Error(`the coast is one of ${SHAPES.join(", ")}`);
  if (!(setup.ruler_km >= RULER_KM[0] && setup.ruler_km <= RULER_KM[1])) {
    throw new Error(`the stride is ${RULER_KM[0]} to ${RULER_KM[1]} km`);
  }
  if (!(setup.start >= START[0] && setup.start <= START[1])) {
    throw new Error(`the walk begins at ${START[0]} to ${START[1]} per cent of the way`);
  }
}

/** A side from `a` to `b` broken `stage` times, its bumps on the left; without its last point. */
export function kochSide(a: Point, b: Point, stage: number): Point[] {
  if (stage === 0) return [a];
  const [tx, ty] = [(b[0] - a[0]) / 3, (b[1] - a[1]) / 3];
  const c: Point = [a[0] + tx, a[1] + ty];
  const e: Point = [a[0] + 2 * tx, a[1] + 2 * ty];
  const high = Math.sqrt(3) / 2;
  const d: Point = [c[0] + tx / 2 - high * ty, c[1] + ty / 2 + high * tx];
  return [
    ...kochSide(a, c, stage - 1),
    ...kochSide(c, d, stage - 1),
    ...kochSide(d, e, stage - 1),
    ...kochSide(e, b, stage - 1),
  ];
}

function built(shape: Shape): Point[] {
  if (shape === "circle") {
    return Array.from({ length: CORNERS }, (_, i): Point => {
      const a = (2 * Math.PI * i) / CORNERS;
      return [(ACROSS_KM / 2) * Math.sin(a), (ACROSS_KM / 2) * Math.cos(a)];
    });
  }
  if (shape === "snowflake") {
    const out = SIDE_KM / Math.sqrt(3);
    const tips = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a): Point => [out * Math.sin(a), out * Math.cos(a)]);
    return tips.flatMap((tip, i) => kochSide(tip, tips[(i + 1) % 3], STAGE));
  }
  const ring = Array.from({ length: BRITAIN_KM.length / 2 }, (_, i): Point => [
    BRITAIN_KM[2 * i],
    BRITAIN_KM[2 * i + 1],
  ]);
  return shape === "west" ? ring.slice(0, NORTH_EAST + 1) : ring;
}

const kept = new Map<Shape, readonly Point[]>();

/** The coast's points in order, km; a ring's first point is not repeated. */
export function coast(shape: Shape): readonly Point[] {
  const points = kept.get(shape) ?? built(shape);
  kept.set(shape, points);
  return points;
}

/** The whole way of the walk: a ring from its starting point round to it again, the west coast as it is. */
function way(shape: Shape, start: number): readonly Point[] {
  const points = coast(shape);
  if (shape === "west") return points;
  const first = Math.trunc((start * points.length) / 100);
  return [...points.slice(first), ...points.slice(0, first + 1)];
}

/** Where the dividers' legs stand, from the way's first point to its last. */
function walk(points: readonly Point[], rulerKm: number): Point[] {
  let [x, y] = points[0];
  let before = points[0];
  const legs = [before];
  const least = rulerKm * (1 - SLACK);
  for (const end of points.slice(1)) {
    // The other leg comes down on this piece of coast as often as its far end is a stride away.
    while (Math.hypot(end[0] - x, end[1] - y) >= least) {
      const [ux, uy] = [end[0] - before[0], end[1] - before[1]];
      const [vx, vy] = [before[0] - x, before[1] - y];
      const a = ux * ux + uy * uy;
      const b = ux * vx + uy * vy;
      const c = vx * vx + vy * vy - rulerKm * rulerKm;
      const t = Math.min(1, (Math.sqrt(Math.max(0, b * b - a * c)) - b) / a);
      [x, y] = [before[0] + t * ux, before[1] + t * uy];
      before = [x, y];
      legs.push(before);
    }
    before = end;
  }
  const last = points[points.length - 1];
  if (Math.hypot(last[0] - x, last[1] - y) > NAUGHT_KM) legs.push(last);
  return legs;
}

/** Where the legs stand on the page's walk. */
export function legsOf(setup: Setup): Point[] {
  check(setup);
  return walk(way(setup.shape, setup.start), setup.ruler_km);
}

/** The full strides and the rest, km. */
function measured(points: readonly Point[], rulerKm: number): [number, number] {
  const legs = walk(points, rulerKm);
  const [a, b] = [legs[legs.length - 2], legs[legs.length - 1]];
  const rest = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return rest >= rulerKm * (1 - 2 * SLACK) ? [legs.length - 1, 0] : [legs.length - 2, rest];
}

/** Richardson's `D` and `F` through the lengths at `RULERS`: least squares in the logarithms. */
function law(lengthsKm: readonly number[]): [number, number] {
  const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
  const xs = RULERS.map((ruler) => Math.log(ruler));
  const ys = lengthsKm.map((length) => Math.log(length));
  const [mx, my] = [mean(xs), mean(ys)];
  const over = xs.reduce((sum, x, i) => sum + (x - mx) * (ys[i] - my), 0);
  const slope = over / xs.reduce((sum, x) => sum + (x - mx) ** 2, 0);
  return [1 - slope, Math.exp(my - slope * mx)];
}

export function figures(setup: Setup): CoastlineFigures {
  check(setup);
  const points = way(setup.shape, setup.start);
  const [steps, rest] = measured(points, setup.ruler_km);
  const lengths = RULERS.map((ruler) => {
    const [n, r] = measured(points, ruler);
    return n * ruler + r;
  });
  const [dimension, factor] = law(lengths);
  return {
    steps,
    rest_km: rest,
    length_km: steps * setup.ruler_km + rest,
    lengths_km: lengths,
    dimension,
    factor_km: factor,
    halving_pct: 100 * (2 ** (dimension - 1) - 1),
  };
}
