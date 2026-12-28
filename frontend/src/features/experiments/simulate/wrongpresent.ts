/**
 * Names out of a hat, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/derangement.py`: who
 * draws whose name, how likely every number of own names is, and rounds in a row. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the page draws anew at a press and a hundred rounds at once. The generator (Mulberry32) works on 32-bit numbers, so
 * a seed gives the same names as in the engine. A change to the model is made in Python first.
 */

export const GUESTS: readonly [number, number] = [2, 10_000];
export const MOST_SEED = 2 ** 32 - 1;
export const MANY = 6;
const MOST_ROUNDS = 1000;
const TERMS = 25;

/** The engine's `Setup`. */
export interface Setup {
  guests: number;
  seed: number;
}

/** The engine's `DrawFigures`. */
interface DrawFigures {
  nobody_pct: number;
  each_pct: number;
  average: number;
  draws: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ guests, seed }: Setup): void {
  if (![guests, seed].every(Number.isInteger)) throw new Error("the guests and the seed are whole numbers");
  if (!(GUESTS[0] <= guests && guests <= GUESTS[1])) throw new Error(`${GUESTS[0]} to ${GUESTS[1]} guests draw`);
  if (!(0 <= seed && seed <= MOST_SEED)) throw new Error("the seed is a whole number from 0 to 2³² − 1");
}

/** The name each guest draws, the first guest's first; the names are the guests' numbers from 1 on (Fisher and Yates). */
export function draw(setup: Setup): number[] {
  checkSetup(setup);
  const names = Array.from({ length: setup.guests }, (_, i) => i + 1);
  let state = setup.seed;
  for (let last = setup.guests - 1; last > 0; last -= 1) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    const at = Math.floor((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * (last + 1));
    [names[at], names[last]] = [names[last], names[at]];
  }
  return names;
}

/** The guests who drew their own name, by their numbers. */
export const own = (names: readonly number[]): number[] => names.filter((name, i) => name === i + 1);

const FACTORIALS = Array.from({ length: TERMS + 1 }).reduce<number[]>(
  (all, _, i) => [...all, i === 0 ? 1 : all[i - 1] * i],
  [],
);

/** How likely it is that exactly `k` guests draw their own name: the source's sum, its smallest terms first. */
function exactly(guests: number, k: number): number {
  let sum = 0;
  for (let i = Math.min(guests - k, TERMS); i >= 0; i -= 1) sum += (i % 2 ? -1 : 1) / FACTORIALS[i];
  return sum / FACTORIALS[k];
}

/** How likely it is that 0, 1 … guests draw their own name, %, and last that `MANY` or more do. */
export function chances(guests: number): number[] {
  const each = Array.from({ length: Math.max(MANY, Math.min(guests, TERMS)) + 1 }, (_, k) =>
    k <= guests ? 100 * exactly(guests, k) : 0,
  );
  return [...each.slice(0, MANY), each.slice(MANY).reduce((sum, percent) => sum + percent, 0)];
}

/** The page's numbers for so many guests, over all orders of the slips. */
export function figures(guests: number): DrawFigures {
  const nobody = exactly(guests, 0);
  let average = 0;
  for (let k = Math.min(guests, TERMS); k > 0; k -= 1) average += k * exactly(guests, k);
  return { nobody_pct: 100 * nobody, each_pct: 100 / guests, average, draws: 1 / nobody };
}

/** How many guests draw their own name in each of the next `count` draws, those of the seeds that follow. */
export function rounds(setup: Setup, count: number): number[] {
  if (!Number.isInteger(count) || count < 1 || count > MOST_ROUNDS) {
    throw new Error(`1 to ${MOST_ROUNDS} rounds at a time`);
  }
  return Array.from(
    { length: count },
    (_, k) => own(draw({ ...setup, seed: (setup.seed + k + 1) % (MOST_SEED + 1) })).length,
  );
}
