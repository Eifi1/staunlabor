/**
 * The ring the water holds, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/du_nouy_ring.py` — the liquids and
 * their capillary length, the thin-ring rule and the ring's weight, the
 * Young–Laplace surfaces shot by Runge–Kutta and tabulated over the angle at
 * which each leaves the wire, the pull as the weight of the liquid held, the
 * tear and the greatest pull, the surfaces for the drawing, Zuidema and Waters'
 * factor and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader lifts the ring frame by frame and moves the sliders, and
 * the film, its pull and the chart follow at once; a ring is solved in some
 * tens of milliseconds. Not ported: the page's start, which comes with the
 * defaults. A change to the model is made in Python first.
 */

export const G = 9.80665;
export const IAPWS_B_N_M = 0.2358;
export const IAPWS_SMALL_B = -0.625;
export const IAPWS_MU = 1.256;
export const CRITICAL_K = 647.096;
export const ROOM_K = 293.15;
export const COLDEST_K = 248.15;
export const WATER_KG_M3 = 998.2071;
export const ETHANOL_KG_M3 = 789.45;
export const GLYCEROL_KG_M3 = 1261.0;
export const PLATINUM_KG_M3 = 21_452.0;
export const SOAP_N_M = 0.03;
export const ETHANOL_N_M = 0.02227;
export const GLYCEROL_N_M = 0.063;
export const ZW_A = 0.725;
export const ZW_B = 0.0009075;
export const ZW_C0 = 0.04534;
export const ZW_C1 = 1.679;
export const RADIUS_M = [0.004, 0.05] as const;
export const WIRE_M = [0.00005, 0.0005] as const;
export const STEP = 0.04;
export const FAR = 5.0;
export const AXIS = 1e-3;
export const NODES = 48;
export const REACH = 1.25;
export const SAMPLES = 64;
export const HALVINGS = 64;
export const GOLDEN = 40;
export const ROOT_TOLERANCE = 1e-12;
export const ROOT_STEPS = 100;

export type LiquidName = "water" | "soap" | "ethanol" | "glycerol";

/** The engine's `Liquid`. */
export interface Liquid {
  tension_n_m: number;
  density_kg_m3: number;
}

/** IAPWS's `σ = B·τ^μ·(1 + b·τ)`, `τ = 1 − T/T_c`: 72.74 mN/m at 20 °C. */
export function waterTensionNM(tempK: number): number {
  if (!(Number.isFinite(tempK) && COLDEST_K <= tempK && tempK < CRITICAL_K)) {
    throw new Error("the formula holds from −25 °C to the critical point");
  }
  const tau = 1 - tempK / CRITICAL_K;
  return IAPWS_B_N_M * tau ** IAPWS_MU * (1 + IAPWS_SMALL_B * tau);
}

/** The engine's `LIQUIDS`, at 20 °C. */
export const LIQUIDS: Record<LiquidName, Liquid> = {
  water: { tension_n_m: waterTensionNM(ROOM_K), density_kg_m3: WATER_KG_M3 },
  soap: { tension_n_m: SOAP_N_M, density_kg_m3: WATER_KG_M3 },
  ethanol: { tension_n_m: ETHANOL_N_M, density_kg_m3: ETHANOL_KG_M3 },
  glycerol: { tension_n_m: GLYCEROL_N_M, density_kg_m3: GLYCEROL_KG_M3 },
};

/** The engine's `Ring`: from the axis to the wire's middle, the wire's radius (m), the liquid. */
export interface Ring {
  radius_m: number;
  wire_m: number;
  liquid: LiquidName;
}

/** The engine's `Ring.__post_init__`: the same bounds, the same refusals. */
export function checkRing(ring: Ring): void {
  const within = (x: number, [lo, hi]: readonly [number, number]) => Number.isFinite(x) && lo <= x && x <= hi;
  if (!within(ring.radius_m, RADIUS_M)) throw new Error("the ring is 4 to 50 mm in radius");
  if (!within(ring.wire_m, WIRE_M)) throw new Error("the wire is 0.05 to 0.5 mm in radius");
  if (!(ring.liquid in LIQUIDS)) throw new Error("the liquid is water, soap, ethanol or glycerol");
}

/** `a = √(γ/(ρ·g))`. */
export function capillaryM(ring: Ring): number {
  const liquid = LIQUIDS[ring.liquid];
  return Math.sqrt(liquid.tension_n_m / (liquid.density_kg_m3 * G));
}

