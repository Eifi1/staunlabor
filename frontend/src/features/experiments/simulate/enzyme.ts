/**
 * A helper with only two hands, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/enzyme_kinetics.py` — the law's figures
 * for the bench, the helpers one by one, change by change from the seed, and
 * the minutes a jar of 1913 takes — held to it by `simulate.test.ts`.
 *
 * Why here: the helpers move at sixty frames a second, and the sliders change
 * the bench under them. Not ported: the equations without the steady state,
 * which only the text and a check quote. `JARS` is Michaelis and Menten's last
 * table, as the engine has it, for the drawing. A change to the model is made in
 * Python first.
 */

export const KM_MM = 16.7;
export const KF_MM = 58.8;
export const KG_MM = 91.0;
export const CONST_PER_MIN = 0.0454;
export const SPLIT_PER_S = 1.0;
export const LET_GO_PER_S = 1.0;
export const RIVAL_OFF_PER_S = 1.0;
export const LEAST_SUGAR = 0.1;
export const MOST_SUGAR = 1024.0;
export const MOST_FRUCTOSE = 1000.0;
export const MOST_HELPERS = 48;
export const MOST_S = 20_000.0;
export const EMPTY = 0;
export const BUSY = 1;
export const BLOCKED = 2;

const STEP = 0x6d2b79f5;

/** The sugar a jar held at the start, mM, and its readings: the minute and the share split. */
interface Jar {
  start_mm: number;
  readings: readonly (readonly [number, number])[];
}

export const JARS: readonly Jar[] = [
  {
    start_mm: 20.8,
    readings: [
      [17, 0.331],
      [27, 0.452],
      [38, 0.611],
      [62, 0.736],
      [95, 0.86],
      [1372, 0.99],
    ],
  },
  {
    start_mm: 41.6,
    readings: [
      [10.25, 0.1147],
      [30.75, 0.3722],
      [61.75, 0.615],
      [90.75, 0.747],
      [112.7, 0.85],
      [132.7, 0.925],
      [154.7, 0.94],
    ],
  },
  {
    start_mm: 83,
    readings: [
      [49.5, 0.352],
      [90, 0.575],
      [125, 0.69],
      [151, 0.766],
      [208, 0.9],
    ],
  },
  {
    start_mm: 166.7,
    readings: [
      [8, 0.035],
      [16, 0.0636],
      [28, 0.108],
      [52, 0.198],
      [82, 0.3],
      [103, 0.378],
    ],
  },
  {
    start_mm: 333,
    readings: [
      [7, 0.0164],
      [14, 0.0316],
      [26, 0.0528],
      [49, 0.0923],
      [75, 0.1404],
      [117, 0.2137],
      [1052, 0.9834],
    ],
  },
];

/** The engine's `Bench`: the sugar kept at this, the enzyme's places, the fructose. */
export interface Bench {
  sugar_mm: number;
  helpers: number;
  fructose_mm: number;
}

/** The engine's `EnzymeFigures`. */
export interface EnzymeFigures {
  half_mm: number;
  busy: number;
  blocked: number;
  empty: number;
  all_per_s: number;
  doubled: number;
  work_s: number;
  wait_s: number;
}

/** The engine's `Shift`: the helpers at a moment of the picture's clock. */
export interface Shift {
  seed: number;
  draws: number;
  clock_s: number;
  next_s: number;
  holds: readonly number[];
  split_at: readonly (number | null)[];
  split: number;
}

/** The engine's `Bench.__post_init__`: the same bounds, the same refusals. */
function checkBench(b: Bench): void {
  if (!(Number.isFinite(b.sugar_mm) && b.sugar_mm >= LEAST_SUGAR && b.sugar_mm <= MOST_SUGAR)) {
    throw new Error(`the sugar is ${LEAST_SUGAR} to ${MOST_SUGAR} mM`);
  }
  if (!(Number.isFinite(b.fructose_mm) && b.fructose_mm >= 0 && b.fructose_mm <= MOST_FRUCTOSE)) {
    throw new Error(`the fructose is naught to ${MOST_FRUCTOSE} mM`);
  }
  if (!Number.isInteger(b.helpers) || b.helpers < 1 || b.helpers > MOST_HELPERS) {
    throw new Error(`the helpers are 1 to ${MOST_HELPERS}, whole`);
  }
}

