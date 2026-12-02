/**
 * The pulsing reaction, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/reaction.py` — the Oregonator in Tyson
 * and Fife's two equations, stepped by implicit Euler, and its thin layer —
 * held to it by `simulate.test.ts`.
 *
 * The page steps the beaker frame by frame as its factor is turned, and the
 * layer cell by cell under the reader's taps, so there is no route. A change
 * to the chemistry is made in Python first.
 */

import { roundHalfEven } from "./python";

/** Field's rate constants (Scholarpedia, Fig. 2), 1/(M·s), at [H⁺] = 0.8 M. */
export const K1 = 1.28;
export const K2 = 2.4e6;
export const K3 = 33.6;
export const K4 = 2400.0;
/** Bromate (A) and malonic acid (B), mol per litre. */
export const BROMATE_M = 0.06;
export const MALONIC_M = 0.02;
/** `q = 2·k₁·k₄/(k₂·k₃)`. */
export const Q = (2 * K1 * K4) / (K2 * K3);
/** The beaker's step, in τ. */
export const STEP_TAU = 2.5e-4;
/** How often a run is sampled, in τ. */
export const SAMPLE_TAU = 0.01;
/** The start: the resting state, `x` raised by this share. */
export const NUDGE = 1e-3;
/** `x` rising through this is a flash. */
export const FLASH_X = 0.1;
/** The longest run, in τ. */
export const MAX_TAU = 100.0;
/** The factors the engine takes and looks for the onset in. */
export const F_LEAST = 0.1;
export const F_MOST = 4.0;
const SCAN_STEP = 0.01;

/** The engine's `Reaction`: the stoichiometric factor and `k_c`, 1/(M·s). */
export interface Reaction {
  f: number;
  kc: number;
}

/** `ε = k_c·B/(k₃·A)`. */
export function epsilon(r: Reaction): number {
  return (r.kc * MALONIC_M) / (K3 * BROMATE_M);
}

/** One τ in seconds: `1/(k_c·B)`. */
export function tauS(r: Reaction): number {
  return 1 / (r.kc * MALONIC_M);
}

/** `(dx/dτ, dz/dτ)`, Eqs. (8)–(9). */
export function rates(f: number, eps: number, q: number, x: number, z: number): [number, number] {
  return [(x * (1 - x) - (f * z * (x - q)) / (x + q)) / eps, x - z];
}

/** The resting state's `x` (and `z`). */
export function steadyX(f: number, q: number): number {
  const b = 1 - f - q;
  const c = 4 * q * (1 + f);
  const s = Math.sqrt(b * b + c);
  return b >= 0 ? (b + s) / 2 : c / (2 * (s - b));
}

/** The Jacobian at the resting state, `[∂ẋ/∂x, ∂ẋ/∂z, ∂ż/∂x, ∂ż/∂z]`. */
export function jacobian(f: number, eps: number, q: number): [number, number, number, number] {
  const x = steadyX(f, q);
  return [(1 - 2 * x - (2 * q * f * x) / ((x + q) * (x + q))) / eps, -(f * (x - q)) / ((x + q) * eps), 1.0, -1.0];
}

/** The two eigenvalues as `[re, im]`, the larger real part first. */
export function eigenvalues(f: number, eps: number, q: number): [[number, number], [number, number]] {
  const [a, b, c, d] = jacobian(f, eps, q);
  const tr = a + d;
  const det = a * d - b * c;
  const disc = tr * tr - 4 * det;
  if (disc >= 0) {
    const s = Math.sqrt(disc);
    return [
      [(tr + s) / 2, 0.0],
      [(tr - s) / 2, 0.0],
    ];
  }
  const w = Math.sqrt(-disc) / 2;
  return [
    [tr / 2, w],
    [tr / 2, -w],
  ];
}

/** The larger real part, per τ. */
export function growth(r: Reaction): number {
  return eigenvalues(r.f, epsilon(r), Q)[0][0];
}

function trace(f: number, eps: number): number {
  const [a, , , d] = jacobian(f, eps, Q);
  return a + d;
}