/** `4π·R·γ`: two edges of film, each standing straight up. */
export function idealN(ring: Ring): number {
  return 4 * Math.PI * ring.radius_m * LIQUIDS[ring.liquid].tension_n_m;
}

/** The platinum ring's weight, `ρ·g·2π·R·π·r²`. */
function weightN(ring: Ring): number {
  return PLATINUM_KG_M3 * G * 2 * Math.PI * ring.radius_m * Math.PI * ring.wire_m ** 2;
}

/** Zuidema and Waters' `f = a + √((4b/π²)·(1/R²)·(P/(D − d)) + C)` in cm, dyn/cm, g/cm³; null without a root. */
export function zuidemaWaters(ring: Ring, apparentNM: number): number | null {
  const radiusCm = ring.radius_m * 100;
  const density = LIQUIDS[ring.liquid].density_kg_m3 / 1000;
  const c = ZW_C0 - (ZW_C1 * ring.wire_m) / ring.radius_m;
  const root = ((4 * ZW_B) / Math.PI ** 2 / radiusCm ** 2) * ((apparentNM * 1000) / density) + c;
  return root >= 0 ? ZW_A + Math.sqrt(root) : null;
}

// ── the Young–Laplace shooting, in capillary lengths ─────────────────────────

/** `I_n(x)` by its power series (n = 0, 1, 2). */
function besselI(n: number, x: number): number {
  let term = (x / 2) ** n / [1, 1, 2][n];
  let total = term;
  let k = 0;
  while (term > 1e-17 * total) {
    k += 1;
    term *= (x / 2) ** 2 / (k * (k + n));
    total += term;
  }
  return total;
}

/** `K₁/K₀` and `K₂/K₀` from Abramowitz & Stegun 9.8.6 and 9.8.8 (`x ≥ 2`). */
function kRatios(x: number): [number, number] {
  const t = 2 / x;
  const k0 =
    1.25331414 +
    t * (-0.07832358 + t * (0.02189568 + t * (-0.01062446 + t * (0.00587872 + t * (-0.0025154 + t * 0.00053208)))));
  const k1 =
    1.25331414 +
    t * (0.23498619 + t * (-0.0365562 + t * (0.01504268 + t * (-0.00780353 + t * (0.00325614 - t * 0.00068245)))));
  const r1 = k1 / k0;
  return [r1, 1 + (2 * r1) / x];
}

/** `[x, z, ψ, J]` along a surface. */
type State = readonly [number, number, number, number];

/** One Runge–Kutta step of `x′ = cos ψ, z′ = sin ψ, ψ′ = z − sin ψ/x, J′ = x²·sin ψ`. */
function rk4(y: State, h: number): State {
  const [x, z, p, j] = y;
  const s1 = Math.sin(p);
  const c1 = Math.cos(p);
  const x2 = x + (h / 2) * c1;
  const z2 = z + (h / 2) * s1;
  const p2 = p + (h / 2) * (z - s1 / x);
  const s2 = Math.sin(p2);
  const c2 = Math.cos(p2);
  const x3 = x + (h / 2) * c2;
  const z3 = z + (h / 2) * s2;
  const p3 = p + (h / 2) * (z2 - s2 / x2);
  const s3 = Math.sin(p3);
  const c3 = Math.cos(p3);
  const x4 = x + h * c3;
  const z4 = z + h * s3;
  const p4 = p + h * (z3 - s3 / x3);
  const s4 = Math.sin(p4);
  const c4 = Math.cos(p4);
  return [
    x + (h / 6) * (c1 + 2 * c2 + 2 * c3 + c4),
    z + (h / 6) * (s1 + 2 * s2 + 2 * s3 + s4),
    p + (h / 6) * (z - s1 / x + 2 * (z2 - s2 / x2) + 2 * (z3 - s3 / x3) + (z4 - s4 / x4)),
    j + (h / 6) * (x * x * s1 + 2 * x2 * x2 * s2 + 2 * x3 * x3 * s3 + x4 * x4 * s4),
  ];
}

/** Where a surface of the family `u` starts: outside (+1) on `K₀`, inside (−1) on `I₀`. */
function start(side: number, u: number, bigR: number): State {
  const z = Math.exp(u);
  if (side > 0) {
    const x = bigR + FAR;
    const [r1, r2] = kRatios(x);
    return [x, z, Math.atan(-z * r1), z * x * x * r2];
  }
  const x = Math.max(bigR - FAR, AXIS);
  const i0 = besselI(0, x);
  const i1 = besselI(1, x);
  const i2 = besselI(2, x);
  return [x, z, Math.atan((z * i1) / i0), (z * x * x * i2) / i0];
}

