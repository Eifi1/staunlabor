/**
 * The bicycle that steers itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bicycle.py` — the benchmark's
 * matrices from the 25 parameters, the quartic in `λ` and its roots by
 * Durand and Kerner's iteration in plain float pairs, Routh and Hurwitz's
 * test, the band of self-stable speeds, the roots named as motions, and the
 * time loop after a push with the heading and the rear wheel's track — held
 * to it by `simulate.test.ts`.
 *
 * The page steps the bicycle frame by frame and asks the roots for every
 * speed its chart shows, so there is no route; the two bicycles come with the
 * defaults. A change to the physics is made in Python first.
 */

import { checkRun, rk4, sampleEvery, STEP_S, type Rhs } from "./numerics";
import { roundHalfEven, TO_DEG, TO_RAD } from "./python";

/** The engine's `Wheel`: a skate is a wheel of radius naught that does not spin. */
export interface Wheel {
  radius_m: number;
  mass_kg: number;
  diameter_kg_m2: number;
  axle_kg_m2: number;
}

/** The engine's `Body`: a frame's centre of mass from the rear contact, `z` down. */
export interface Body {
  x_m: number;
  z_m: number;
  mass_kg: number;
  xx_kg_m2: number;
  xz_kg_m2: number;
  zz_kg_m2: number;
}

/** The engine's `Bicycle`. */
export interface Bicycle {
  wheelbase_m: number;
  trail_m: number;
  steer_tilt_rad: number;
  gravity_m_s2: number;
  rear: Wheel;
  frame: Body;
  fork: Body;
  front: Wheel;
}

export type Pair = [number, number];
type Mat = [[number, number], [number, number]];

/** The engine's `SPEED_MAX_M_S`: the speeds the page looks at, from standstill. */
export const SPEED_MAX_M_S = 10.0;
/** The engine's `SCAN_STEPS`. */
export const SCAN_STEPS = 1000;
/** The engine's `HALVINGS`. */
export const HALVINGS = 50;
/** The engine's `PUSH_RAD_S`: the lean rate a push gives. */
export const PUSH_RAD_S = 0.5;
/** The engine's `FALL_LEAN_RAD` and `FALL_STEER_RAD`. */
export const FALL_LEAN_RAD = 30 * TO_RAD;
export const FALL_STEER_RAD = 45 * TO_RAD;
/** The engine's `ROOT_ROUNDS`, `ROOT_SETTLED` and `REAL_SHARE`. */
export const ROOT_ROUNDS = 400;
export const ROOT_SETTLED = 1e-15;
export const REAL_SHARE = 1e-9;
const SEED: Pair = [0.4, 0.9];

function wheelRefusal(w: Wheel): string | null {
  if (!(w.radius_m >= 0 && w.radius_m <= 2) || !(w.mass_kg >= 0 && w.mass_kg <= 50))
    return "a wheel's radius lies between 0 and 2 m, its mass between 0 and 50 kg";
  if (w.diameter_kg_m2 < 0 || !(w.axle_kg_m2 >= 0 && w.axle_kg_m2 <= 2 * w.diameter_kg_m2))
    return "a wheel's inertia about the axle is at most twice that about a diameter";
  if (w.radius_m === 0 && w.axle_kg_m2 !== 0) return "a skate does not spin: no inertia about an axle";
  return null;
}

function bodyRefusal(f: Body): string | null {
  if (!(f.x_m >= -3 && f.x_m <= 3) || !(f.z_m >= -3 && f.z_m <= 0))
    return "a frame's centre of mass lies within 3 m of the rear contact, not under the ground";
  if (!(f.mass_kg >= 0 && f.mass_kg <= 500)) return "a frame's mass lies between 0 and 500 kg";
  if (f.xx_kg_m2 < 0 || f.zz_kg_m2 < 0 || f.xx_kg_m2 * f.zz_kg_m2 < f.xz_kg_m2 ** 2)
    return "a frame's inertia has no negative principal value";
  return null;
}

function wholeRefusal(b: Bicycle): string | null {
  if (!(b.wheelbase_m >= 0.2 && b.wheelbase_m <= 3) || !(b.trail_m >= -0.5 && b.trail_m <= 0.5))
    return "the wheelbase lies between 0.2 and 3 m, the trail between −0.5 and 0.5 m";
  if (!(b.steer_tilt_rad > -Math.PI / 2 && b.steer_tilt_rad < Math.PI / 2))
    return "the steer axis tilts less than 90° from the vertical";
  if (!(b.gravity_m_s2 > 0 && b.gravity_m_s2 <= 30)) return "gravity lies between 0 and 30 m/s²";
  if (b.fork.mass_kg + b.front.mass_kg <= 0) return "the front assembly has a mass";
  const [[m11, m12], [m21, m22]] = matrices(b).m;
  if (m11 * m22 - m12 * m21 <= 0) return "the mass matrix is singular: some lean and steer would move no mass";
  return null;
}

