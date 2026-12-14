/**
 * The dancing hose, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/water_hose.py` — the hose in
 * Païdoussis's numbers, the cantilever's modes and their projections by Gauss
 * and Legendre's rule, the determinant over plain float pairs, Durand and
 * Kerner's iteration followed from the flowless hose, `u_cr` scanned and
 * halved, and the time loop with its cap and its nudge — held to it by
 * `simulate.test.ts`.
 *
 * The page steps the hose frame by frame and asks the roots for every flow its
 * diagrams show, so there is no route; the hose and the flow it starts at come
 * with the defaults. Ported is what the page uses: the engine's `figures` and
 * `run` are the same pieces put together, and `simulate.test.ts` puts them
 * together as the page does and holds them to the engine's. A change to the
 * physics is made in Python first.
 */

import { rk4, type Rhs } from "./numerics";

/** The engine's `Hose`. */
export interface Hose {
  length_m: number;
  inner_m: number;
  stiffness_n_m2: number;
  mass_kg_m: number;
  gravity_m_s2: number;
}

export type Pair = [number, number];
type Matrix = number[][];

/** The engine's constants of the same names. */
export const MODES = 8;
export const WATER_KG_M3 = 1000.0;
export const M3_S_PER_L_MIN = 1e-3 / 60;
export const FLOW_MAX_L_MIN = 150.0;
export const LENGTH_MIN_M = 0.3;
export const LENGTH_MAX_M = 1.2;
export const BEAM_HALVINGS = 100;
export const GAUSS_NODES = 16;
export const GAUSS_PANELS = 8;
export const ROOT_ROUNDS = 200;
export const ROOT_SETTLED = 1e-14;
export const AXIS_SHARE = 1e-12;
export const U_WALK = 0.25;
export const GROWING = 1e-10;
export const U_MAX = 40.0;
export const CRITICAL_HALVINGS = 41;
export const STEP_TAU = 0.002;
export const CAP_SLOPE = 0.5;
export const NUDGE_M_S = 0.5;

/** Why the engine's `Hose` would refuse `h`, or `null`. */
export function refusal(h: Hose): string | null {
  if (!(h.length_m >= 0.05 && h.length_m <= 5)) return "the hose hangs 5 cm to 5 m";
  if (!(h.inner_m >= 0.001 && h.inner_m <= 0.1)) return "the hose is 1 to 100 mm wide inside";
  if (!(h.stiffness_n_m2 >= 1e-6 && h.stiffness_n_m2 <= 1e3) || !(h.mass_kg_m > 0 && h.mass_kg_m <= 100))
    return "the hose's stiffness lies between 10⁻⁶ and 1000 N·m², its mass up to 100 kg/m";
  if (!(h.gravity_m_s2 >= 0 && h.gravity_m_s2 <= 30)) return "gravity lies between 0 and 30 m/s²";
  return null;
}

// ── the hose in Païdoussis's numbers ─────────────────────────────────────────

export const waterKgM = (h: Hose) => ((WATER_KG_M3 * Math.PI) / 4) * h.inner_m ** 2;

export function massRatio(h: Hose): number {
  const water = waterKgM(h);
  return water / (water + h.mass_kg_m);
}

export const gravityParameter = (h: Hose) =>
  ((waterKgM(h) + h.mass_kg_m) * h.gravity_m_s2 * h.length_m ** 3) / h.stiffness_n_m2;

export function speedMS(h: Hose, flowLMin: number): number {
  if (!(flowLMin >= 0 && flowLMin <= 10 * FLOW_MAX_L_MIN))
    throw new RangeError(`the flow lies between 0 and ${10 * FLOW_MAX_L_MIN} L/min`);
  return (flowLMin * M3_S_PER_L_MIN) / ((Math.PI / 4) * h.inner_m ** 2);
}

export const uPerMS = (h: Hose) => Math.sqrt(waterKgM(h) / h.stiffness_n_m2) * h.length_m;
export const flowU = (h: Hose, flowLMin: number) => uPerMS(h) * speedMS(h, flowLMin);
export const timeScalePerS = (h: Hose) => Math.sqrt(h.stiffness_n_m2 / (waterKgM(h) + h.mass_kg_m)) / h.length_m ** 2;
export const thrustN = (h: Hose, flowLMin: number) =>
  ((WATER_KG_M3 * Math.PI) / 4) * h.inner_m ** 2 * speedMS(h, flowLMin) ** 2;
/** The flow at which the hose's `u` is `u`, L/min. */
export const flowLMinOf = (h: Hose, u: number) => ((((u / uPerMS(h)) * Math.PI) / 4) * h.inner_m ** 2) / M3_S_PER_L_MIN;

// ── the cantilever's modes ───────────────────────────────────────────────────

