/**
 * The corner reflector, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/corner_reflector.py` — the lamp's
 * direction and the light's inside a prism, the mirrors' normals with their
 * angle error, the opening carried along the light and the part of it that
 * returns light, the share returned, total reflection's limit, the six beams
 * and where they land, the error that reaches the eye, a ray's path for the
 * drawing and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the lamp and the corner with sliders, and the
 * rays, the opening and the beams follow at once. Closed forms and a halving,
 * no time loop. Not ported: the page's start, which comes with the defaults.
 * A change to the model is made in Python first.
 */

export type Vec = readonly [number, number, number];
export type Point = readonly [number, number];
export type KindName = "mirrors" | "prism" | "moon";

export const PMMA_N = 1.4905;
export const SILICA_N = 1.455;
export const LIGHT_M_S = 299_792_458.0;
export const MOON_M = 385_000.6e3;
export const J1_ZERO = 3.831705970207512;
export const OBSERVATION_DEG = 0.2;
export const OBSERVATION_FT = 800.0;
export const FOOT_M = 0.3048;
export const CIRCLE_POINTS = 96;
export const MOST_TILT_DEG = 89.0;
export const MOST_ERROR_ARCMIN = 60.0;
export const DISTANCE_M = [1.0, 1000.0] as const;
export const MOST_EYE_M = 5.0;
export const AXIS: Vec = [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)];
export const ACROSS_U: Vec = [2 / Math.sqrt(6), -1 / Math.sqrt(6), -1 / Math.sqrt(6)];
export const ACROSS_V: Vec = [0.0, 1 / Math.sqrt(2), -1 / Math.sqrt(2)];
export const ORDERS: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
export const ON_EDGE = 1e-12;
export const FRONT_H = 1 / Math.sqrt(3);
export const CIRCLE_R = 1 / Math.sqrt(6);
export const RAY_START = 2.0;
export const EYE_M = OBSERVATION_FT * FOOT_M * Math.tan((OBSERVATION_DEG * Math.PI) / 180);

/** The engine's `Kind`: the opening's shape, the index, across the opening, the light. */
interface Kind {
  shape: "square" | "triangle" | "circle";
  index: number;
  across_m: number;
  wavelength_m: number;
}

export const KINDS: Record<KindName, Kind> = {
  mirrors: { shape: "square", index: 1.0, across_m: 0.3, wavelength_m: 550e-9 },
  prism: { shape: "triangle", index: PMMA_N, across_m: 0.003, wavelength_m: 550e-9 },
  moon: { shape: "circle", index: SILICA_N, across_m: 0.038, wavelength_m: 532e-9 },
};

/** The engine's `Corner`: which corner, the lamp's tilt and turn, the angle error, the distance, the eye. */
export interface Corner {
  kind: KindName;
  tilt_deg: number;
  turn_deg: number;
  error_arcmin: number;
  distance_m: number;
  eye_m: number;
}

/** The engine's `Beam`. */
export interface Beam {
  order: readonly [number, number, number];
  share: number;
  deviation_rad: number;
  side_m: number;
  up_m: number;
}

/** The engine's `RayPath`. */
export interface RayPath {
  points: Vec[];
  hits: number;
  back: boolean;
}

/** The engine's `CatseyeFigures`. */
export interface CatseyeFigures {
  efficiency: number;
  peak: number;
  inside_deg: number;
  tir: boolean;
  tir_limit_deg: number | null;
  deviation_deg: number;
  ring_m: number;
  observation_deg: number;
  needed_arcmin: number | null;
  distance_m: number;
  airy_m: number;
  round_trip_s: number;
}

const finite = Number.isFinite;
const RAD = Math.PI / 180;

