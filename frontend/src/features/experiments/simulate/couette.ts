/**
 * Vortices in the gap, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/taylor_couette.py` — Couette's flow
 * between the cylinders, Rayleigh's criterion and his line, and the onset of
 * Taylor's rings: the linearised equations shot across the gap by Runge–Kutta,
 * the determinant's first change of sign above Rayleigh's bound by a scan and
 * the Illinois rule, the least over the wavenumber by Brent's search; the
 * rings' shape across the gap; the line in the plane of the two Reynolds
 * numbers — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns both cylinders and changes the inner one, and the
 * drawing, the onset and the line follow at once. Only the four arithmetic
 * operations and square roots, in the engine's order, so the port lands on the
 * engine's numbers. Not ported: the exhibit's cylinders and the page's start,
 * which the page takes from the defaults, and Rayleigh's `Φ` at a place, of
 * which the page shows only the criterion (`rayleigh_stable`). A change to the
 * model is made in Python first.
 */

export const LEAST_RATIO = 0.5;
export const MOST_RATIO = 0.99;
export const MOST_RPM = 10_000.0;
export const MOST_RE = 20_000.0;
export const STEPS = 80;
export const K_LEAST = 1.0;
export const K_MOST = 12.0;
export const K_TOLERANCE = 1e-6;
export const RPM = (2 * Math.PI) / 60;
export const AT_ONSET = 1e-9;
const FIRST = 4.0;
const GROWTH = 1.5;
const HINTED = 0.8;

/** The engine's `Cylinders`: the radii, the water's height, its viscosity. */
export interface Cylinders {
  inner_radius_m: number;
  outer_radius_m: number;
  height_m: number;
  viscosity_m2_s: number;
}

/** The engine's `Onset`: the inner Reynolds number and the wavenumber over the gap. */
export interface Onset {
  re_inner: number;
  wavenumber: number;
}

/** The engine's `CouetteFigures`. */
export interface CouetteFigures {
  radius_ratio: number;
  gap_m: number;
  re_inner: number;
  re_outer: number;
  speed_ratio: number | null;
  rayleigh_stable: boolean;
  onset_re: number;
  onset_rpm: number;
  wavenumber: number;
  ring_m: number;
  rings_in_height: number;
  rings: boolean;
}

/** The engine's `Cylinders.__post_init__`: the same bounds, the same refusals. */
export function checkCylinders(cylinders: Cylinders): void {
  const { inner_radius_m, outer_radius_m, height_m, viscosity_m2_s } = cylinders;
  if (!(outer_radius_m >= 0.005 && outer_radius_m <= 1)) throw new Error("the outer cylinder is 5 mm to 1 m in radius");
  const ratio = inner_radius_m / outer_radius_m;
  if (!(Number.isFinite(ratio) && ratio >= LEAST_RATIO && ratio <= MOST_RATIO)) {
    throw new Error(`the inner radius is ${LEAST_RATIO} to ${MOST_RATIO} of the outer`);
  }
  if (!(height_m >= 0.01 && height_m <= 2)) throw new Error("the water stands 1 cm to 2 m tall");
  if (!(viscosity_m2_s >= 1e-7 && viscosity_m2_s <= 1e-3)) {
    throw new Error("the liquid's viscosity is 0.1 to 1000 mm²/s");
  }
}

export function radiusRatio(cylinders: Cylinders): number {
  return cylinders.inner_radius_m / cylinders.outer_radius_m;
}

export function gapM(cylinders: Cylinders): number {
  return cylinders.outer_radius_m - cylinders.inner_radius_m;
}

function turnsOk(innerRpm: number, outerRpm: number): void {
  if (!(Number.isFinite(innerRpm) && innerRpm >= 0 && innerRpm <= MOST_RPM)) {
    throw new Error(`the inner cylinder turns forwards, at most ${MOST_RPM} turns a minute, or stands`);
  }
  if (!(Number.isFinite(outerRpm) && Math.abs(outerRpm) <= MOST_RPM)) {
    throw new Error(`the outer cylinder turns at most ${MOST_RPM} turns a minute either way`);
  }
}

/** `Re₁ = Ω₁·R₁·d/ν` and `Re₂ = Ω₂·R₂·d/ν`. */
export function reynolds(cylinders: Cylinders, innerRpm: number, outerRpm: number): [number, number] {
  turnsOk(innerRpm, outerRpm);
  const d = gapM(cylinders);
  const nu = cylinders.viscosity_m2_s;
  return [(innerRpm * RPM * cylinders.inner_radius_m * d) / nu, (outerRpm * RPM * cylinders.outer_radius_m * d) / nu];
}

