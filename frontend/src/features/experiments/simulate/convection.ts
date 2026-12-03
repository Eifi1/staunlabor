/**
 * The convection cells, in the browser: a port of
 * `backend/staunlabor/domain/experiments/convection.py` — the neutral curve and
 * its lowest point, the critical rolls' shape and time, the layer's Rayleigh
 * number and the amplitude's exact step — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the heating and the rolls answer every frame;
 * the onset is an eigenvalue problem solved in a few milliseconds, once per
 * top. Python's complex numbers are written out as pairs. There is no route,
 * and a change to the physics is made in Python first.
 */

import { G } from "./constants";

export const CALORIE_J = 4.184;
export const HEAT_CAPACITY_J_KG_K = 0.36 * CALORIE_J * 1000;

/** The engine's `Oil`. */
export interface Oil {
  viscosity_m2_s: number;
  density_kg_m3: number;
  expansion_per_k: number;
  conductivity_w_m_k: number;
  heat_capacity_j_kg_k: number;
}

function gelest(cst: number, densityGCm3: number, expansionE4: number, conductivityE4: number): Oil {
  return {
    viscosity_m2_s: cst * 1e-6,
    density_kg_m3: densityGCm3 * 1000,
    expansion_per_k: expansionE4 * 1e-4,
    conductivity_w_m_k: conductivityE4 * 1e-4 * CALORIE_J * 100,
    heat_capacity_j_kg_k: HEAT_CAPACITY_J_KG_K,
  };
}

export type OilName = "thin" | "medium" | "thick";
export type Top = "lid" | "open";

export const OILS: Record<OilName, Oil> = {
  thin: gelest(10, 0.935, 10.8, 3.2),
  medium: gelest(100, 0.966, 9.3, 3.7),
  thick: gelest(1000, 0.971, 9.3, 3.8),
};

export const TOPS: readonly Top[] = ["lid", "open"];
export const SEED = 1e-3;
export const RISEN = 0.9;
export const FADED = 600.0;
export const LEAST_DEPTH_M = 0.002;
export const MOST_DEPTH_M = 0.02;
export const MOST_HEATING_K = 40.0;
export const LEAST_WAVENUMBER = 0.5;
export const MOST_WAVENUMBER = 15.0;
export const BISECTIONS = 80;
export const SEARCH: Record<Top, [number, number]> = { lid: [2.0, 4.5], open: [1.5, 4.0] };
export const GOLDEN_WIDTH = 1e-4;
export const PARABOLAS = [1e-3, 1e-4];
export const SIMPSON_STEPS = 400;
export const SHAPE_STEPS = 40;

const SQRT3 = Math.sqrt(3);
const GOLDEN = (Math.sqrt(5) - 1) / 2;

function topOk(top: string): void {
  if (!(TOPS as readonly string[]).includes(top)) throw new Error(`the top is one of ${TOPS.join(", ")}`);
}

function wavenumberOk(a: number): void {
  if (!(a >= LEAST_WAVENUMBER && a <= MOST_WAVENUMBER)) {
    throw new Error(`rolls of wavenumber ${LEAST_WAVENUMBER} to ${MOST_WAVENUMBER} (in units of 1/d)`);
  }
}

function roots(a: number, lam: number): [number, number, number] {
  const q0 = a * Math.sqrt(lam - 1);
  const wide = 0.5 * Math.sqrt(1 + lam + lam * lam);
  const half = 0.5 * (1 + 0.5 * lam);
  return [q0, a * Math.sqrt(wide + half), a * Math.sqrt(wide - half)];
}

function even(a: number, lam: number): number {
  const [q0, q1, q2] = roots(a, lam);
  const rest = ((q1 + SQRT3 * q2) * Math.sinh(q1) + (SQRT3 * q1 - q2) * Math.sin(q2)) / (Math.cosh(q1) + Math.cos(q2));
  return q0 * Math.tan(q0 / 2) + rest;
}

function odd(a: number, lam: number): number {
  const [q0, q1, q2] = roots(a, lam);
  const rest = ((q1 + SQRT3 * q2) * Math.sinh(q1) - (SQRT3 * q1 - q2) * Math.sin(q2)) / (Math.cosh(q1) - Math.cos(q2));
  return q0 / Math.tan(q0 / 2) - rest;
}

