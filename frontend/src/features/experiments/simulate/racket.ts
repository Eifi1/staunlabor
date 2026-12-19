/**
 * The racket that turns over, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/racket_flip.py` — the body's three
 * moments, the throw, Euler's equations with the body's turning as a
 * quaternion and the wobble's axis's azimuth stepped by Runge–Kutta every
 * millisecond, the flips counted as they happen, the elliptic period, the turns
 * between flips, the face's turn after one turn of the handle, the ideal flip,
 * the angular momentum's path and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the body turns frame by frame as the reader watches, stepped as the
 * engine steps it. Not ported: the page's start, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */

import { rk4 } from "./numerics";
import { copysign, degrees, radians } from "./python";

export type Shape = "racket" | "phone" | "book" | "box";
export type Axis = 1 | 2 | 3;
export type Vector = [number, number, number];
export type Quaternion = [number, number, number, number];

export const SHAPES: Shape[] = ["racket", "phone", "book", "box"];
export const RACKET_KG_M2: Vector = [0.121e-2, 1.638e-2, 1.748e-2];
export const PHONE_KG = 0.202;
export const PHONE_M: Vector = [0.1584, 0.0781, 0.0075];
export const BOOK_M: Vector = [0.24, 0.17, 0.03];
export const BOX_KG = 1.0;
export const STEP_S = 0.001;
export const MOST_STEPS = 20_000;
export const MOST_S = 600.0;
export const LEAST_SIDE_M = 0.01;
export const MOST_SIDE_M = 0.5;
export const LEAST_SPIN_HZ = 0.1;
export const MOST_SPIN_HZ = 10.0;
export const LEAST_WOBBLE_DEG = 1e-4;
export const MOST_WOBBLE_DEG = 30.0;
export const HALVINGS = 200;

/** The engine's `Throw`: the body, a box's sides (longest first), the axis, turns a second, the wobble. */
export interface Throw {
  shape: Shape;
  length_m: number;
  width_m: number;
  thickness_m: number;
  axis: Axis;
  spin_hz: number;
  wobble_deg: number;
}

/** The engine's `State`: the steps taken, ω in the body's axes, the turning, φ, the flips. */
export interface State {
  steps: number;
  w: Vector;
  q: Quaternion;
  turned_rad: number;
  flips: number;
  last_flip_s: number | null;
}

/** The engine's `RacketFigures`. */
export interface RacketFigures {
  moments_kg_m2: Vector;
  a: number;
  b: number;
  spin_rad_s: number;
  energy_j: number;
  momentum: number;
  tilt_deg: number;
  growth_per_s: number | null;
  swing_s: number | null;
  period_s: number | null;
  flips: boolean;
  first_flip_s: number | null;
  between_s: number | null;
  turns_between: number | null;
  catch_deg: number | null;
  ideal_deg: number;
}

const finite = Number.isFinite;

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
export function checkThrow(t: Throw): void {
  if (!SHAPES.includes(t.shape)) throw new Error("the body is a racket, a phone, a book or a box");
  if (![t.length_m, t.width_m, t.thickness_m].every(finite)) throw new Error("a box's sides are lengths");
  if (!(LEAST_SIDE_M <= t.thickness_m && t.thickness_m < t.width_m && t.width_m < t.length_m))
    throw new Error("a box is 1 to 50 cm, longer than wide, wider than thick");
  if (!(t.length_m <= MOST_SIDE_M)) throw new Error("a box is 1 to 50 cm, longer than wide, wider than thick");
  if (![1, 2, 3].includes(t.axis)) throw new Error("a body spins about axis 1, 2 or 3");
  if (!(finite(t.spin_hz) && LEAST_SPIN_HZ <= t.spin_hz && t.spin_hz <= MOST_SPIN_HZ))
    throw new Error("a throw spins 0.1 to 10 turns a second");
  if (!(finite(t.wobble_deg) && LEAST_WOBBLE_DEG <= t.wobble_deg && t.wobble_deg <= MOST_WOBBLE_DEG))
    throw new Error("a throw wobbles 0.0001° to 30°");
}

/** `m·(w² + d²)/12`, `m·(l² + d²)/12`, `m·(l² + w²)/12`. */
export function cuboid(massKg: number, sides: readonly number[]): Vector {
  const [length, width, depth] = sides;
  return [
    (massKg * (width * width + depth * depth)) / 12,
    (massKg * (length * length + depth * depth)) / 12,
    (massKg * (length * length + width * width)) / 12,
  ];
}

