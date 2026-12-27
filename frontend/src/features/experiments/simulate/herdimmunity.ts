/**
 * Protected without a jab, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/herd_immunity.py` — the
 * threshold, who in the town is unprotected, how many of them an ill person meets, one outbreak round by round, and a hundred of
 * them — held to it by `simulate.test.ts`.
 *
 * Why here: every slider answers at once with a hundred outbreaks. The generator (Mulberry32) works on 32-bit integers, so a run
 * is the same here as in the engine. There is no route; a change is made in Python first.
 */

import type { HerdimmunityRequest } from "@/shared/types/experiments";

/** The town's side and its people. */
export const SIDE = 40;
export const PEOPLE = SIDE * SIDE;
/** Neighbours live at most so many places away, across and up: 48 of them. */
const REACH = 3;
/** The share of the contacts that stay among the neighbours, where people meet their neighbours. */
const NEAR_SHARE = 0.8;
/** The middles of the quarters where the unprotected live together, as (column, row). */
const QUARTERS: readonly (readonly [number, number])[] = [
  [10, 10],
  [30, 10],
  [10, 30],
  [30, 30],
];
/** The bounds of R₀ and of the vaccinated share. */
export const R0: readonly [number, number] = [1.1, 18];
export const MOST_VACCINATED = 0.99;
/** Outbreaks in one town. */
export const RUNS = 100;
/** The dice: who is unprotected; the outbreaks take the numbers after it. */
const TOWN_SEED = 2011;

/** Contagion, each with its range: measles before any measure (Truelove et al. 2019); the seasonal flu where many are immune already, no
 *  true R₀ (Chowell et al. 2008). */
export const MEASLES_R0 = 15;
export const MEASLES_RANGE: readonly [number, number] = [12, 18];
export const FLU_R0 = 1.3;
export const FLU_RANGE: readonly [number, number] = [1.2, 1.4];

/** Everyone who fell ill, in order, who infected each of them (−1 for the first), and how many had fallen ill by the end of each
 *  round; the first round is the first person alone. */
export interface Outbreak {
  ill: readonly number[];
  by: readonly number[];
  rounds: readonly number[];
}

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

function check({ r0, vaccinated, clustered }: HerdimmunityRequest) {
  if (!(r0 >= R0[0] && r0 <= R0[1])) throw new RangeError(`R0 from ${R0[0]} to ${R0[1]}`);
  if (!(vaccinated >= 0 && vaccinated <= MOST_VACCINATED))
    throw new RangeError(`a vaccinated share from 0 to ${MOST_VACCINATED}`);
  if (!(clustered >= 0 && clustered <= 1)) throw new RangeError("a clustered share from 0 to 1");
}

/** The share that has to be immune so that one ill person infects one other on average. */
export function threshold(r0: number): number {
  if (!(r0 >= 1)) throw new RangeError("one ill person has to infect at least one other");
  return 1 - 1 / r0;
}

/** How far apart two columns or rows are, the shorter way round. */
const apart = (a: number, b: number) => Math.min(Math.abs(a - b), SIDE - Math.abs(a - b));

