/**
 * The speedometer on a bicycle, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bicycle_computer.py`: the ride and its clicks, what the display shows when the
 * computer times the clicks or counts them, and the page's figures, held to it by `simulate.test.ts`.
 *
 * Why here: the wheel turns and the display follows at every frame. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

export const LOWEST_KMH = 4.0;
export const CRUISE_S = 4.0;
export const BRAKE_MS2 = 2.0;
export const END_S = 16.0;
export const KMH = 3.6;
export const SAME = 1e-9;

export type Method = "time" | "count";

/** The engine's `Setup`: the even speed, the wheel's circumference and the one entered in mm, the method, the gate in s. */
export interface Setup {
  speed_kmh: number;
  wheel_mm: number;
  set_mm: number;
  method: Method;
  gate_s: number;
}

/** The engine's `Step`: from this moment of the ride, s, the display shows this, km/h. */
export type Step = [at_s: number, kmh: number];

/** The engine's `Moment`. */
export interface Moment {
  rolled_m: number;
  true_kmh: number;
  shown_kmh: number;
}

/** The engine's `ComputerFigures`. */
export interface ComputerFigures {
  period_s: number;
  timed_kmh: number;
  error_pct: number;
  per_100_km: number;
  step_kmh: number;
  fewest: number;
  most: number;
  patience_s: number;
  stop_s: number;
  zero_s: number;
  clicks_s: number[];
  steps: Step[];
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;

function checkSetup(s: Setup): void {
  if (!within(s.speed_kmh, 3, 40)) throw new Error("the bicycle rides at 3 to 40 km/h");
  if (!within(s.wheel_mm, 1400, 2400) || !within(s.set_mm, 1400, 2400)) {
    throw new Error("a wheel rolls 1400 to 2400 mm a turn");
  }
  if (!["time", "count"].includes(s.method)) throw new Error("the computer times the clicks or counts them");
  if (![1, 2, 5].includes(s.gate_s)) throw new Error("the computer counts for 1, 2 or 5 seconds");
}

function rolledM(s: Setup, t: number): number {
  const v = s.speed_kmh / KMH;
  if (t <= CRUISE_S) return v * t;
  const braked = Math.min(t - CRUISE_S, v / BRAKE_MS2);
  return v * CRUISE_S + v * braked - (BRAKE_MS2 * braked ** 2) / 2;
}

function clickS(s: Setup, n: number): number {
  const v = s.speed_kmh / KMH;
  const way = ((n - 0.5) * s.wheel_mm) / 1000;
  if (way <= v * CRUISE_S) return way / v;
  const left = Math.max(0, v ** 2 - 2 * BRAKE_MS2 * (way - v * CRUISE_S));
  return CRUISE_S + (v - Math.sqrt(left)) / BRAKE_MS2;
}

function clicksBy(s: Setup, t: number): number {
  return Math.floor(rolledM(s, t) / (s.wheel_mm / 1000) + 0.5);
}

function patienceS(s: Setup): number {
  return ((s.set_mm / 1000) * KMH) / LOWEST_KMH;
}

function timedKmh(s: Setup, seconds: number): number {
  const kmh = (s.set_mm / 1000 / seconds) * KMH;
  return kmh >= LOWEST_KMH - SAME ? kmh : 0;
}

function timedSteps(s: Setup): Step[] {
  const last = clicksBy(s, END_S);
  const found: Step[] = [];
  for (let n = 0; n <= last; n += 1) {
    const at = clickS(s, n);
    found.push([Math.max(0, at), timedKmh(s, at - clickS(s, n - 1))]);
    const silent = at + patienceS(s);
    if (silent < (n < last ? clickS(s, n + 1) : END_S) - SAME) found.push([Math.max(0, silent), 0]);
  }
  return found;
}

function countedSteps(s: Setup): Step[] {
  return Array.from({ length: Math.ceil(END_S / s.gate_s) }, (_, k) => {
    const n = clicksBy(s, k * s.gate_s) - clicksBy(s, (k - 1) * s.gate_s);
    return [k * s.gate_s, ((n * s.set_mm) / 1000 / s.gate_s) * KMH];
  });
}

function stepsOf(s: Setup): Step[] {
  const changes: Step[] = [];
  for (const step of s.method === "time" ? timedSteps(s) : countedSteps(s)) {
    if (changes.length > 0 && changes[changes.length - 1][0] === step[0]) changes.pop();
    if (changes.length === 0 || Math.abs(changes[changes.length - 1][1] - step[1]) > SAME) changes.push(step);
  }
  return changes;
}

export function moment(s: Setup, t: number): Moment {
  checkSetup(s);
  if (!within(t, 0, END_S)) throw new Error(`the ride is watched from 0 to ${END_S} s`);
  const v = s.speed_kmh / KMH - BRAKE_MS2 * Math.max(0, t - CRUISE_S);
  const past = stepsOf(s).filter(([at]) => at <= t);
  return { rolled_m: rolledM(s, t), true_kmh: Math.max(0, v) * KMH, shown_kmh: past[past.length - 1][1] };
}

export function figures(s: Setup): ComputerFigures {
  checkSetup(s);
  const period = s.wheel_mm / 1000 / (s.speed_kmh / KMH);
  const caught = s.gate_s / period;
  const whole = Math.round(caught);
  const even = Math.abs(caught - whole) < SAME;
  const steps = stepsOf(s);
  return {
    period_s: period,
    timed_kmh: timedKmh(s, period),
    error_pct: 100 * (s.set_mm / s.wheel_mm - 1),
    per_100_km: (100 * s.set_mm) / s.wheel_mm,
    step_kmh: (s.set_mm / 1000 / s.gate_s) * KMH,
    fewest: even ? whole : Math.floor(caught),
    most: even ? whole : Math.ceil(caught),
    patience_s: patienceS(s),
    stop_s: CRUISE_S + s.speed_kmh / KMH / BRAKE_MS2,
    zero_s: steps[steps.length - 1][0],
    clicks_s: Array.from({ length: clicksBy(s, END_S) }, (_, i) => clickS(s, i + 1)),
    steps,
  };
}
