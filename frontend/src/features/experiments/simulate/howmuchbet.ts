/**
 * Good odds, too much staked, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/kelly_criterion.py` — a hundred players' luck drawn from a seed, what they have after so
 * many tosses with a share staked, and the same over all the players there could be — held to it by `simulate.test.ts`.
 *
 * Why here: a slider moved replays 30 000 tosses at once. The generator (Mulberry32) works on 32-bit integers, so a seed gives the
 * same tosses here as in the engine. There is no route; a change is made in Python first.
 */

import type { HowmuchbetRequest } from "@/shared/types/experiments";

/** What every player begins with, and under how much this page calls him broke, francs. */
export const START = 100;
const BROKE = 1;
export const PLAYERS = 100;
/** The most tosses. */
export const MOST_TOSSES = 300;
/** The bounds of the chance to win a toss, per cent. */
export const CHANCE_LOW = 51;
export const CHANCE_HIGH = 65;
/** Haghani and Dewey 2016: who played, how many per cent of them ended broke and at the ceiling, how many staked everything on one
 *  toss. */
export const SUBJECTS = 61;
export const WENT_BUST_PCT = 28;
export const REACHED_PCT = 21;
export const STAKED_ALL = 18;

/** The hundred players after the tosses: how many have more than they began with, how many are broke, the middle one's money,
 *  francs, and the richest one's share of all the money, per cent. */
export interface Table {
  ahead: number;
  broke: number;
  middle: number;
  richest_pct: number;
}

/** Over all the players there could be: the share of fastest growth and the one from which the middle shrinks, per cent; the growth
 *  a toss of the middle and of the average, per cent; the fastest growth, bits a toss; and after the tosses the middle and the
 *  average money, francs, and the chances to be ahead and to be broke, per cent. */
interface Figures {
  best_pct: number;
  even_pct: number;
  growth_pct: number;
  average_growth_pct: number;
  bits: number;
  middle: number;
  average: number;
  ahead_pct: number;
  broke_pct: number;
}

function check({ chance_pct, share_pct, tosses, seed }: HowmuchbetRequest): void {
  if (![chance_pct, share_pct, tosses, seed].every(Number.isInteger)) throw new RangeError("whole numbers only");
  if (chance_pct < CHANCE_LOW || chance_pct > CHANCE_HIGH)
    throw new RangeError(`a chance of ${CHANCE_LOW} to ${CHANCE_HIGH} %`);
  if (share_pct < 0 || share_pct > 100) throw new RangeError("a share of 0 to 100 %");
  if (tosses < 0 || tosses > MOST_TOSSES) throw new RangeError(`0 to ${MOST_TOSSES} tosses`);
  if (seed < 0 || seed > 0xffffffff) throw new RangeError("a seed of 32 bits");
}

/** Mulberry32's draw `index` (from 0) from `seed`, 32 bits. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

/** What a player has after so many tosses won and lost, francs. */
export function money(sharePct: number, won: number, lost: number): number {
  const share = sharePct / 100;
  return START * (1 + share) ** won * (1 - share) ** lost;
}

/** For each player how many tosses he has won after 0, 1, 2 … tosses. */
export function tossesWon(seed: number, chancePct: number): number[][] {
  check({ chance_pct: chancePct, share_pct: 0, tosses: 0, seed });
  const below = (chancePct / 100) * 2 ** 32;
  return Array.from({ length: PLAYERS }, (_, player) => {
    const won = [0];
    for (let toss = 0; toss < MOST_TOSSES; toss++)
      won.push(won[toss] + (draw(seed, player * MOST_TOSSES + toss) < below ? 1 : 0));
    return won;
  });
}

/** The players of `tossesWon` after `setup`'s tosses with its share staked. */
export function table(setup: HowmuchbetRequest, players: readonly (readonly number[])[]): Table {
  check(setup);
  const n = setup.tosses;
  const purses = players.map((won) => money(setup.share_pct, won[n], n - won[n])).sort((a, b) => a - b);
  const total = purses.reduce((sum, purse) => sum + purse, 0);
  const half = PLAYERS / 2;
  return {
    ahead: purses.filter((purse) => purse > START).length,
    broke: purses.filter((purse) => purse < BROKE).length,
    middle: (purses[half - 1] + purses[half]) / 2,
    richest_pct: total > 0 ? (100 * purses[PLAYERS - 1]) / total : 0,
  };
}

/** The growth rate of the middle, a toss: the average of the logarithm of the money's factor. */
function growth(chance: number, share: number): number {
  if (share === 1) return -Infinity;
  return chance * Math.log1p(share) + (1 - chance) * Math.log1p(-share);
}

/** The share at which the middle neither grows nor shrinks, halved down to it above the share of fastest growth. */
function even(chance: number): number {
  let low = 2 * chance - 1;
  let high = 1;
  for (let i = 0; i < 60; i++) {
    const half = (low + high) / 2;
    if (growth(chance, half) > 0) low = half;
    else high = half;
  }
  return low;
}

/** What the chance, the share and the tosses come to over all the players there could be. */
export function figures(setup: HowmuchbetRequest): Figures {
  check(setup);
  const p = setup.chance_pct / 100;
  const f = setup.share_pct / 100;
  const n = setup.tosses;
  const q = 1 - p;
  const edge = (2 * setup.chance_pct - 100) / 100;
  let ahead = 0;
  let broke = 0;
  let below = 0;
  let middle = -1;
  // The logarithm of the number of ways to win `won` of the tosses.
  let ways = 0;
  for (let won = 0; won <= n; won++) {
    if (won) ways += Math.log((n - won + 1) / won);
    const chance = Math.exp(ways + won * Math.log(p) + (n - won) * Math.log(q));
    const purse = money(setup.share_pct, won, n - won);
    below += chance;
    if (middle < 0 && below >= 0.5) middle = purse;
    if (purse > START) ahead += chance;
    if (purse < BROKE) broke += chance;
  }
  return {
    best_pct: 2 * setup.chance_pct - 100,
    even_pct: 100 * even(p),
    growth_pct: 100 * Math.expm1(growth(p, f)),
    average_growth_pct: 100 * f * edge,
    bits: 1 + p * Math.log2(p) + q * Math.log2(q),
    middle,
    average: START * (1 + f * edge) ** n,
    ahead_pct: Math.min(100, 100 * ahead),
    broke_pct: Math.min(100, 100 * broke),
  };
}
