/**
 * Chance comes in clumps, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/poisson_process.py`, held to it by `simulate.test.ts`: the year's accidents in their
 * weeks, Poisson's law, how often chance fills a week as much, Clarke's squares, the two fields of dots.
 *
 * Why here: the weeks go by several a second and the sliders are answered at once. The draws are the engine's, so both
 * count the same accidents. A change to the model is made in Python first.
 */

export const WEEKS = 52;
export const ACCIDENTS = [5, 156] as const;
export const MOST_SEED = 4_294_967_295;
export const TRIPLE = 3;
export const CLASSES = 10;
const WAYS: readonly string[] = ["chance", "spread"];
export const LONDON_SQUARES = [229, 211, 93, 35, 7, 1] as const;
const LONDON_HITS = 537;
export const FIELD_SIDE = 15;
const FIELD_SEED = 1972;
/** Terms of Poisson's law added up for the last class. */
const REACH = 40;
/** Mulberry32's step. */
const STEP = 0x6d2b79f5;

/** How the accidents come about: by chance, or each in a stretch of the year of its own. */
export type Way = "chance" | "spread";

/** The engine's `Setup`: the accidents in the year, how they come about, the draw. */
export interface Setup {
  accidents: number;
  way: Way;
  seed: number;
}

/** The engine's `YearFigures`: what the weeks gone by hold, and what chance would have. */
export interface YearFigures {
  accidents: number;
  empty: number;
  busiest: number;
  triples: number;
  seen: number[];
  expected: number[];
  expected_triples: number;
  share: number;
}

/** The engine's `London`. */
interface London {
  expected: number[];
  misfit: number;
  share: number;
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup({ accidents, way, seed }: Setup): void {
  if (!Number.isInteger(accidents) || accidents < ACCIDENTS[0] || accidents > ACCIDENTS[1]) {
    throw new Error("a year has 5 to 156 accidents, a whole number");
  }
  if (!WAYS.includes(way)) throw new Error("the accidents come by chance or spread out");
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error("the seed is a whole number from 0 to 4294967295");
  }
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const total = (numbers: readonly number[]) => numbers.reduce((sum, n) => sum + n, 0);

/** The accidents in each of the 52 weeks. */
export function year(setup: Setup): number[] {
  checkSetup(setup);
  const weeks = new Array<number>(WEEKS).fill(0);
  for (let i = 0; i < setup.accidents; i += 1) {
    const at = draw(setup.seed, i);
    weeks[Math.floor((setup.way === "chance" ? at : (i + at) / setup.accidents) * WEEKS)] += 1;
  }
  return weeks;
}

/** Poisson's chances of 0, 1, … and, last of `classes`, of that many or more. */
function poisson(mean: number, classes: number): number[] {
  const chances = [Math.exp(-mean)];
  for (let k = 1; k < classes - 1; k += 1) chances.push((chances[k - 1] * mean) / k);
  let more = 0;
  let term = chances[classes - 2];
  for (let k = classes - 1; k < classes + REACH; k += 1) {
    term *= mean / k;
    more += term;
  }
  return [...chances, more];
}

/** The chance that none of the 52 weeks gets more than `most` of the accidents, counted week by week. */
function noMoreThan(accidents: number, most: number): number {
  const terms = [1];
  for (let j = 1; j <= most; j += 1) terms.push(terms[j - 1] / j);
  let ways = [1, ...new Array<number>(accidents).fill(0)];
  for (let week = 0; week < WEEKS; week += 1) {
    ways = ways.map((_, n) => {
      let sum = 0;
      for (let j = 0; j <= Math.min(most, n); j += 1) sum += terms[j] * ways[n - j];
      return sum;
    });
  }
  let chance = ways[accidents];
  for (let i = 1; i <= accidents; i += 1) chance *= i / WEEKS;
  return chance;
}

/** The page's numbers once `passed` weeks (0 to 52) have gone by; `weeks` are `year`'s. */
export function figures(setup: Setup, weeks: readonly number[], passed: number): YearFigures {
  checkSetup(setup);
  if (!Number.isInteger(passed) || passed < 0 || passed > WEEKS) {
    throw new Error("a year has 0 to 52 whole weeks gone by");
  }
  const gone = weeks.slice(0, passed);
  const seen = new Array<number>(CLASSES).fill(0);
  for (const k of gone) seen[Math.min(k, CLASSES - 1)] += 1;
  const expected = poisson(setup.accidents / WEEKS, CLASSES).map((p) => passed * p);
  const busiest = Math.max(0, ...gone);
  return {
    accidents: total(gone),
    empty: seen[0],
    busiest,
    triples: total(seen.slice(TRIPLE)),
    seen,
    expected,
    expected_triples: total(expected.slice(TRIPLE)),
    share: busiest === 0 ? 1 : 1 - noMoreThan(setup.accidents, busiest - 1),
  };
}

/** Clarke's 576 squares against Poisson's law, with the chi-squared test's four degrees of freedom. */
export function london(): London {
  const squares = total(LONDON_SQUARES);
  const expected = poisson(LONDON_HITS / squares, LONDON_SQUARES.length).map((p) => squares * p);
  const misfit = total(LONDON_SQUARES.map((o, k) => (o - expected[k]) ** 2 / expected[k]));
  return { expected, misfit, share: Math.exp(-misfit / 2) * (1 + misfit / 2) };
}

/** 225 dots on a field of 15 by 15 small squares: anywhere (`chance`), or one in each square (`spread`). */
export function field(way: Way): [number, number][] {
  return Array.from({ length: FIELD_SIDE ** 2 }, (_, i) => {
    const [x, y] = [draw(FIELD_SEED, 2 * i), draw(FIELD_SEED, 2 * i + 1)];
    return way === "chance" ? [x * FIELD_SIDE, y * FIELD_SIDE] : [(i % FIELD_SIDE) + x, Math.floor(i / FIELD_SIDE) + y];
  });
}
