/**
 * The heart in the coffee cup, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/caustic.py` — the rays through the
 * cup, the points where they touch the bright curve, and the light on a grid —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the light round the cup and changes the rays, and
 * the picture is made anew from up to some thousands of rays each time. There
 * is no route; a change to the optics is made in Python first.
 */

import { radians } from "./python";

export const MAX_REFLECTIONS = 2;
export const LAMP_NEAREST = 1.0;
export const LAMP_FARTHEST = 1000.0;
export const CURVE_POINTS = 2001;
export const MOST_RAYS = 5000;
export const MOST_CELLS = 600;

export type Vec = [number, number];
export type LightKind = "sun" | "lamp";

/** The engine's `Caustic`. */
export interface Caustic {
  light: LightKind;
  from_deg: number;
  distance: number;
  reflections: number;
}

export function check(setup: Caustic): Caustic {
  if (setup.light !== "sun" && setup.light !== "lamp") throw new Error("the light is the sun or a lamp");
  if (!(setup.from_deg >= -360 && setup.from_deg <= 360))
    throw new Error("the light's direction is an angle from −360° to 360°");
  if (!(setup.distance >= LAMP_NEAREST && setup.distance <= LAMP_FARTHEST))
    throw new Error("the lamp stands on the rim or outside it, up to a thousand radii away");
  if (!Number.isInteger(setup.reflections) || setup.reflections < 1 || setup.reflections > MAX_REFLECTIONS)
    throw new Error("a ray is followed through one reflection or two");
  return setup;
}

export function toward(setup: Caustic): Vec {
  const a = radians(setup.from_deg);
  return [Math.cos(a), Math.sin(a)];
}

const dot = (p: Vec, q: Vec) => p[0] * q[0] + p[1] * q[1];

export function widest(setup: Caustic): number {
  return Math.asin(1 / setup.distance);
}

/** The engine's `RayPath`. */
export interface RayPath {
  start: Vec;
  entry: Vec;
  walls: Vec[];
  touches: Vec[];
  incidence: number;
}

function focus(s: number, c: number): number {
  if (c === 0) return 0.0;
  if (!Number.isFinite(s)) return c / 2;
  return (s * c) / (2 * s - c);
}

export function trace(setup: Caustic, incidence: number): RayPath {
  if (!(incidence >= -Math.PI / 2 && incidence <= Math.PI / 2))
    throw new Error("a ray meets the wall at an angle from −90° to 90°");
  const u = toward(setup);
  const along: Vec = [-u[0], -u[1]];
  const side: Vec = [-along[1], along[0]];
  let entry: Vec;
  let hit: Vec;
  let start: Vec;
  let way: Vec;
  let source: number;
  if (setup.light === "sun") {
    const b = Math.sin(incidence);
    const half = Math.sqrt(Math.max(0.0, 1 - b * b));
    entry = [b * side[0] - half * along[0], b * side[1] - half * along[1]];
    hit = [b * side[0] + half * along[0], b * side[1] + half * along[1]];
    start = entry;
    way = along;
    source = Infinity;
  } else {
    const d = setup.distance;
    const a = Math.asin(Math.sin(incidence) / d);
    way = [along[0] * Math.cos(a) + side[0] * Math.sin(a), along[1] * Math.cos(a) + side[1] * Math.sin(a)];
    start = [d * u[0], d * u[1]];
    const root = Math.sqrt(Math.max(0.0, 1 - (d * Math.sin(a)) ** 2));
    const near = d * Math.cos(a) - root;
    const far = d * Math.cos(a) + root;
    entry = [start[0] + near * way[0], start[1] + near * way[1]];
    hit = [start[0] + far * way[0], start[1] + far * way[1]];
    source = far;
  }
  const c = Math.cos(incidence);
  const walls: Vec[] = [hit];
  const touches: Vec[] = [];
  for (let k = 0; k < setup.reflections; k++) {
    const p = walls[walls.length - 1];
    const alongN = dot(way, p);
    way = [way[0] - 2 * alongN * p[0], way[1] - 2 * alongN * p[1]];
    const chord = -2 * dot(p, way);
    const reach = focus(source, c);
    touches.push([p[0] + reach * way[0], p[1] + reach * way[1]]);
    walls.push([p[0] + chord * way[0], p[1] + chord * way[1]]);
    source = chord - reach;
  }
  return { start, entry, walls, touches, incidence };
}