/** The two Hopf points at `r`'s `k_c`, or `null`. */
export function onset(r: Reaction): [number, number] | null {
  const eps = epsilon(r);
  const n = roundHalfEven((F_MOST - F_LEAST) / SCAN_STEP);
  const grid = Array.from({ length: n + 1 }, (_, i) => F_LEAST + i * SCAN_STEP);
  const signs = grid.map((f) => trace(f, eps) > 0);
  const first = signs.indexOf(true);
  if (first < 0) return null;
  const last = signs.lastIndexOf(true);
  if (first === 0 || last === grid.length - 1)
    throw new RangeError("the beaker oscillates at the edge of the factors looked at");
  const bisect = (from: number, to: number) => {
    let lo = from;
    let hi = to;
    const up = trace(hi, eps) > 0;
    for (;;) {
      const mid = (lo + hi) / 2;
      if (mid === lo || mid === hi) return mid;
      if (trace(mid, eps) > 0 === up) hi = mid;
      else lo = mid;
    }
  };
  return [bisect(grid[first - 1], grid[first]), bisect(grid[last + 1], grid[last])];
}

/** One implicit Euler step: the one positive root of the step's cubic, by
 *  Newton's method from above; `[x₁, z₁]`. */
export function implicitStep(f: number, eps: number, q: number, x0: number, z0: number, h: number): [number, number] {
  const a = z0 / (1 + h);
  const b = h / (1 + h);
  const c3 = h;
  const c2 = eps - h + h * q + h * f * b;
  const c1 = -eps * x0 + q * eps - q * h + h * f * (a - b * q);
  const c0 = -(eps * x0 * q + h * f * a * q);
  let x = x0;
  let p = ((c3 * x + c2) * x + c1) * x + c0;
  if (p < 0) {
    const d = (3 * c3 * x + 2 * c2) * x + c1;
    x = d > 0 ? x - p / d : Math.max(1.0, x0);
  }
  for (let k = 0; k < 100; k++) {
    p = ((c3 * x + c2) * x + c1) * x + c0;
    const d = (3 * c3 * x + 2 * c2) * x + c1;
    const next = x - p / d;
    if (!(next < x)) break;
    x = next;
  }
  return [x, a + b * x];
}

function checkStep(f: number, eps: number, h: number): void {
  const load = h * (1 + (f * h) / (1 + h));
  if (!(load > 0 && load < eps)) throw new RangeError("implicit Euler's step must stay below ε");
}

/** The engine's `Beaker`. */
export interface Beaker {
  t_tau: number[];
  x: number[];
  z: number[];
  flashes_tau: number[];
}

/** The resting state, `x` raised by `NUDGE`. */
export function start(r: Reaction): [number, number] {
  const xs = steadyX(r.f, Q);
  return [xs * (1 + NUDGE), xs];
}

export function run(r: Reaction, durationTau: number, stepTau = STEP_TAU): Beaker {
  if (!(durationTau > 0 && durationTau <= MAX_TAU))
    throw new RangeError(`a run lasts more than nothing and at most ${MAX_TAU} τ`);
  const eps = epsilon(r);
  checkStep(r.f, eps, stepTau);
  let [x, z] = start(r);
  const steps = roundHalfEven(durationTau / stepTau);
  const every = Math.max(1, roundHalfEven(SAMPLE_TAU / stepTau));
  const out: Beaker = { t_tau: [], x: [], z: [], flashes_tau: [] };
  for (let i = 0; i <= steps; i++) {
    if (i % every === 0) {
      out.t_tau.push(i * stepTau);
      out.x.push(x);
      out.z.push(z);
    }
    if (i < steps) {
      const [nx, nz] = implicitStep(r.f, eps, Q, x, z, stepTau);
      if (x < FLASH_X && FLASH_X <= nx) out.flashes_tau.push((i + (FLASH_X - x) / (nx - x)) * stepTau);
      x = nx;
      z = nz;
    }
  }
  return out;
}

/** The last gap between two flashes, in τ; `null` before the second. */
export function periodTau(beaker: Beaker): number | null {
  const f = beaker.flashes_tau;
  return f.length >= 2 ? f[f.length - 1] - f[f.length - 2] : null;
}

export type Behaviour = "flashing" | "resting" | "starting";

export function behaviour(r: Reaction, beaker: Beaker): Behaviour {
  if (beaker.flashes_tau.length >= 2) return "flashing";
  return growth(r) <= 0 ? "resting" : "starting";
}

