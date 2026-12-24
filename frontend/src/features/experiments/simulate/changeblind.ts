/**
 * The missing window, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/change_blindness.py` — the drawn street and the window that
 * goes missing, the model's way through it, how likely it has found the window after so many
 * alternations, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the pictures take turns while the visitor looks, his times never leave the page, and the
 * chart follows the sliders at once. The draws are the site's Mulberry32 (`./stroop`), so a seed gives
 * the same street here as in the engine. There is no route; a change to the model is made in Python
 * first.
 */

import { draw } from "./stroop";

export const BLANK_MS = 80.0;
export const MARGINAL = [17.1, 10.9];
export const CENTRAL = [7.3, 4.7];
export const NO_BLINK = [1.4, 0.9];
export const LIMIT_S = 60.0;
export const HOUSES = 3;
export const COLUMNS = 4;
export const STOREYS = 5;
export const PLACES = HOUSES * COLUMNS * STOREYS;
export const LOOKS = 5;

const MASK = 0xffffffff;
const LOOKS_FROM = 100;
const WAY_FROM = 200;

/** The engine's `Search`: the street's windows, how many the searcher holds, how long a picture stands. */
export interface Search {
  things: number;
  held: number;
  shown_ms: number;
}

/** The engine's `Street`: the windows' places in rising order, their looks, which one goes missing. */
export interface Street {
  places: number[];
  looks: number[];
  missing: number;
}

/** The engine's `SearchFigures`. */
export interface SearchFigures {
  alternation_ms: number;
  blinks_per_s: number;
  per_thing_ms: number;
  mean: number;
  mean_s: number;
  latest: number;
  forgetful: number;
  forgetful_s: number;
  marginal_s: number;
  central_s: number;
  scene_things: number;
}

const whole = (x: number, low: number, high: number) => Number.isInteger(x) && x >= low && x <= high;

/** The engine's `Search.__post_init__`: the same bounds, the same refusals. */
function checkSearch(s: Search): void {
  if (!whole(s.things, 12, 54)) throw new Error("the street has 12 to 54 windows");
  if (!whole(s.held, 1, 10)) throw new Error("the searcher holds 1 to 10 windows");
  if (!(Number.isFinite(s.shown_ms) && s.shown_ms >= 560 && s.shown_ms <= 1500)) {
    throw new Error("a picture stands 560 to 1500 ms");
  }
}

export function alternationMs(s: Search): number {
  return s.shown_ms + BLANK_MS;
}

/** Found by the `k`-th alternation, no window looked at twice. */
export function foundBy(s: Search, k: number): number {
  return Math.min(1, (k * s.held) / s.things);
}

/** The same with the held windows taken at random every time. */
export function foundByChance(s: Search, k: number): number {
  return 1 - (1 - s.held / s.things) ** k;
}

function meanAlternations(s: Search): number {
  const m = Math.floor(s.things / s.held);
  const rest = s.things % s.held;
  return ((s.held * m * (m + 1)) / 2 + rest * (m + 1)) / s.things;
}

function thingsFor(s: Search, alternations: number): number {
  return s.held * (2 * alternations - 1);
}

function shuffled(count: number, seed: number, start: number): number[] {
  const row = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(draw(seed, start + i) * (i + 1));
    [row[i], row[j]] = [row[j], row[i]];
  }
  return row;
}

/** The street of `seed`: which places have a window, how each looks, which goes missing. */
export function street(s: Search, seed: number): Street {
  if (!whole(seed, 0, MASK)) throw new Error("a seed is a whole number of 32 bits");
  const places = shuffled(PLACES, seed, 0)
    .slice(0, s.things)
    .sort((a, b) => a - b);
  const looks = places.map((_, i) => Math.floor(draw(seed, LOOKS_FROM + i) * LOOKS));
  return { places, looks, missing: Math.floor(draw(seed, 0) * s.things) };
}

/** The windows the model compares at each alternation, to the group with the missing one. */
export function sitting(s: Search, seed: number): number[][] {
  const { missing } = street(s, seed);
  const way = shuffled(s.things, seed, WAY_FROM);
  const groups: number[][] = [];
  for (let i = 0; i < s.things; i += s.held) {
    const group = way.slice(i, i + s.held);
    groups.push(group);
    if (group.includes(missing)) break;
  }
  return groups;
}

export function figures(s: Search): SearchFigures {
  checkSearch(s);
  const pace = alternationMs(s);
  const mean = meanAlternations(s);
  const forgetful = s.things / s.held;
  return {
    alternation_ms: pace,
    blinks_per_s: 1000 / pace,
    per_thing_ms: pace / s.held,
    mean,
    mean_s: (mean * pace) / 1000,
    latest: Math.ceil(s.things / s.held),
    forgetful,
    forgetful_s: (forgetful * pace) / 1000,
    marginal_s: (MARGINAL[0] * pace) / 1000,
    central_s: (CENTRAL[0] * pace) / 1000,
    scene_things: thingsFor(s, MARGINAL[0]),
  };
}