/** The engine's `Corner.__post_init__`: the same bounds, the same refusals. */
export function checkCorner(c: Corner): void {
  if (!(c.kind in KINDS)) throw new Error("the corner is the exhibit's mirrors, a bicycle's prism or the Moon's");
  if (!(finite(c.tilt_deg) && c.tilt_deg >= 0 && c.tilt_deg <= MOST_TILT_DEG)) {
    throw new Error(`the lamp is 0° to ${MOST_TILT_DEG}° off the axis`);
  }
  if (!finite(c.turn_deg)) throw new Error("the lamp's turn is a finite angle");
  if (!(finite(c.error_arcmin) && c.error_arcmin >= 0 && c.error_arcmin <= MOST_ERROR_ARCMIN)) {
    throw new Error(`the angle error is 0′ to ${MOST_ERROR_ARCMIN}′`);
  }
  const [low, high] = DISTANCE_M;
  if (!(finite(c.distance_m) && c.distance_m >= low && c.distance_m <= high)) {
    throw new Error(`the lamp is ${low} m to ${high} m away`);
  }
  if (!(finite(c.eye_m) && c.eye_m >= 0 && c.eye_m <= MOST_EYE_M)) {
    throw new Error(`the eye is 0 m to ${MOST_EYE_M} m above the lamp`);
  }
}

// ── vectors ─────────────────────────────────────────────────────────────────

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const scale = (a: Vec, k: number): Vec => [k * a[0], k * a[1], k * a[2]];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec) => scale(a, 1 / Math.sqrt(dot(a, a)));

function angleRad(a: Vec, b: Vec): number {
  const c = cross(a, b);
  return Math.atan2(Math.sqrt(dot(c, c)), dot(a, b));
}

export function reflect(d: Vec, n: Vec): Vec {
  return add(d, n, -2 * dot(d, n));
}

export function refract(d: Vec, n: Vec, nFrom: number, nTo: number): Vec | null {
  const r = nFrom / nTo;
  const c = -dot(d, n);
  const k = 1 - r * r * (1 - c * c);
  if (k < 0) return null;
  return add(scale(d, r), n, r * c - Math.sqrt(k));
}

export function lampDir(tiltDeg: number, turnDeg: number): Vec {
  const t = tiltDeg * RAD;
  const p = turnDeg * RAD;
  const across = add(scale(ACROSS_U, Math.cos(p)), ACROSS_V, Math.sin(p));
  return add(scale(AXIS, Math.cos(t)), across, Math.sin(t));
}

export function insideDir(c: Corner): Vec | null {
  const d = scale(lampDir(c.tilt_deg, c.turn_deg), -1);
  const n = KINDS[c.kind].index;
  return n === 1 ? d : refract(d, AXIS, 1.0, n);
}

export function mirrorNormals(errorArcmin: number): [Vec, Vec, Vec] {
  const g = Math.sin((errorArcmin / 60) * RAD);
  const a = Math.sqrt(1 - g);
  const b = (-a + Math.sqrt(a * a + 3 * g)) / 3;
  const e: Vec[] = [
    [1.0, 0.0, 0.0],
    [0.0, 1.0, 0.0],
    [0.0, 0.0, 1.0],
  ];
  const [n0, n1, n2] = e.map((ei) => add(scale(ei, a), [b, b, b]));
  return [n0, n1, n2];
}

// ── the opening in the plane across the axis ────────────────────────────────

function plane(p: Vec, d: Vec): Point {
  const q = add(p, d, -dot(p, AXIS) / dot(d, AXIS));
  return [dot(q, ACROSS_U), dot(q, ACROSS_V)];
}

function cube(shape: Kind["shape"]): Vec[] {
  if (shape === "square") {
    const out: Vec[] = [];
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) out.push([x, y, z]);
    return out;
  }
  return [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
}

