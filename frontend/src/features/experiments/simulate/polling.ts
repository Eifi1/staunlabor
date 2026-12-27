/**
 * A thousand for eight million, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/poll_margin.py` — the
 * margin of a poll, one poll, many polls added up, and what such polls do in the long run — held to it by `simulate.test.ts`.
 *
 * Why here: polls pass several times a second, and every slider answers at once. The generator (Mulberry32) works on 32-bit integers,
 * so a seed gives the same polls here as in the engine. There is no route; a change is made in Python first.
 */

import type { PollingRequest } from "@/shared/types/experiments";

/** The bounds: the true share of yes, the people of the country, the people asked, how much more readily the no side answers. */
export const SHARE: readonly [number, number] = [0.3, 0.7];
export const PEOPLE: readonly [number, number] = [1000, 1_000_000_000];
export const ASKED: readonly [number, number] = [100, 2_500_000];
export const EAGER: readonly [number, number] = [1, 2.5];
/** So many standard deviations either way hold 95 % of a bell curve. */
const Z95 = 1.96;

/** A count less likely than this share of the likeliest one is left out. */
const FAINT = 1e-17;
/** The polls' dice are this far apart. */
const POLL_STEP = 7919;

/** How many said yes, their share of those asked, the margin that goes with it, and whether the true share lies within it. */
export interface Poll {
  yes: number;
  result: number;
  margin: number;
  hit: boolean;
}

/** The mean result less the true share, the results' standard deviation, and how many people drawn by lot err as much. */
interface Outlook {
  lean: number;
  scatter: number;
  worth: number;
}

/** The first count of yes that is not hopelessly rare, the running sum of the chances from there on, and their mean and spread. */
interface Odds {
  first: number;
  running: readonly number[];
  mean: number;
  deviation: number;
}

/** Mulberry32's first draw in [0, 1), the same number here and in the engine. */
function drawnBy(seed: number): number {
  const state = ((seed >>> 0) + 0x6d2b79f5) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** How many in the country would say yes. */
function yesPeople({ share, people, asked, eager }: PollingRequest): number {
  const within = (value: number, low: number, high: number) => value >= low && value <= high;
  if (!(
    within(share, ...SHARE) &&
    within(people, ...PEOPLE) &&
    within(asked, ASKED[0], Math.min(ASKED[1], people)) &&
    within(eager, ...EAGER)
  ))
    throw new RangeError(
      `a share from ${SHARE[0]} to ${SHARE[1]}, a country of ${PEOPLE[0]} to ${PEOPLE[1]}, ${ASKED[0]} to ${ASKED[1]} asked ` +
        `and no more than live there, an eagerness from 1 to ${EAGER[1]}`,
    );
  return Math.floor(share * people + 0.5);
}

/** The margin of 95 %: `1.96·√(q(1 − q)/n)·√((N − n)/(N − 1))`. */
export function margin(share: number, asked: number, people: number): number {
  if (!(share >= 0 && share <= 1 && asked >= 1 && asked <= people && people > 1))
    throw new RangeError("a share from 0 to 1, and at least one person asked, but no more than there are");
  return Z95 * Math.sqrt((((share * (1 - share)) / asked) * (people - asked)) / (people - 1));
}

/** The chances of every count of yes, built from the likeliest outwards, so that no factor is too large or too small for a number. */
function worked(setup: PollingRequest): Odds {
  const yes = yesPeople(setup);
  const { asked } = setup;
  const no = setup.people - yes;
  const weight = 1 / setup.eager;
  const [low, high] = [Math.max(0, asked - no), Math.min(asked, yes)];
  // The likeliest count solves a quadratic, written so that it holds for equal readiness too.
  const a = 1 - weight;
  const b = no - asked + weight * (yes + asked + 2);
  const c = weight * (yes + 1) * (asked + 1);
  const likeliest = Math.min(high, Math.max(low, Math.floor((2 * c) / (b + Math.sqrt(b * b + 4 * a * c)))));
  const up = [1];
  while (likeliest + up.length <= high && up[up.length - 1] > FAINT) {
    const k = likeliest + up.length;
    up.push(up[up.length - 1] * weight * ((yes - k + 1) / k) * ((asked - k + 1) / (no - asked + k)));
  }
  const down = [1];
  while (likeliest - down.length >= low && down[down.length - 1] > FAINT) {
    const k = likeliest - down.length + 1;
    down.push((down[down.length - 1] / weight) * (k / (yes - k + 1)) * ((no - asked + k) / (asked - k + 1)));
  }
  const first = likeliest - down.length + 1;
  const running: number[] = [];
  let [total, moment, square] = [0, 0, 0];
  [...down.slice(1).reverse(), ...up].forEach((part, i) => {
    // Counted from the likeliest, so that the mean loses no digits.
    const off = first + i - likeliest;
    total += part;
    moment += part * off;
    square += part * off * off;
    running.push(total);
  });
  const mean = moment / total;
  return { first, running, mean: likeliest + mean, deviation: Math.sqrt(Math.max(0, square / total - mean * mean)) };
}

let kept: { key: string; odds: Odds } | null = null;

/** The latest setup's chances are worked out once and kept: a run draws thousands of polls from them. */
function oddsOf(setup: PollingRequest): Odds {
  const key = `${setup.share} ${setup.people} ${setup.asked} ${setup.eager}`;
  if (kept?.key !== key) kept = { key, odds: worked(setup) };
  return kept.odds;
}

/** How many of the running sums are no larger than what was drawn. */
function placeOf(running: readonly number[], drawn: number): number {
  let [low, high] = [0, running.length];
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (drawn < running[middle]) high = middle;
    else low = middle + 1;
  }
  return low;
}

/** The poll of this number. */
export function poll(setup: PollingRequest, number: number): Poll {
  const { first, running } = oddsOf(setup);
  const truth = yesPeople(setup) / setup.people;
  const drawn = drawnBy(setup.seed * 1_000_003 + number * POLL_STEP) * running[running.length - 1];
  const yes = first + Math.min(running.length - 1, placeOf(running, drawn));
  const result = yes / setup.asked;
  const wide = margin(result, setup.asked, setup.people);
  return { yes, result, margin: wide, hit: Math.abs(result - truth) <= wide };
}

/** Of so many polls from the `first` on, how many have the true share within their margin. */
export function gather(setup: PollingRequest, first: number, polls: number): number {
  let hits = 0;
  for (let number = first; number < first + polls; number++) if (poll(setup, number).hit) hits += 1;
  return hits;
}

/** The long run. The root mean square error `E` joins lean and scatter; `m` people drawn by lot have the same if
 *  `p(1 − p)/m·(N − m)/(N − 1) = E²`. */
export function outlook(setup: PollingRequest): Outlook {
  const { mean, deviation } = oddsOf(setup);
  const truth = yesPeople(setup) / setup.people;
  const [lean, scatter] = [mean / setup.asked - truth, deviation / setup.asked];
  const error = lean * lean + scatter * scatter;
  return { lean, scatter, worth: setup.people / (1 + ((setup.people - 1) * error) / (truth * (1 - truth))) };
}
