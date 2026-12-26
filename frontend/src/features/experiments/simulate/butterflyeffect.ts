/**
 * The butterfly's wing, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/lorenz_attractor.py`, two
 * weathers of Lorenz's three equations whose starts hardly differ, held to it by `simulate.test.ts`. No route: the page follows both
 * paths frame by frame. A change to the model is made in Python first.
 *
 * Every sum stands in the engine's order: this model doubles the last bit's difference too.
 */

export const AIRS = ["calm", "wild"] as const;
export type Air = (typeof AIRS)[number];
const SIGMA = 10;
const B = 8 / 3;
const HEATS: Record<Air, number> = { calm: 13, wild: 28 };
const STEP = 0.01;
/** Steps in a unit of time. */
export const STEPS = 100;
/** How long the page follows the two, units of time. */
export const DURATION = 50;
const APART = 10;
export const DIGITS: readonly [number, number] = [1, 12];
export const WEATHERS: readonly [number, number] = [0, 99];
const LEAD = 20;
const LATER = 3;
const START_WEATHER = 5;
const START_DIGIT = 3;
const MANY = 25;
const GROWTH_UNITS = 2000;
const CLIMATE_UNITS = 1000;
const TWIN = 1e-8;
/** The histogram of `x`, from minus to plus this, in bins so wide. */
export const REACH = 20;
export const BIN = 2;

export type State = readonly [number, number, number];

/** The engine's `Setup`. */
export interface Setup {
  air: Air;
  digit: number;
  weather: number;
  t: number;
}

