/**
 * Fifty weathers for tomorrow, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ensemble_forecast.py` — Lorenz's toy atmosphere of 40
 * places, nature and fifty forecasts of it, the usual weather and the many starts the text
 * speaks of — held to it by `simulate.test.ts`.
 *
 * Why here: the sliders and the die are answered at once. The runs are made of sums, products,
 * quotients and square roots in the engine's own order, so both sides have the same to the last
 * bit; in a chaotic model anything less would show. A change to the model is made in Python first.
 */

const SITES = 40;
export const MEMBERS = 50;
const STEP = 0.05;
const UNIT_DAYS = 5;
export const STEPS_A_DAY = 4;
export const DAYS = 15;
const SPIN = 360;
export const RAIN = 4;
export const HALF = 0.5;
const LONG = 4000;
const LONG_SEED = 1;
const TWIN = 1e-6;
const SLOW = 0.05;
const MANY_DRIVE = 8;
const MANY_ERRORS = [20, 10, 5, 2.5];
const MANY_STARTS = 24;
const MANY_MEMBERS = 8;
const APART = 40;
const TOLD_DAY = 5;
const TOLD_ERROR = 10;
const TOLD_STARTS = 60;
export const ERRORS: readonly [number, number] = [1, 30];
export const DRIVES: readonly [number, number] = [3, 10];
export const SEEDS: readonly [number, number] = [1, 999];

type State = number[];
type Draw = () => number;

/** The engine's `Outlook`: the start's error in per cent of the usual spread, the drive, which weather. */
export interface Outlook {
  error: number;
  drive: number;
  seed: number;
}

/** The engine's `Climate`. */
interface Climate {
  mean: number;
  spread: number;
  doubling_days: number | null;
  wet_percent: number;
}

/** The engine's `Ensemble`: every six hours what came, what the fifty say, and their spread over all places. */
export interface Ensemble {
  nature: number[];
  runs: number[][];
  spread: number[];
}

/** The engine's `ForecastFigures`. */
export interface ForecastFigures {
  wet_runs: number;
  wet_percent: number;
  rained: boolean;
  spread_percent: number;
  sees_days: number | null;
  doubling_days: number | null;
  usual_wet_percent: number;
}

/** The engine's `Growth`. */
export interface Growth {
  error: number;
  spread_percent: number[];
  sees_days: number | null;
}

/** The engine's `Told`. */
export interface Told {
  count: number;
  said_percent: number;
  came_percent: number;
}

function within(value: number, ends: readonly [number, number], what: string): void {
  if (!(value >= ends[0] && value <= ends[1])) throw new Error(`${what} is ${ends[0]} to ${ends[1]}`);
}

/** The engine's `Outlook.__post_init__`: the same bounds, the same refusals. */
function checkOutlook(outlook: Outlook): void {
  within(outlook.error, ERRORS, "the start's error, per cent,");
  within(outlook.drive, DRIVES, "the drive");
  within(outlook.seed, SEEDS, "the weather's number");
}

/** The site's generator, mulberry32: numbers from 0 to 1. */
function mulberry(seed: number): Draw {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), state | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** `x` with an error of the spread `size` at every place: a bell curve, twelve even draws added up. */
function blurred(x: State, size: number, draw: Draw): State {
  return x.map((v) => {
    let sum = 0;
    for (let k = 0; k < 12; k += 1) sum += draw();
    return v + size * (sum - 6);
  });
}

/** The three states inside a step and the four rates, kept: a step is taken some hundred thousand times. */
const buffer = () => new Float64Array(SITES);
const INNER = buffer();
const RATES = [buffer(), buffer(), buffer(), buffer()] as const;

function rate(x: ArrayLike<number>, drive: number, out: Float64Array): void {
  let [before2, before, now] = [x[SITES - 2], x[SITES - 1], x[0]];
  for (let j = 0; j < SITES; j += 1) {
    const next = j + 1 < SITES ? x[j + 1] : x[0];
    out[j] = (next - before2) * before - now + drive;
    before2 = before;
    before = now;
    now = next;
  }
}