/** `(I₁, I₂, I₃)`, kg·m². */
export function moments(t: Throw): Vector {
  checkThrow(t);
  if (t.shape === "racket") return [...RACKET_KG_M2];
  if (t.shape === "phone") return cuboid(PHONE_KG, PHONE_M);
  if (t.shape === "book") return cuboid(BOX_KG, BOOK_M);
  return cuboid(BOX_KG, [t.length_m, t.width_m, t.thickness_m]);
}

/** Van Damme et al.'s `a = I₂/I₁ − 1` and `b = 1 − I₂/I₃`. */
export const shapeAb = (m: readonly number[]): [number, number] => [m[1] / m[0] - 1, 1 - m[1] / m[2]];

/** The wobble's axis: the length, or for a spin about the length the width. */
export const wobbleAxis = (axis: Axis): Axis => (axis === 1 ? 2 : 1);

/** The throw: `ω_j = 2πf·cos δ`, `ω_w = 2πf·sin δ`, unturned. */
export function start(t: Throw): State {
  checkThrow(t);
  const spin = 2 * Math.PI * t.spin_hz;
  const off = radians(t.wobble_deg);
  const w: Vector = [0, 0, 0];
  w[t.axis - 1] = spin * Math.cos(off);
  w[wobbleAxis(t.axis) - 1] = spin * Math.sin(off);
  return { steps: 0, w, q: [1, 0, 0, 0], turned_rad: 0, flips: 0, last_flip_s: null };
}

export const timeS = (s: State) => s.steps * STEP_S;

/** `(2E, L²)`. */
export function invariants(m: readonly number[], w: readonly number[]): [number, number] {
  const [l1, l2, l3] = [m[0] * w[0], m[1] * w[1], m[2] * w[2]];
  return [l1 * w[0] + l2 * w[1] + l3 * w[2], l1 * l1 + l2 * l2 + l3 * l3];
}

/** `q·(0, v)·q*`: a vector in the body's axes, in space's. */
export function rotate(q: readonly number[], v: readonly number[]): Vector {
  const [s, x, y, z] = q;
  const [tx, ty, tz] = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
  return [v[0] + s * tx + (y * tz - z * ty), v[1] + s * ty + (z * tx - x * tz), v[2] + s * tz + (x * ty - y * tx)];
}

function rates(m: readonly number[], iw: number, y: readonly number[]): number[] {
  const [i1, i2, i3] = m;
  const [w1, w2, w3, q0, q1, q2, q3] = y;
  const [twoE, lSq] = invariants(m, [w1, w2, w3]);
  const lw = m[iw] * y[iw];
  return [
    ((i2 - i3) / i1) * w2 * w3,
    ((i3 - i1) / i2) * w3 * w1,
    ((i1 - i2) / i3) * w1 * w2,
    -0.5 * (q1 * w1 + q2 * w2 + q3 * w3),
    0.5 * (q0 * w1 + q2 * w3 - q3 * w2),
    0.5 * (q0 * w2 + q3 * w1 - q1 * w3),
    0.5 * (q0 * w3 + q1 * w2 - q2 * w1),
    (Math.sqrt(lSq) * (twoE - lw * y[iw])) / (lSq - lw * lw),
  ];
}

/** One Runge–Kutta step, the quaternion brought back to unit length. */
function step(m: readonly number[], iw: number, y: readonly number[], h: number): number[] {
  const n = rk4((_t, v) => rates(m, iw, v), 0.0, y, h);
  const size = Math.sqrt(n[3] * n[3] + n[4] * n[4] + n[5] * n[5] + n[6] * n[6]);
  return [n[0], n[1], n[2], n[3] / size, n[4] / size, n[5] / size, n[6] / size, n[7]];
}

/** The engine's `advance_to`: stepped on to the last whole step at or before `tS`, every flip counted. */
export function advanceTo(t: Throw, s: State, tS: number): State {
  if (!finite(tS)) throw new Error("a body is stepped to a moment");
  const target = Math.floor(tS / STEP_S + 1e-9);
  if (target < s.steps || (target - s.steps) * STEP_S > MOST_S)
    throw new Error(`a body is stepped forwards, at most ${MOST_S} s at once`);
  const m = moments(t);
  const [j, iw] = [t.axis - 1, wobbleAxis(t.axis) - 1];
  let y: number[] = [...s.w, ...s.q, s.turned_rad];
  let [flips, last] = [s.flips, s.last_flip_s];
  for (let k = s.steps; k < target; k++) {
    const nxt = step(m, iw, y, STEP_S);
    if (y[j] * nxt[j] < 0) {
      flips += 1;
      last = (k + y[j] / (y[j] - nxt[j])) * STEP_S;
    }
    y = nxt;
  }
  return {
    steps: target,
    w: [y[0], y[1], y[2]],
    q: [y[3], y[4], y[5], y[6]],
    turned_rad: y[7],
    flips,
    last_flip_s: last,
  };
}