/** What the engine's `__post_init__`s refuse, in their words: the wheels',
 *  the frames', then the whole bicycle's; `null` for a bicycle it takes. */
export function refusal(b: Bicycle): string | null {
  return (
    wheelRefusal(b.rear) ?? bodyRefusal(b.frame) ?? bodyRefusal(b.fork) ?? wheelRefusal(b.front) ?? wholeRefusal(b)
  );
}

/** The engine's `without_spin`: both axle inertias naught. */
export function withoutSpin(b: Bicycle): Bicycle {
  return { ...b, rear: { ...b.rear, axle_kg_m2: 0.0 }, front: { ...b.front, axle_kg_m2: 0.0 } };
}

// ── the matrices (the paper's Appendix A) ────────────────────────────────────

/** The engine's `Matrices`: `M`, `C₁`, `K₀`, `K₂`, the lean's row on top. */
export interface Matrices {
  m: Mat;
  c1: Mat;
  k0: Mat;
  k2: Mat;
}

function whole(b: Bicycle) {
  const [r, f, bb, h, w] = [b.rear, b.front, b.frame, b.fork, b.wheelbase_m];
  const mass = r.mass_kg + bb.mass_kg + h.mass_kg + f.mass_kg;
  const x = (bb.x_m * bb.mass_kg + h.x_m * h.mass_kg + w * f.mass_kg) / mass;
  const z = (-r.radius_m * r.mass_kg + bb.z_m * bb.mass_kg + h.z_m * h.mass_kg - f.radius_m * f.mass_kg) / mass;
  const ixx =
    r.diameter_kg_m2 +
    bb.xx_kg_m2 +
    h.xx_kg_m2 +
    f.diameter_kg_m2 +
    r.mass_kg * r.radius_m ** 2 +
    bb.mass_kg * bb.z_m ** 2 +
    h.mass_kg * h.z_m ** 2 +
    f.mass_kg * f.radius_m ** 2;
  const ixz =
    bb.xz_kg_m2 + h.xz_kg_m2 - bb.mass_kg * bb.x_m * bb.z_m - h.mass_kg * h.x_m * h.z_m + f.mass_kg * w * f.radius_m;
  const izz =
    r.diameter_kg_m2 +
    bb.zz_kg_m2 +
    h.zz_kg_m2 +
    f.diameter_kg_m2 +
    bb.mass_kg * bb.x_m ** 2 +
    h.mass_kg * h.x_m ** 2 +
    f.mass_kg * w ** 2;
  return { mass, x, z, ixx, ixz, izz };
}

function frontAssembly(b: Bicycle) {
  const [f, h, w] = [b.front, b.fork, b.wheelbase_m];
  const mass = h.mass_kg + f.mass_kg;
  const x = (h.x_m * h.mass_kg + w * f.mass_kg) / mass;
  const z = (h.z_m * h.mass_kg - f.radius_m * f.mass_kg) / mass;
  const ixx = h.xx_kg_m2 + f.diameter_kg_m2 + h.mass_kg * (h.z_m - z) ** 2 + f.mass_kg * (f.radius_m + z) ** 2;
  const ixz = h.xz_kg_m2 - h.mass_kg * (h.x_m - x) * (h.z_m - z) + f.mass_kg * (w - x) * (f.radius_m + z);
  const izz = h.zz_kg_m2 + f.diameter_kg_m2 + h.mass_kg * (h.x_m - x) ** 2 + f.mass_kg * (w - x) ** 2;
  const [s, c] = [Math.sin(b.steer_tilt_rad), Math.cos(b.steer_tilt_rad)];
  const u = (x - w - b.trail_m) * c - z * s;
  return {
    mass,
    x,
    u,
    iLl: mass * u ** 2 + ixx * s * s + 2 * ixz * s * c + izz * c * c,
    iLx: -mass * u * z + ixx * s + ixz * c,
    iLz: mass * u * x + ixz * s + izz * c,
  };
}

