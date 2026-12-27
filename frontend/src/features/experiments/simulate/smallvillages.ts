/**
 * The best schools are small, and the worst too, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/small_samples.py` — the hundred schools, a year's test with its ranking, many years added up,
 * and the chance of a share far off by luck alone — held to it by `simulate.test.ts`.
 *
 * Why here: years pass several times a second, and every slider answers at once. The generator (Mulberry32) works on 32-bit
 * integers, so a seed gives the same years here as in the engine. There is no route; a change is made in Python first.
 */

import type { SmallvillagesRequest } from "@/shared/types/experiments";

export const SCHOOLS = 100;
/** So many stand at each end of the ranking. */
export const PICKED = 10;
/** The schools in order of size are counted in groups of so many: fifths. */
export const GROUP = 20;
/** The largest school's pupils, and the smallest's, at least and at most. */
const LARGEST = 1000;
export const SMALLEST: readonly [number, number] = [10, 1000];
/** The chance to pass, and the spread of the real differences. */
export const CHANCE: readonly [number, number] = [0.1, 0.9];
export const DIFFER: readonly [number, number] = [0, 0.1];
/** The funnel's half width, in spreads. */
export const LIMIT = 3;
/** "Far off" is so many points from the true chance. */
export const POINTS = 10;

/** A school's true chance stays off 0 and 1 by so much. */
const EDGE = 0.01;
/** A count less likely than this share of the likeliest one is left out. */
const FAINT = 1e-17;
/** The years' dice are this far apart. */
const YEAR_STEP = 7919;

/** How many pupils, and the chance with which each of them passes. */
export interface School {
  size: number;
  chance: number;
}

/** How many passed in each school, the schools from the best to the worst, and how many lay outside the funnel. */
export interface Year {
  passed: readonly number[];
  ranking: readonly number[];
  outside: number;
}

/** Over some years: how many of the ten best came from each fifth of the sizes, from the smallest on; the same for the ten worst; and
 *  how many schools lay outside the funnel. */
export interface Tally {
  best: readonly number[];
  worst: readonly number[];
  outside: number;
}

/** The first count that is not hopelessly rare, and from there on every count's chance. */
type Odds = readonly [number, readonly number[]];

/** Mulberry32: draws in [0, 1), the same numbers here and in the engine. */
function mulberry(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The schools, from the smallest to the largest. The real differences are drawn once, normal, and know nothing of the size. */
export function league({ chance, differ, smallest, seed }: SmallvillagesRequest): readonly School[] {
  const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;
  if (!(within(chance, CHANCE) && within(differ, DIFFER) && within(smallest, SMALLEST)))
    throw new RangeError(
      `a chance from ${CHANCE[0]} to ${CHANCE[1]}, differences from 0 to ${DIFFER[1]}, ` +
        `the smallest school from ${SMALLEST[0]} to ${SMALLEST[1]}`,
    );
  const draw = mulberry(seed);
  return Array.from({ length: SCHOOLS }, (_, i): School => {
    const size = Math.floor(smallest * (LARGEST / smallest) ** (i / (SCHOOLS - 1)) + 0.5);
    const far = Math.sqrt(-2 * Math.log(1 - draw()));
    const normal = far * Math.cos(2 * Math.PI * draw());
    return { size, chance: Math.min(1 - EDGE, Math.max(EDGE, chance + differ * normal)) };
  });
}

/** The spread (standard deviation) of the share that passes: `√(p(1 − p)/n)`. */
export const spread = (pupils: number, chance: number) => Math.sqrt((chance * (1 - chance)) / pupils);

/** The binomial distribution, built from the likeliest count outwards, so that no factor is too large or too small for a number. */
function worked(pupils: number, chance: number): Odds {
  if (!(pupils >= 1 && chance > 0 && chance < 1))
    throw new RangeError("at least one pupil, and a chance between 0 and 1");
  const ratio = chance / (1 - chance);
  const likeliest = Math.min(pupils, Math.floor((pupils + 1) * chance));
  const up = [1];
  while (likeliest + up.length <= pupils && up[up.length - 1] > FAINT) {
    const k = likeliest + up.length;
    up.push((up[up.length - 1] * ratio * (pupils - k + 1)) / k);
  }
  const down = [1];
  while (likeliest - down.length >= 0 && down[down.length - 1] > FAINT) {
    const k = likeliest - down.length;
    down.push((down[down.length - 1] * (k + 1)) / (ratio * (pupils - k)));
  }
  const weights = [...down.slice(1).reverse(), ...up];
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return [likeliest - down.length + 1, weights.map((weight) => weight / total)];
}

const kept = new Map<string, Odds>();

/** Every school's distribution is worked out once and kept: two leagues' worth. */
function odds(pupils: number, chance: number): Odds {
  const key = `${pupils} ${chance}`;
  const known = kept.get(key);
  if (known) return known;
  const found = worked(pupils, chance);
  if (kept.size >= 2 * SCHOOLS) kept.clear();
  kept.set(key, found);
  return found;
}

/** The chance that so many pupils pass, or more. */
function atLeast(pupils: number, chance: number, count: number): number {
  const [first, chances] = odds(pupils, chance);
  return chances.slice(Math.max(0, count - first)).reduce((sum, one) => sum + one, 0);
}

/** The chance of a share ten points or more below the true chance (a whole per cent), and of one ten points or more above it. */
export function extremes(pupils: number, chance: number): readonly [number, number] {
  const percent = Math.floor(100 * chance + 0.5);
  const low = Math.floor((pupils * (percent - POINTS)) / 100);
  const high = Math.ceil((pupils * (percent + POINTS)) / 100);
  return [1 - atLeast(pupils, chance, low + 1), atLeast(pupils, chance, high)];
}

function passedIn({ size, chance }: School, drawn: number): number {
  const [first, chances] = odds(size, chance);
  let left = drawn;
  const found = chances.findIndex((one) => (left -= one) < 0);
  return first + (found < 0 ? chances.length - 1 : found);
}

/** The test of one year. Schools with the same share stand in an order drawn by lot. */
export function year(setup: SmallvillagesRequest, schools: readonly School[], number: number): Year {
  const draw = mulberry(setup.seed * 1_000_003 + number * YEAR_STEP);
  const lots: number[] = [];
  const passed = schools.map((school) => {
    const count = passedIn(school, draw());
    lots.push(draw());
    return count;
  });
  const share = passed.map((k, i) => k / schools[i].size);
  const ranking = schools.map((_, i) => i).sort((a, b) => share[b] - share[a] || lots[a] - lots[b]);
  const outside = share.filter(
    (part, i) => Math.abs(part - setup.chance) > LIMIT * spread(schools[i].size, setup.chance),
  ).length;
  return { passed, ranking, outside };
}

/** So many years from the `first` on, added up. */
export function gather(setup: SmallvillagesRequest, first: number, years: number): Tally {
  const schools = league(setup);
  const best = Array.from({ length: SCHOOLS / GROUP }, () => 0);
  const worst = best.map(() => 0);
  let outside = 0;
  for (let number = first; number < first + years; number++) {
    const now = year(setup, schools, number);
    for (const i of now.ranking.slice(0, PICKED)) best[Math.floor(i / GROUP)] += 1;
    for (const i of now.ranking.slice(-PICKED)) worst[Math.floor(i / GROUP)] += 1;
    outside += now.outside;
  }
  return { best, worst, outside };
}
