/**
 * The lynx and the hare, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/predator_prey.py` — the Lotka–Volterra
 * equations stepped by Runge–Kutta, each peak and low placed within its step by
 * halving, a cycle's length, lag, means and extremes, the spiral where food
 * limits the hares, the run's samples and a moment between them, the misses
 * against the Hudson's Bay pelts — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves six sliders while the years run, and every setting
 * is stepped anew. A step is additions and multiplications only, so the port
 * lands on the engine's bits. Not ported: the page's start, which comes with
 * the defaults. A change to the model is made in Python first.
 */

import { roundHalfEven } from "./python";

/** The Hudson's Bay Company's pelts, 1900–1920, thousands: the year, the hares, the lynxes. */
export const PELTS: readonly (readonly [number, number, number])[] = [
  [1900, 30.0, 4.0],
  [1901, 47.2, 6.1],
  [1902, 70.2, 9.8],
  [1903, 77.4, 35.2],
  [1904, 36.3, 59.4],
  [1905, 20.6, 41.7],
  [1906, 18.1, 19.0],
  [1907, 21.4, 13.0],
  [1908, 22.0, 8.3],
  [1909, 25.4, 9.1],
  [1910, 27.1, 7.4],
  [1911, 40.3, 8.0],
  [1912, 57.0, 12.3],
  [1913, 76.6, 19.5],
  [1914, 52.3, 45.7],
  [1915, 19.5, 51.1],
  [1916, 11.2, 29.7],
  [1917, 7.6, 15.8],
  [1918, 14.6, 9.7],
  [1919, 16.2, 10.1],
  [1920, 24.7, 8.6],
];
export const START_YEAR = 1900;
export const GROWTH = [0.2, 1.5] as const;
export const RATE = [0.01, 0.06] as const;
export const START = [1.0, 100.0] as const;
export const CAPACITY = [20.0, 500.0] as const;
export const STEPS_PER_YEAR = 200;
export const HALVINGS = 40;
export const SAMPLES_PER_YEAR = 20;
export const MOST_YEARS = 1000.0;
export const SPAN_YEARS = [30.0, 300.0] as const;
export const STILL = 1e-9;
export type Kind = "hare_peak" | "hare_low" | "lynx_peak" | "lynx_low";
/** Which per-head growth changes sign (0 the hares', 1 the lynxes') and how (−1 from above naught). */
export const KINDS: readonly (readonly [Kind, 0 | 1, -1 | 1])[] = [
  ["hare_peak", 0, -1],
  ["hare_low", 0, 1],
  ["lynx_peak", 1, -1],
  ["lynx_low", 1, 1],
];
const ALL: readonly Kind[] = KINDS.map(([kind]) => kind);

/** The engine's `Woods`: α, β, γ, δ; the start, thousands; the food's limit. */
export interface Woods {
  alpha: number;
  beta: number;
  gamma: number;
  delta: number;
  hares: number;
  lynxes: number;
  limited: boolean;
  capacity: number;
}

export interface PredatorEvent {
  kind: Kind;
  t_yr: number;
  hares: number;
  lynxes: number;
}

export interface Cycle {
  period_yr: number;
  lag_yr: number;
  lag_share: number;
  first_peak_yr: number;
  hares_mean: number;
  lynxes_mean: number;
  hares_max: number;
  hares_min: number;
  lynxes_max: number;
  lynxes_min: number;
}

export interface Settle {
  kind: "spiral" | "node" | "starve";
  halving_yr: number;
  swing_yr: number;
}

export interface Run {
  t_yr: number[];
  hares: number[];
  lynxes: number[];
  events: PredatorEvent[];
}

export interface Moment {
  hares: number;
  lynxes: number;
}

export interface PredatorFigures {
  hares_eq: number;
  lynxes_eq: number;
  small_period_yr: number;
  conserved: number;
  misfit: number;
  span_yr: number;
  cycle: Cycle | null;
  settle: Settle | null;
}

const finite = Number.isFinite;

function within(value: number, [low, high]: readonly [number, number], message: string): void {
  if (!(finite(value) && value >= low && value <= high)) throw new Error(message);
}