function lambdaOf(isEven: boolean, a: number): number {
  const [k1, k2] = isEven ? [1, 2] : [2, 3];
  let lo = 1 + ((k1 * Math.PI) / a) ** 2;
  let hi = 1 + ((k2 * Math.PI) / a) ** 2;
  const inside = 1e-9 * (hi - lo);
  lo += inside;
  hi -= inside;
  const condition = isEven ? even : odd;
  const low = condition(a, lo) > 0;
  if (low === condition(a, hi) > 0) throw new Error(`no neutral roll at wavenumber ${a}`);
  for (let i = 0; i < BISECTIONS; i++) {
    const mid = 0.5 * (lo + hi);
    if (mid <= lo || mid >= hi) break;
    if (condition(a, mid) > 0 === low) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

function neutral(top: Top, a: number): number {
  if (top === "lid") return lambdaOf(true, a) ** 3 * a ** 4;
  return (lambdaOf(false, 2 * a) ** 3 * (2 * a) ** 4) / 16;
}

/** The neutral curve: the Rayleigh number at which rolls of wavenumber `a`
 *  (`k·d`) neither grow nor die. */
export function neutralRayleigh(top: Top, a: number): number {
  topOk(top);
  wavenumberOk(a);
  return neutral(top, a);
}

function least(top: Top): number {
  let [lo, hi] = SEARCH[top];
  let c = hi - GOLDEN * (hi - lo);
  let d = lo + GOLDEN * (hi - lo);
  let fc = neutral(top, c);
  let fd = neutral(top, d);
  while (hi - lo > GOLDEN_WIDTH) {
    if (fc < fd) {
      hi = d;
      d = c;
      fd = fc;
      c = hi - GOLDEN * (hi - lo);
      fc = neutral(top, c);
    } else {
      lo = c;
      c = d;
      fc = fd;
      d = lo + GOLDEN * (hi - lo);
      fd = neutral(top, d);
    }
  }
  let a = 0.5 * (lo + hi);
  for (const h of PARABOLAS) {
    const below = neutral(top, a - h);
    const here = neutral(top, a);
    const above = neutral(top, a + h);
    a -= (h * (above - below)) / (2 * (above - 2 * here + below));
  }
  return a;
}

/** The engine's `Onset`. */
export interface Onset {
  rayleigh: number;
  wavenumber: number;
  settle: number;
  prandtl_term: number;
}

// ── complex numbers, as pairs ──────────────────────────────────────────────

type Complex = [number, number];
const mul = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c];
const scale = ([a, b]: Complex, s: number): Complex => [a * s, b * s];
const cosh = ([x, y]: Complex): Complex => [Math.cosh(x) * Math.cos(y), Math.sinh(x) * Math.sin(y)];
const sinh = ([x, y]: Complex): Complex => [Math.sinh(x) * Math.cos(y), Math.cosh(x) * Math.sin(y)];

/** The principal square root, as Python's `cmath.sqrt` takes it. */
function sqrt([x, y]: Complex): Complex {
  const r = Math.hypot(x, y);
  const re = Math.sqrt((r + Math.abs(x)) / 2);
  if (x >= 0) return [re, y / (2 * re)];
  return [Math.abs(y) / (2 * re), y >= 0 ? re : -re];
}

interface Mode {
  even: boolean;
  a: number;
  rayleigh: number;
  q0: number;
  q: Complex;
  b: Complex;
  lam: number;
}

function modeOf(top: Top, a: number): Mode {
  const isEven = top === "lid";
  const wave = isEven ? a : 2 * a;
  const lam = lambdaOf(isEven, wave);
  const q0 = wave * Math.sqrt(lam - 1);
  const q = sqrt([wave * wave * (1 + lam / 2), wave * wave * ((lam * SQRT3) / 2)]);
  const half = scale(q, 0.5);
  let wall: Complex;
  let slope: Complex;
  let need: [number, number];
  if (isEven) {
    wall = cosh(half);
    slope = mul(q, sinh(half));
    need = [-Math.cos(q0 / 2), q0 * Math.sin(q0 / 2)];
  } else {
    wall = sinh(half);
    slope = mul(q, cosh(half));
    need = [-Math.sin(q0 / 2), -q0 * Math.cos(q0 / 2)];
  }
  const [m11, m12, m21, m22] = [2 * wall[0], -2 * wall[1], 2 * slope[0], -2 * slope[1]];
  const det = m11 * m22 - m12 * m21;
  const b: Complex = [(need[0] * m22 - m12 * need[1]) / det, (m11 * need[1] - m21 * need[0]) / det];
  return { even: isEven, a: wave, rayleigh: lam ** 3 * wave ** 4, q0, q, b, lam };
}

function profile(mode: Mode, height: number): [number, number, number] {
  const { q0, q, b } = mode;
  const a2l = mode.a * mode.a * mode.lam;
  const qq = mul(q, q);
  const less: Complex = [qq[0] - mode.a * mode.a, qq[1]];
  const shift = mul(less, less);
  const bq = mul(b, q);
  const bShift = mul(b, shift);
  if (mode.even) {
    const z = height - 0.5;
    const qz = scale(q, z);
    const w = Math.cos(q0 * z) + 2 * mul(b, cosh(qz))[0];
    const dw = -q0 * Math.sin(q0 * z) + 2 * mul(bq, sinh(qz))[0];
    const m2w = a2l * a2l * Math.cos(q0 * z) + 2 * mul(bShift, cosh(qz))[0];
    return [w, dw, m2w / (mode.a * mode.a * mode.rayleigh)];
  }
  const z = (1 - height) / 2;
  const qz = scale(q, z);
  const w = Math.sin(q0 * z) + 2 * mul(b, sinh(qz))[0];
  const dw = -0.5 * (q0 * Math.cos(q0 * z) + 2 * mul(bq, cosh(qz))[0]);
  const m2w = a2l * a2l * Math.sin(q0 * z) + 2 * mul(bShift, sinh(qz))[0];
  return [w, dw, (4 * m2w) / (mode.a * mode.a * mode.rayleigh)];
}

function simpson(values: number[]): number {
  const n = values.length - 1;
  let inner = 0;
  for (let k = 1; k < n; k++) inner += (k % 2 ? 4 : 2) * values[k];
  return (values[0] + inner + values[n]) / (3 * n);
}

const onsets = new Map<Top, Onset>();

/** Where the layer under `top` starts to move, and how fast its rolls answer:
 *  worked out once per top, as the engine's `lru_cache` does. */
export function onset(top: Top): Onset {
  topOk(top);
  const known = onsets.get(top);
  if (known) return known;
  const a = least(top);
  const mode = modeOf(top, a);
  const rows = Array.from({ length: SIMPSON_STEPS + 1 }, (_, k) => profile(mode, k / SIMPSON_STEPS));
  const ww = simpson(rows.map(([w]) => w * w));
  const dd = simpson(rows.map(([, dw]) => dw * dw));
  const tt = simpson(rows.map(([, , t]) => t * t));
  const wt = simpson(rows.map(([w, , t]) => w * t));
  const rayleigh = neutral(top, a);
  const found = { rayleigh, wavenumber: a, settle: tt / wt, prandtl_term: (dd + a * a * ww) / (rayleigh * a * a * tt) };
  onsets.set(top, found);
  return found;
}

/** The engine's `Shape`: the critical rolls' rising speed and warmth from the
 *  bottom to the top, each at most 1. */
export interface Shape {
  w: number[];
  theta: number[];
}

/** The engine's `max(rows, key=abs(…))`: the first of the largest. */
function largest(values: number[]): number {
  let most = values[0];
  for (const v of values) if (Math.abs(v) > Math.abs(most)) most = v;
  return most;
}

export function shape(top: Top): Shape {
  const c = onset(top);
  const mode = modeOf(top, c.wavenumber);
  const rows = Array.from({ length: SHAPE_STEPS + 1 }, (_, k) => profile(mode, k / SHAPE_STEPS));
  const wMost = largest(rows.map(([w]) => w));
  const tMost = largest(rows.map(([, , t]) => t));
  return { w: rows.map(([w]) => w / wMost), theta: rows.map(([, , t]) => t / tMost) };
}

/** The engine's `Layer`. */
export interface Layer {
  depth_m: number;
  heating_k: number;
  oil: OilName;
  top: Top;
}

function layerOk(layer: Layer): void {
  if (!(layer.depth_m >= LEAST_DEPTH_M && layer.depth_m <= MOST_DEPTH_M))
    throw new Error("the oil stands 2 to 20 mm deep");
  if (!(layer.heating_k >= 0 && layer.heating_k <= MOST_HEATING_K))
    throw new Error("the plate is 0 to 40 K warmer than the top");
  if (!(layer.oil in OILS)) throw new Error(`the oil is one of ${Object.keys(OILS).join(", ")}`);
  topOk(layer.top);
}

function diffusivityM2S(oil: Oil): number {
  return oil.conductivity_w_m_k / (oil.density_kg_m3 * oil.heat_capacity_j_kg_k);
}

function prandtl(oil: Oil): number {
  return oil.viscosity_m2_s / diffusivityM2S(oil);
}

function rayleigh(layer: Layer): number {
  const oil = OILS[layer.oil];
  return (G * oil.expansion_per_k * layer.heating_k * layer.depth_m ** 3) / (oil.viscosity_m2_s * diffusivityM2S(oil));
}

function epsilonOf(layer: Layer): number {
  return rayleigh(layer) / onset(layer.top).rayleigh - 1;
}

function onsetHeatingK(layer: Layer): number {
  return onset(layer.top).rayleigh / rayleigh({ ...layer, heating_k: 1.0 });
}

function settleS(layer: Layer): number {
  const oil = OILS[layer.oil];
  const c = onset(layer.top);
  return (c.settle * (1 + c.prandtl_term / prandtl(oil)) * layer.depth_m ** 2) / diffusivityM2S(oil);
}

export function finalAmplitude(eps: number): number {
  return eps > 0 ? Math.sqrt(eps) : 0.0;
}

/** The rolls' amplitude after `timeTau` (in τ₀) at `eps`: the amplitude
 *  equation's exact solution, never below `SEED`. */
export function step(amplitude: number, eps: number, timeTau: number): number {
  if (!(amplitude > 0)) throw new Error("the rolls' amplitude is positive: a disturbance is always there");
  if (timeTau < 0) throw new Error("time runs forward");
  const exponent = -2 * eps * timeTau;
  if (exponent > FADED) return SEED;
  const fade = Math.exp(exponent);
  const gained = eps === 0 ? 2 * timeTau : -Math.expm1(exponent) / eps;
  const inverse = fade / (amplitude * amplitude) + gained;
  return Math.max(SEED, 1 / Math.sqrt(inverse));
}

function riseS(layer: Layer): number | null {
  const eps = epsilonOf(layer);
  if (eps <= 0) return null;
  const u0 = SEED * SEED;
  const target = RISEN * RISEN * eps;
  if (target <= u0) return 0.0;
  return (settleS(layer) * Math.log((RISEN * RISEN * (eps - u0)) / ((1 - RISEN * RISEN) * u0))) / (2 * eps);
}

/** The engine's `ConvectionFigures`. */
export interface ConvectionFigures {
  rayleigh: number;
  critical: number;
  epsilon: number;
  onset_k: number;
  wavenumber: number;
  pair_width_m: number;
  settle_s: number;
  rise_s: number | null;
  final: number;
  prandtl: number;
  diffusivity_m2_s: number;
}

export function figures(layer: Layer): ConvectionFigures {
  layerOk(layer);
  const oil = OILS[layer.oil];
  const c = onset(layer.top);
  const eps = epsilonOf(layer);
  return {
    rayleigh: rayleigh(layer),
    critical: c.rayleigh,
    epsilon: eps,
    onset_k: onsetHeatingK(layer),
    wavenumber: c.wavenumber,
    pair_width_m: (2 * Math.PI * layer.depth_m) / c.wavenumber,
    settle_s: settleS(layer),
    rise_s: riseS(layer),
    final: finalAmplitude(eps),
    prandtl: prandtl(oil),
    diffusivity_m2_s: diffusivityM2S(oil),
  };
}