/** The engine's `_hull`: Andrew's monotone chain over the points sorted and made unique, as Python's `sorted(set(…))`. */
function hull(points: Point[]): Point[] {
  const seen = new Map<string, Point>();
  for (const p of points) seen.set(`${p[0]},${p[1]}`, p);
  const pts = [...seen.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Point[] = [];
  const upper: Point[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && turn(lower[lower.length - 2], lower[lower.length - 1], p) <= 1e-15) lower.pop();
    lower.push(p);
  }
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && turn(upper[upper.length - 2], upper[upper.length - 1], p) <= 1e-15) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export function outline(kind: KindName, d: Vec): Point[] {
  const shape = KINDS[kind].shape;
  if (shape !== "circle") return hull(cube(shape).map((v) => plane(v, d)));
  const [cx, cy] = plane(scale(AXIS, FRONT_H), d);
  const step = (2 * Math.PI) / CIRCLE_POINTS;
  return Array.from({ length: CIRCLE_POINTS }, (_, k): Point => [
    cx + CIRCLE_R * Math.cos(k * step),
    cy + CIRCLE_R * Math.sin(k * step),
  ]);
}

function clipHalf(poly: Point[], a: number, b: number, c: number): Point[] {
  const out: Point[] = [];
  poly.forEach((p, k) => {
    const q = poly[(k + 1) % poly.length];
    const fp = a * p[0] + b * p[1] + c;
    const fq = a * q[0] + b * q[1] + c;
    if (fp >= -ON_EDGE) out.push(p);
    if (fp >= -ON_EDGE !== fq >= -ON_EDGE) {
      const s = fp / (fp - fq);
      out.push([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]);
    }
  });
  return out;
}

function clip(poly: Point[], by: Point[]): Point[] {
  let out = poly;
  for (let k = 0; k < by.length && out.length > 0; k++) {
    const p = by[k];
    const q = by[(k + 1) % by.length];
    out = clipHalf(out, p[1] - q[1], q[0] - p[0], p[0] * q[1] - p[1] * q[0]);
  }
  return out;
}

export function area(poly: Point[]): number {
  const n = poly.length;
  let sum = 0;
  for (let k = 0; k < n; k++) sum += poly[k][0] * poly[(k + 1) % n][1] - poly[(k + 1) % n][0] * poly[k][1];
  return Math.abs(sum) / 2;
}

export function lightsAll(d: Vec | null): d is Vec {
  return d !== null && d.every((x) => x < 0);
}

export function returned(kind: KindName, d: Vec | null): Point[] {
  if (!lightsAll(d)) return [];
  const shape = outline(kind, d);
  return clip(
    shape,
    shape.map(([x, y]): Point => [-x, -y]),
  );
}

export function headOnArea(kind: KindName): number {
  const shape = KINDS[kind].shape;
  if (shape === "square") return Math.sqrt(3);
  return shape === "triangle" ? Math.sqrt(3) / 2 : Math.PI * CIRCLE_R ** 2;
}

export function efficiencyOf(kind: KindName, tiltDeg: number, turnDeg: number): number {
  const corner: Corner = { kind, tilt_deg: tiltDeg, turn_deg: turnDeg, error_arcmin: 0, distance_m: 50, eye_m: 0.85 };
  checkCorner(corner);
  const d = insideDir(corner);
  if (!lightsAll(d)) return 0.0;
  const cosT = Math.cos(tiltDeg * RAD);
  if (KINDS[kind].shape === "circle") {
    const u = Math.sqrt(2) * Math.tan(angleRad(scale(d, -1), AXIS));
    return u >= 1 ? 0.0 : (2 / Math.PI) * (Math.acos(u) - u * Math.sqrt(1 - u * u)) * cosT;
  }
  return (area(returned(kind, d)) * cosT) / headOnArea(kind);
}

export function tirLimitDeg(kind: KindName, turnDeg: number): number | null {
  const n = KINDS[kind].index;
  if (n === 1) return null;
  const p = turnDeg * RAD;
  const w = Math.max(...[0, 1, 2].map((i) => Math.cos(p) * ACROSS_U[i] + Math.sin(p) * ACROSS_V[i]));
  const reach = Math.sqrt(1 / 3 + w * w);
  const phi = Math.atan(w * Math.sqrt(3));
  const limit = Math.sqrt(1 - 1 / (n * n));
  if (limit >= reach) return null;
  const s = n * Math.sin(phi - Math.acos(limit / reach));
  return s < 1 ? Math.asin(s) / RAD : null;
}

