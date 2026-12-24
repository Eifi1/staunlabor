/**
 * The body with one rest, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gomboc.py` — the slice's rim and the solid's
 * skin, the centre of mass, every rest, the page's figures and the heavily damped
 * rolling — held to it by `simulate.test.ts`.
 *
 * Why here: the reader shapes the body and lays it down, and the drawing rolls at 60
 * frames a second. A change to the model is made in Python first.
 */

export const RADIUS_MM = 50.0;
export const OVAL_MOST = 0.1;
export const EGG_MOST = 0.04;
export const WEIGHT_MOST = 0.6;
export const TURN_LEAST = 0.5;
export const TURN_MOST = 1.5;
export const DEPTH_LEAST = 0.2;
export const DEPTH_MOST = 0.9;
export const FASTEST = 0.8;
export const EASY = 0.06;
export const STEP_S = 1 / 1200;
export const FLAT = 1e-9;
export const RIM_PLACES = 720;
export const LEVELS = 200;
export const PANELS = 64;

export type Vec = readonly [number, number, number];

/** The engine's `Shape`. */
export interface Shape {
  figure: "slice" | "body";
  oval: number;
  egg: number;
  weight: number;
  turn: number;
  depth: number;
}

/** The engine's `Rest`. */
export interface Rest {
  kind: "low" | "high" | "saddle";
  angle: number;
  z: number;
  height_mm: number;
}

/** The engine's `GombocFigures`. */
export interface GombocFigures {
  lows: number;
  highs: number;
  saddles: number;
  anywhere: boolean;
  lowest_mm: number;
  highest_mm: number;
  drop_mm: number;
  off_mm: number;
  push: number;
  push_most: number;
}

/** The engine's `Shape.__post_init__`: the same bounds, the same refusals. */
export function checkShape(s: Shape): void {
  if (s.figure !== "slice" && s.figure !== "body") throw new Error("the figure is a slice or a body");
  const bounds = [
    ["oval", s.oval, 0, OVAL_MOST],
    ["egg", s.egg, 0, EGG_MOST],
    ["weight", s.weight, 0, WEIGHT_MOST],
    ["turn", s.turn, TURN_LEAST, TURN_MOST],
    ["depth", s.depth, DEPTH_LEAST, DEPTH_MOST],
  ] as const;
  for (const [name, value, low, high] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`the ${name} is from ${low} to ${high}`);
  }
}

// ── the slice ────────────────────────────────────────────────────────────────

/** `R` at `angle` and its first two derivatives. */
function rim(s: Shape, angle: number): Vec {
  const cube = 1 + 3 * (s.oval * Math.cos(2 * angle) + s.egg * Math.cos(3 * angle));
  const first = -3 * (2 * s.oval * Math.sin(2 * angle) + 3 * s.egg * Math.sin(3 * angle));
  const second = -3 * (4 * s.oval * Math.cos(2 * angle) + 9 * s.egg * Math.cos(3 * angle));
  const r = cube ** (1 / 3);
  const r1 = first / (3 * r * r);
  return [r, r1, second / (3 * r * r) - (2 * r1 * r1) / r];
}

function rimRests(s: Shape, off: number): Rest[] {
  const slope = (angle: number) => {
    const [r, r1] = rim(s, angle);
    return r * r1 - off * (r1 * Math.cos(angle) - r * Math.sin(angle));
  };
  const turn = (2 * Math.PI) / RIM_PLACES;
  const found: Rest[] = [];
  for (let i = 0; i < RIM_PLACES; i++) {
    let a = (i - 0.5) * turn;
    let b = (i + 0.5) * turn;
    const left = slope(a);
    if (left < 0 === slope(b) < 0) continue;
    for (let k = 0; k < 40; k++) {
      const mid = (a + b) / 2;
      if (slope(mid) < 0 === left < 0) a = mid;
      else b = mid;
    }
    const angle = (a + b) / 2;
    const r = rim(s, angle)[0];
    const height = Math.sqrt(r * r - 2 * r * off * Math.cos(angle) + off * off);
    found.push({ kind: left < 0 ? "low" : "high", angle, z: 0, height_mm: RADIUS_MM * height });
  }
  return found;
}

// ── the solid ────────────────────────────────────────────────────────────────

const winding = (s: Shape) => 1.5 * Math.PI * s.turn;

function pushMost(s: Shape): number {
  const k = winding(s);
  return 1 / (5 + k * k);
}

const push = (s: Shape) => s.depth * pushMost(s);

