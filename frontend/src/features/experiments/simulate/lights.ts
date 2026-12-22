/**
 * All the lights on, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lights_out.py` — a ring of lamps or a
 * square grid, each key switching its own lamp and its neighbours, the lamps
 * as 0 and 1 and every press adding mod 2; the starts drawn by Mulberry32;
 * Gauss–Jordan elimination mod 2 for the rank and the quiet patterns; a
 * start's fewest keys to all on or all off, or none — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page answers every press at once, a board of up to 81 lamps
 * solved anew each time. No time loop; the generator's 32-bit integer steps
 * (`Math.imul`, `>>>`) give the same starts as the engine, bit for bit. Not
 * ported: the exhibit's start (its board, goal and seed), which comes with
 * the defaults. A change to the model is made in Python first.
 */

export const SHAPES = ["ring", "grid"] as const;
export type Shape = (typeof SHAPES)[number];
export const GOALS = ["on", "off"] as const;
export type Goal = (typeof GOALS)[number];

export const RING_FEWEST = 3;
export const RING_MOST = 30;
export const GRID_FEWEST = 2;
export const GRID_MOST = 9;

const STEP = 0x6d2b79f5;
const MASK = 0xffffffff;

/** The engine's `Board`: a ring of `size` lamps, or a grid of `size × size`. */
export interface Board {
  shape: Shape;
  size: number;
}

/** The engine's `Reduction`: `R·A = E`, the rank, the pivots, the quiet patterns. */
export interface Reduction {
  rank: number;
  pivots: number[];
  reduced: number[][];
  record: number[][];
  quiet: number[][];
}

/** The engine's `LightsFigures`. */
export interface LightsFigures {
  lamps: number;
  lit: number;
  rank: number;
  quiet: number;
  share: number;
  solvable: boolean;
  ways: number;
  keys: number[] | null;
  presses: number | null;
  other_presses: number | null;
}

function whole(value: number, lowest: number, highest: number, what: string): void {
  if (!Number.isInteger(value) || value < lowest || value > highest) {
    throw new Error(`${what} is a whole number from ${lowest} to ${highest}`);
  }
}

/** The engine's `Board.__post_init__`. */
function checkBoard(board: Board): Board {
  if (!SHAPES.includes(board.shape)) throw new Error(`a board is one of ${SHAPES.join(", ")}`);
  if (board.shape === "ring") whole(board.size, RING_FEWEST, RING_MOST, "a ring's lamps");
  else whole(board.size, GRID_FEWEST, GRID_MOST, "a grid's side");
  return board;
}

/** `N`: the board's lamps, as many as its keys. */
export function lamps(board: Board): number {
  checkBoard(board);
  return board.shape === "ring" ? board.size : board.size * board.size;
}

function checkGoal(goal: Goal): void {
  if (!GOALS.includes(goal)) throw new Error(`a goal is one of ${GOALS.join(", ")}`);
}

/** A pattern, checked: one 0 or 1 a lamp (or a key). */
function checkPattern(board: Board, pattern: readonly number[]): number[] {
  const n = lamps(board);
  if (pattern.length !== n || pattern.some((v) => v !== 0 && v !== 1)) {
    throw new Error(`a pattern is ${n} values, each 0 or 1`);
  }
  return [...pattern];
}

/** The lamps `key` switches, ascending: on a ring its own and the two beside
 *  it, round the ring; on a grid its own and those above, below, left and right. */
export function reach(board: Board, key: number): number[] {
  whole(key, 0, lamps(board) - 1, "a key");
  const n = board.size;
  if (board.shape === "ring") {
    return [...new Set([(key - 1 + n) % n, key, (key + 1) % n])].sort((a, b) => a - b);
  }
  const row = Math.floor(key / n);
  const col = key % n;
  const near: [number, number][] = [
    [row - 1, col],
    [row, col - 1],
    [row, col],
    [row, col + 1],
    [row + 1, col],
  ];
  return near.filter(([r, c]) => r >= 0 && r < n && c >= 0 && c < n).map(([r, c]) => r * n + c);
}

/** The lamps after `key` is pressed once: each lamp it reaches switched. */
export function press(board: Board, pattern: readonly number[], key: number): number[] {
  const out = checkPattern(board, pattern);
  for (const lamp of reach(board, key)) out[lamp] ^= 1;
  return out;
}

/** How often each lamp is switched when the keys marked 1 are pressed once each. */
export function switched(board: Board, keys: readonly number[]): number[] {
  const marked = checkPattern(board, keys);
  const out = new Array<number>(lamps(board)).fill(0);
  marked.forEach((pressed, key) => {
    if (pressed) for (const lamp of reach(board, key)) out[lamp] += 1;
  });
  return out;
}