const passed = (side: number, psi: number, target: number) => (side > 0 ? psi <= target : psi >= target);

/** March until the slope is `target`, the last step cut by Newton's rule; null if the surface leaves first. */
function toAngle(side: number, y0: State, target: number, bigR: number, path?: State[]): State | null {
  const h = -STEP * side;
  let y = y0;
  for (let n = 0; n < Math.trunc((FAR + 8) / STEP); n++) {
    path?.push(y);
    const nxt = rk4(y, h);
    if (passed(side, nxt[2], target)) {
      let cut = (target - y[2]) / (y[1] - Math.sin(y[2]) / y[0]);
      for (let i = 0; i < 4; i++) {
        const at = rk4(y, cut);
        cut += (target - at[2]) / (at[1] - Math.sin(at[2]) / at[0]);
      }
      return rk4(y, cut);
    }
    const inside = side > 0 ? bigR - 1 < nxt[0] && nxt[0] < bigR + FAR + 1 : 0 < nxt[0] && nxt[0] < bigR + 1;
    if (!inside || !(-2 < nxt[1] && nxt[1] < 50)) return null;
    y = nxt;
  }
  return null;
}

/** How far outwards of the ring the wire's centre would sit (−∞ where never so steep). */
function miss(side: number, u: number, psi: number, bigR: number, smallR: number): [number, State | null] {
  const y = toAngle(side, start(side, u, bigR), psi, bigR);
  if (y === null) return [-Infinity, null];
  return [side * (y[0] + smallR * Math.sin(psi) - bigR), y];
}

/** A bracket round `u` where `g` changes sign, stepped from `guess`. */
function bracket(g: (u: number) => number, guess: number): [number, number, number, number] {
  let lo = guess;
  let gLo = g(lo);
  let hi = lo;
  let gHi = gLo;
  for (let n = 0; n < 60; n++) {
    if (gLo < 0 && gHi >= 0) return [lo, gLo, hi, gHi];
    if (gHi < 0) {
      [lo, gLo, hi] = [hi, gHi, hi + 1.0];
      gHi = g(hi);
    } else {
      [hi, gHi, lo] = [lo, gLo, lo - 1.0];
      gLo = g(lo);
    }
  }
  throw new Error("no surface leaves the wire at that angle");
}

/** The family's `u` whose surface leaves the wire at `psi`: the Illinois rule in the bracket. */
function shoot(side: number, psi: number, bigR: number, smallR: number, guess: number): [number, State] {
  const g = (u: number) => miss(side, u, psi, bigR, smallR)[0];
  let [lo, gLo, hi, gHi] = bracket(g, guess);
  let kept = 0;
  for (let n = 0; n < ROOT_STEPS; n++) {
    if (hi - lo <= ROOT_TOLERANCE * Math.max(1.0, Math.abs(lo))) break;
    let mid = (lo + hi) / 2;
    if (Number.isFinite(gLo)) {
      mid = hi - (gHi * (hi - lo)) / (gHi - gLo);
      if (!(lo < mid && mid < hi)) mid = (lo + hi) / 2;
    }
    const gMid = g(mid);
    if (gMid < 0) {
      [lo, gLo] = [mid, gMid];
      if (kept === -1) gHi /= 2;
      kept = -1;
    } else {
      [hi, gHi] = [mid, gMid];
      if (kept === 1 && Number.isFinite(gLo)) gLo /= 2;
      kept = 1;
    }
  }
  const [, y] = miss(side, hi, psi, bigR, smallR);
  if (y === null) throw new Error("no surface leaves the wire at that angle");
  return [hi, y];
}

// ── each side's table over the angle at which it leaves the wire ─────────────

/** The engine's `Side` (its shooting parameters too, the flat node's as −∞). */
export interface Side {
  psi: number[];
  height: number[];
  volume: number[];
  shot: number[];
  top: [number, number];
  reach: number;
}

/** The derivative at node `k`, per node: centred, one-sided at the ends. */
function slope(values: number[], k: number): number {
  if (k === 0) return values[1] - values[0];
  if (k === values.length - 1) return values[k] - values[k - 1];
  return (values[k + 1] - values[k - 1]) / 2;
}