export function beamRoot(r: number): number {
  if (r < 1) throw new RangeError("the modes count from one");
  let lo = (r - 1) * Math.PI;
  let hi = r * Math.PI;
  const above = Math.cos(lo) + 1 / Math.cosh(lo) > 0;
  for (let k = 0; k < BEAM_HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (Math.cos(mid) + 1 / Math.cosh(mid) > 0 === above) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface Mode {
  lam: number;
  sigma: number;
  one_minus_sigma: number;
}

const modes = new Map<number, Mode>();

export function mode(r: number): Mode {
  const known = modes.get(r);
  if (known) return known;
  const lam = beamRoot(r);
  const below = Math.cosh(lam) + Math.cos(lam);
  const m = {
    lam,
    sigma: (Math.sinh(lam) - Math.sin(lam)) / below,
    one_minus_sigma: (Math.exp(-lam) + Math.cos(lam) + Math.sin(lam)) / below,
  };
  modes.set(r, m);
  return m;
}

/** `(φ, φ', φ'')` at `ξ`. */
export function modeValues(m: Mode, xi: number): [number, number, number] {
  const { lam, sigma } = m;
  const grow = m.one_minus_sigma * Math.exp(lam * xi);
  const fade = (1 + sigma) * Math.exp(-lam * xi);
  const c = Math.cos(lam * xi);
  const s = Math.sin(lam * xi);
  const even = (grow + fade) / 2;
  const odd = (grow - fade) / 2;
  return [even - c + sigma * s, lam * (odd + s + sigma * c), lam * lam * (even + c - sigma * s)];
}

export function gaussLegendre(n: number): [number[], number[]] {
  const nodes: number[] = [];
  const weights: number[] = [];
  for (let i = 1; i <= n; i++) {
    let x = Math.cos((Math.PI * (i - 0.25)) / (n + 0.5));
    let slope = 1.0;
    for (let it = 0; it < 100; it++) {
      let p0 = 1.0;
      let p1 = x;
      for (let k = 2; k <= n; k++) [p0, p1] = [p1, ((2 * k - 1) * x * p1 - (k - 1) * p0) / k];
      slope = (n * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / slope;
      x -= dx;
      if (Math.abs(dx) <= 1e-16) break;
    }
    nodes.push(x);
    weights.push(2 / ((1 - x * x) * slope * slope));
  }
  return [nodes, weights];
}

export function quadraturePoints(): Pair[] {
  const [nodes, weights] = gaussLegendre(GAUSS_NODES);
  const out: Pair[] = [];
  for (let p = 0; p < GAUSS_PANELS; p++) {
    const a = p / GAUSS_PANELS;
    const b = (p + 1) / GAUSS_PANELS;
    nodes.forEach((x, k) => out.push([(a + b) / 2 + ((b - a) / 2) * x, ((b - a) / 2) * weights[k]]));
  }
  return out;
}

/** The engine's `Integrals`. */
export interface Integrals {
  lam: number[];
  b: Matrix;
  c: Matrix;
  d: Matrix;
  s: Matrix;
  p: number[];
  e: Matrix;
}

const integrals = new Map<number, Integrals>();
const square = (n: number) => Array.from({ length: n }, () => new Array<number>(n).fill(0));

export function modalIntegrals(n = MODES): Integrals {
  if (!(n >= 1 && n <= 12)) throw new RangeError("one to twelve modes");
  const known = integrals.get(n);
  if (known) return known;
  const ms = Array.from({ length: n }, (_, r) => mode(r + 1));
  const [b, c, d, s, e] = [square(n), square(n), square(n), square(n), square(n)];
  const p = new Array<number>(n).fill(0);
  for (const [xi, w] of quadraturePoints()) {
    const v = ms.map((m) => modeValues(m, xi));
    for (let i = 0; i < n; i++) {
      p[i] += w * xi * xi * v[i][0];
      for (let j = 0; j < n; j++) {
        b[i][j] += w * v[i][0] * v[j][1];
        c[i][j] += w * v[i][0] * v[j][2];
        d[i][j] += w * xi * v[i][0] * v[j][2];
        s[i][j] += w * v[i][1] * v[j][1];
        e[i][j] += w * v[i][0] * v[j][0];
      }
    }
  }
  const out = { lam: ms.map((m) => m.lam), b, c, d, s, p, e };
  integrals.set(n, out);
  return out;
}

export function checkNumbers(beta: number, gamma: number, u: number): void {
  if (!(beta >= 0 && beta <= 1)) throw new RangeError("the mass ratio lies between 0 and 1");
  if (!(gamma >= 0 && gamma <= 500)) throw new RangeError("the gravity parameter lies between 0 and 500 (hanging)");
  if (!(u >= 0 && u <= 100)) throw new RangeError("the flow speed u lies between 0 and 100");
}

/** `[damping, stiffness]`: `2√β·u·B` and `Λ + (u² − γ)·C + γ·D + γ·B`. */
export function matrices(beta: number, gamma: number, u: number): [Matrix, Matrix] {
  checkNumbers(beta, gamma, u);
  const a = modalIntegrals();
  const n = a.lam.length;
  const damping = square(n);
  const stiffness = square(n);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      damping[i][j] = 2 * Math.sqrt(beta) * u * a.b[i][j];
      stiffness[i][j] =
        (i === j ? a.lam[i] ** 4 : 0.0) + (u * u - gamma) * a.c[i][j] + gamma * a.d[i][j] + gamma * a.b[i][j];
    }
  return [damping, stiffness];
}

// ── the roots ────────────────────────────────────────────────────────────────

const mul = (a: Pair, b: Pair): Pair => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];

function div(a: Pair, b: Pair): Pair {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
}

/** `det(s²·I + s·damping + stiffness)`, the largest pivot in each column. */
export function determinant(damping: Matrix, stiffness: Matrix, s: Pair): Pair {
  const n = stiffness.length;
  const s2 = mul(s, s);
  const a: Pair[][] = stiffness.map((row, i) =>
    row.map((k, j): Pair => [
      k + s[0] * damping[i][j] + (i === j ? s2[0] : 0.0),
      s[1] * damping[i][j] + (i === j ? s2[1] : 0.0),
    ]),
  );
  let det: Pair = [1.0, 0.0];
  for (let k = 0; k < n; k++) {
    let pivot = k;
    for (let i = k + 1; i < n; i++)
      if (Math.abs(a[i][k][0]) + Math.abs(a[i][k][1]) > Math.abs(a[pivot][k][0]) + Math.abs(a[pivot][k][1])) pivot = i;
    if (a[pivot][k][0] === 0 && a[pivot][k][1] === 0) return [0.0, 0.0];
    if (pivot !== k) {
      [a[k], a[pivot]] = [a[pivot], a[k]];
      det = [-det[0], -det[1]];
    }
    det = mul(det, a[k][k]);
    for (let i = k + 1; i < n; i++) {
      const f = div(a[i][k], a[k][k]);
      for (let j = k + 1; j < n; j++) {
        const fa = mul(f, a[k][j]);
        a[i][j] = [a[i][j][0] - fa[0], a[i][j][1] - fa[1]];
      }
    }
  }
  return det;
}

function round(damping: Matrix, stiffness: Matrix, z: Pair[]): [Pair[], number] {
  let moved = 0.0;
  const out: Pair[] = [];
  z.forEach((zi, i) => {
    let den: Pair = [1.0, 0.0];
    z.forEach((zj, j) => {
      if (j !== i) den = mul(den, [zi[0] - zj[0], zi[1] - zj[1]]);
    });
    const step = div(determinant(damping, stiffness, zi), den);
    out.push([zi[0] - step[0], zi[1] - step[1]]);
    moved = Math.max(moved, Math.abs(step[0]) + Math.abs(step[1]));
  });
  return [out, moved];
}

function snap(r: Pair): Pair {
  const size = Math.abs(r[0]) + Math.abs(r[1]);
  return [Math.abs(r[0]) <= AXIS_SHARE * size ? 0.0 : r[0], Math.abs(r[1]) <= AXIS_SHARE * size ? 0.0 : r[1]];
}

export function settle(damping: Matrix, stiffness: Matrix, start: Pair[]): Pair[] {
  let z = start;
  for (let k = 0; k < ROOT_ROUNDS; k++) {
    const [next, moved] = round(damping, stiffness, z);
    z = next;
    if (moved <= ROOT_SETTLED * Math.max(...z.map((r) => Math.abs(r[0]) + Math.abs(r[1])))) break;
  }
  return z.map(snap);
}

const nudgeOffPairs = (z: Pair[]): Pair[] => z.map((r) => [r[0] - 1e-6 * r[1], r[1] + 1e-6 * r[0]]);

export function restRoots(beta: number, gamma: number): Pair[] {
  const [damping, stiffness] = matrices(beta, gamma, 0.0);
  const start: Pair[] = [];
  stiffness.forEach((row, j) => {
    const w = Math.sqrt(Math.abs(row[j]));
    start.push([-0.01 * w, 1.001 * w], [-0.013 * w, -0.999 * w]);
  });
  return settle(damping, stiffness, start);
}

export function walk(beta: number, gamma: number, z: Pair[], uFrom: number, uTo: number): Pair[] {
  const steps = Math.max(1, Math.ceil(Math.abs(uTo - uFrom) / U_WALK));
  for (let k = 1; k <= steps; k++) {
    const [damping, stiffness] = matrices(beta, gamma, uFrom + ((uTo - uFrom) * k) / steps);
    z = settle(damping, stiffness, nudgeOffPairs(z));
  }
  return z;
}

export function eigenvalues(beta: number, gamma: number, u: number): Pair[] {
  const z = restRoots(beta, gamma);
  return u === 0 ? z : walk(beta, gamma, z, 0.0, u);
}

/** Each root's `ω = −i·s`: `[Re ω, Im ω]`, the frequency and the damping. */
export const omegas = (z: Pair[]): Pair[] => z.map((r) => [r[1], -r[0]]);
export const growth = (z: Pair[]) => Math.max(...z.map((r) => r[0]));
export const growing = (z: Pair[]) => growth(z) > GROWING * Math.max(...z.map((r) => Math.abs(r[0]) + Math.abs(r[1])));

export function criticalSpeed(beta: number, gamma: number, uMax = U_MAX): number | null {
  checkNumbers(beta, gamma, uMax);
  let z = restRoots(beta, gamma);
  let u = 0.0;
  while (u < uMax) {
    const hi = Math.min(uMax, u + U_WALK);
    const zHi = walk(beta, gamma, z, u, hi);
    if (growing(zHi)) return halve(beta, gamma, z, u, hi);
    [z, u] = [zHi, hi];
  }
  return null;
}

function halve(beta: number, gamma: number, z: Pair[], lo: number, hi: number): number {
  for (let k = 0; k < CRITICAL_HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    const zMid = walk(beta, gamma, z, lo, mid);
    if (growing(zMid)) hi = mid;
    else [z, lo] = [zMid, mid];
  }
  return (lo + hi) / 2;
}

/** `|Im s|` of the root furthest right at `u_cr`. */
export function flutterRate(beta: number, gamma: number, uCr: number): number {
  const z = eigenvalues(beta, gamma, uCr);
  let best = z[0];
  for (const r of z) if (r[0] > best[0]) best = r;
  return Math.abs(best[1]);
}

// ── what the page shows ──────────────────────────────────────────────────────

export type Verdict = "sways" | "settles" | "whips";

export const verdict = (u: number, z: Pair[]): Verdict => (u === 0 ? "sways" : growing(z) ? "whips" : "settles");

/** Every root at each of the rising `us`, followed from one to the next. */
export function loci(beta: number, gamma: number, us: readonly number[]): Pair[][] {
  if (us.some((v, k) => k > 0 && v < us[k - 1])) throw new RangeError("the flows rise");
  let z = restRoots(beta, gamma);
  let u = 0.0;
  const out: Pair[][] = [];
  for (const v of us) {
    z = v !== u ? walk(beta, gamma, z, u, v) : z;
    u = v;
    out.push(z);
  }
  return out;
}

// ── the time loop ────────────────────────────────────────────────────────────

export function rhs(beta: number, gamma: number, u: number): Rhs {
  const [damping, stiffness] = matrices(beta, gamma, u);
  const n = stiffness.length;
  return (_t, y) => {
    const out = new Array<number>(2 * n);
    for (let i = 0; i < n; i++) {
      out[i] = y[n + i];
      let acc = 0;
      for (let j = 0; j < n; j++) acc += damping[i][j] * y[n + j] + stiffness[i][j] * y[j];
      out[n + i] = -acc;
    }
    return out;
  };
}

export function slopeRms(y: readonly number[]): number {
  const s = modalIntegrals().s;
  let acc = 0;
  for (let i = 0; i < s.length; i++) for (let j = 0; j < s.length; j++) acc += y[i] * s[i][j] * y[j];
  return Math.sqrt(Math.max(0.0, acc));
}

export function capped(y: number[]): number[] {
  const rms = slopeRms(y);
  return rms <= CAP_SLOPE ? y : y.map((v) => (v * CAP_SLOPE) / rms);
}

export function advance(f: Rhs, y: number[], steps: number, stepTau = STEP_TAU): number[] {
  for (let k = 0; k < steps; k++) y = capped(rk4(f, 0.0, y, stepTau));
  return y;
}

export const atRest = (): number[] => new Array<number>(2 * MODES).fill(0.0);

export function nudged(h: Hose, y: readonly number[], side = 1): number[] {
  const v = (side * NUDGE_M_S) / (h.length_m * timeScalePerS(h));
  const p = modalIntegrals().p;
  const n = p.length;
  return y.map((value, k) => (k < n ? value : value + v * p[k - n]));
}

/** `[η, η']` at `ξ`: the mode sums. */
export function deflection(y: readonly number[], xi: number): Pair {
  let eta = 0;
  let slope = 0;
  for (let j = 0; j < MODES; j++) {
    const v = modeValues(mode(j + 1), xi);
    eta += y[j] * v[0];
    slope += y[j] * v[1];
  }
  return [eta, slope];
}
