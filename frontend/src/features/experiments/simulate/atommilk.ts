/**
 * Milking atoms, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/isotope_generator.py` — technetium-99m
 * growing back beside its mother, the milkings of a week and four hundred
 * single atoms — held to it by `simulate.test.ts`.
 *
 * Why here: the week runs in a frame loop and the reader milks when he likes.
 * A change to the model is made in Python first.
 */

/** Half-lives, h: molybdenum-99 and technetium-99m. */
const MOTHER_H = 65.932;
const DAUGHTER_H = 6.0066;
const SHARE = 0.876;
export const START_GBQ = 100;
/** A column stays a week, h. */
export const WEEK_H = 168;
/** The longest wait between two milkings by the clock, h. */
export const MOST_EVERY_H = 72;
/** How many single atoms are followed. */
const ATOMS = 400;
const STEP_H = 1;

const MOTHER_RATE = Math.log(2) / MOTHER_H;
const DAUGHTER_RATE = Math.log(2) / DAUGHTER_H;

/** What an atom is just now, the engine's `kinds`: the mother; technetium-99m or spent technetium in the column; the same in
 *  the last flask; gone with an earlier flask. */
export const KIND = { mother: 0, fresh: 1, spent: 2, flaskFresh: 3, flaskSpent: 4, gone: 5 } as const;

/** The engine's `Cow`: milked by the clock every so many hours (0: never), and the hours since the week began. */
export interface Cow {
  every: number;
  hours: number;
}

/** The engine's `CowFigures`: decays in GBq, hours, and the column's share of the most this round can reach. */
export interface CowFigures {
  mother: number;
  column: number;
  fullness: number;
  since: number;
  count: number;
  portion: number;
  flask: number;
  total: number;
}

/** The engine's `Moment`: a point of the course. */
export interface Moment {
  hours: number;
  mother: number;
  column: number;
}

function check(every: number, hours: number, byHand: readonly number[]): void {
  if (!(every === 0 || (every >= 1 && every <= MOST_EVERY_H))) {
    throw new Error(`milked every 1 to ${MOST_EVERY_H} hours, or never`);
  }
  if (![hours, ...byHand].every((t) => t >= 0 && t <= WEEK_H)) throw new Error(`the week has 0 to ${WEEK_H} hours`);
}

const mother = (hours: number) => START_GBQ * 2 ** (-hours / MOTHER_H);

/** How many atoms of technetium-99m are born, a billion a second. */
export const born = (hours: number) => SHARE * mother(hours);

/** The technetium-99m in the column at `hours`, last washed out at `milked`, GBq. */
export function regrown(milked: number, hours: number): number {
  const wait = hours - milked;
  const grown = Math.exp(-MOTHER_RATE * wait) - Math.exp(-DAUGHTER_RATE * wait);
  return ((born(milked) * DAUGHTER_RATE) / (DAUGHTER_RATE - MOTHER_RATE)) * grown;
}

/** After so many hours the column is at its fullest. */
export const bestWait = () => Math.log(DAUGHTER_RATE / MOTHER_RATE) / (DAUGHTER_RATE - MOTHER_RATE);

/** The hours of the week at which the column is milked, by the clock and by hand. */
function milkings(every: number, byHand: readonly number[] = []): number[] {
  check(every, 0, byHand);
  const byClock = every ? Array.from({ length: Math.floor(WEEK_H / every) }, (_, k) => (k + 1) * every) : [];
  return [...new Set([...byClock, ...byHand])].sort((a, b) => a - b);
}

/** What there is at a moment, with the milkings done by then. */
export function figures(cow: Cow, byHand: readonly number[] = []): CowFigures {
  check(cow.every, cow.hours, byHand);
  const done = [0, ...milkings(cow.every, byHand).filter((t) => t <= cow.hours)];
  const portions = done.slice(1).map((at, k) => regrown(done[k], at));
  const last = done[done.length - 1];
  const since = cow.hours - last;
  const column = regrown(last, cow.hours);
  const portion = portions.at(-1) ?? 0;
  return {
    mother: mother(cow.hours),
    column,
    fullness: column / regrown(last, last + bestWait()),
    since,
    count: portions.length,
    portion,
    flask: portion * 2 ** (-since / DAUGHTER_H),
    total: portions.reduce((sum, one) => sum + one, 0),
  };
}

/** The whole week as it will go: at a milking two points, before and after it. */
export function course(every: number, byHand: readonly number[] = []): Moment[] {
  const moments: Moment[] = [];
  let last = 0;
  for (const end of [...milkings(every, byHand), WEEK_H]) {
    // None after a milking at the very end: one point, the empty column.
    const steps = Math.ceil((end - last) / STEP_H);
    for (let k = 0; k <= steps; k++) {
      const at = last + ((end - last) * k) / Math.max(1, steps);
      moments.push({ hours: at, mother: mother(at), column: regrown(last, at) });
    }
    last = end;
  }
  return moments;
}

/** Mulberry32: the same numbers from 0 to 1 here and in the engine. */
function drawsFrom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let z = Math.imul(state ^ (state >>> 15), state | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 2 ** 32;
  };
}

function kindOf(leaves: number, dies: number, times: readonly number[], hours: number): number {
  if (hours < leaves) return KIND.mother;
  const fresh = hours < dies;
  const washed = times.find((t) => t >= leaves);
  if (washed === undefined) return fresh ? KIND.fresh : KIND.spent;
  if (washed !== times[times.length - 1]) return KIND.gone;
  return fresh ? KIND.flaskFresh : KIND.flaskSpent;
}

/** What each of the four hundred atoms is just now; the same seed is the same week. */
export function kinds(cow: Cow, byHand: readonly number[], seed: number): number[] {
  check(cow.every, cow.hours, byHand);
  const times = milkings(cow.every, byHand).filter((t) => t <= cow.hours);
  const draw = drawsFrom(seed);
  return Array.from({ length: ATOMS }, () => {
    const leaves = -Math.log(1 - draw()) / MOTHER_RATE;
    const lasts = -Math.log(1 - draw()) / DAUGHTER_RATE;
    // The rest of the mother's decays skip the technetium that lasts six hours.
    const dies = draw() < SHARE ? leaves + lasts : leaves;
    return kindOf(leaves, dies, times, cow.hours);
  });
}