/** The inner cylinder's turns a minute at the inner Reynolds number `reInner`. */
export function innerRpmAt(cylinders: Cylinders, reInner: number): number {
  return (reInner * cylinders.viscosity_m2_s) / (cylinders.inner_radius_m * gapM(cylinders)) / RPM;
}

/** Couette's `A` (1/s) and `B` (m²/s): `v(r) = A·r + B/r`. */
export function profile(cylinders: Cylinders, innerRpm: number, outerRpm: number): [number, number] {
  turnsOk(innerRpm, outerRpm);
  const w1 = innerRpm * RPM;
  const w2 = outerRpm * RPM;
  const r1 = cylinders.inner_radius_m * cylinders.inner_radius_m;
  const r2 = cylinders.outer_radius_m * cylinders.outer_radius_m;
  return [(w2 * r2 - w1 * r1) / (r2 - r1), ((w1 - w2) * r1 * r2) / (r2 - r1)];
}

function within(cylinders: Cylinders, r: number): void {
  if (!(r >= cylinders.inner_radius_m && r <= cylinders.outer_radius_m)) {
    throw new Error("a place in the water lies between the walls");
  }
}

export function speedMS(cylinders: Cylinders, innerRpm: number, outerRpm: number, r: number): number {
  within(cylinders, r);
  const [a, b] = profile(cylinders, innerRpm, outerRpm);
  return a * r + b / r;
}

/** Where the water stands still, `√(−B/A)`, turned against each other; null otherwise. */
export function nodalRadiusM(cylinders: Cylinders, innerRpm: number, outerRpm: number): number | null {
  const [a, b] = profile(cylinders, innerRpm, outerRpm);
  if (innerRpm === 0 || outerRpm >= 0) return null;
  return Math.sqrt(-b / a);
}

function ratioOk(eta: number): void {
  if (!(Number.isFinite(eta) && eta >= LEAST_RATIO && eta <= MOST_RATIO)) {
    throw new Error(`the radius ratio is ${LEAST_RATIO} to ${MOST_RATIO}`);
  }
}

function outerOk(reOuter: number): void {
  if (!(Number.isFinite(reOuter) && Math.abs(reOuter) <= MOST_RE)) {
    throw new Error(`the outer Reynolds number is at most ${MOST_RE} either way`);
  }
}

export function rayleighStable(eta: number, reOuter: number, reInner: number): boolean {
  return reInner <= 0 || reInner * eta <= reOuter;
}

export function rayleighBound(eta: number, reOuter: number): number {
  return Math.max(0.0, reOuter / eta);
}

function base(eta: number, reOuter: number, reInner: number): [number, number, number, number] {
  const x1 = eta / (1 - eta);
  const x2 = 1 / (1 - eta);
  const w1 = reInner / x1;
  const w2 = reOuter / x2;
  const s1 = x1 * x1;
  const s2 = x2 * x2;
  return [x1, x2, (w2 * s2 - w1 * s1) / (s2 - s1), ((w1 - w2) * s1 * s2) / (s2 - s1)];
}

/** The engine's `_slopes`: six equations for three solutions at once. */
function slopes(y: readonly number[], x: number, kk: number, a: number, b: number): number[] {
  const inv = 1 / x;
  const c = inv * inv + kk;
  const twiceOmegaKk = 2 * (a + b * inv * inv) * kk;
  const out = new Array<number>(18).fill(0);
  for (let j = 0; j < 18; j += 6) {
    const [u, du, g, dg, v, dv] = [y[j], y[j + 1], y[j + 2], y[j + 3], y[j + 4], y[j + 5]];
    out[j] = du;
    out[j + 1] = g - du * inv + c * u;
    out[j + 2] = dg;
    out[j + 3] = twiceOmegaKk * v - dg * inv + c * g;
    out[j + 4] = dv;
    out[j + 5] = 2 * a * u - dv * inv + c * v;
  }
  return out;
}

const nudged = (y: readonly number[], by: number, slope: readonly number[]) =>
  y.map((value, n) => value + by * slope[n]);