/** `(E − E₀)/E₀`. */
export function energyDrift(t: Throw, s: State): number {
  const m = moments(t);
  const before = invariants(m, start(t).w)[0];
  return (invariants(m, s.w)[0] - before) / before;
}

/** The square of a small wobble's angular frequency about the steady spin, negative where it grows. */
export function linearRate(t: Throw): number {
  const m = moments(t);
  const j = t.axis - 1;
  const [k, n] = [0, 1, 2].filter((i) => i !== j);
  const spin = 2 * Math.PI * t.spin_hz;
  return (((m[j] - m[k]) * (m[j] - m[n])) / (m[k] * m[n])) * spin * spin;
}

function agm(a: number, b: number): number {
  for (let i = 0; i < 100; i++) {
    if (a - b <= 1e-15 * a) break;
    [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  }
  return a;
}

/** `(a, k')`: the elliptic solution's rate and `√(1 − k²)`; none on the separatrix. */
export function elliptic(m: readonly number[], w: readonly number[]): [number, number] | null {
  const [i1, i2, i3] = m;
  const [w1, w2, w3] = w;
  const d1 = i2 * (i2 - i1) * w2 * w2 + i3 * (i3 - i1) * w3 * w3;
  const d2 = i1 * (i2 - i1) * w1 * w1 - i3 * (i3 - i2) * w3 * w3;
  const d3 = i1 * (i3 - i1) * w1 * w1 + i2 * (i3 - i2) * w2 * w2;
  const product = i1 * i2 * i3;
  let rate: number, rest: number;
  if (d2 > 0) [rate, rest] = [Math.sqrt(((i2 - i1) * d3) / product), ((i3 - i1) * d2) / ((i2 - i1) * d3)];
  else if (d2 < 0) [rate, rest] = [Math.sqrt(((i3 - i2) * d1) / product), ((i3 - i1) * -d2) / ((i3 - i2) * d1)];
  else return null;
  return [rate, Math.sqrt(Math.min(1.0, rest))];
}

/** `T = 4K(k)/a`. */
export function periodS(t: Throw): number | null {
  const found = elliptic(moments(t), start(t).w);
  if (found === null) return null;
  const [rate, rest] = found;
  return (4 * (Math.PI / (2 * agm(1.0, rest)))) / rate;
}

/** Whether `ω_j` passes naught: about the middle axis always, about the third beyond the separatrix. */
export function flips(t: Throw): boolean {
  const [m, w] = [moments(t), start(t).w];
  const d2 = m[0] * (m[1] - m[0]) * w[0] * w[0] - m[2] * (m[2] - m[1]) * w[2] * w[2];
  return t.axis === 2 || (t.axis === 3 && d2 > 0);
}

function turnedOver(t: Throw, durationS: number): number {
  const count = Math.min(Math.ceil(durationS / STEP_S), MOST_STEPS);
  const h = durationS / count;
  const [m, iw] = [moments(t), wobbleAxis(t.axis) - 1];
  const first = start(t);
  let y: number[] = [...first.w, ...first.q, 0.0];
  for (let i = 0; i < count; i++) y = step(m, iw, y, h);
  return y[7];
}

/** `Δφ/2π` over `T/2`; none without flips. */
export function turnsBetween(t: Throw): number | null {
  const period = periodS(t);
  if (period === null || !flips(t)) return null;
  return turnedOver(t, period / 2) / (2 * Math.PI);
}

/** How far `ψ` turns from `before` to `after`, from the cross and dot products of the two `(−M₂, M₃)`. */
function faceTurn(m: readonly number[], before: readonly number[], after: readonly number[]): number {
  const [x0, y0] = [-m[1] * before[1], m[2] * before[2]];
  const [x1, y1] = [-m[1] * after[1], m[2] * after[2]];
  return Math.atan2(x0 * y1 - y0 * x1, x0 * x1 + y0 * y1);
}

/** `Δψ` when the handle has gone once round, in degrees; only for a spin about axis 2. */
export function catchDeg(t: Throw): number | null {
  if (t.axis !== 2) return null;
  const m = moments(t);
  const first = start(t);
  const h = Math.max(STEP_S, (2 * Math.PI * m[2]) / Math.sqrt(invariants(m, first.w)[1]) / MOST_STEPS);
  let y: number[] = [...first.w, ...first.q, 0.0];
  let psi = 0.0;
  for (let i = 0; i < MOST_STEPS + 1; i++) {
    const nxt = step(m, 0, y, h);
    const later = psi + faceTurn(m, y, nxt);
    if (nxt[7] >= 2 * Math.PI) {
      const share = (2 * Math.PI - y[7]) / (nxt[7] - y[7]);
      return degrees(psi + share * (later - psi));
    }
    [y, psi] = [nxt, later];
  }
  return null;
}

/** `180° − 2ε₀`, `ε₀` from Van Damme et al.'s eq. 19 by halving. */
export function idealDeg(m: readonly number[]): number {
  const [a, b] = shapeAb(m);
  const [root, lean] = [Math.sqrt(a * b), Math.sqrt(b / (a + b))];
  const short = (e: number) => {
    const r = Math.sqrt(1 + (b / a) * Math.sin(e) ** 2);
    const left = (r - Math.cos(e)) / (r + Math.cos(e));
    return left < Math.exp(-2 * root * (Math.PI + Math.asin(lean * Math.cos(e))));
  };
  let [low, high] = [0.0, Math.PI / 2];
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (short(mid)) low = mid;
    else high = mid;
  }
  return 180 - 2 * degrees((low + high) / 2);
}

