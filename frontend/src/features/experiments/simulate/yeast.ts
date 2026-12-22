/**
 * Growth that levels off, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/logistic_growth.py` — Carlson's yeast
 * of 1913, the growth `r·N·(1 − N/K)`, the amount hour by hour with and without
 * a steady harvest, the hour it empties the flask, how fast a unit of yeast grew
 * and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and takes yeast out while it grows,
 * and the flask and the curves follow at once. Closed forms, no time loop. Not
 * ported: Pearl's fit, which the page takes from the defaults. A change to the
 * model is made in Python first.
 */

export const CARLSON: readonly number[] = [
  9.6, 18.3, 29.0, 47.2, 71.1, 119.1, 174.6, 257.3, 350.7, 441.0, 513.3, 559.7, 594.8, 629.4, 640.8, 651.1, 655.9,
  659.6, 661.8,
];
export const MOST_H = 1_000.0;

/** The engine's `Flask`: `r` (an hour), `K`, the yeast sown, the harvest an hour and the hour it begins. */
export interface Flask {
  r_per_h: number;
  capacity: number;
  start: number;
  harvest_per_h: number;
  harvest_from_h: number;
}

/** The engine's `YeastFigures`. */
export interface YeastFigures {
  doubled_h: number | null;
  turn_h: number | null;
  most_growth: number;
  free_18h: number;
  misses: number;
  begun: number;
  watershed: number | null;
  settles: number | null;
  empty_h: number | null;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Flask.__post_init__`: the same bounds, the same refusals. */
function checkFlask(f: Flask): void {
  if (!within(f.r_per_h, 0.01, 3)) throw new Error("yeast grows by 0.01 to 3 of itself an hour");
  if (!within(f.capacity, 10, 10_000)) throw new Error("a flask holds 10 to 10000 units");
  if (!within(f.start, 0.01, 10_000)) throw new Error("0.01 to 10000 units are sown");
  if (!within(f.harvest_per_h, 0, 10_000)) throw new Error("a harvest takes naught to 10000 units an hour");
  if (!within(f.harvest_from_h, 0, MOST_H)) throw new Error(`the harvest begins at hour 0 to ${MOST_H}`);
}

function checkHour(hour: number): void {
  if (!within(hour, 0, MOST_H)) throw new Error(`the flask is followed from hour 0 to ${MOST_H}`);
}

export function growth(f: Flask, n: number): number {
  return f.r_per_h * n * (1 - n / f.capacity);
}

export function free(f: Flask, hour: number): number {
  checkHour(hour);
  return f.start * Math.exp(f.r_per_h * hour);
}

function logistic(f: Flask, hour: number): number {
  return f.capacity / (1 + (f.capacity / f.start - 1) * Math.exp(-f.r_per_h * hour));
}

function mostGrowth(f: Flask): number {
  return (f.r_per_h * f.capacity) / 4;
}

function w2Of(f: Flask): number {
  return ((f.capacity * f.capacity) / 4) * (1 - f.harvest_per_h / mostGrowth(f));
}

function ends(f: Flask): [number, number] | null {
  const w2 = w2Of(f);
  if (w2 < 0) return null;
  const w = Math.sqrt(w2);
  return [f.capacity / 2 - w, f.capacity / 2 + w];
}

function emptyAfter(f: Flask, begun: number): number | null {
  const w2 = w2Of(f);
  const half = f.capacity / 2;
  const u0 = begun - half;
  const pace = f.r_per_h / f.capacity;
  if (w2 < 0) {
    const v = Math.sqrt(-w2);
    return Math.atan2(v * begun, -w2 - u0 * half) / (pace * v);
  }
  const w = Math.sqrt(w2);
  if (u0 >= -w) return null;
  const tau = -begun / (w2 + u0 * half);
  return w === 0 ? tau / pace : Math.atanh(w * tau) / (pace * w);
}

function harvested(f: Flask, begun: number, s: number): number {
  const out = emptyAfter(f, begun);
  if (out !== null && s >= out) return 0;
  const w2 = w2Of(f);
  const half = f.capacity / 2;
  const u0 = begun - half;
  const pace = f.r_per_h / f.capacity;
  let u: number;
  if (w2 < 0) {
    const v = Math.sqrt(-w2);
    const c = Math.cos(pace * v * s);
    const d = Math.sin(pace * v * s);
    u = (u0 * c - v * d) / (c + (u0 * d) / v);
  } else {
    const w = Math.sqrt(w2);
    const tau = w === 0 ? pace * s : Math.tanh(pace * w * s) / w;
    u = (u0 + w2 * tau) / (1 + u0 * tau);
  }
  return Math.max(0, half + u);
}

export function amount(f: Flask, hour: number): number {
  checkHour(hour);
  if (f.harvest_per_h === 0 || hour <= f.harvest_from_h) return logistic(f, hour);
  return harvested(f, logistic(f, f.harvest_from_h), hour - f.harvest_from_h);
}

export function perUnit(): [number, number][] {
  return CARLSON.slice(1).map((b, k) => [(CARLSON[k] + b) / 2, Math.log(b / CARLSON[k])]);
}

function misses(f: Flask): number {
  const squares = CARLSON.reduce((sum, seen, h) => sum + (amount(f, h) - seen) ** 2, 0);
  return Math.sqrt(squares / CARLSON.length);
}

export function figures(f: Flask): YeastFigures {
  checkFlask(f);
  const begun = logistic(f, f.harvest_from_h);
  const level = ends(f);
  const out = f.harvest_per_h === 0 ? null : emptyAfter(f, begun);
  const room = f.capacity / f.start - 1;
  const halfSown = f.start >= f.capacity / 2;
  return {
    doubled_h: halfSown ? null : Math.log(room / (f.capacity / (2 * f.start) - 1)) / f.r_per_h,
    turn_h: halfSown ? null : Math.log(room) / f.r_per_h,
    most_growth: mostGrowth(f),
    free_18h: free(f, 18),
    misses: misses(f),
    begun,
    watershed: level ? level[0] : null,
    settles: level ? level[1] : null,
    empty_h: out === null ? null : f.harvest_from_h + out,
  };
}