/** The engine's `Woods.__post_init__`: its bounds, its words. */
function checkWoods(w: Woods): void {
  within(w.alpha, GROWTH, "the hares grow by 0.2 to 1.5 a year");
  within(w.beta, RATE, "the lynxes catch 0.01 to 0.06 of the hares a year per thousand");
  within(w.gamma, GROWTH, "the lynxes die at 0.2 to 1.5 a year");
  within(w.delta, RATE, "the lynxes grow by 0.01 to 0.06 a year per thousand hares");
  within(w.hares, START, "the hares start at 1 to 100 thousand");
  within(w.lynxes, START, "the lynxes start at 1 to 100 thousand");
  if (typeof w.limited !== "boolean") throw new Error("the food limits the hares or not");
  within(w.capacity, CAPACITY, "the food feeds 20 to 500 thousand hares");
}

function positive(x: number, y: number): void {
  if (!(finite(x) && finite(y) && x > 0 && y > 0)) throw new Error("both numbers are more than naught");
}

/** Each kind's growth a year per head: the hares' `α − βy` (`α·(1 − x/K) − βy` fed), the lynxes' `δx − γ`. */
export function growth(w: Woods, x: number, y: number): [number, number] {
  const hare = w.limited ? w.alpha * (1 - x / w.capacity) : w.alpha;
  return [hare - w.beta * y, w.delta * x - w.gamma];
}

/** `dx/dt = x·(α − βy)`, `dy/dt = y·(δx − γ)`: thousands a year. */
export function rates(w: Woods, x: number, y: number): [number, number] {
  const [gx, gy] = growth(w, x, y);
  return [x * gx, y * gy];
}

/** `(γ/δ, α/β)`, or fed `(γ/δ, (α/β)·(1 − γ/(δK)))`; the hares alone at `K` where the lynxes cannot live. */
export function balance(w: Woods): [number, number] {
  const xEq = w.gamma / w.delta;
  if (!w.limited) return [xEq, w.alpha / w.beta];
  const yEq = (w.alpha / w.beta) * (1 - w.gamma / (w.delta * w.capacity));
  return yEq > 0 ? [xEq, yEq] : [w.capacity, 0.0];
}

/** `V = δx − γ ln x + βy − α ln y`. */
export function conserved(w: Woods, x: number, y: number): number {
  positive(x, y);
  return w.delta * x - w.gamma * Math.log(x) + w.beta * y - w.alpha * Math.log(y);
}

/** `T₀ = 2π/√(αγ)`. */
export function smallPeriodYr(w: Woods): number {
  return (2 * Math.PI) / Math.sqrt(w.alpha * w.gamma);
}