/** The unit angular momentum's closed path in the body through `towards`. */
export function polhode(m: readonly number[], towards: readonly number[], points: number): Vector[] {
  if (points < 3) throw new Error("a path has three points or more");
  const size = Math.sqrt(towards.reduce((sum, c) => sum + c * c, 0));
  if (!(finite(size) && size > 0)) throw new Error("a path goes through a direction");
  const [l1, l2, l3] = towards.map((c) => c / size);
  const inv = [1 / m[0], 1 / m[1], 1 / m[2]];
  const side = l1 * l1 * (inv[0] - inv[1]) - l3 * l3 * (inv[1] - inv[2]);
  const out: Vector[] = [];
  for (let n = 0; n < points; n++) {
    const [c, s] = [Math.cos((2 * Math.PI * n) / points), Math.sin((2 * Math.PI * n) / points)];
    if (side >= 0) {
      const room = l2 * l2 * (inv[0] - inv[1]) + l3 * l3 * (inv[0] - inv[2]);
      const r2 = Math.min(1.0, room / (inv[0] - c * c * inv[1] - s * s * inv[2]));
      out.push([copysign(Math.sqrt(1 - r2), l1), Math.sqrt(r2) * c, Math.sqrt(r2) * s]);
    } else {
      const room = l1 * l1 * (inv[0] - inv[2]) + l2 * l2 * (inv[1] - inv[2]);
      const r2 = Math.min(1.0, room / (c * c * inv[0] + s * s * inv[1] - inv[2]));
      out.push([Math.sqrt(r2) * c, Math.sqrt(r2) * s, copysign(Math.sqrt(1 - r2), l3)]);
    }
  }
  return out;
}

/** The page's numbers for `t`. */
export function figures(t: Throw): RacketFigures {
  const m = moments(t);
  const [a, b] = shapeAb(m);
  const w = start(t).w;
  const [twoE, lSq] = invariants(m, w);
  const j = t.axis - 1;
  const square = linearRate(t);
  const period = periodS(t);
  const flipping = flips(t) && period !== null;
  return {
    moments_kg_m2: m,
    a,
    b,
    spin_rad_s: 2 * Math.PI * t.spin_hz,
    energy_j: twoE / 2,
    momentum: Math.sqrt(lSq),
    tilt_deg: degrees(Math.acos(Math.min(1.0, (m[j] * w[j]) / Math.sqrt(lSq)))),
    growth_per_s: square < 0 ? Math.sqrt(-square) : null,
    swing_s: square > 0 ? (2 * Math.PI) / Math.sqrt(square) : null,
    period_s: period,
    flips: flipping,
    first_flip_s: flipping && period !== null ? period / 4 : null,
    between_s: flipping && period !== null ? period / 2 : null,
    turns_between: turnsBetween(t),
    catch_deg: catchDeg(t),
    ideal_deg: idealDeg(m),
  };
}