export function tirHolds(c: Corner): boolean {
  const n = KINDS[c.kind].index;
  const d = insideDir(c);
  return n === 1 || (d !== null && Math.max(...d.map(Math.abs)) < Math.sqrt(1 - 1 / (n * n)));
}

// ── the six beams ───────────────────────────────────────────────────────────

function screen(s: Vec): [Vec, Vec] {
  const up = unit(add(ACROSS_V, s, -dot(ACROSS_V, s)));
  return [cross(up, s), up];
}

function orderShare(poly: Point[], d: Vec, order: readonly [number, number, number]): number {
  let out = poly;
  for (const [first, then] of [
    [order[0], order[1]],
    [order[1], order[2]],
  ]) {
    const a = ACROSS_U[then] / -d[then] - ACROSS_U[first] / -d[first];
    const b = ACROSS_V[then] / -d[then] - ACROSS_V[first] / -d[first];
    out = clipHalf(out, a, b, 0.0);
    if (out.length === 0) return 0.0;
  }
  return area(out);
}

export function distanceOf(c: Corner): number {
  return c.kind === "moon" ? MOON_M : c.distance_m;
}

function exits(c: Corner): [readonly [number, number, number], Vec][] {
  const d = insideDir(c);
  if (!lightsAll(d)) return [];
  const normals = mirrorNormals(c.error_arcmin);
  const n = KINDS[c.kind].index;
  const out: [readonly [number, number, number], Vec][] = [];
  for (const order of ORDERS) {
    let x: Vec | null = d;
    for (const i of order) x = reflect(x, normals[i]);
    if (n !== 1) x = refract(x, scale(AXIS, -1), n, 1.0);
    if (x === null) return [];
    out.push([order, x]);
  }
  return out;
}

export function beams(c: Corner): Beam[] {
  checkCorner(c);
  const found = exits(c);
  if (found.length === 0) return [];
  const d = insideDir(c) as Vec;
  const s = lampDir(c.tilt_deg, c.turn_deg);
  const back = returned(c.kind, d);
  const whole = area(back);
  const [side, up] = screen(s);
  return found.map(([order, x]) => {
    const share = whole > 0 ? orderShare(back, d, order) / whole : 0.0;
    const along = distanceOf(c) / dot(x, s);
    return { order, share, deviation_rad: angleRad(x, s), side_m: dot(x, side) * along, up_m: dot(x, up) * along };
  });
}

export function meanDeviationRad(c: Corner): number {
  const found = exits(c);
  const s = lampDir(c.tilt_deg, c.turn_deg);
  return found.length > 0 ? found.reduce((sum, [, x]) => sum + angleRad(x, s), 0) / found.length : 0.0;
}