/** The engine's `_shoot`: the three solutions' `(u, u', v')` at the outer wall, and each one's `u` at every step. */
function shoot(eta: number, reOuter: number, reInner: number, k: number): { ends: number[][]; kept: number[][] } {
  const [x1, x2, a, b] = base(eta, reOuter, reInner);
  const h = (x2 - x1) / STEPS;
  const kk = k * k;
  let y = new Array<number>(18).fill(0);
  y[2] = 1.0;
  y[9] = 1.0;
  y[17] = 1.0;
  const kept = [[0.0], [0.0], [0.0]];
  for (let i = 0; i < STEPS; i++) {
    const x = x1 + i * h;
    const k1 = slopes(y, x, kk, a, b);
    const k2 = slopes(nudged(y, 0.5 * h, k1), x + 0.5 * h, kk, a, b);
    const k3 = slopes(nudged(y, 0.5 * h, k2), x + 0.5 * h, kk, a, b);
    const k4 = slopes(nudged(y, h, k3), x + h, kk, a, b);
    y = y.map((value, n) => value + (h / 6) * (k1[n] + 2 * k2[n] + 2 * k3[n] + k4[n]));
    for (let j = 0; j < 3; j++) kept[j].push(y[6 * j]);
  }
  return { ends: [0, 1, 2].map((j) => [y[6 * j], y[6 * j + 1], y[6 * j + 4]]), kept };
}

function wavenumberOk(k: number): void {
  if (!(Number.isFinite(k) && k >= K_LEAST && k <= K_MOST)) {
    throw new Error(`the wavenumber is ${K_LEAST} to ${K_MOST} over the gap`);
  }
}