export function figures(b: Bench): EnzymeFigures {
  checkBench(b);
  const rival = b.fructose_mm / KF_MM;
  const half = KM_MM * (1 + rival);
  const whole = b.sugar_mm + half;
  const busy = b.sugar_mm / whole;
  return {
    half_mm: half,
    busy,
    blocked: (KM_MM * rival) / whole,
    empty: KM_MM / whole,
    all_per_s: SPLIT_PER_S * busy * b.helpers,
    doubled: (2 * whole) / (2 * b.sugar_mm + half),
    work_s: 1 / SPLIT_PER_S,
    wait_s: half / (SPLIT_PER_S * b.sugar_mm),
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** How often something happens to an empty, a busy and a blocked place, a second. */
function ratesOf(b: Bench): readonly number[] {
  const busy = LET_GO_PER_S + SPLIT_PER_S;
  const sugar = (busy / KM_MM) * b.sugar_mm;
  return [sugar + (RIVAL_OFF_PER_S / KF_MM) * b.fructose_mm, busy, RIVAL_OFF_PER_S];
}

const totalOf = (rates: readonly number[], holds: readonly number[]) =>
  holds.reduce((sum, held) => sum + rates[held], 0);

/** The time to the next change of any of them, `−ln(1 − u)/R`. */
const pause = (rates: readonly number[], holds: readonly number[], u: number) =>
  -Math.log(1 - u) / totalOf(rates, holds);

/** The helpers at the clock's naught, each holding what the law gives it on average. */
export function begin(b: Bench, seed: number): Shift {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  const f = figures(b);
  const holds = Array.from({ length: b.helpers }, (_, k) => {
    const u = draw(seed, k);
    return u < f.busy ? BUSY : u < f.busy + f.blocked ? BLOCKED : EMPTY;
  });
  return {
    seed,
    draws: b.helpers + 1,
    clock_s: 0,
    next_s: pause(ratesOf(b), holds, draw(seed, b.helpers)),
    holds,
    split_at: holds.map(() => null),
    split: 0,
  };
}

/** The helpers at `untilS` on the clock, change by change: the same place in one step or in many. */
export function advance(b: Bench, shift: Shift, untilS: number): Shift {
  checkBench(b);
  if (shift.holds.length !== b.helpers) throw new Error("a shift goes on with the helpers it began with");
  if (!(untilS >= shift.clock_s && untilS <= MOST_S)) throw new Error(`the clock runs on, to ${MOST_S} s at most`);
  const rates = ratesOf(b);
  const sugar = ((LET_GO_PER_S + SPLIT_PER_S) / KM_MM) * b.sugar_mm;
  const holds = [...shift.holds];
  const splitAt = [...shift.split_at];
  let { draws, split } = shift;
  let now = shift.next_s;
  while (now <= untilS) {
    let left = draw(shift.seed, draws) * totalOf(rates, holds);
    let who = 0;
    // The last place takes what rounding leaves over.
    while (who < b.helpers - 1 && left >= rates[holds[who]]) {
      left -= rates[holds[who]];
      who += 1;
    }
    if (holds[who] === EMPTY) {
      holds[who] = left < sugar ? BUSY : BLOCKED;
    } else {
      if (holds[who] === BUSY && left < SPLIT_PER_S) {
        splitAt[who] = now;
        split += 1;
      }
      holds[who] = EMPTY;
    }
    now += pause(rates, holds, draw(shift.seed, draws + 1));
    draws += 2;
  }
  return { ...shift, draws, clock_s: untilS, next_s: now, holds, split_at: splitAt, split };
}

/** The minutes until `share` of a jar's sugar is split: the integral of 1913 at its one constant. */
export function jarMinutes(startMm: number, share: number): number {
  if (!(startMm > 0 && startMm <= MOST_SUGAR)) throw new Error(`a jar starts with up to ${MOST_SUGAR} mM of sugar`);
  if (!(share >= 0 && share < 1)) throw new Error("the share split is naught to under one");
  const halves = 1 / KF_MM + 1 / KG_MM;
  const grown = -(1 + startMm * halves) * Math.log(1 - share) + startMm * share * (1 / KM_MM - halves);
  return grown / CONST_PER_MIN;
}