/** `S_R = I_Ryy/r_R` and `S_F = I_Fyy/r_F`, kg·m; naught for a skate. */
export function spinCoefficients(b: Bicycle): Pair {
  const rear = b.rear.radius_m > 0 ? b.rear.axle_kg_m2 / b.rear.radius_m : 0.0;
  const front = b.front.radius_m > 0 ? b.front.axle_kg_m2 / b.front.radius_m : 0.0;
  return [rear, front];
}

/** `M`, `C₁`, `K₀` and `K₂` from the parameters, the paper's A17 to A27. */
export function matrices(b: Bicycle): Matrices {
  const [t, a] = [whole(b), frontAssembly(b)];
  const [s, c, w] = [Math.sin(b.steer_tilt_rad), Math.cos(b.steer_tilt_rad), b.wheelbase_m];
  const mu = (b.trail_m / w) * c;
  const [sR, sF] = spinCoefficients(b);
  const sT = sR + sF;
  const sA = a.mass * a.u + mu * t.mass * t.x;
  const mLd = a.iLx + mu * t.ixz;
  return {
    m: [
      [t.ixx, mLd],
      [mLd, a.iLl + 2 * mu * a.iLz + mu * mu * t.izz],
    ],
    c1: [
      [0.0, mu * sT + sF * c + (t.ixz / w) * c - mu * t.mass * t.z],
      [-(mu * sT + sF * c), (a.iLz / w) * c + mu * (sA + (t.izz / w) * c)],
    ],
    k0: [
      [t.mass * t.z, -sA],
      [-sA, -sA * s],
    ],
    k2: [
      [0.0, ((sT - t.mass * t.z) / w) * c],
      [0.0, ((sA + sF * s) / w) * c],
    ],
  };
}

// ── the characteristic equation and its roots ────────────────────────────────

function times(p: readonly number[], q: readonly number[]): number[] {
  const out = new Array<number>(p.length + q.length - 1).fill(0.0);
  p.forEach((x, i) => q.forEach((y, j) => (out[i + j] += x * y)));
  return out;
}

function quartic(mats: Matrices, g: number, v: number): number[] {
  const entry = (i: 0 | 1, j: 0 | 1) => [mats.m[i][j], v * mats.c1[i][j], g * mats.k0[i][j] + v * v * mats.k2[i][j]];
  const diagonal = times(entry(0, 0), entry(1, 1));
  const across = times(entry(0, 1), entry(1, 0));
  return diagonal.map((d, k) => d - across[k]);
}

/** `det(M·λ² + v·C₁·λ + g·K₀ + v²·K₂)`'s coefficients, `λ⁴` first. */
export function characteristic(b: Bicycle, v: number): number[] {
  return quartic(matrices(b), b.gravity_m_s2, v);
}

const mul = (a: Pair, b: Pair): Pair => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];

function div(a: Pair, b: Pair): Pair {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
}

function horner(coeffs: readonly number[], z: Pair): Pair {
  let [re, im] = [coeffs[0], 0.0];
  for (const a of coeffs.slice(1)) [re, im] = [re * z[0] - im * z[1] + a, re * z[1] + im * z[0]];
  return [re, im];
}

function round(monic: readonly number[], z: readonly Pair[]): [Pair[], number] {
  let moved = 0.0;
  const out = z.map((zi, i) => {
    let den: Pair = [1.0, 0.0];
    z.forEach((zj, j) => {
      if (j !== i) den = mul(den, [zi[0] - zj[0], zi[1] - zj[1]]);
    });
    const step = div(horner(monic, zi), den);
    moved = Math.max(moved, Math.abs(step[0]) + Math.abs(step[1]));
    return [zi[0] - step[0], zi[1] - step[1]] as Pair;
  });
  return [out, moved];
}

const settle = (p: Pair): Pair =>
  Math.abs(p[1]) <= REAL_SHARE * Math.max(1.0, Math.hypot(p[0], p[1])) ? [p[0], 0.0] : p;

function conjugates(roots: readonly Pair[]): Pair[] {
  const out: Pair[] = [];
  let i = 0;
  while (i < roots.length) {
    const r = roots[i];
    if (r[1] !== 0 && i + 1 < roots.length && roots[i + 1][1] !== 0) {
      const re = (r[0] + roots[i + 1][0]) / 2;
      const im = (Math.abs(r[1]) + Math.abs(roots[i + 1][1])) / 2;
      out.push([re, im], [re, -im]);
      i += 2;
    } else {
      out.push(r);
      i += 1;
    }
  }
  return out;
}

/** The roots of a polynomial with real coefficients, highest first, as
 *  `[re, im]`: the largest real part first, a pair's positive part first. */
