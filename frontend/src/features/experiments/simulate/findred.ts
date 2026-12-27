/**
 * The one red thing, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/visual_search.py` — the drawn field of letters, the model that
 * looks at the red ones one after another, the visitor's run and the line through his times — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the visitor's own times never leave the page, and the chart follows the sliders at once.
 * The draws are the site's Mulberry32 (`./stroop`), so a seed gives the same field here as in the
 * engine. There is no route; a change to the model is made in Python first.
 */

import { draw } from "./stroop";

export const JOINED_THERE = [398.0, 28.7];
export const JOINED_GONE = [397.0, 67.1];
export const COLOUR_THERE = [455.0, 3.8];
export const CARDS = [1, 5, 15, 30];
export const COLUMNS = 8;
export const ROWS = 6;
export const MOST_THINGS = COLUMNS * ROWS;
export const SIZES = [6, 18, 30];
export const REPEATS = [4, 8];
export const PRACTICE = 2;
export const FEWEST = 6;

const MASK = 0xffffffff;
const TURNS_FROM = 100;
const SHIFTS_FROM = 200;
const WAY_FROM = 400;

/** The engine's `Search`: the things in the field, the red share of the others, a look and the rest, ms. */
export interface Search {
  things: number;
  red_share: number;
  look_ms: number;
  start_ms: number;
}

/** The engine's `SearchFigures`. */
export interface SearchFigures {
  candidates: number;
  looks: number;
  looks_gone: number;
  there_ms: number;
  soonest_ms: number;
  latest_ms: number;
  spread_ms: number;
  gone_ms: number;
  slope_ms: number;
  slope_gone_ms: number;
}

/** The engine's `Thing`: its place, its shift off the middle, its quarter turns, red or blue, T or L. */
export interface Thing {
  place: number;
  dx: number;
  dy: number;
  turn: number;
  red: boolean;
  target: boolean;
}

/** The engine's `Trial`. */
export interface Trial {
  things: number;
  there: boolean;
  seed: number;
}

/** The engine's `Answer`. */
export interface Answer {
  things: number;
  there: boolean;
  right: boolean;
  ms: number;
}

/** The engine's `Line`: start, slope and the slope's standard error. */
export interface Line {
  start_ms: number;
  slope_ms: number;
  error_ms: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Search.__post_init__`: the same bounds, the same refusals. */
function checkSearch(s: Search): void {
  if (!Number.isInteger(s.things) || !within(s.things, 2, MOST_THINGS)) throw new Error("the field has 2 to 48 things");
  if (!within(s.red_share, 0, 1)) throw new Error("the red share of the others is naught to 1");
  if (!within(s.look_ms, 10, 150)) throw new Error("a look takes 10 to 150 ms");
  if (!within(s.start_ms, 200, 800)) throw new Error("seeing and pressing take 200 to 800 ms");
}

function checkSeed(seed: number): void {
  if (!Number.isInteger(seed) || !within(seed, 0, MASK)) throw new Error("a seed is a whole number of 32 bits");
}

function shuffled(count: number, seed: number, start: number): number[] {
  const row = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(draw(seed, start + i) * (i + 1));
    [row[i], row[j]] = [row[j], row[i]];
  }
  return row;
}

const sum = (row: readonly number[]) => row.reduce((a, b) => a + b, 0);

/** How many Ls are red: the share of the things that are no T, halves rounded up. */
function redLetters(s: Search, there: boolean): number {
  return Math.floor(s.red_share * (s.things - (there ? 1 : 0)) + 0.5);
}

/** The page's numbers for `s`, summed over every place the T can have in the row of looks. */
export function figures(s: Search): SearchFigures {
  checkSearch(s);
  const candidates = redLetters(s, true) + 1;
  const ranks = Array.from({ length: candidates }, (_, k) => k + 1);
  const looks = sum(ranks) / candidates;
  const variance = sum(ranks.map((k) => (k - looks) ** 2)) / candidates;
  const gone = Math.max(1, redLetters(s, false));
  return {
    candidates,
    looks,
    looks_gone: gone,
    there_ms: s.start_ms + s.look_ms * looks,
    soonest_ms: s.start_ms + s.look_ms,
    latest_ms: s.start_ms + s.look_ms * candidates,
    spread_ms: s.look_ms * Math.sqrt(variance),
    gone_ms: s.start_ms + s.look_ms * gone,
    slope_ms: (s.look_ms * s.red_share) / 2,
    slope_gone_ms: s.look_ms * s.red_share,
  };
}

/** The field of `seed`: the T first if there is one, then the red Ls, then the blue ones. */
export function field(s: Search, there: boolean, seed: number): Thing[] {
  checkSearch(s);
  checkSeed(seed);
  const places = shuffled(MOST_THINGS, seed, 0);
  const red = redLetters(s, there) + (there ? 1 : 0);
  return Array.from({ length: s.things }, (_, i) => ({
    place: places[i],
    dx: 2 * draw(seed, SHIFTS_FROM + 2 * i) - 1,
    dy: 2 * draw(seed, SHIFTS_FROM + 2 * i + 1) - 1,
    turn: Math.floor(4 * draw(seed, TURNS_FROM + i)),
    red: i < red,
    target: there && i === 0,
  }));
}

/** The things the model looks at in the field, in order: the red ones as drawn, up to the T; one thing
 *  if none is red. */
export function way(things: readonly Thing[], seed: number): number[] {
  checkSeed(seed);
  const order = shuffled(things.length, seed, WAY_FROM);
  const red = order.filter((i) => things[i].red);
  const row = red.length > 0 ? red : order.slice(0, 1);
  const end = row.findIndex((i) => things[i].target);
  return end < 0 ? row : row.slice(0, end + 1);
}

/** A run: `PRACTICE` fields that do not count, then every size `repeats` times with a T and without. */
export function session(seed: number, repeats: number): Trial[] {
  checkSeed(seed);
  if (!Number.isInteger(repeats) || !within(repeats, 1, 20)) throw new Error("every field comes 1 to 20 times");
  const kinds = SIZES.flatMap((things) =>
    [true, false].flatMap((there) => Array.from({ length: repeats }, () => ({ things, there }))),
  );
  const practice = Array.from({ length: PRACTICE }, (_, k) => ({ things: SIZES[1], there: k % 2 === 0 }));
  const row = [...practice, ...shuffled(kinds.length, seed, 0).map((i) => kinds[i])];
  return row.map((trial, i) => ({ ...trial, seed: Math.floor(draw(seed, kinds.length + i) * (MASK + 1)) }));
}

/** The least-squares line through the times of the right answers with a T, or without; `null` for fewer
 *  than `FEWEST` or a single size. */
export function fit(answers: readonly Answer[], there: boolean): Line | null {
  const points = answers.filter((a) => a.right && a.there === there);
  if (points.length < FEWEST || new Set(points.map((a) => a.things)).size < 2) return null;
  const nMean = sum(points.map((a) => a.things)) / points.length;
  const msMean = sum(points.map((a) => a.ms)) / points.length;
  const across = sum(points.map((a) => (a.things - nMean) ** 2));
  const slope = sum(points.map((a) => (a.things - nMean) * (a.ms - msMean))) / across;
  const start = msMean - slope * nMean;
  const left = sum(points.map((a) => (a.ms - start - slope * a.things) ** 2));
  return { start_ms: start, slope_ms: slope, error_ms: Math.sqrt(left / (points.length - 2) / across) };
}