function volume(eps: number): number {
  let total = 0;
  for (let i = 0; i <= PANELS; i++) {
    const z = -1 + (2 * i) / PANELS;
    const out = 4 * eps * Math.sqrt(Math.max(0, 1 - z * z));
    let ring = 0;
    for (let j = 0; j < PANELS; j++) ring += (1 + out * Math.cos((2 * Math.PI * j) / PANELS)) ** 0.75;
    total += (ring / PANELS) * (i === 0 || i === PANELS ? 1 : i % 2 ? 4 : 2);
  }
  return (((2 * Math.PI) / 3) * total * 2) / (3 * PANELS);
}

/** The centre of mass from the middle, in radii. */
export function centreOff(s: Shape): number {
  if (s.figure === "slice") return s.weight * rim(s, 0)[0];
  const whole = Math.PI * s.turn;
  const eps = push(s);
  return (((eps * 4 * Math.PI) / 3) * Math.sin(whole)) / whole / volume(eps);
}

/** The furthest (`side` 1) or nearest (−1) point of the level `z`: its angle and its distance squared. */
function levelRest(eps: number, k: number, off: number, z: number, side: number): readonly [number, number] {
  const p = k * (z - z ** 3 / 3);
  const sin = Math.sqrt(1 - z * z);
  let angle = Math.atan2(Math.sin(p), Math.cos(p) - off / eps) + (side > 0 ? 0 : Math.PI);
  let r = 1;
  for (let i = 0; i < 8; i++) {
    r = (1 + 4 * eps * sin * Math.cos(angle - p)) ** 0.25;
    const r1 = (-eps * sin * Math.sin(angle - p)) / r ** 3;
    const r2 = (-eps * sin * Math.cos(angle - p)) / r ** 3 - (3 * r1 * r1) / r;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const first = r * r1 - off * sin * (r1 * ca - r * sa);
    const second = r1 * r1 + r * r2 - off * sin * (r2 * ca - 2 * r1 * sa - r * ca);
    angle -= first / second;
  }
  r = (1 + 4 * eps * sin * Math.cos(angle - p)) ** 0.25;
  return [angle, r * r - 2 * r * off * sin * Math.cos(angle) + off * off];
}

/** Where `value` is greatest between `a` and `b` (golden section). */
function peakOf(value: (x: number) => number, from: number, to: number): number {
  const g = (Math.sqrt(5) - 1) / 2;
  let a = from;
  let b = to;
  for (let i = 0; i < 40; i++) {
    const c = b - g * (b - a);
    const d = a + g * (b - a);
    if (value(c) > value(d)) b = d;
    else a = c;
  }
  return (a + b) / 2;
}

function bodyRests(s: Shape, off: number): Rest[] {
  const eps = push(s);
  const k = winding(s);
  const found: Rest[] = [];
  for (const side of [1, -1]) {
    const value = (z: number) => side * levelRest(eps, k, off, Math.abs(z), side)[1];
    const rows = Array.from({ length: LEVELS }, (_, i) => value(i / LEVELS));
    for (let i = 0; i < LEVELS - 1; i++) {
      const [before, here, after] = [rows[Math.abs(i - 1)], rows[i], rows[i + 1]];
      if (here > before !== here > after) continue;
      const peak = here > after;
      const sign = peak ? 1 : -1;
      const z = i === 0 ? 0 : peakOf((v) => sign * value(v), (i - 1) / LEVELS, (i + 1) / LEVELS);
      const [angle, square] = levelRest(eps, k, off, z, side);
      const kind = !peak ? "saddle" : side > 0 ? "high" : "low";
      const height_mm = RADIUS_MM * Math.sqrt(square);
      found.push({ kind, angle, z, height_mm });
      if (i > 0) found.push({ kind, angle: -angle, z: -z, height_mm });
    }
  }
  return found;
}

// ── both ─────────────────────────────────────────────────────────────────────

/** Every way the shape can lie still; none told for a round disc, which can lie on any point. */
export function rests(s: Shape): Rest[] {
  const off = centreOff(s);
  if (s.figure === "slice") return s.oval === 0 && s.egg === 0 && off === 0 ? [] : rimRests(s, off);
  return bodyRests(s, off);
}

/** Everything the page shows of a shape. */
export function figures(s: Shape): GombocFigures {
  checkShape(s);
  const found = rests(s);
  const heights = found.length ? found.map((r) => r.height_mm) : [RADIUS_MM];
  const count = (kind: Rest["kind"]) => found.filter((r) => r.kind === kind).length;
  const body = s.figure === "body";
  return {
    lows: count("low"),
    highs: count("high"),
    saddles: count("saddle"),
    anywhere: found.length === 0,
    lowest_mm: Math.min(...heights),
    highest_mm: Math.max(...heights),
    drop_mm: Math.max(...heights) - Math.min(...heights),
    off_mm: RADIUS_MM * centreOff(s),
    push: body ? push(s) : 0,
    push_most: body ? pushMost(s) : 0,
  };
}

