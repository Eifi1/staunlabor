/**
 * Efron's dice, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dice.py` — the dice's faces, every
 * pair of faces (or of sums) counted, the die to take against another, the
 * average face, the standard error of a share, the seeded generator
 * (Mulberry32) and a run of games — held to it by `simulate.test.ts`.
 *
 * Why here: the page rolls a hundred games at a press, and a new die or seed
 * must give its games at once. The generator works on 32-bit integers
 * (`Math.imul`, `>>>`), so a seed gives the same games here as in the engine,
 * bit for bit. There is no route; a change is made in Python first. Not
 * ported: the exhibit's first die and seed, which come with the defaults the
 * page fetches.
 */

export type Die = "A" | "B" | "C" | "D";

/** The four dice and their six faces each. */
export const FACES: Record<Die, readonly number[]> = {
  A: [4, 4, 4, 4, 0, 0],
  B: [3, 3, 3, 3, 3, 3],
  C: [6, 6, 2, 2, 2, 2],
  D: [5, 5, 5, 1, 1, 1],
};
export const NAMES: readonly Die[] = ["A", "B", "C", "D"];
/** The faces of one die, and the most dice each player rolls and adds up. */
export const SIDES = 6;
export const MOST_DICE = 2;
/** The most games of one run. */
export const MOST_GAMES = 1000;

/** The engine's `Odds`. */
export interface Odds {
  wins: number;
  losses: number;
  draws: number;
  pairs: number;
}

/** The engine's `Duel`. */
export interface Duel {
  first: number[];
  second: number[];
  won: number[];
}

/** The ways `dice` rolls of one die add up to each sum. */
function sums(faces: readonly number[], dice: number): Map<number, number> {
  let ways = new Map<number, number>([[0, 1]]);
  for (let k = 0; k < dice; k++) {
    const next = new Map<number, number>();
    for (const [total, n] of ways) {
      for (const face of faces) next.set(total + face, (next.get(total + face) ?? 0) + n);
    }
    ways = next;
  }
  return ways;
}

/** Every pair of `first`'s and `second`'s faces (their sums, with `dice` each), counted by who shows more. */
export function odds(first: Die, second: Die, dice = 1): Odds {
  const mine = sums(FACES[first], dice);
  const theirs = sums(FACES[second], dice);
  let wins = 0;
  let losses = 0;
  let draws = 0;
  for (const [x, m] of mine) {
    for (const [y, n] of theirs) {
      if (x > y) wins += m * n;
      else if (x < y) losses += m * n;
      else draws += m * n;
    }
  }
  return { wins, losses, draws, pairs: SIDES ** (2 * dice) };
}

/** The chance `first` shows more than `second` in one game. */
export function chance(first: Die, second: Die, dice = 1): number {
  const o = odds(first, second, dice);
  return o.wins / o.pairs;
}

/** The die to take against `name`: the one that beats it most often, the first of equals. */
export function counter(name: Die): Die {
  let best: Die | null = null;
  let most = -1;
  for (const other of NAMES) {
    if (other === name) continue;
    const c = chance(other, name);
    if (c > most) {
      best = other;
      most = c;
    }
  }
  return best ?? name;
}

/** The mean of a die's faces. */
export function average(name: Die): number {
  let sum = 0;
  for (const face of FACES[name]) sum += face;
  return sum / FACES[name].length;
}

/** How far the share of `games` won scatters about the chance `p` of one: √(p·(1 − p)/N). */
export function standardError(p: number, games: number): number {
  return Math.sqrt((p * (1 - p)) / games);
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `games` games of `first` against `second` from `seed`: game i rolls the first die with draw 2i, the second with 2i + 1. */
export function duel(first: Die, second: Die, games: number, seed: number): Duel {
  const next = draws(seed);
  const a = FACES[first];
  const b = FACES[second];
  const ones: number[] = [];
  const twos: number[] = [];
  const won: number[] = [];
  let soFar = 0;
  for (let i = 0; i < games; i++) {
    const x = a[Math.floor(next() * SIDES)];
    const y = b[Math.floor(next() * SIDES)];
    ones.push(x);
    twos.push(y);
    if (y > x) soFar += 1;
    won.push(soFar);
  }
  return { first: ones, second: twos, won };
}
