/**
 * A few long links, and everyone is near, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/small_world.py` — the ring of acquaintances, its links moved one after the other, the
 * handshakes from one person to another and their mean over all pairs — held to it by `simulate.test.ts`.
 *
 * Why here: every moved link answers at once. The generator (Mulberry32) works on 32-bit integers, so a seed gives the same town
 * here as in the engine. There is no route; a change is made in Python first.
 */

/** The sizes of ring and of circles of acquaintances the page offers. */
export const PEOPLE: readonly number[] = [20, 100, 500];
export const FRIENDS: readonly number[] = [4, 6, 10];

/** Travers and Milgram 1969, figure 1: the letters that arrived after 1, 2, 3 … 10 people in between; 64 in all. */
export const CHAINS: readonly number[] = [2, 3, 8, 14, 8, 16, 6, 2, 2, 3];

/** For the estimate of the whole world, both assumed: its people, and how many each of them knows. */
export const WORLD = 8e9;
export const WORLD_FRIENDS = 100;

/** A link's move: who keeps it, whom it leaves and whom it goes to. */
export type Move = readonly [keeper: number, old: number, next: number];

/** Whom everyone knows, in order. */
export type Town = readonly (readonly number[])[];

/** What a town is like: the mean number of handshakes over all pairs that a way joins, the most between two of them, the share of
 *  acquaintances who know each other, and the pairs no way joins. */
export interface Net {
  mean: number;
  farthest: number;
  clique: number;
  apart: number;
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

/** The ring's links: everyone with the nearest clockwise, then with the second nearest, and so on. */
function ring(people: number, friends: number): [number, number][] {
  if (!PEOPLE.includes(people) || !FRIENDS.includes(friends))
    throw new RangeError(`people ${PEOPLE.join(", ")}, acquaintances ${FRIENDS.join(", ")}`);
  return Array.from({ length: (people * friends) / 2 }, (_, i) => {
    const reach = Math.floor(i / people) + 1;
    return [i % people, ((i % people) + reach) % people];
  });
}

/** Every link once, in the order of the moves. */
export function moves(people: number, friends: number, seed: number): Move[] {
  const links = ring(people, friends);
  const known = Array.from({ length: people }, () => new Set<number>());
  for (const [a, b] of links) {
    known[a].add(b);
    known[b].add(a);
  }
  const draw = mulberry(seed);
  for (let i = links.length - 1; i > 0; i--) {
    const j = Math.floor(draw() * (i + 1));
    [links[i], links[j]] = [links[j], links[i]];
  }
  return links.map(([a, old]) => {
    const free: number[] = [];
    for (let b = 0; b < people; b++) if (b !== a && !known[a].has(b)) free.push(b);
    // Nobody left to get to know: the link stays.
    const next = free.length > 0 ? free[Math.floor(draw() * free.length)] : old;
    known[a].delete(old);
    known[old].delete(a);
    known[a].add(next);
    known[next].add(a);
    return [a, old, next];
  });
}

/** Whom everyone knows, in order, after the first `moved` moves of `plan`. */
export function town(people: number, plan: readonly Move[], moved: number): Town {
  if (!(Number.isInteger(moved) && moved >= 0 && moved <= plan.length))
    throw new RangeError(`from 0 to ${plan.length} links moved`);
  const known: number[][] = Array.from({ length: people }, () => []);
  plan.forEach(([a, old, next], i) => {
    const b = i < moved ? next : old;
    known[a].push(b);
    known[b].push(a);
  });
  return known.map((row) => row.sort((a, b) => a - b));
}

/** Fills `far` with the handshakes from `start` to everyone, -1 where no way leads, and `row` with those reached, the nearest
 *  first; how many were reached. Typed arrays, unlike the engine's lists: a curve's towns go through here ten thousand times. */
function spread(known: Town, start: number, far: Int16Array, row: Int16Array): number {
  far.fill(-1);
  far[start] = 0;
  row[0] = start;
  let reached = 1;
  for (let i = 0; i < reached; i++) {
    const steps = far[row[i]] + 1;
    for (const b of known[row[i]])
      if (far[b] < 0) {
        far[b] = steps;
        row[reached++] = b;
      }
  }
  return reached;
}

/** The handshakes from `start` to everyone, -1 where no way leads. */
export function handshakes(known: Town, start: number): number[] {
  const far = new Int16Array(known.length);
  spread(known, start, far, new Int16Array(known.length));
  return Array.from(far);
}

/** One shortest way from `start` to `end`, both ends in it; empty where none leads. */
export function way(known: Town, start: number, end: number): number[] {
  const far = handshakes(known, end);
  if (far[start] < 0) return [];
  const out = [start];
  for (let here = start; here !== end; out.push(here)) {
    const left = far[here] - 1;
    here = known[here].find((b) => far[b] === left) ?? end;
  }
  return out;
}

/** The share of a person's acquaintances who know each other, averaged over all persons. */
function clique(known: Town): number {
  const sets = known.map((row) => new Set(row));
  let total = 0;
  for (const row of known) {
    let joined = 0;
    row.forEach((a, i) => {
      for (let j = i + 1; j < row.length; j++) if (sets[a].has(row[j])) joined += 1;
    });
    total += joined / ((row.length * (row.length - 1)) / 2);
  }
  return total / known.length;
}

/** The two figures of the paper, the farthest pair and the pairs without a way. */
export function measure(known: Town): Net {
  const [far, row] = [new Int16Array(known.length), new Int16Array(known.length)];
  let [total, joined, farthest] = [0, 0, 0];
  known.forEach((_, start) => {
    const reached = spread(known, start, far, row);
    for (let i = 1; i < reached; i++) total += far[row[i]];
    joined += reached - 1;
    farthest = Math.max(farthest, far[row[reached - 1]]);
  });
  const ways = known.length * (known.length - 1);
  return { mean: total / joined, farthest, clique: clique(known), apart: (ways - joined) / 2 };
}

/** The mean number of handshakes and the share of acquaintances who know each other, for 0, 1, 2, 3, 4, 6, 9 … links moved. */
export function curve(people: number, plan: readonly Move[]): [moved: number, mean: number, clique: number][] {
  const out: [number, number, number][] = [];
  let moved = 0;
  for (;;) {
    const net = measure(town(people, plan, moved));
    out.push([moved, net.mean, net.clique]);
    if (moved === plan.length) return out;
    moved = Math.min(plan.length, moved + Math.max(1, Math.floor(moved / 2)));
  }
}

/** The mean number of handshakes on a large ring without a moved link: `n/2k`. */
export const ringRule = (people: number, friends: number) => people / (2 * friends);

/** The mean number of handshakes with the links at random: `ln n/ln k`. */
export const randomRule = (people: number, friends: number) => Math.log(people) / Math.log(friends);

/** The mean number of people in between, over the 64 letters that arrived. */
export function letters(): number {
  const count = CHAINS.reduce((sum, some) => sum + some, 0);
  return CHAINS.reduce((sum, some, i) => sum + some * (i + 1), 0) / count;
}
