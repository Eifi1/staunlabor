/**
 * Eight rules, a pattern without end, in the browser: a port of
 * `backend/staunlabor/domain/experiments/elementary_automaton.py`, held to it by `simulate.test.ts`: the rows drawn, the middle
 * column, the page's counts. The engine keeps a row as one long number, here it is an array of cells.
 *
 * Why here: each of the eight rules is flipped by hand and the whole pattern answers at once. A change to the model is made in
 * Python first.
 */

const STARTS: readonly string[] = ["one", "lot"];
export const MOST_RULE = 255;
export const ROWS = [8, 128] as const;
export const MOST_SEED = 4_294_967_295;
/** The ring's cells of a start by lot. */
const RING = 2 * ROWS[1] - 1;
/** The cells of the middle column the page looks at, and the longest repetition it looks for. */
export const COLUMN = 1000;
const LONGEST = 300;
export const BLACK_IN_A_BILLION = 500_025_038;
export const PRIZE_DOLLARS = 30_000;
/** Mulberry32's step. */
const STEP = 0x6d2b79f5;

/** One black cell, or a row by lot closed into a ring. */
export type Start = "one" | "lot";

/** The engine's `Setup`: the rule set's number, the rows drawn, the start, the draw. */
export interface Setup {
  rule: number;
  rows: number;
  start: Start;
  seed: number;
}

/** The engine's `RuleFigures`: black cells in the last row, in the picture, in the middle column; its repetition or naught. */
export interface RuleFigures {
  last: number;
  all: number;
  middle: number;
  period: number;
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup({ rule, rows, start, seed }: Setup): void {
  if (!Number.isInteger(rule) || rule < 0 || rule > MOST_RULE) {
    throw new Error("the rule's number is a whole number from 0 to 255");
  }
  if (!Number.isInteger(rows) || rows < ROWS[0] || rows > ROWS[1]) {
    throw new Error("the picture has 8 to 128 rows, a whole number");
  }
  if (!STARTS.includes(start)) throw new Error("the start is one black cell or a row by lot");
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error("the seed is a whole number from 0 to 4294967295");
  }
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The first `count` rows, one after the other, each handed to `see`; the array is used again for a later row. */
function eachRow({ rule, start, seed }: Setup, count: number, see: (row: Uint8Array) => void): void {
  const ring = start === "lot";
  const wide = ring ? RING : 2 * count - 1;
  let row = Uint8Array.from({ length: wide }, (_, i) => Number(ring ? draw(seed, i) < 0.5 : i === count - 1));
  let below = new Uint8Array(wide);
  let outside = 0;
  see(row);
  for (let step = 1; step < count; step += 1) {
    // What lies beyond the edges: the other end of the ring, or the endless row's one colour.
    let left = ring ? row[wide - 1] : outside;
    const beyond = ring ? row[0] : outside;
    for (let i = 0; i < wide; i += 1) {
      const right = i + 1 < wide ? row[i + 1] : beyond;
      below[i] = (rule >> (4 * left + 2 * row[i] + right)) & 1;
      left = row[i];
    }
    outside = (rule >> (7 * outside)) & 1;
    [row, below] = [below, row];
    see(row);
  }
}

/** The rows drawn, as wide as a pattern from one cell can grow in them, black cells as `1`. */
export function picture(setup: Setup): string[] {
  checkSetup(setup);
  const shown = 2 * setup.rows - 1;
  const drawn: string[] = [];
  eachRow(setup, setup.rows, (row) => {
    const cut = (row.length - shown) / 2;
    drawn.push(row.subarray(cut, cut + shown).join(""));
  });
  return drawn;
}

/** The middle column's cells from the start down, black ones as `1`. */
export function middle(setup: Setup): string {
  checkSetup(setup);
  let column = "";
  eachRow(setup, COLUMN, (row) => {
    column += row[(row.length - 1) / 2];
  });
  return column;
}

/** After how many steps the column's second half repeats; naught if it does not. */
function period(column: string): number {
  const half = column.slice(column.length / 2);
  for (let p = 1; p <= LONGEST; p += 1) if (half.slice(p) === half.slice(0, -p)) return p;
  return 0;
}

const black = (cells: string) => cells.split("1").length - 1;

/** The page's numbers, from the rows drawn (`picture`) and the middle column (`middle`). */
export function figures(drawn: readonly string[], column: string): RuleFigures {
  return {
    last: black(drawn[drawn.length - 1]),
    all: drawn.reduce((sum, row) => sum + black(row), 0),
    middle: black(column),
    period: period(column),
  };
}