/** Cubic Hermite between nodes `k` and `k + 1` at `t` in [0, 1]. */
function cubic(values: number[], k: number, t: number): number {
  const t2 = t * t;
  const t3 = t * t * t;
  return (
    (2 * t3 - 3 * t2 + 1) * values[k] +
    (t3 - 2 * t2 + t) * slope(values, k) +
    (-2 * t3 + 3 * t2) * values[k + 1] +
    (t3 - t2) * slope(values, k + 1)
  );
}

/** The first index of the greatest value. */
const highest = (values: number[]) => values.reduce((best, v, k) => (v > values[best] ? k : best), 0);

/** Where the interpolated heights are greatest: the last node, or a golden search round the highest. */
function top(height: number[]): [number, number] {
  const last = height.length - 1;
  const m = highest(height);
  if (m === last) return [last - 1, 1.0];
  let lo = Math.max(0.0, m - 1.0);
  let hi = m + 1.0;
  const at = (s: number) => {
    const k = Math.min(Math.trunc(s), last - 1);
    return cubic(height, k, s - k);
  };
  const ratio = (Math.sqrt(5) - 1) / 2;
  let a = hi - ratio * (hi - lo);
  let b = lo + ratio * (hi - lo);
  let fa = at(a);
  let fb = at(b);
  for (let n = 0; n < GOLDEN; n++) {
    if (fa < fb) {
      [lo, a, fa] = [a, b, fb];
      b = lo + ratio * (hi - lo);
      fb = at(b);
    } else {
      [hi, b, fb] = [b, a, fa];
      a = hi - ratio * (hi - lo);
      fa = at(a);
    }
  }
  const s = (lo + hi) / 2;
  const k = Math.min(Math.trunc(s), last - 1);
  return [k, s - k];
}

/** Shoot the family node by node until its height has fallen for two nodes, or passed `stop` for two. */
function side(sideOf: number, bigR: number, smallR: number, stop = Infinity): Side {
  const d = Math.PI / NODES;
  const psi = [0.0];
  const height = [-smallR];
  const volume = [0.0];
  const shot = [-Infinity];
  for (let k = 1; k <= Math.trunc(REACH * NODES); k++) {
    const angle = -sideOf * k * d;
    const guess = k > 1 ? shot[shot.length - 1] : Math.log(d) - FAR;
    let found: [number, State];
    try {
      found = shoot(sideOf, angle, bigR, smallR, guess);
    } catch {
      break;
    }
    const [u, y] = found;
    psi.push(angle);
    height.push(y[1] - smallR * Math.cos(angle));
    volume.push(y[3]);
    shot.push(u);
    const n = height.length;
    if (
      n > 3 &&
      ((height[n - 1] < height[n - 2] && height[n - 2] < height[n - 3]) ||
        Math.min(height[n - 2], height[n - 1]) > stop)
    )
      break;
  }
  const t = top(height);
  return { psi, height, volume, shot, top: t, reach: cubic(height, t[0], t[1]) };
}

/** Where on the rising part of `table` the height is `h`: the interval and the share of it. */
function locate(table: Side, h: number): [number, number] {
  const [topK, topT] = table.top;
  for (let k = 0; k <= topK; k++) {
    const end = k === topK ? topT : 1.0;
    if (k < topK && cubic(table.height, k, end) < h) continue;
    let lo = 0.0;
    let hi = end;
    for (let n = 0; n < HALVINGS; n++) {
      const mid = (lo + hi) / 2;
      if (cubic(table.height, k, mid) < h) lo = mid;
      else hi = mid;
    }
    return [k, (lo + hi) / 2];
  }
  throw new Error("the ring is higher than the film reaches");
}

/** `∫ x² dz` along the wire's section to the angle `theta`. */
function wireJ(bigR: number, smallR: number, theta: number): number {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  return smallR * (bigR ** 2 * s + bigR * smallR * (theta + s * c) + smallR ** 2 * (s - s ** 3 / 3));
}

/** The engine's `Solution`: both families, the tear and the greatest pull (in capillary lengths). */
export interface Solution {
  ring: Ring;
  capillary_m: number;
  big_r: number;
  small_r: number;
  outer: Side;
  inner: Side;
  tear: number;
  top: number;
  top_volume: number;
}