/** Six hours on, by Runge and Kutta's fourth-order rule. */
function step(x: State, drive: number): State {
  const [a, b, c, d] = RATES;
  const half = STEP / 2;
  rate(x, drive, a);
  for (let j = 0; j < SITES; j += 1) INNER[j] = x[j] + half * a[j];
  rate(INNER, drive, b);
  for (let j = 0; j < SITES; j += 1) INNER[j] = x[j] + half * b[j];
  rate(INNER, drive, c);
  for (let j = 0; j < SITES; j += 1) INNER[j] = x[j] + STEP * c[j];
  rate(INNER, drive, d);
  const out: State = new Array<number>(SITES);
  for (let j = 0; j < SITES; j += 1) out[j] = x[j] + (STEP / 6) * (a[j] + 2 * b[j] + 2 * c[j] + d[j]);
  return out;
}

function steps(x: State, drive: number, count: number): State {
  let now = x;
  for (let i = 0; i < count; i += 1) now = step(now, drive);
  return now;
}

/** A weather of the model's own: from a start at random, 90 days on. */
function settled(drive: number, draw: Draw): State {
  const x = Array.from({ length: SITES }, () => drive + draw());
  return steps(x, drive, SPIN);
}

function computeClimate(drive: number): Climate {
  let x = settled(drive, mulberry(LONG_SEED));
  let twin = x.map((v, j) => (j === 0 ? v + TWIN : v));
  let grown = 0;
  let total = 0;
  let squares = 0;
  let wet = 0;
  for (let i = 0; i < SPIN + LONG; i += 1) {
    x = step(x, drive);
    twin = step(twin, drive);
    let gap = 0;
    for (let j = 0; j < SITES; j += 1) gap += (twin[j] - x[j]) * (twin[j] - x[j]);
    gap = Math.sqrt(gap);
    const back = TWIN / gap;
    for (let j = 0; j < SITES; j += 1) twin[j] = x[j] + (twin[j] - x[j]) * back;
    if (i < SPIN) continue;
    grown += Math.log(gap / TWIN);
    for (const v of x) {
      total += v;
      squares += v * v;
      if (v > RAIN) wet += 1;
    }
  }
  const count = LONG * SITES;
  const mean = total / count;
  const exponent = grown / (LONG * STEP);
  return {
    mean,
    spread: Math.sqrt(squares / count - mean * mean),
    doubling_days: exponent > SLOW ? (UNIT_DAYS * Math.log(2)) / exponent : null,
    wet_percent: (100 * wet) / count,
  };
}

const climates = new Map<number, Climate>();

/** The usual weather under `drive`, over 1000 days and all places; worked out once for each. */
function climate(drive: number): Climate {
  let known = climates.get(drive);
  if (!known) {
    known = computeClimate(drive);
    climates.set(drive, known);
  }
  return known;
}

/** How far the runs lie apart: the standard deviation among them, its square averaged over all places. */
function spreadOf(runs: State[]): number {
  const n = runs.length;
  let squares = 0;
  for (let j = 0; j < SITES; j += 1) {
    let sum = 0;
    for (const run of runs) sum += run[j];
    const mean = sum / n;
    for (const run of runs) squares += (run[j] - mean) * (run[j] - mean);
  }
  return Math.sqrt(squares / (n - 1) / SITES);
}

/** Nature and the fifty runs from a start that is measured, not known. */
export function ensemble(outlook: Outlook): Ensemble {
  checkOutlook(outlook);
  const size = (outlook.error / 100) * climate(outlook.drive).spread;
  const draw = mulberry(outlook.seed);
  let nature = settled(outlook.drive, draw);
  const measured = blurred(nature, size, draw);
  let runs = Array.from({ length: MEMBERS }, () => blurred(measured, size, draw));
  const seen: Ensemble = { nature: [nature[0]], runs: [runs.map((run) => run[0])], spread: [spreadOf(runs)] };
  for (let i = 0; i < DAYS * STEPS_A_DAY; i += 1) {
    nature = step(nature, outlook.drive);
    runs = runs.map((run) => step(run, outlook.drive));
    seen.nature.push(nature[0]);
    seen.runs.push(runs.map((run) => run[0]));
    seen.spread.push(spreadOf(runs));
  }
  return seen;
}