export function neutralDet(eta: number, reOuter: number, reInner: number, k: number): number {
  ratioOk(eta);
  outerOk(reOuter);
  wavenumberOk(k);
  const [[a, b, c], [d, e, f], [g, h, i]] = shoot(eta, reOuter, reInner, k).ends;
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

function illinois(eta: number, reOuter: number, k: number, lo: number, ends: [number, number, number, number]): number {
  let [sa, da, sb, db] = ends;
  for (let n = 0; n < 200; n++) {
    const s = sb - (db * (sb - sa)) / (db - da);
    const ds = neutralDet(eta, reOuter, lo + s, k);
    if (ds === 0) return lo + s;
    if (ds > 0 !== db > 0) {
      sa = sb;
      da = db;
    } else {
      da *= 0.5;
    }
    sb = s;
    db = ds;
    if (Math.abs(sb - sa) <= 1e-12 * (lo + Math.abs(sb))) break;
  }
  return lo + sb;
}

/** The smallest inner Reynolds number above Rayleigh's bound where rings of wavenumber `k` neither grow nor fade. */
export function neutralRe(eta: number, reOuter: number, k: number, hint: number | null = null): number {
  const lo = rayleighBound(eta, reOuter);
  let d0 = neutralDet(eta, reOuter, lo, k);
  let prev = 0.0;
  let s = hint === null ? FIRST : Math.max(FIRST, HINTED * hint);
  for (;;) {
    if (lo + s > MOST_RE) throw new Error(`no onset below an inner Reynolds number of ${MOST_RE}`);
    const ds = neutralDet(eta, reOuter, lo + s, k);
    if (ds > 0 !== d0 > 0) return illinois(eta, reOuter, k, lo, [prev, d0, s, ds]);
    prev = s;
    d0 = ds;
    s *= GROWTH;
  }
}

/** Brent's state: the bracket, the three best points and the last two steps. */
interface Search {
  a: number;
  b: number;
  x: number;
  w: number;
  v: number;
  fx: number;
  fw: number;
  fv: number;
  d: number;
  e: number;
}

/** One of Brent's steps: a parabola through the three best points, or a golden section. */
function brentStep(s: Search, tol: number, m: number): number {
  let p = 0.0;
  let q = 0.0;
  let r = 0.0;
  if (Math.abs(s.e) > tol) {
    r = (s.x - s.w) * (s.fx - s.fv);
    q = (s.x - s.v) * (s.fx - s.fw);
    p = (s.x - s.v) * q - (s.x - s.w) * r;
    q = 2 * (q - r);
    if (q > 0) p = -p;
    else q = -q;
    r = s.e;
    s.e = s.d;
  }
  if (Math.abs(p) < Math.abs(0.5 * q * r) && q * (s.a - s.x) < p && p < q * (s.b - s.x)) {
    s.d = p / q;
    if (s.x + s.d - s.a < 2 * tol || s.b - (s.x + s.d) < 2 * tol) s.d = s.x < m ? tol : -tol;
  } else {
    s.e = (s.x < m ? s.b : s.a) - s.x;
    s.d = 0.5 * (3 - Math.sqrt(5)) * s.e;
  }
  return s.x + (Math.abs(s.d) >= tol ? s.d : s.d > 0 ? tol : -tol);
}

/** The engine's `_least`: Brent's search for the least of `f` on `[a, b]`. */
function least(f: (k: number, best: number | null) => number, a: number, b: number): [number, number] {
  const x = a + 0.5 * (3 - Math.sqrt(5)) * (b - a);
  const fx = f(x, null);
  const s: Search = { a, b, x, w: x, v: x, fx, fw: fx, fv: fx, d: 0.0, e: 0.0 };
  for (;;) {
    const m = 0.5 * (s.a + s.b);
    const tol = 1.4901161193847656e-8 * Math.abs(s.x) + K_TOLERANCE / 3;
    if (Math.abs(s.x - m) <= 2 * tol - 0.5 * (s.b - s.a)) return [s.x, s.fx];
    const u = brentStep(s, tol, m);
    const fu = f(u, s.fx);
    if (fu <= s.fx) {
      if (u < s.x) s.b = s.x;
      else s.a = s.x;
      [s.v, s.fv, s.w, s.fw, s.x, s.fx] = [s.w, s.fw, s.x, s.fx, u, fu];
    } else {
      if (u < s.x) s.a = u;
      else s.b = u;
      if (fu <= s.fw || s.w === s.x) [s.v, s.fv, s.w, s.fw] = [s.w, s.fw, u, fu];
      else if (fu <= s.fv || s.v === s.x || s.v === s.w) [s.v, s.fv] = [u, fu];
    }
  }
}

/** Where the rings set in for the outer Reynolds number `reOuter`. */
export function onset(eta: number, reOuter: number): Onset {
  ratioOk(eta);
  outerOk(reOuter);
  const lo = rayleighBound(eta, reOuter);
  const [k, re] = least((kk, best) => neutralRe(eta, reOuter, kk, best === null ? null : best - lo), K_LEAST, K_MOST);
  return { re_inner: re, wavenumber: k };
}

/** The rings' shape across the gap at the onset `found`: `x·u(x)` at `STEPS + 1` points, scaled to its largest. */
export function mode(eta: number, reOuter: number, found: Onset): number[] {
  ratioOk(eta);
  outerOk(reOuter);
  wavenumberOk(found.wavenumber);
  const { ends, kept } = shoot(eta, reOuter, found.re_inner, found.wavenumber);
  const [[u1, d1], [u2, d2], [u3, d3]] = ends;
  const mix = [u2 * d3 - u3 * d2, u3 * d1 - u1 * d3, u1 * d2 - u2 * d1];
  const x1 = eta / (1 - eta);
  const h = 1.0 / STEPS;
  const shape = kept[0].map((_, i) => (x1 + i * h) * (mix[0] * kept[0][i] + mix[1] * kept[1][i] + mix[2] * kept[2][i]));
  let peak = shape[0];
  for (const value of shape) if (Math.abs(value) > Math.abs(peak)) peak = value;
  return shape.map((value) => value / peak);
}

export function boundary(eta: number, reOuters: readonly number[]): Onset[] {
  return reOuters.map((re) => onset(eta, re));
}

/** The page's numbers for `cylinders` turning at `innerRpm` and `outerRpm`;
 *  the cylinders checked first, as the engine checks them when they are made. */
export function figures(cylinders: Cylinders, innerRpm: number, outerRpm: number): CouetteFigures {
  checkCylinders(cylinders);
  const eta = radiusRatio(cylinders);
  const d = gapM(cylinders);
  const [reInner, reOuter] = reynolds(cylinders, innerRpm, outerRpm);
  const found = onset(eta, reOuter);
  const ring = (Math.PI * d) / found.wavenumber;
  return {
    radius_ratio: eta,
    gap_m: d,
    re_inner: reInner,
    re_outer: reOuter,
    speed_ratio: innerRpm === 0 ? null : outerRpm / innerRpm,
    rayleigh_stable: rayleighStable(eta, reOuter, reInner),
    onset_re: found.re_inner,
    onset_rpm: innerRpmAt(cylinders, found.re_inner),
    wavenumber: found.wavenumber,
    ring_m: ring,
    rings_in_height: cylinders.height_m / ring,
    rings: reInner >= found.re_inner * (1 - AT_ONSET),
  };
}