function neededErrorArcmin(c: Corner): number | null {
  const target = c.kind !== "moon" ? Math.atan2(c.eye_m, distanceOf(c)) : 0.0;
  const gap = (e: number) => meanDeviationRad({ ...c, error_arcmin: e }) - target;
  if (exits(c).length === 0 || gap(MOST_ERROR_ARCMIN) < 0) return null;
  let low = 0.0;
  let high = MOST_ERROR_ARCMIN;
  for (let k = 0; k < 60; k++) {
    const mid = (low + high) / 2;
    if (gap(mid) < 0) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

// ── a ray's path, for the drawing ───────────────────────────────────────────

function inFace(kind: KindName, y: Vec, i: number): boolean {
  const others = [0, 1, 2].filter((k) => k !== i).map((k) => y[k]);
  const shape = KINDS[kind].shape;
  if (shape === "square") return others.every((v) => v >= -1e-12 && v <= 1 + 1e-12);
  const inside = others.every((v) => v >= -1e-12) && others[0] + others[1] <= 1 + 1e-12;
  if (shape === "triangle") return inside;
  const off = add(y, AXIS, -dot(y, AXIS));
  return inside && dot(off, off) <= CIRCLE_R ** 2 + 1e-12;
}

function nextHit(kind: KindName, x: Vec, d: Vec, solid: boolean): [number, number | null] {
  let best: [number, number | null] = [Infinity, null];
  for (let i = 0; i < 3; i++) {
    if (d[i] < 0) {
      const t = -x[i] / d[i];
      if (t > 1e-12 && t < best[0] && inFace(kind, add(x, d, t), i)) best = [t, i];
    }
  }
  if (solid && dot(d, AXIS) > 0) {
    const tFront = (FRONT_H - dot(x, AXIS)) / dot(d, AXIS);
    if (tFront < best[0]) best = [tFront, null];
  }
  return best;
}

const flip = (v: Vec, i: number): Vec => [i === 0 ? -v[0] : v[0], i === 1 ? -v[1] : v[1], i === 2 ? -v[2] : v[2]];

function leave(here: Vec, way: Vec, n: number): Vec[] {
  const rise = dot(way, AXIS);
  if (rise <= 0) return [add(here, way, 1.0)];
  if (n === 1) return [add(here, way, (RAY_START - dot(here, AXIS)) / rise)];
  const front = add(here, way, (FRONT_H - dot(here, AXIS)) / rise);
  const out = refract(way, scale(AXIS, -1), n, 1.0);
  if (out === null) return [front];
  return [front, add(front, out, (RAY_START - FRONT_H) / dot(out, AXIS))];
}

export function rayPath(c: Corner, x: number, y: number): RayPath {
  const d = insideDir(c);
  if (d === null) return { points: [], hits: 0, back: false };
  const n = KINDS[c.kind].index;
  const solid = n !== 1;
  const top = solid ? FRONT_H : RAY_START;
  const entry = add(add(scale(ACROSS_U, x), ACROSS_V, y), d, top / dot(d, AXIS));
  const points: Vec[] = [];
  if (solid) {
    const outside = scale(lampDir(c.tilt_deg, c.turn_deg), -1);
    points.push(add(entry, outside, (RAY_START - top) / dot(outside, AXIS)));
  }
  points.push(entry);
  let here = entry;
  let way = d;
  let hits = 0;
  while (hits < 3) {
    const [t, mirror] = nextHit(c.kind, here, way, solid);
    if (mirror === null) break;
    here = add(here, way, t);
    // On an edge two mirrors meet the ray at once, and both turn it.
    for (let k = 0; k < 3; k++) {
      if (k === mirror || (Math.abs(here[k]) <= 1e-12 && way[k] < 0)) {
        way = flip(way, k);
        hits += 1;
      }
    }
    points.push(here);
  }
  points.push(...leave(here, way, n));
  return { points, hits, back: hits === 3 };
}

// ── the page's figures ──────────────────────────────────────────────────────

export function airyRad(kind: KindName): number {
  const k = KINDS[kind];
  return Math.asin(((J1_ZERO / Math.PI) * k.wavelength_m) / k.across_m);
}

export function roundTripS(distanceM: number): number {
  return (2 * distanceM) / LIGHT_M_S;
}

export function figures(c: Corner): CatseyeFigures {
  checkCorner(c);
  const d = insideDir(c);
  const eff = efficiencyOf(c.kind, c.tilt_deg, c.turn_deg);
  const gamma = meanDeviationRad(c);
  const far = distanceOf(c);
  return {
    efficiency: eff,
    peak: eff * eff,
    inside_deg: d === null ? c.tilt_deg : angleRad(scale(d, -1), AXIS) / RAD,
    tir: tirHolds(c),
    tir_limit_deg: tirLimitDeg(c.kind, c.turn_deg),
    deviation_deg: gamma / RAD,
    ring_m: far * Math.tan(gamma),
    observation_deg: c.kind === "moon" ? 0.0 : Math.atan2(c.eye_m, far) / RAD,
    needed_arcmin: neededErrorArcmin(c),
    distance_m: far,
    airy_m: 2 * far * Math.tan(airyRad(c.kind)),
    round_trip_s: roundTripS(far),
  };
}