/** The lamps as the goal wants them: all 1, or all 0. */
function goalPattern(board: Board, goal: Goal): number[] {
  checkGoal(goal);
  return new Array<number>(lamps(board)).fill(goal === "on" ? 1 : 0);
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1) >>> 0;
  t = ((t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0)) >>> 0) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A start: lamp `i` on when draw `i` from `seed` is under one half. */
export function deal(board: Board, seed: number): number[] {
  whole(seed, 0, MASK, "a seed");
  return Array.from({ length: lamps(board) }, (_, i) => (draw(seed, i) < 0.5 ? 1 : 0));
}

/** Gauss–Jordan elimination mod 2 on the keys' patterns beside the identity. */
export function reduce(board: Board): Reduction {
  const n = lamps(board);
  let rows = Array.from({ length: n }, () => new Array<number>(2 * n).fill(0));
  for (let key = 0; key < n; key++) {
    for (const lamp of reach(board, key)) rows[lamp][key] = 1;
    rows[key][n + key] = 1;
  }
  const pivots: number[] = [];
  for (let col = 0; col < n; col++) {
    const top = pivots.length;
    let found = -1;
    for (let i = top; i < n && found < 0; i++) if (rows[i][col]) found = i;
    if (found < 0) continue;
    [rows[top], rows[found]] = [rows[found], rows[top]];
    const pivot = rows[top];
    rows = rows.map((row, i) => (i !== top && row[col] ? row.map((a, k) => a ^ pivot[k]) : row));
    pivots.push(col);
  }
  const quiet: number[][] = [];
  for (let free = 0; free < n; free++) {
    if (pivots.includes(free)) continue;
    const pattern = new Array<number>(n).fill(0);
    pattern[free] = 1;
    pivots.forEach((col, i) => {
      pattern[col] = rows[i][free];
    });
    quiet.push(pattern);
  }
  return {
    rank: pivots.length,
    pivots,
    reduced: rows.map((row) => row.slice(0, n)),
    record: rows.map((row) => row.slice(n)),
    quiet,
  };
}

/** The keys, 1 a key to press, that switch exactly the lamps marked in `aim`,
 *  the fewest of all; null where no keys do. */
function fewest(red: Reduction, aim: readonly number[]): number[] | null {
  const n = aim.length;
  const c = red.record.map((row) => row.reduce((sum, r, k) => sum + (r & aim[k]), 0) % 2);
  for (let i = red.rank; i < n; i++) if (c[i]) return null;
  const x = new Array<number>(n).fill(0);
  red.pivots.forEach((col, i) => {
    x[col] = c[i];
  });
  const count = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);
  let best = x;
  for (let mask = 1; mask < 2 ** red.quiet.length; mask++) {
    let y = [...x];
    red.quiet.forEach((pattern, k) => {
      if ((mask >> k) & 1) y = y.map((a, i) => a ^ pattern[i]);
    });
    if (count(y) < count(best)) best = y;
  }
  return best;
}

/** What to aim at: the lamps that must change between `pattern` and `goal`. */
function aimOf(board: Board, pattern: readonly number[], goal: Goal): number[] {
  const start = checkPattern(board, pattern);
  const wanted = goalPattern(board, goal);
  return start.map((s, i) => s ^ wanted[i]);
}

/** The fewest keys, 1 a key to press once, that take `pattern` to `goal`; null where none do.
 *  `red` is `reduce(board)`, passed in so a page keeps it while the board stays. */
export function solve(board: Board, pattern: readonly number[], goal: Goal, red = reduce(board)): number[] | null {
  return fewest(red, aimOf(board, pattern, goal));
}

/** The fewest keys that switch `lamp` and no other; null where none do. */
export function alone(board: Board, lamp: number, red = reduce(board)): number[] | null {
  whole(lamp, 0, lamps(board) - 1, "a lamp");
  return fewest(
    red,
    Array.from({ length: lamps(board) }, (_, i) => (i === lamp ? 1 : 0)),
  );
}

/** The page's numbers for the lamps `pattern` and `goal`. */
export function figures(board: Board, pattern: readonly number[], goal: Goal, red = reduce(board)): LightsFigures {
  const start = checkPattern(board, pattern);
  const other: Goal = goal === "on" ? "off" : "on";
  const best = fewest(red, aimOf(board, start, goal));
  const back = fewest(red, aimOf(board, start, other));
  const n = lamps(board);
  const d = n - red.rank;
  const sum = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);
  return {
    lamps: n,
    lit: sum(start),
    rank: red.rank,
    quiet: d,
    share: 2 ** -d,
    solvable: best !== null,
    ways: best !== null ? 2 ** d : 0,
    keys: best === null ? null : best.flatMap((v, k) => (v ? [k] : [])),
    presses: best === null ? null : sum(best),
    other_presses: back === null ? null : sum(back),
  };
}