/** One classical Runge–Kutta step: the numbers after `h`, and `∫x dt`, `∫y dt` over it. */
function rk4(w: Woods, x: number, y: number, h: number): [number, number, number, number] {
  const [k1x, k1y] = rates(w, x, y);
  const x2 = x + (h / 2) * k1x;
  const y2 = y + (h / 2) * k1y;
  const [k2x, k2y] = rates(w, x2, y2);
  const x3 = x + (h / 2) * k2x;
  const y3 = y + (h / 2) * k2y;
  const [k3x, k3y] = rates(w, x3, y3);
  const x4 = x + h * k3x;
  const y4 = y + h * k3y;
  const [k4x, k4y] = rates(w, x4, y4);
  return [
    x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    y + (h / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
    (h / 6) * (x + 2 * x2 + 2 * x3 + x4),
    (h / 6) * (y + 2 * y2 + 2 * y3 + y4),
  ];
}

/** The numbers `h` years on, by one step of at most a step's length. */
export function step(w: Woods, x: number, y: number, h: number): [number, number] {
  if (!(finite(h) && h > 0 && h <= 1 / STEPS_PER_YEAR)) {
    throw new Error("a step lasts more than nothing and at most a 200th of a year");
  }
  positive(x, y);
  const [nx, ny] = rk4(w, x, y, h);
  return [nx, ny];
}

const crossed = (before: number, after: number, direction: number) =>
  direction < 0 ? before > 0 && 0 >= after : before < 0 && 0 <= after;

/** The least part of the step `h` after which growth `index` has changed sign as `direction` says. */
function located(w: Woods, x: number, y: number, h: number, index: 0 | 1, direction: number): number {
  const before = growth(w, x, y)[index];
  let lo = 0.0;
  let hi = h;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    const [nx, ny] = rk4(w, x, y, mid);
    if (crossed(before, growth(w, nx, ny)[index], direction)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** The moments of `kinds` a step of `h` passes, each with the part of the step it comes after. */
function passed(w: Woods, x: number, y: number, h: number, kinds: readonly Kind[]): [Kind, number][] {
  const before = growth(w, x, y);
  const [nx, ny] = rk4(w, x, y, h);
  const after = growth(w, nx, ny);
  return KINDS.filter(
    ([kind, index, direction]) => kinds.includes(kind) && crossed(before[index], after[index], direction),
  ).map(([kind, index, direction]) => [kind, located(w, x, y, h, index, direction)]);
}

/** Whether the start is on the balance, so nothing moves. */
export function still(w: Woods): boolean {
  if (w.limited) return false;
  const [xEq, yEq] = balance(w);
  return Math.abs(w.hares / xEq - 1) < STILL && Math.abs(w.lynxes / yEq - 1) < STILL;
}

function firstPeak(w: Woods): PredatorEvent {
  const h = 1 / STEPS_PER_YEAR;
  let x = w.hares;
  let y = w.lynxes;
  const steps = roundHalfEven(MOST_YEARS * STEPS_PER_YEAR);
  for (let i = 0; i < steps; i++) {
    for (const [, part] of passed(w, x, y, h, ["hare_peak"])) {
      const [px, py] = rk4(w, x, y, part);
      return { kind: "hare_peak", t_yr: i / STEPS_PER_YEAR + part, hares: px, lynxes: py };
    }
    [x, y] = rk4(w, x, y, h);
  }
  throw new Error("no hares' peak within 1000 years");
}

/** One turn from the first hares' peak to the next; none fed; on the balance the linearisation's. */
export function cycle(w: Woods): Cycle | null {
  checkWoods(w);
  if (w.limited) return null;
  const [xEq, yEq] = balance(w);
  if (still(w)) {
    const t0 = smallPeriodYr(w);
    return {
      period_yr: t0,
      lag_yr: t0 / 4,
      lag_share: 0.25,
      first_peak_yr: 0.0,
      hares_mean: xEq,
      lynxes_mean: yEq,
      hares_max: xEq,
      hares_min: xEq,
      lynxes_max: yEq,
      lynxes_min: yEq,
    };
  }
  const start = firstPeak(w);
  const h = 1 / STEPS_PER_YEAR;
  let x = start.hares;
  let y = start.lynxes;
  let sumX = 0.0;
  let sumY = 0.0;
  const found = new Map<Kind, [number, number, number]>();
  const steps = roundHalfEven(MOST_YEARS * STEPS_PER_YEAR);
  for (let j = 0; j < steps; j++) {
    const moments = passed(w, x, y, h, ALL);
    // The turn's end last, so a moment in the same step is counted before it.
    const ordered = [...moments.filter(([k]) => k !== "hare_peak"), ...moments.filter(([k]) => k === "hare_peak")];
    for (const [kind, part] of ordered) {
      const [px, py, ix, iy] = rk4(w, x, y, part);
      if (kind !== "hare_peak") {
        if (!found.has(kind)) found.set(kind, [j / STEPS_PER_YEAR + part, px, py]);
        continue;
      }
      const period = j / STEPS_PER_YEAR + part;
      const lag = found.get("lynx_peak")![0];
      return {
        period_yr: period,
        lag_yr: lag,
        lag_share: lag / period,
        first_peak_yr: start.t_yr,
        hares_mean: (sumX + ix) / period,
        lynxes_mean: (sumY + iy) / period,
        hares_max: start.hares,
        hares_min: found.get("hare_low")![1],
        lynxes_max: found.get("lynx_peak")![2],
        lynxes_min: found.get("lynx_low")![2],
      };
    }
    const [nx, ny, ix, iy] = rk4(w, x, y, h);
    x = nx;
    y = ny;
    sumX += ix;
    sumY += iy;
  }
  throw new Error("no full cycle within 1000 years");
}

/** Fed: a spiral into the balance, a slide, or the lynxes dying out; none without a limit. */
export function settle(w: Woods): Settle | null {
  checkWoods(w);
  if (!w.limited) return null;
  const [xEq, yEq] = balance(w);
  if (yEq <= 0) return { kind: "starve", halving_yr: 0.0, swing_yr: 0.0 };
  const trace = (-w.alpha * xEq) / w.capacity;
  const det = w.beta * w.delta * xEq * yEq;
  const disc = (trace * trace) / 4 - det;
  if (disc < 0) {
    return { kind: "spiral", halving_yr: Math.log(2) / (-trace / 2), swing_yr: (2 * Math.PI) / Math.sqrt(-disc) };
  }
  return { kind: "node", halving_yr: Math.log(2) / -(trace / 2 + Math.sqrt(disc)), swing_yr: 0.0 };
}

function span(w: Woods, c: Cycle | null, s: Settle | null): number {
  const halvings = s ? 5 * s.halving_yr : 0.0;
  const need = c !== null ? 3 * c.period_yr : Math.max(3 * smallPeriodYr(w), halvings);
  return Math.min(SPAN_YEARS[1], Math.max(SPAN_YEARS[0], 10.0 * Math.ceil(need / 10)));
}

/** The numbers over `years` (the page's span if none), sampled, every peak placed within its step. */
export function run(w: Woods, years?: number): Run {
  checkWoods(w);
  const length = years ?? span(w, cycle(w), settle(w));
  if (!(finite(length) && length > 0 && length <= SPAN_YEARS[1])) {
    throw new Error("a run lasts more than nothing and at most 300 years");
  }
  const h = 1 / STEPS_PER_YEAR;
  const every = Math.floor(STEPS_PER_YEAR / SAMPLES_PER_YEAR);
  let x = w.hares;
  let y = w.lynxes;
  const out: Run = { t_yr: [0.0], hares: [x], lynxes: [y], events: [] };
  const steps = roundHalfEven(length * STEPS_PER_YEAR);
  for (let i = 0; i < steps; i++) {
    for (const [kind, part] of passed(w, x, y, h, ["hare_peak", "lynx_peak"])) {
      const [px, py] = rk4(w, x, y, part);
      out.events.push({ kind, t_yr: i / STEPS_PER_YEAR + part, hares: px, lynxes: py });
    }
    [x, y] = rk4(w, x, y, h);
    if ((i + 1) % every === 0) {
      out.t_yr.push((i + 1) / STEPS_PER_YEAR);
      out.hares.push(x);
      out.lynxes.push(y);
    }
  }
  return out;
}

/** The numbers `tYr` years in, on a straight line between the run's samples; past its end its last. */
export function moment(r: Run, tYr: number): Moment {
  if (!(finite(tYr) && tYr >= 0)) throw new Error("a moment is naught or more years in");
  const at = tYr * SAMPLES_PER_YEAR;
  const i = Math.floor(at);
  if (i >= r.t_yr.length - 1) return { hares: r.hares[r.hares.length - 1], lynxes: r.lynxes[r.lynxes.length - 1] };
  const f = at - i;
  return {
    hares: r.hares[i] + (r.hares[i + 1] - r.hares[i]) * f,
    lynxes: r.lynxes[i] + (r.lynxes[i + 1] - r.lynxes[i]) * f,
  };
}

/** `E = Σ (x(t_j) − H_j)² + (y(t_j) − L_j)²`: the misses against the pelts, thousands squared. */
function misfit(w: Woods): number {
  const h = 1 / STEPS_PER_YEAR;
  let x = w.hares;
  let y = w.lynxes;
  let total = 0.0;
  PELTS.forEach(([, hares, lynxes], j) => {
    if (j) for (let i = 0; i < STEPS_PER_YEAR; i++) [x, y] = step(w, x, y, h);
    total += (x - hares) * (x - hares) + (y - lynxes) * (y - lynxes);
  });
  return total;
}

/** The page's numbers for `w`. */
export function figures(w: Woods): PredatorFigures {
  checkWoods(w);
  const [xEq, yEq] = balance(w);
  const c = cycle(w);
  const s = settle(w);
  return {
    hares_eq: xEq,
    lynxes_eq: yEq,
    small_period_yr: smallPeriodYr(w),
    conserved: conserved(w, w.hares, w.lynxes),
    misfit: misfit(w),
    span_yr: span(w, c, s),
    cycle: c,
    settle: s,
  };
}