export function polynomialRoots(coeffs: readonly number[]): Pair[] {
  if (coeffs[0] === 0) throw new RangeError("the leading coefficient is not naught");
  const monic = coeffs.map((a) => a / coeffs[0]);
  let z: Pair[] = [[1.0, 0.0]];
  for (let k = 0; k < monic.length - 2; k++) z.push(mul(z[z.length - 1], SEED));
  for (let k = 0; k < ROOT_ROUNDS; k++) {
    const [next, moved] = round(monic, z);
    z = next;
    if (moved <= ROOT_SETTLED * Math.max(1.0, ...z.map((r) => Math.abs(r[0]) + Math.abs(r[1])))) break;
  }
  return conjugates(z.map(settle).sort((p, q) => q[0] - p[0] || q[1] - p[1]));
}

/** The four roots at `v`, 1/s, the largest real part first. */
export function eigenvalues(b: Bicycle, v: number): Pair[] {
  return polynomialRoots(characteristic(b, v));
}

function routh(coeffs: readonly number[]): boolean {
  let [a4, a3, a2, a1, a0] = coeffs;
  if (a4 < 0) [a4, a3, a2, a1, a0] = [-a4, -a3, -a2, -a1, -a0];
  return a3 > 0 && a1 > 0 && a0 > 0 && a3 * a2 * a1 - a3 * a3 * a0 - a1 * a1 * a4 > 0;
}

/** Whether every small lean and steer dies away at `v`. */
export function stable(b: Bicycle, v: number): boolean {
  return routh(characteristic(b, v));
}

