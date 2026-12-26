/**
 * Your friends have more friends than you, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/friendship_paradox.py` — the nets, a friendship made or ended, the three means and who has
 * fewer friends than their friends, and the draws of a person and a friend — held to it by `simulate.test.ts`.
 *
 * Why here: every friendship made or ended answers at once. The generator (Mulberry32) works on 32-bit integers, so a seed gives
 * the same town here as in the engine. There is no route; a change is made in Python first.
 */

import type { FriendsfriendsRequest } from "@/shared/types/experiments";

/** A friendship, or a person and the friend drawn. */
export type Link = readonly [number, number];
/** Everyone's friends, in order. */
export type Lists = readonly (readonly number[])[];
export type NetName = FriendsfriendsRequest["net"];

/** Feld 1991, figure 1: Betty, Sue, Alice, Jane, Dale, Tina, Carol, Pam. */
const EIGHT: readonly Link[] = [
  [0, 1],
  [1, 2],
  [1, 7],
  [1, 4],
  [2, 3],
  [2, 7],
  [2, 4],
  [3, 4],
  [7, 6],
  [6, 5],
];
/** Feld 1991, figure 5: two with two friends each, four with three each. */
const SIX: readonly Link[] = [
  [0, 1],
  [0, 5],
  [3, 2],
  [3, 4],
  [1, 2],
  [2, 4],
  [4, 5],
  [5, 1],
];
/** One who is everyone's friend, and nine who know nobody else. */
const STAR: readonly Link[] = Array.from({ length: 9 }, (_, i): Link => [0, i + 1]);

/** The people of each net. */
export const PEOPLE: Readonly<Record<NetName, number>> = { eight: 8, star: 10, six: 6, town: 40 };
/** The town's friendships, at least and at most. */
export const FEWEST_LINKS = 40;
export const MOST_LINKS = 160;

/** Feld 1991, figure 3a: how many of Marketville's girls have 1, 2, 3 … 7 friends; 146 in all. */
export const MARKETVILLE: readonly number[] = [29, 53, 26, 20, 14, 3, 1];

/** The mean number of friends over people, its spread, the mean over all friends on all lists, the mean over people of the mean of
 *  their friends; and how many have fewer friends than their friends' mean, more, as many, or none at all. */
export interface Means {
  mean: number;
  spread: number;
  listed: number;
  each: number;
  fewer: number;
  more: number;
  same: number;
  alone: number;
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

/** The town's friendships, in the order in which they are made. */
function town(uneven: number, links: number, seed: number): Link[] {
  if (!(uneven >= 0 && uneven <= 1 && links >= FEWEST_LINKS && links <= MOST_LINKS))
    throw new RangeError(`unevenness from 0 to 1, from ${FEWEST_LINKS} to ${MOST_LINKS} friendships`);
  const people = PEOPLE.town;
  const weights = Array.from({ length: people }, (_, rank) => (rank + 1) ** -uneven);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const draw = mulberry(seed);
  const pick = () => {
    let left = draw() * total;
    const found = weights.findIndex((weight) => (left -= weight) < 0);
    return found < 0 ? people - 1 : found;
  };
  const out: Link[] = [];
  const known = weights.map(() => new Set<number>());
  const join = (a: number, b: number) => {
    if (a === b || known[a].has(b)) return;
    known[a].add(b);
    known[b].add(a);
    out.push([a, b]);
  };
  for (let person = 0; person < people; person++) while (known[person].size === 0) join(person, pick());
  while (out.length < links) {
    const a = pick();
    join(a, pick());
  }
  return out;
}

/** The friendships the page starts from. */
export function circle({ net, uneven, links, seed }: FriendsfriendsRequest): readonly Link[] {
  if (net === "town") return town(uneven, links, seed);
  return { eight: EIGHT, star: STAR, six: SIX }[net];
}

/** The same friendships with the one between `a` and `b` ended, or made where there was none. */
export function befriend(links: readonly Link[], a: number, b: number): readonly Link[] {
  if (a === b) throw new RangeError("a friendship takes two people");
  const kept = links.filter(([c, d]) => !((c === a && d === b) || (c === b && d === a)));
  return kept.length < links.length ? kept : [...kept, [a, b]];
}

/** Everyone's friends, in order. */
export function lists(links: readonly Link[], people: number): Lists {
  const known: number[][] = Array.from({ length: people }, () => []);
  for (const [a, b] of links) {
    known[a].push(b);
    known[b].push(a);
  }
  return known.map((row) => row.sort((a, b) => a - b));
}

/** How many friends the friends of one person have, added up. */
const friendsTotal = (known: Lists, person: number) => known[person].reduce((sum, b) => sum + known[b].length, 0);

/** The mean number of friends of one person's friends; 0 for who has none. */
export function friendsMean(known: Lists, person: number): number {
  const own = known[person].length;
  return own > 0 ? friendsTotal(known, person) / own : 0;
}

/** Whether a person has fewer friends than the mean of their friends, more, as many, or none at all; in whole numbers, so that
 *  "as many" is not lost to rounding. */
export function standing(known: Lists, person: number): "fewer" | "more" | "same" | "alone" {
  const own = known[person].length;
  if (own === 0) return "alone";
  const lead = own * own - friendsTotal(known, person);
  return lead < 0 ? "fewer" : lead > 0 ? "more" : "same";
}

/** The three means, and who has fewer friends than the mean of their friends. */
export function compare(known: Lists): Means {
  const counts: number[] = [];
  for (const { length } of known)
    if (length > 0) {
      while (counts.length < length) counts.push(0);
      counts[length - 1] += 1;
    }
  if (counts.length === 0) throw new RangeError("at least one friendship");
  const who = { fewer: 0, more: 0, same: 0, alone: 0 };
  let each = 0;
  known.forEach((_, person) => {
    who[standing(known, person)] += 1;
    each += friendsMean(known, person);
  });
  return { ...tally(counts), each: each / (known.length - who.alone), ...who };
}

/** From how many people have 1, 2, 3 … friends: the mean over people, the mean over all friends on all lists, and the spread. */
export function tally(counts: readonly number[]): { mean: number; listed: number; spread: number } {
  let [people, ends, squares] = [0, 0, 0];
  counts.forEach((n, i) => {
    people += n;
    ends += (i + 1) * n;
    squares += (i + 1) * (i + 1) * n;
  });
  const mean = ends / people;
  return { mean, listed: squares / ends, spread: Math.sqrt(Math.max(0, squares / people - mean * mean)) };
}

/** So many times a person who has a friend, drawn evenly, and one of that person's friends, drawn evenly. */
export function draws(known: Lists, seed: number, times: number): Link[] {
  const some = known.flatMap((row, person) => (row.length > 0 ? [person] : []));
  if (some.length === 0) throw new RangeError("at least one friendship");
  const draw = mulberry(seed);
  return Array.from({ length: times }, (): Link => {
    const person = some[Math.floor(draw() * some.length)];
    const row = known[person];
    return [person, row[Math.floor(draw() * row.length)]];
  });
}