/** Until when the runs spread less than half as wide as usual, days; null if they do to the end. */
function seesDays(spread: readonly number[], usual: number): number | null {
  const at = spread.findIndex((value) => value >= HALF * usual);
  return at < 0 ? null : at / STEPS_A_DAY;
}

/** The step of `day`, to six hours. */
export function stepOf(day: number): number {
  return Math.min(DAYS * STEPS_A_DAY, Math.max(0, Math.floor(day * STEPS_A_DAY + 0.5)));
}

/** The page's numbers for the forecast `seen` of `outlook`, `day` days ahead. */
export function figures(outlook: Outlook, seen: Ensemble, day: number): ForecastFigures {
  const usual = climate(outlook.drive);
  const at = stepOf(day);
  const wet = seen.runs[at].filter((value) => value > RAIN).length;
  return {
    wet_runs: wet,
    wet_percent: (100 * wet) / MEMBERS,
    rained: seen.nature[at] > RAIN,
    spread_percent: (100 * seen.spread[at]) / usual.spread,
    sees_days: seesDays(seen.spread, usual.spread),
    doubling_days: usual.doubling_days,
    usual_wet_percent: usual.wet_percent,
  };
}

/** The spread's growth from four errors, each half the one before, averaged over many starts. */
export function growth(): Growth[] {
  const usual = climate(MANY_DRIVE).spread;
  const draw = mulberry(LONG_SEED + 1);
  let nature = settled(MANY_DRIVE, draw);
  const squares = MANY_ERRORS.map(() => new Array<number>(DAYS * STEPS_A_DAY + 1).fill(0));
  for (let start = 0; start < MANY_STARTS; start += 1) {
    squares.forEach((line, k) => {
      const size = (MANY_ERRORS[k] / 100) * usual;
      let runs = Array.from({ length: MANY_MEMBERS }, () => blurred(nature, size, draw));
      for (let i = 0; i < line.length; i += 1) {
        line[i] += spreadOf(runs) ** 2;
        runs = runs.map((run) => step(run, MANY_DRIVE));
      }
    });
    nature = steps(nature, MANY_DRIVE, APART);
  }
  return squares.map((line, k) => {
    const spread = line.map((s) => Math.sqrt(s / MANY_STARTS));
    return {
      error: MANY_ERRORS[k],
      spread_percent: spread.map((v) => (100 * v) / usual),
      sees_days: seesDays(spread, usual),
    };
  });
}

/** The forecasts five days ahead in ten groups by what they said of rain, and how often it then rained. */
export function told(): Told[] {
  const size = (TOLD_ERROR / 100) * climate(MANY_DRIVE).spread;
  const draw = mulberry(LONG_SEED + 2);
  let nature = settled(MANY_DRIVE, draw);
  const groups = Array.from({ length: 10 }, () => ({ count: 0, said: 0, came: 0 }));
  for (let start = 0; start < TOLD_STARTS; start += 1) {
    const measured = blurred(nature, size, draw);
    const starts = Array.from({ length: MEMBERS }, () => blurred(measured, size, draw));
    const runs = starts.map((run) => steps(run, MANY_DRIVE, TOLD_DAY * STEPS_A_DAY));
    nature = steps(nature, MANY_DRIVE, TOLD_DAY * STEPS_A_DAY);
    for (let j = 0; j < SITES; j += 1) {
      const wet = runs.filter((run) => run[j] > RAIN).length;
      const group = groups[Math.min(9, Math.floor((wet * 10) / MEMBERS))];
      group.count += 1;
      group.said += wet;
      if (nature[j] > RAIN) group.came += 1;
    }
    nature = steps(nature, MANY_DRIVE, APART - TOLD_DAY * STEPS_A_DAY);
  }
  return groups
    .filter((group) => group.count > 0)
    .map((group) => ({
      count: group.count,
      said_percent: (100 * group.said) / MEMBERS / group.count,
      came_percent: (100 * group.came) / group.count,
    }));
}
