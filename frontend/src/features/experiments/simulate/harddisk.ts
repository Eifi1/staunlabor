/**
 * The head that flies over the disc, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hard_disk.py` — the swing of a hard disk's arm, the half turn its head waits, the
 * reading, and what is left of the signal at the head's height — held to it by `simulate.test.ts`.
 *
 * Why here: the figures follow the sliders and the play fetches piece after piece. Closed forms and one sum, no time loop. A
 * change to the model is made in Python first.
 */

import { draw } from "./stroop";

/** One turn at 7200 a minute, ms. */
export const TURN_MS = 60_000 / 7200;
const BLOCKS = 1_953_525_168;
const TRACKS = 854_134;
const OUTER_BLOCKS = 2937;
const BLOCK_BYTES = 512;
/** The outermost track's distance from the middle and the innermost's, mm. */
export const OUTER_MM = 45.5;
export const INNER_MM = 17.5;
const SETTLE_MS = 0.8;
const LONGEST_MS = 17.3;
const ONE_TURN_WAY = 0.19;
const BEND = 0.12;
const AMOUNT_BYTES = 100_000_000;
export const MOST_PIECES = 20_000;
/** The head's height, nm: the settings' ends. */
export const LOWEST_NM = 1;
export const HIGHEST_NM = 50;

const MEAN_BLOCKS = BLOCKS / TRACKS;
/** How many blocks a track loses over the whole way in. */
const FEWER = 2 * (OUTER_BLOCKS - MEAN_BLOCKS);
const SLOPE = (LONGEST_MS - TURN_MS) / (1 - ONE_TURN_WAY);
const START = LONGEST_MS - SLOPE;
const ROOT = (START + SLOPE * BEND - SETTLE_MS) / Math.sqrt(BEND);
/** A bit's length on the outermost track, nm. */
export const BIT_NM = (2 * Math.PI * OUTER_MM * 1e6) / (OUTER_BLOCKS * BLOCK_BYTES * 8);
const STEPS = 40;
const SEED = 595;

/** The engine's `Setup`: the pieces the 100 MB lie in, the part of the disc in use, %, and the head's height, nm. */
export interface Setup {
  pieces: number;
  used_percent: number;
  height_nm: number;
}

/** The engine's `DiskFigures`: one piece on average, ms, then all of them, s, and what is left of the signal. */
export interface DiskFigures {
  swing_ms: number;
  wait_ms: number;
  find_ms: number;
  read_ms: number;
  searching: number;
  total_s: number;
  together_s: number;
  even_pieces: number;
  signal: number;
}

/** The engine's `Fetch`: how far from the middle the head is before and after, mm, and the three times, ms. */
export interface Fetch {
  from_mm: number;
  to_mm: number;
  swing_ms: number;
  wait_ms: number;
  read_ms: number;
}

function checkSetup({ pieces, used_percent, height_nm }: Setup): void {
  if (!(Number.isInteger(pieces) && pieces >= 1 && pieces <= MOST_PIECES)) {
    throw new Error("whole pieces, 1 to 20000");
  }
  if (!(used_percent >= 1 && used_percent <= 100)) throw new Error("1 to 100 percent of the disc");
  if (!(height_nm >= LOWEST_NM && height_nm <= HIGHEST_NM)) throw new Error("a height of 1 to 50 nm");
}

/** How long the arm takes for a share of the longest way, settling included, ms. */
function swingMs(way: number): number {
  if (way === 0) return 0;
  return way < BEND ? SETTLE_MS + ROOT * Math.sqrt(way) : START + SLOPE * way;
}

/** How far in the head stands when this share of the disc's blocks lies outside it. */
function wayTo(share: number): number {
  const root = Math.sqrt(OUTER_BLOCKS ** 2 - 2 * FEWER * share * MEAN_BLOCKS);
  return (2 * share * MEAN_BLOCKS) / (OUTER_BLOCKS + root);
}

/** Simpson's rule. */
function simpson(f: (x: number) => number, low: number, high: number): number {
  const h = (high - low) / STEPS;
  let inner = 0;
  for (let k = 1; k < STEPS; k++) inner += (k % 2 ? 4 : 2) * f(low + k * h);
  return (h / 3) * (f(low) + inner + f(high));
}

/** The mean swing between two blocks drawn from all those up to `widest`, ms. */
function meanSwing(widest: number): number {
  const held = OUTER_BLOCKS * widest - (FEWER * widest ** 2) / 2;
  const pairs = (d: number) => {
    const a = OUTER_BLOCKS;
    const b = FEWER;
    const room = widest - d;
    const c = a - b * d;
    return (2 * (a * c * room - (b * (a + c) * room ** 2) / 2 + (b * b * room ** 3) / 3)) / held ** 2;
  };
  const near = Math.min(BEND, widest);
  const short = simpson((u) => 2 * u * pairs(u * u) * (SETTLE_MS + ROOT * u), 0, Math.sqrt(near));
  return short + simpson((d) => pairs(d) * (START + SLOPE * d), near, widest);
}

/** The averages for one piece, and what they come to for the whole 100 MB. */
export function figures(setup: Setup): DiskFigures {
  checkSetup(setup);
  const share = setup.used_percent / 100;
  const widest = wayTo(share);
  const swing = meanSwing(widest);
  const wait = TURN_MS / 2;
  const find = swing + wait;
  const tracks = AMOUNT_BYTES / BLOCK_BYTES / ((share * MEAN_BLOCKS) / widest);
  const reading = tracks * (TURN_MS + SETTLE_MS);
  const total = setup.pieces * find + reading;
  return {
    swing_ms: swing,
    wait_ms: wait,
    find_ms: find,
    read_ms: reading / setup.pieces,
    searching: (setup.pieces * find) / total,
    total_s: total / 1000,
    together_s: (find + reading) / 1000,
    even_pieces: reading / find,
    signal: Math.exp((-Math.PI * setup.height_nm) / BIT_NM),
  };
}

/** The piece `number` (from 0) of the play: scattered by chance, the same at every visit. */
export function fetchPiece(setup: Setup, number: number): Fetch {
  checkSetup(setup);
  if (!(Number.isInteger(number) && number >= 0 && number <= 1_000_000)) {
    throw new Error("a piece's number, naught or more");
  }
  const share = setup.used_percent / 100;
  const before = wayTo(share * draw(SEED, 2 * number));
  const after = wayTo(share * draw(SEED, 2 * number + 2));
  const tracks = AMOUNT_BYTES / BLOCK_BYTES / setup.pieces / (OUTER_BLOCKS - FEWER * after);
  return {
    from_mm: OUTER_MM - before * (OUTER_MM - INNER_MM),
    to_mm: OUTER_MM - after * (OUTER_MM - INNER_MM),
    swing_ms: swingMs(Math.abs(after - before)),
    wait_ms: TURN_MS * draw(SEED, 2 * number + 3),
    read_ms: tracks * (TURN_MS + SETTLE_MS),
  };
}