function edge(mats: Matrices, g: number, lo: number, hi: number): number {
  const below = routh(quartic(mats, g, lo));
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (routh(quartic(mats, g, mid)) === below) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The engine's `stable_band`: the speeds up to `SPEED_MAX_M_S` at which the
 *  bicycle steers itself, `[from, to]` pairs, m/s. */
export function stableBand(b: Bicycle): Pair[] {
  const [mats, g] = [matrices(b), b.gravity_m_s2];
  const edges: number[] = [];
  let was = routh(quartic(mats, g, 0.0));
  if (was) edges.push(0.0);
  for (let i = 1; i <= SCAN_STEPS; i++) {
    const [lo, hi] = [(SPEED_MAX_M_S * (i - 1)) / SCAN_STEPS, (SPEED_MAX_M_S * i) / SCAN_STEPS];
    const now = routh(quartic(mats, g, hi));
    if (now !== was) {
      edges.push(edge(mats, g, lo, hi));
      was = now;
    }
  }
  if (was) edges.push(SPEED_MAX_M_S);
  const out: Pair[] = [];
  for (let k = 0; k < edges.length; k += 2) out.push([edges[k], edges[k + 1]]);
  return out;
}

// ── the motions by name ──────────────────────────────────────────────────────

/** The engine's `Modes`, 1/s. */
export interface Modes {
  weave: Pair;
  weave_im: number;
  capsize: number;
  castering: number;
}

/** The roots named: a complex pair is the weave, the larger of the other two
 *  the capsize, the smaller the castering; with no pair the two largest are
 *  the weave's. */
export function modes(b: Bicycle, v: number): Modes {
  const roots = eigenvalues(b, v);
  const complexAt = roots.flatMap((r, i) => (r[1] !== 0 ? [i] : []));
  if (complexAt.length === 0)
    return { weave: [roots[0][0], roots[1][0]], weave_im: 0.0, capsize: roots[2][0], castering: roots[3][0] };
  const first = complexAt[0];
  const weave = roots[first];
  const rest = roots.filter((_, i) => i !== first && i !== first + 1).map((r) => r[0]);
  return { weave: [weave[0], weave[0]], weave_im: Math.abs(weave[1]), capsize: rest[0], castering: rest[1] };
}

export type Verdict = "steers" | "topples" | "falls";

/** `steers` where every motion dies away, `topples` where only the capsize
 *  runs away, `falls` otherwise. */
export function verdict(m: Modes): Verdict {
  if (Math.max(m.weave[0], m.capsize, m.castering) < 0) return "steers";
  if (m.weave[0] < 0 && m.capsize > 0 && 0 > m.castering) return "topples";
  return "falls";
}

/** The engine's `Figures`. */
export interface Figures {
  verdict: Verdict;
  rate_per_s: number;
  time_s: number | null;
  band: Pair | null;
}

export function figures(b: Bicycle, v: number): Figures {
  const m = modes(b, v);
  const rate = Math.max(m.weave[0], m.capsize, m.castering);
  const band = stableBand(b);
  return {
    verdict: verdict(m),
    rate_per_s: rate,
    time_s: rate !== 0 ? 1 / Math.abs(rate) : null,
    band: band.length > 0 ? band[0] : null,
  };
}

// ── the time loop ────────────────────────────────────────────────────────────

/** `(φ, δ, φ', δ', ψ, x, y)'`: the lean and steer equations solved for the
 *  accelerations, the heading and the rear contact's track beside them. */
export function rhs(b: Bicycle, v: number): Rhs {
  const [mats, g] = [matrices(b), b.gravity_m_s2];
  const [[m11, m12], [m21, m22]] = mats.m;
  const det = m11 * m22 - m12 * m21;
  const inv = [
    [m22 / det, -m12 / det],
    [-m21 / det, m11 / det],
  ];
  const k = [0, 1].map((i) => [0, 1].map((j) => g * mats.k0[i][j] + v * v * mats.k2[i][j]));
  const c = [0, 1].map((i) => [0, 1].map((j) => v * mats.c1[i][j]));
  const yaw = Math.cos(b.steer_tilt_rad) / b.wheelbase_m;
  const trail = b.trail_m;
  return (_t, y) => {
    const [lean, steer, leanRate, steerRate, heading] = y;
    const f0 = -(c[0][0] * leanRate + c[0][1] * steerRate + k[0][0] * lean + k[0][1] * steer);
    const f1 = -(c[1][0] * leanRate + c[1][1] * steerRate + k[1][0] * lean + k[1][1] * steer);
    return [
      leanRate,
      steerRate,
      inv[0][0] * f0 + inv[0][1] * f1,
      inv[1][0] * f0 + inv[1][1] * f1,
      (v * steer + trail * steerRate) * yaw,
      v * Math.cos(heading),
      v * Math.sin(heading),
    ];
  };
}

/** The upright bicycle just pushed: straight ahead, at the origin, the lean rate set going. */
export function pushed(pushRadS = PUSH_RAD_S): number[] {
  return [0.0, 0.0, pushRadS, 0.0, 0.0, 0.0, 0.0];
}

/** Past the angles the linear equations are written for. */
export function fallen(y: readonly number[]): boolean {
  return Math.abs(y[0]) >= FALL_LEAN_RAD || Math.abs(y[1]) >= FALL_STEER_RAD;
}

/**
 * The state `steps` steps of `h` on, or where it falls, whichever comes
 * first: the engine's `run` loop, step for step. The page's frame loop is
 * this function, and `simulate.test.ts` builds the engine's `run` from it.
 */
export function advance(f: Rhs, y: readonly number[], steps: number, h = STEP_S): number[] {
  let out = [...y];
  for (let i = 0; i < steps && !fallen(out); i++) out = rk4(f, i * h, out, h);
  return out;
}

/** The engine's `BicycleRun`. */
export interface BicycleRun {
  t: number[];
  lean_deg: number[];
  steer_deg: number[];
  heading_deg: number[];
  x_m: number[];
  y_m: number[];
  fallen_s: number | null;
}

/** The bicycle pushed at `v`, stepped until `durationS` or until it has
 *  fallen, sampled 50 times a second and at its fall. */
export function run(b: Bicycle, v: number, durationS: number, pushRadS = PUSH_RAD_S, stepS = STEP_S): BicycleRun {
  if (!(v >= 0 && v <= SPEED_MAX_M_S)) throw new RangeError(`the bicycle rolls at 0 to ${SPEED_MAX_M_S} m/s`);
  checkRun(durationS, stepS);
  const f = rhs(b, v);
  let y = pushed(pushRadS);
  const [steps, every] = [roundHalfEven(durationS / stepS), sampleEvery(stepS)];
  const out: BicycleRun = { t: [], lean_deg: [], steer_deg: [], heading_deg: [], x_m: [], y_m: [], fallen_s: null };
  for (let i = 0; i <= steps; i++) {
    const down = fallen(y);
    if (i % every === 0 || down) {
      out.t.push(i * stepS);
      out.lean_deg.push(y[0] * TO_DEG);
      out.steer_deg.push(y[1] * TO_DEG);
      out.heading_deg.push(y[4] * TO_DEG);
      out.x_m.push(y[5]);
      out.y_m.push(y[6]);
    }
    if (down) {
      out.fallen_s = i * stepS;
      break;
    }
    if (i < steps) y = rk4(f, i * stepS, y, stepS);
  }
  return out;
}