// ── the rolling ──────────────────────────────────────────────────────────────

export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: Vec): Vec => {
  const n = Math.sqrt(dot(a, a));
  return [a[0] / n, a[1] / n, a[2] / n];
};
export const along = (a: Vec, t: number, b: Vec): Vec => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]];

/** The skin in the direction `u` from the middle: its distance and its outward normal. */
export function skin(s: Shape, u: Vec): { r: number; n: Vec } {
  const [x, y, z] = u;
  if (s.figure === "slice") {
    const [r, r1] = rim(s, Math.atan2(y, x));
    return { r, n: unit([x + (r1 / r) * y, y - (r1 / r) * x, 0]) };
  }
  const eps = push(s);
  const k = winding(s);
  const p = k * (z - z ** 3 / 3);
  const ca = Math.cos(p);
  const sa = Math.sin(p);
  const f = 1 + 4 * eps * (x * ca + y * sa);
  const grad: Vec = [ca, sa, k * (1 - z * z) * (y * ca - x * sa)];
  const level = along(grad, -dot(grad, u), u);
  return { r: f ** 0.25, n: unit(along(u, -eps / f, level)) };
}

/** Two directions square to `n` and to each other. */
export function tangents(n: Vec): [Vec, Vec] {
  const e = unit(cross(n, Math.abs(n[2]) < 0.7 ? [0, 0, 1] : [1, 0, 0]));
  return [e, cross(n, e)];
}

function velocity(s: Shape, u: Vec, off: number, drop: number): Vec {
  const { r, n } = skin(s, u);
  const away: Vec = [r * u[0] - off, r * u[1], r * u[2]];
  const fall = along(away, -dot(away, n), n);
  const pace = FASTEST / Math.sqrt(dot(fall, fall) + (EASY * drop) ** 2);
  if (s.figure === "slice") {
    const [q, q1, q2] = rim(s, Math.atan2(u[1], u[0]));
    const bend = (q * q + 2 * q1 * q1 - q * q2) / (q * q + q1 * q1);
    const speed = (-pace * dot(fall, [-n[1], n[0], 0])) / bend;
    return [-speed * u[1], speed * u[0], 0];
  }
  const [e, f] = tangents(u);
  const [a, b] = tangents(n);
  const h = 1e-4;
  const turned = (d: Vec) => along(skin(s, unit(along(u, h, d))).n, -1, skin(s, unit(along(u, -h, d))).n);
  const ne = turned(e);
  const nf = turned(f);
  const m = [dot(ne, a) / (2 * h), dot(nf, a) / (2 * h), dot(ne, b) / (2 * h), dot(nf, b) / (2 * h)];
  const want = [-pace * dot(fall, a), -pace * dot(fall, b)];
  const det = m[0] * m[3] - m[1] * m[2];
  const ce = (want[0] * m[3] - m[1] * want[1]) / det;
  const cf = (m[0] * want[1] - m[2] * want[0]) / det;
  return [ce * e[0] + cf * f[0], ce * e[1] + cf * f[1], ce * e[2] + cf * f[2]];
}

/** The point of contact `dt` later (classical Runge-Kutta), a unit direction. */
export function step(s: Shape, u: Vec, off: number, drop: number, dt: number = STEP_S): Vec {
  if (drop < FLAT) return u;
  const k1 = velocity(s, u, off, drop);
  const k2 = velocity(s, unit(along(u, dt / 2, k1)), off, drop);
  const k3 = velocity(s, unit(along(u, dt / 2, k2)), off, drop);
  const k4 = velocity(s, unit(along(u, dt, k3)), off, drop);
  return unit([
    u[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    u[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    u[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
  ]);
}

/** The direction of a place on the skin: `φ` and `z`. */
export function place(angle: number, z: number): Vec {
  if (!(Number.isFinite(angle) && z >= -1 && z <= 1)) throw new Error("a place is an angle and a z from -1 to 1");
  const s = Math.sqrt(1 - z * z);
  return [s * Math.cos(angle), s * Math.sin(angle), z];
}

/** The centre of mass over the table while the shape touches it at `u`. */
export function heightMm(s: Shape, u: Vec, off: number): number {
  const { r, n } = skin(s, u);
  return RADIUS_MM * (r * dot(u, n) - off * n[0]);
}

/** From the centre of mass to the skin in the direction `u`. */
export function distanceMm(s: Shape, u: Vec, off: number): number {
  const { r } = skin(s, u);
  return RADIUS_MM * Math.hypot(r * u[0] - off, r * u[1], r * u[2]);
}