function check({ air, digit, weather, t }: Setup): void {
  if (!AIRS.includes(air)) throw new Error(`the air is one of ${AIRS.join(", ")}`);
  const bounded: [string, number, readonly [number, number]][] = [
    ["digit", digit, DIGITS],
    ["weather", weather, WEATHERS],
    ["t", t, [0, DURATION]],
  ];
  for (const [name, value, [low, high]] of bounded) {
    if (!(low <= value && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
  if (!Number.isInteger(digit) || !Number.isInteger(weather)) throw new Error("digit and weather are whole numbers");
}

function step([x, y, z]: State, r: number): State {
  const h = STEP / 2;
  const a1 = SIGMA * (y - x);
  const b1 = x * (r - z) - y;
  const c1 = x * y - B * z;
  let u = x + h * a1;
  let v = y + h * b1;
  let w = z + h * c1;
  const a2 = SIGMA * (v - u);
  const b2 = u * (r - w) - v;
  const c2 = u * v - B * w;
  u = x + h * a2;
  v = y + h * b2;
  w = z + h * c2;
  const a3 = SIGMA * (v - u);
  const b3 = u * (r - w) - v;
  const c3 = u * v - B * w;
  u = x + STEP * a3;
  v = y + STEP * b3;
  w = z + STEP * c3;
  const a4 = SIGMA * (v - u);
  const b4 = u * (r - w) - v;
  const c4 = u * v - B * w;
  const k = STEP / 6;
  return [
    x + k * (a1 + 2 * a2 + 2 * a3 + a4),
    y + k * (b1 + 2 * b2 + 2 * b3 + b4),
    z + k * (c1 + 2 * c2 + 2 * c3 + c4),
  ];
}

function startOf(weather: number): State {
  let s: State = [0, 1, 0];
  const steps = weather ? (LEAD + LATER * weather) * STEPS : 0;
  for (let i = 0; i < steps; i++) s = step(s, HEATS.wild);
  return s;
}

function beside([x, y, z]: State, digit: number): State {
  let ten = 1;
  for (let i = 0; i < digit; i++) ten *= 10;
  return [x + 1 / ten, y, z];
}

function gapOf(a: State, b: State): number {
  const u = a[0] - b[0];
  const v = a[1] - b[1];
  const w = a[2] - b[2];
  return Math.sqrt(u * u + v * v + w * w);
}

/** The engine's `Pair`: both paths, a state every step. */
export interface Pair {
  first: State[];
  twin: State[];
  parted: number | null;
}

export function pair(setup: Setup): Pair {
  check(setup);
  const r = HEATS[setup.air];
  let a = startOf(setup.weather);
  let b = beside(a, setup.digit);
  const first = [a];
  const twin = [b];
  let parted: number | null = null;
  for (let i = 1; i <= DURATION * STEPS; i++) {
    a = step(a, r);
    b = step(b, r);
    first.push(a);
    twin.push(b);
    if (parted === null && gapOf(a, b) >= APART) parted = i / STEPS;
  }
  return { first, twin, parted };
}

function reversals(path: State[], upto: number): number {
  let turned = 0;
  for (let i = 1; i <= upto; i++) if (path[i][0] * path[i - 1][0] < 0) turned += 1;
  return turned;
}

/** The engine's `WingFigures`. */
export interface WingFigures {
  x: number;
  z: number;
  twin_x: number;
  gap: number;
  parted: number | null;
  reversals: number;
  twin_reversals: number;
  heat: number;
  limit_heat: number;
  middle: number;
}

export function figures(setup: Setup, seen: Pair): WingFigures {
  check(setup);
  const at = Math.floor(setup.t * STEPS + 0.5);
  const first = seen.first[at];
  const twin = seen.twin[at];
  return {
    x: first[0],
    z: first[2],
    twin_x: twin[0],
    gap: gapOf(first, twin),
    parted: seen.parted,
    reversals: reversals(seen.first, at),
    twin_reversals: reversals(seen.twin, at),
    heat: HEATS[setup.air],
    limit_heat: (SIGMA * (SIGMA + B + 3)) / (SIGMA - B - 1),
    middle: Math.sqrt(B * (HEATS[setup.air] - 1)),
  };
}

/** How fast a small gap grows in the restless air, per unit of time. */
export function growthRate(): number {
  const r = HEATS.wild;
  let a = startOf(START_WEATHER);
  let b: State = [a[0] + TWIN, a[1], a[2]];
  let grown = 0;
  for (let i = 0; i < GROWTH_UNITS * STEPS; i++) {
    a = step(a, r);
    b = step(b, r);
    const gap = gapOf(a, b);
    grown += Math.log(gap / TWIN);
    const k = TWIN / gap;
    b = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  return grown / GROWTH_UNITS;
}

/** The engine's `Precision`: when starts that differ in one digit part, over many weathers. */
export interface Precision {
  digit: number;
  mean: number;
  least: number;
  most: number;
}

export function precision(): Precision[] {
  const r = HEATS.wild;
  const times: number[][] = Array.from({ length: DIGITS[1] - DIGITS[0] + 1 }, () => []);
  for (let weather = 1; weather <= MANY; weather++) {
    let a = startOf(weather);
    const path = [a];
    for (let i = 0; i < DURATION * STEPS; i++) {
      a = step(a, r);
      path.push(a);
    }
    times.forEach((kept, k) => {
      let b = beside(path[0], DIGITS[0] + k);
      let i = 0;
      while (i < DURATION * STEPS && gapOf(path[i], b) < APART) {
        b = step(b, r);
        i += 1;
      }
      kept.push(i / STEPS);
    });
  }
  return times.map((kept, k) => ({
    digit: DIGITS[0] + k,
    mean: kept.reduce((sum, t) => sum + t, 0) / MANY,
    least: Math.min(...kept),
    most: Math.max(...kept),
  }));
}

/** The engine's `Climate`: one weather over a long time. */
export interface Climate {
  shares: number[];
  reversals: number;
  right_percent: number;
}

function long(from: State): Climate {
  const r = HEATS.wild;
  const count = new Array<number>((2 * REACH) / BIN).fill(0);
  const total = CLIMATE_UNITS * STEPS;
  let s = from;
  let turned = 0;
  let right = 0;
  for (let i = 0; i < total; i++) {
    const was = s[0];
    s = step(s, r);
    if (s[0] * was < 0) turned += 1;
    if (s[0] > 0) right += 1;
    count[Math.min(count.length - 1, Math.max(0, Math.floor((s[0] + REACH) / BIN)))] += 1;
  }
  return { shares: count.map((n) => (100 * n) / total), reversals: turned, right_percent: (100 * right) / total };
}

export function climate(): [Climate, Climate] {
  const start = startOf(START_WEATHER);
  return [long(start), long(beside(start, START_DIGIT))];
}