/** The unprotected, in order of their places: the clustered part of them nearest the four quarters' middles, the others by lot. */
export function town(vaccinated: number, clustered: number): readonly number[] {
  const draw = mulberry(TOWN_SEED);
  const order = Array.from({ length: PEOPLE }, (_, place) => place);
  for (let i = PEOPLE - 1; i > 0; i--) {
    const j = Math.floor(draw() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const count = Math.floor(PEOPLE * (1 - vaccinated) + 0.5);
  const together = Math.floor(count * clustered + 0.5);
  const far = order.map((_, place) =>
    Math.min(...QUARTERS.map(([x, y]) => apart(place % SIDE, x) ** 2 + apart(Math.floor(place / SIDE), y) ** 2)),
  );
  // The sort keeps the lot's order among places equally far.
  const chosen = new Set([...order].sort((a, b) => far[a] - far[b]).slice(0, together));
  for (const place of order) {
    if (chosen.size >= count) break;
    chosen.add(place);
  }
  return [...chosen].sort((a, b) => a - b);
}

/** Everyone's 48 neighbours. */
const NEIGHBOURS: readonly (readonly number[])[] = (() => {
  const steps: [number, number][] = [];
  for (let dy = -REACH; dy <= REACH; dy++)
    for (let dx = -REACH; dx <= REACH; dx++) if (dx !== 0 || dy !== 0) steps.push([dx, dy]);
  const round = (at: number) => (at + SIDE) % SIDE;
  return Array.from({ length: PEOPLE }, (_, p) =>
    steps.map(([dx, dy]) => round(Math.floor(p / SIDE) + dy) * SIDE + round((p % SIDE) + dx)),
  );
})();

/** How many contagious contacts of an ill person meet an unprotected one, averaged over all the unprotected, at the start. */
export function reproduction(setup: HerdimmunityRequest, unprotected: readonly number[]): number {
  check(setup);
  const count = unprotected.length;
  const anyone = (count - 1) / (PEOPLE - 1);
  if (setup.meet === "anyone") return setup.r0 * anyone;
  const open = new Set(unprotected);
  let near = 0;
  for (const place of unprotected) for (const next of NEIGHBOURS[place]) if (open.has(next)) near += 1;
  return setup.r0 * ((NEAR_SHARE * near) / (count * NEIGHBOURS[0].length) + (1 - NEAR_SHARE) * anyone);
}

/** One outbreak in the town, the `run`-th of the hundred, until nobody infects anybody any more. */
export function outbreak(setup: HerdimmunityRequest, unprotected: readonly number[], run: number): Outbreak {
  check(setup);
  if (!(run >= 0 && run < RUNS)) throw new RangeError(`an outbreak from 0 to ${RUNS - 1}`);
  const draw = mulberry(TOWN_SEED + 1 + run);
  const can = new Uint8Array(PEOPLE);
  for (const place of unprotected) can[place] = 1;
  const first = unprotected[Math.floor(draw() * unprotected.length)];
  can[first] = 0;
  const ill = [first];
  const by = [-1];
  const rounds = [1];
  const none = Math.exp(-setup.r0);
  const near = setup.meet === "neighbours" ? NEAR_SHARE : 0;
  let at = 0;
  while (at < ill.length) {
    const end = rounds[rounds.length - 1];
    for (; at < end; at++) {
      const person = ill[at];
      // Knuth's Poisson draw: contacts until the product of the draws falls below e^(−R₀).
      let left = draw();
      while (left > none) {
        left *= draw();
        // Of the neighbours one, or else anyone but oneself.
        const met =
          draw() < near
            ? NEIGHBOURS[person][Math.floor(draw() * NEIGHBOURS[person].length)]
            : (person + 1 + Math.floor(draw() * (PEOPLE - 1))) % PEOPLE;
        if (can[met] === 1) {
          can[met] = 0;
          ill.push(met);
          by.push(person);
        }
      }
    }
    if (ill.length > end) rounds.push(ill.length);
  }
  return { ill, by, rounds };
}

/** How many fall ill in each of the hundred outbreaks. */
export const hundred = (setup: HerdimmunityRequest, unprotected: readonly number[]): readonly number[] =>
  Array.from({ length: RUNS }, (_, run) => outbreak(setup, unprotected, run).ill.length);

/** Which tenth of the `count` unprotected an outbreak reached: 0 for under a tenth, 9 for nine tenths or more. */
export const tenthOf = (size: number, count: number) => Math.min(9, Math.floor((10 * size) / count));

/** How many outbreaks reached under a tenth of the `count` unprotected, one to two tenths … nine tenths or more. */
export function tenths(sizes: readonly number[], count: number): readonly number[] {
  const out = Array.from({ length: 10 }, () => 0);
  for (const size of sizes) out[tenthOf(size, count)] += 1;
  return out;
}