/** Both surfaces at the ring's height `h`: their angles at the wire and volume integrals. */
function angles(sol: Solution, h: number): [number, number, number, number] {
  const out: number[] = [];
  for (const table of [sol.outer, sol.inner]) {
    const [k, t] = locate(table, h);
    out.push(table.psi[k] + t * (table.psi[k + 1] - table.psi[k]));
    out.push(cubic(table.volume, k, t));
  }
  return [out[0], out[1], out[2], out[3]];
}

/** `V = π·∮ x² dz`, in capillary lengths cubed. */
function volume(sol: Solution, h: number): number {
  const [psiO, jO, psiI, jI] = angles(sol, h);
  const wire = wireJ(sol.big_r, sol.small_r, psiI - 1.5 * Math.PI) - wireJ(sol.big_r, sol.small_r, psiO + Math.PI / 2);
  return Math.PI * (jO + wire - jI);
}

/** The ring's two families, the tear and the greatest pull. */
export function solve(ring: Ring): Solution {
  checkRing(ring);
  const a = capillaryM(ring);
  const bigR = ring.radius_m / a;
  const smallR = ring.wire_m / a;
  const outer = side(1, bigR, smallR);
  const inner = side(-1, bigR, smallR, outer.reach);
  const tear = Math.min(outer.reach, inner.reach);
  const sol: Solution = {
    ring,
    capillary_m: a,
    big_r: bigR,
    small_r: smallR,
    outer,
    inner,
    tear,
    top: 0,
    top_volume: 0,
  };
  const span = tear + smallR;
  const heights = Array.from({ length: SAMPLES + 1 }, (_, k) => -smallR + (span * k) / SAMPLES);
  const values = heights.map((h) => volume(sol, h));
  const best = highest(values);
  let lo = heights[Math.max(best - 1, 0)];
  let hi = heights[Math.min(best + 1, SAMPLES)];
  const ratio = (Math.sqrt(5) - 1) / 2;
  let a1 = hi - ratio * (hi - lo);
  let b1 = lo + ratio * (hi - lo);
  let fa = volume(sol, a1);
  let fb = volume(sol, b1);
  for (let n = 0; n < GOLDEN; n++) {
    if (fa < fb) {
      [lo, a1, fa] = [a1, b1, fb];
      b1 = lo + ratio * (hi - lo);
      fb = volume(sol, b1);
    } else {
      [hi, b1, fb] = [b1, a1, fa];
      a1 = hi - ratio * (hi - lo);
      fa = volume(sol, a1);
    }
  }
  const best1 = (lo + hi) / 2;
  return { ...sol, top: best1, top_volume: volume(sol, best1) };
}

/** The ring's height in capillary lengths; the tear's own, a last bit over through metres, is the tear's. */
function heightOf(sol: Solution, heightM: number): number {
  const h = heightM / sol.capillary_m;
  if (Number.isFinite(h) && sol.tear < h && h <= sol.tear * (1 + 1e-12)) return sol.tear;
  if (!(Number.isFinite(h) && -sol.small_r <= h && h <= sol.tear)) {
    throw new Error("the ring's middle is from a wire radius under the level to where the film tears");
  }
  return h;
}

/** What the film pulls with the ring's middle `heightM` above the level: `γ·a·V̂`. */
export function pullN(sol: Solution, heightM: number): number {
  return LIQUIDS[sol.ring.liquid].tension_n_m * sol.capillary_m * volume(sol, heightOf(sol, heightM));
}

/** The engine's `Profile`: both surfaces in metres, the outer from the wire out, the inner from the axis in. */
export interface Profile {
  outer: [number, number][];
  inner: [number, number][];
  outer_theta: number;
  inner_theta: number;
}