/** How blue the mix looks, 0 (red) to 1: `4·f·z`. */
export function blueShare(f: number, z: number): number {
  return Math.min(1.0, Math.max(0.0, 4 * f * z));
}

// ── the thin layer ───────────────────────────────────────────────────────────

export const LAYER_EPSILON = 0.05;
export const LAYER_Q = 0.002;
export const LAYER_F = 2.5;
export const LAYER_CELLS = 100;
export const LAYER_CELL = 0.4;
export const LAYER_STEP = 0.03;
export const POKE_RADIUS = 3.0;
export const POKE_X = 0.8;
export const WIPE_RADIUS = 8.0;

/** The engine's `Layer`. */
export interface Layer {
  cells: number;
  f: number;
  epsilon: number;
  q: number;
  cell: number;
  step: number;
}

export const LAYER: Layer = {
  cells: LAYER_CELLS,
  f: LAYER_F,
  epsilon: LAYER_EPSILON,
  q: LAYER_Q,
  cell: LAYER_CELL,
  step: LAYER_STEP,
};

/** The layer's `x` and `z`, row by row, and which cells are in the dish. */
export interface LayerState {
  x: Float64Array;
  z: Float64Array;
  inside: Uint8Array;
  t: number;
  /** The diffusion's sums, kept between steps so a step allocates nothing. */
  dx: Float64Array;
  dz: Float64Array;
}

export function layerStart(layer: Layer): LayerState {
  const n = layer.cells;
  const rest = steadyX(layer.f, layer.q);
  const half = n / 2;
  const state: LayerState = {
    x: new Float64Array(n * n),
    z: new Float64Array(n * n),
    inside: new Uint8Array(n * n),
    t: 0,
    dx: new Float64Array(n * n),
    dz: new Float64Array(n * n),
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const c = i * n + j;
      if ((i + 0.5 - half) * (i + 0.5 - half) + (j + 0.5 - half) * (j + 0.5 - half) <= half * half) {
        state.inside[c] = 1;
        state.x[c] = rest;
        state.z[c] = rest;
      }
    }
  return state;
}

/** One step, in place: diffusion between neighbouring cells of the dish,
 *  explicit; then each cell's reaction, implicit. */
export function layerStep(layer: Layer, state: LayerState): void {
  const n = layer.cells;
  const { x, z, inside, dx, dz } = state;
  const k = layer.step / (layer.cell * layer.cell);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const c = i * n + j;
      if (!inside[c]) continue;
      let sx = 0.0;
      let sz = 0.0;
      for (const m of [i > 0 ? c - n : -1, i < n - 1 ? c + n : -1, j > 0 ? c - 1 : -1, j < n - 1 ? c + 1 : -1]) {
        if (m >= 0 && inside[m]) {
          sx += x[m] - x[c];
          sz += z[m] - z[c];
        }
      }
      dx[c] = sx;
      dz[c] = sz;
    }
  for (let c = 0; c < n * n; c++) {
    if (!inside[c]) continue;
    const [nx, nz] = implicitStep(layer.f, layer.epsilon, layer.q, x[c] + k * dx[c], z[c] + k * dz[c], layer.step);
    x[c] = nx;
    z[c] = nz;
  }
  state.t += layer.step;
}

function disc(layer: Layer, state: LayerState, row: number, col: number, radius: number): number[] {
  const n = layer.cells;
  const out: number[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const c = i * n + j;
      if (state.inside[c] && (i + 0.5 - row) * (i + 0.5 - row) + (j + 0.5 - col) * (j + 0.5 - col) <= radius * radius)
        out.push(c);
    }
  return out;
}

/** A tap at `(row, col)`, in cells from the corner: the spot oxidised. */
export function layerPoke(layer: Layer, state: LayerState, row: number, col: number): void {
  for (const c of disc(layer, state, row, col, POKE_RADIUS)) state.x[c] = POKE_X;
}

/** A wipe at `(row, col)`: the spot back at rest. */
export function layerWipe(layer: Layer, state: LayerState, row: number, col: number): void {
  const rest = steadyX(layer.f, layer.q);
  for (const c of disc(layer, state, row, col, WIPE_RADIUS)) {
    state.x[c] = rest;
    state.z[c] = rest;
  }
}