export function fan(setup: Caustic, count: number): number[] {
  if (!(count >= 1 && count <= MOST_RAYS)) throw new Error(`a fan has one to ${MOST_RAYS} rays`);
  const out: number[] = [];
  for (let k = 0; k < count; k++) {
    const share = -1 + (2 * k + 1) / count;
    out.push(setup.light === "sun" ? Math.asin(share) : Math.asin(setup.distance * Math.sin(share * widest(setup))));
  }
  return out;
}

export function curve(setup: Caustic, reflection: number, points: number = CURVE_POINTS): Vec[] {
  if (!(reflection >= 1 && reflection <= setup.reflections)) throw new Error("a curve for each reflection followed");
  if (points < 2) throw new Error("a curve has two points or more");
  return Array.from(
    { length: points },
    (_, i) => trace(setup, -Math.PI / 2 + (Math.PI * i) / (points - 1)).touches[reflection - 1],
  );
}

export function length(points: readonly Vec[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++)
    sum += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return sum;
}

export function crossing(setup: Caustic, incidence: number): number {
  if (!(incidence > -Math.PI / 2 && incidence < Math.PI / 2))
    throw new Error("a ray grazing the wall is thrown back along it and crosses no line");
  const path = trace({ ...setup, reflections: 1 }, incidence);
  const u = toward(setup);
  const side: Vec = [u[1], -u[0]];
  const p = path.walls[0];
  const q = path.walls[1];
  const way: Vec = [q[0] - p[0], q[1] - p[1]];
  const across = dot(way, side);
  if (Math.abs(across) < 1e-12 * Math.hypot(way[0], way[1])) return -dot(path.touches[0], u);
  const t = -dot(p, side) / across;
  return -dot([p[0] + t * way[0], p[1] + t * way[1]], u);
}

function cuts(start: number, step: number, size: number): number[] {
  if (step === 0) return [];
  const lo = Math.min(start, start + step);
  const hi = Math.max(start, start + step);
  const first = Math.ceil((lo + 1) / size);
  const last = Math.floor((hi + 1) / size);
  const ts: number[] = [];
  for (let k = first; k <= last; k++) ts.push((k * size - 1 - start) / step);
  return step > 0 ? ts : ts.reverse();
}

function deposit(grid: Float64Array | number[], cells: number, size: number, p: Vec, q: Vec, power: number) {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const full = Math.hypot(dx, dy);
  if (full === 0) return;
  const xs = cuts(p[0], dx, size);
  const ys = cuts(p[1], dy, size);
  let i = 0;
  let j = 0;
  let last = 0.0;
  for (;;) {
    let t: number;
    if (i < xs.length && (j >= ys.length || xs[i] <= ys[j])) t = xs[i++];
    else if (j < ys.length) t = ys[j++];
    else t = 1.0;
    // A cut a rounding outside the stretch, or on one already made, cuts nothing.
    t = Math.min(t, 1.0);
    if (t > last) {
      const mid = (last + t) / 2;
      const col = Math.floor((p[0] + mid * dx + 1) / size);
      const row = Math.floor((1 - (p[1] + mid * dy)) / size);
      if (col >= 0 && col < cells && row >= 0 && row < cells) grid[row * cells + col] += power * full * (t - last);
      last = t;
    }
    if (t >= 1.0) return;
  }
}

/** The engine's `light`, into a typed array: a picture's grid is some
 *  hundred thousand cells, filled anew as the reader drags the light. */
export function light(setup: Caustic, rays: number, cells: number): Float64Array {
  if (!(cells >= 1 && cells <= MOST_CELLS)) throw new Error(`a picture has one to ${MOST_CELLS} cells a side`);
  const size = 2 / cells;
  const grid = new Float64Array(cells * cells);
  const power = 1 / rays / (size * size);
  for (const incidence of fan(setup, rays)) {
    const path = trace(setup, incidence);
    const stops = [path.entry, ...path.walls];
    for (let k = 1; k < stops.length; k++) deposit(grid, cells, size, stops[k - 1], stops[k], power);
  }
  return grid;
}

/** The engine's `CausticFigures`. */
export interface CausticFigures {
  meet: number[];
  length: number[];
}

export function meets(setup: Caustic): number[] {
  const u = toward(setup);
  return trace(setup, 0.0).touches.map((p) => -dot(p, u));
}

export function figures(setup: Caustic): CausticFigures {
  return {
    meet: meets(setup),
    length: Array.from({ length: setup.reflections }, (_, k) => length(curve(setup, k + 1))),
  };
}