/** One surface's points (in capillary lengths) at the ring's height `h`, and its angle at the wire. */
function surface(sol: Solution, sideOf: number, h: number): [[number, number][], number] {
  const table = sideOf > 0 ? sol.outer : sol.inner;
  const [k, t] = locate(table, h);
  const psi = table.psi[k] + t * (table.psi[k + 1] - table.psi[k]);
  if (Math.abs(psi) < 1e-9) {
    const from = sideOf > 0 ? sol.big_r + FAR : 0.0;
    return [
      [
        [from, 0.0],
        [sol.big_r, 0.0],
      ],
      psi,
    ];
  }
  const guess = k === 0 ? table.shot[k + 1] : table.shot[k] + t * (table.shot[k + 1] - table.shot[k]);
  const [u] = shoot(sideOf, psi, sol.big_r, sol.small_r, guess);
  const path: State[] = [];
  const first = start(sideOf, u, sol.big_r);
  const end = toAngle(sideOf, first, psi, sol.big_r, path);
  if (end === null) throw new Error("no surface leaves the wire at that angle");
  let points: [number, number][] = path.filter((_, n) => n % 2 === 0).map((y) => [y[0], y[1]]);
  points.push([end[0], end[1]]);
  if (sideOf < 0) {
    // From the axis to where the shot starts, the linearised surface `z ∝ I₀(x)`.
    const rise = besselI(0, first[0]);
    const reach = first[0] > AXIS ? 8 : 1;
    const axis = Array.from({ length: reach }, (_, j): [number, number] => [
      (first[0] * j) / reach,
      (first[1] * besselI(0, (first[0] * j) / reach)) / rise,
    ]);
    points = [...axis, ...points];
  }
  return [points, psi];
}

/** Both surfaces at the ring's height `heightM`, for the drawing. */
export function profile(sol: Solution, heightM: number): Profile {
  const h = heightOf(sol, heightM);
  const a = sol.capillary_m;
  const [outer, psiO] = surface(sol, 1, h);
  const [inner, psiI] = surface(sol, -1, h);
  return {
    outer: [...outer].reverse().map(([x, z]) => [x * a, z * a]),
    inner: inner.map(([x, z]) => [x * a, z * a]),
    outer_theta: psiO + Math.PI / 2,
    inner_theta: psiI + Math.PI / 2,
  };
}

/** The engine's `TensionFigures`. */
export interface TensionFigures {
  tension_n_m: number;
  density_kg_m3: number;
  capillary_m: number;
  ideal_n: number;
  weight_n: number;
  greatest_n: number;
  greatest_m: number;
  tear_m: number;
  tear_n: number;
  apparent_n_m: number;
  factor: number;
  zw_factor: number | null;
  zw_tension_n_m: number | null;
  held_ml: number;
  shape: number;
  ratio: number;
}

/** The page's numbers for one solved ring. */
export function figures(sol: Solution): TensionFigures {
  const { ring } = sol;
  const a = sol.capillary_m;
  const liquid = LIQUIDS[ring.liquid];
  const greatest = liquid.tension_n_m * a * sol.top_volume;
  const apparent = greatest / (4 * Math.PI * ring.radius_m);
  const zw = zuidemaWaters(ring, apparent);
  const held = greatest / (liquid.density_kg_m3 * G);
  return {
    tension_n_m: liquid.tension_n_m,
    density_kg_m3: liquid.density_kg_m3,
    capillary_m: a,
    ideal_n: idealN(ring),
    weight_n: weightN(ring),
    greatest_n: greatest,
    greatest_m: sol.top * a,
    tear_m: sol.tear * a,
    tear_n: liquid.tension_n_m * a * volume(sol, sol.tear),
    apparent_n_m: apparent,
    factor: liquid.tension_n_m / apparent,
    zw_factor: zw,
    zw_tension_n_m: zw === null ? null : zw * apparent,
    held_ml: held * 1e6,
    shape: ring.radius_m ** 3 / held,
    ratio: ring.radius_m / ring.wire_m,
  };
}

/** One straight edge's pull over `γ`: `(z/a)·√(1 − z²/(4a²))`, most at `√2·a`, gone at `2a`. */
export function edgeShare(heightA: number): number {
  if (!(Number.isFinite(heightA) && 0 <= heightA && heightA <= 2)) {
    throw new Error("a straight edge stands from the level up to two capillary lengths");
  }
  return heightA * Math.sqrt(1 - heightA ** 2 / 4);
}

/** The pull from the start to the tear at `points + 1` heights (m, N), and two straight edges' beside it. */
export function curve(sol: Solution, points: number): [number, number, number][] {
  if (!(Number.isInteger(points) && 1 <= points && points <= 1000)) throw new Error("a curve has 1 to 1000 steps");
  const a = sol.capillary_m;
  const low = -sol.small_r;
  const tension = LIQUIDS[sol.ring.liquid].tension_n_m;
  const ideal = idealN(sol.ring);
  return Array.from({ length: points + 1 }, (_, k) => {
    const h = low + ((sol.tear - low) * k) / points;
    const edges = 0 <= h && h <= 2 ? ideal * edgeShare(h) : 0.0;
    return [h * a, tension * a * volume(sol, h), edges];
  });
}
