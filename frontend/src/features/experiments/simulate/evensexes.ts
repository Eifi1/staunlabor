/**
 * As many males as females, in the browser: a port of `backend/staunlabor/domain/experiments/fisher_sex_ratio.py`, held to it by
 * `simulate.test.ts`: a herd that inherits how many sons a mother has, generation by generation, what a son and a daughter bring, and
 * the share of sons among wasps in a fig.
 *
 * Why here: every slider begins the herd anew, and nothing of it needs a route. A change to the model is made in Python first.
 */

/** Young born in each generation. */
const HERD = 1000;
export const GENERATIONS = 200;
/** How far a young's tendency may lie from its parent's. */
const CHANGE = 0.08;
const EDGE = 0.02;
export const START_PCT: readonly [number, number] = [5, 95];
export const COST: readonly [number, number] = [0.5, 3];
export const FATHERS_PCT: readonly [number, number] = [2, 100];

/** The engine's `Setup`: the tendency at the start, % sons; a son's cost, in daughters; the males that become fathers, %; the seed. */
export interface Setup {
  start_pct: number;
  cost: number;
  fathers_pct: number;
  seed: number;
}

/** The engine's `Prospects`. */
export interface Prospects {
  son: number;
  father: number;
  daughter: number;
  worth: number;
  balance: number;
  growth: number;
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup({ start_pct, cost, fathers_pct, seed }: Setup): void {
  if (!Number.isInteger(start_pct) || start_pct < START_PCT[0] || start_pct > START_PCT[1]) {
    throw new Error("the sons at the start are a whole number from 5 to 95 %");
  }
  if (!(cost >= COST[0] && cost <= COST[1])) throw new Error("a son costs from 0.5 to 3 daughters");
  if (!Number.isInteger(fathers_pct) || fathers_pct < FATHERS_PCT[0] || fathers_pct > FATHERS_PCT[1]) {
    throw new Error("the fathers are a whole number from 2 to 100 % of the males");
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error("a seed is a whole number from 0 to 2^32 - 1");
  }
}

/** Mulberry32: one lot after another, each from 0 to under 1. */
function lots(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** What a son and a daughter bring where `males` of the young, 0 to 1, are males. */
export function prospects(males: number, cost: number, fathers_pct: number): Prospects {
  if (!(males > 0 && males < 1)) throw new Error("there are males and females: a share between 0 and 1");
  const son = 1 / males;
  const daughter = 1 / (1 - males);
  return {
    son,
    father: son / (fathers_pct / 100),
    daughter,
    worth: son / cost / daughter,
    balance: 1 / (1 + cost),
    growth: (2 * (1 - males)) / (1 - males + cost * males),
  };
}

interface Young {
  males: number[];
  females: number[];
}

/** The next generation's tendencies, its males' and its females'. */
function born(mothers: readonly number[], fathers: readonly number[], cost: number, lot: () => number): Young {
  const males: number[] = [];
  const females: number[] = [];
  const cheapest = Math.min(1, cost);
  while (males.length + females.length < HERD) {
    const mother = mothers[Math.floor(lot() * mothers.length)];
    // A mother whose young cost more has fewer of them.
    if (lot() * (1 - mother + mother * cost) >= cheapest) continue;
    const father = fathers[Math.floor(lot() * fathers.length)];
    const taken = lot() < 0.5 ? mother : father;
    const tendency = Math.min(1 - EDGE, Math.max(EDGE, taken + CHANGE * (2 * lot() - 1)));
    (lot() < mother ? males : females).push(tendency);
  }
  return { males, females };
}

/** The share of males among the young, generation by generation, from the first, born to mothers who all have the start's tendency. */
export function course(setup: Setup): number[] {
  checkSetup(setup);
  const lot = lots(setup.seed);
  const start = setup.start_pct / 100;
  let young = born([start], [start], setup.cost, lot);
  const shares = [young.males.length / HERD];
  for (let generation = 1; generation <= GENERATIONS; generation += 1) {
    const few = Math.max(1, Math.floor((young.males.length * setup.fathers_pct) / 100 + 0.5));
    young = born(young.females, young.males.slice(0, few), setup.cost, lot);
    shares.push(young.males.length / HERD);
  }
  return shares;
}

/** The share of sons that no other share beats among so many wasps in one fig, whose sons compete only with one another. */
export function figShare(mothers: number): number {
  if (!(mothers >= 1)) throw new Error("at least one mother");
  return (((mothers - 1) / mothers / 2) * (4 * mothers - 2)) / (4 * mothers - 1);
}
