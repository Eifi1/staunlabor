/**
 * Seventeen numbers are enough, in the browser: a port of `backend/staunlabor/domain/experiments/sudoku_search.py` (what a cell may hold, the
 * search that gets stuck and steps back in its three ways, how many solutions a puzzle has), held to it by `simulate.test.ts`.
 *
 * Why here: the search takes hundreds of steps a second, and every digit the reader sets has the solutions counted anew. Whole numbers
 * throughout but for the fillings. A change to the model is made in Python first.
 */

import type { SudokuRequest } from "@/shared/types/experiments";

export const CELLS = 81;
export type Way = "turn" | "fewest" | "think";
export const WAYS: readonly Way[] = ["turn", "fewest", "think"];
export type Puzzle = "easy" | "medium" | "hard" | "trap";
export const PUZZLES: Readonly<Record<Puzzle, string>> = {
  easy: "..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..",
  medium: "53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79",
  hard: "4.....8.5.3..........7......2.....6.....8.4......1.......6.3.7.5..2.....1.4......",
  trap: "..............3.85..1.2.......5.7.....4...1...9.......5......73..2.1........4...9",
};
/** How many digits `leap` sets at most before it stops without a solution. */
export const LEAP = 100_000;
/** How many digits `solutions` sets at most before it leaves the question open. */
const SURE = 10_000;
/** How many values a search keeps of how full the square was. */
export const TRAIL = 201;

const range = (n: number) => Array.from({ length: n }, (_, k) => k);

/** The rows 0 to 8, the columns 9 to 17 and the boxes 18 to 26, each with its nine cells. */
export const UNITS: readonly (readonly number[])[] = [
  ...range(9).map((r) => range(9).map((k) => 9 * r + k)),
  ...range(9).map((c) => range(9).map((k) => c + 9 * k)),
  ...range(9).map((b) => range(9).map((k) => 27 * Math.floor(b / 3) + 3 * (b % 3) + 9 * Math.floor(k / 3) + (k % 3))),
];
/** For every cell the 20 others in its row, its column and its box. */
export const PEERS: readonly (readonly number[])[] = range(CELLS).map((cell) =>
  range(CELLS).filter((other) => other !== cell && UNITS.some((unit) => unit.includes(cell) && unit.includes(other))),
);

const ALL = 0b111_111_111;

/** What the last step did (the engine's `Event`): -1 for no cell and no unit, 0 for no digit. */
interface SearchEvent {
  kind: "start" | "turn" | "digit" | "place" | "guess" | "next" | "back" | "stuck";
  cell: number;
  digit: number;
  unit: number;
}

/** A digit the search has set: 0 while it is taken back and another waits; `rest` has a bit for every digit still to be tried. */
interface Frame {
  cell: number;
  digit: number;
  rest: number;
  choice: boolean;
}

/** Where the search stands and what it has counted. */
export interface Search {
  grid: number[];
  way: Way;
  frames: Frame[];
  /** On its way back, until another digit is set. */
  retreat: boolean;
  sets: number;
  /** Digits set in a cell where more than one was possible. */
  tries: number;
  backs: number;
  found: number;
  done: boolean;
  event: SearchEvent;
  /** How many cells were filled after each of the last steps, the present one included. */
  trail: number[];
}

interface Count {
  found: number;
  sure: boolean;
}

/** The 81 cells of a puzzle written line by line. */
export function read(clues: string): number[] {
  if (!/^[.1-9]{81}$/.test(clues))
    throw new Error("a puzzle is 81 marks: the digits 1 to 9, and a dot for an empty cell");
  const grid = [...clues].map((mark) => (mark === "." ? 0 : Number(mark)));
  if (grid.some((digit, cell) => digit > 0 && PEERS[cell].some((peer) => grid[peer] === digit)))
    throw new Error("a digit stands once in a row, a column and a box");
  return grid;
}

/** The digits that no cell seen from here holds, a bit for each. */
function openAt(grid: readonly number[], cell: number): number {
  let seen = 0;
  // `1 << (0 - 1)` would be the highest bit: an empty peer counts for nothing.
  for (const peer of PEERS[cell]) if (grid[peer]) seen |= 1 << (grid[peer] - 1);
  return ALL & ~seen;
}

/** The smallest digit of a set of bits. */
const lowest = (digits: number) => 32 - Math.clz32(digits & -digits);

function sizeOf(digits: number): number {
  let size = 0;
  for (let rest = digits; rest; rest &= rest - 1) size += 1;
  return size;
}

/** The digits that may stand in the cell, whatever stands there now. */
export function fits(grid: readonly number[], cell: number): number[] {
  const digits = openAt(grid, cell);
  return range(9).flatMap((k) => ((digits >> k) & 1 ? [k + 1] : []));
}

export const filled = (grid: readonly number[]): number => grid.reduce((sum, digit) => sum + (digit ? 1 : 0), 0);

// ── which cell is next ───────────────────────────────────────────────────────

/** The digits to try as bits, none where the search is stuck, and why there. */
type Choice = [digits: number, event: SearchEvent];

const event = (kind: SearchEvent["kind"], cell = -1, digit = 0, unit = -1): SearchEvent => ({
  kind,
  cell,
  digit,
  unit,
});

/** The first row, column or box in which a digit has one place left, or none at all. */
function onlyPlace(grid: readonly number[], opened: readonly number[]): Choice | null {
  for (const [index, unit] of UNITS.entries()) {
    let held = 0;
    let once = 0;
    let twice = 0;
    for (const cell of unit) {
      if (grid[cell]) held |= 1 << (grid[cell] - 1);
      else {
        twice |= once & opened[cell];
        once |= opened[cell];
      }
    }
    const nowhere = ALL & ~held & ~once;
    if (nowhere) return [0, event("stuck", -1, lowest(nowhere), index)];
    const single = once & ~twice;
    if (single) {
      const digit = lowest(single);
      const place = unit.find((cell) => !grid[cell] && (opened[cell] >> (digit - 1)) & 1);
      return [1 << (digit - 1), event("place", place, digit, index)];
    }
  }
  return null;
}

function choose(grid: readonly number[], way: Way): Choice {
  if (way === "turn") {
    const cell = grid.indexOf(0);
    const digits = openAt(grid, cell);
    return [digits, digits ? event("turn", cell, lowest(digits)) : event("stuck", cell)];
  }
  const opened = grid.map((digit, cell) => (digit ? 0 : openAt(grid, cell)));
  let cell = -1;
  let least = 10;
  for (let k = 0; k < CELLS; k++) {
    const size = grid[k] ? 10 : sizeOf(opened[k]);
    if (size < least) [cell, least] = [k, size];
  }
  const digits = opened[cell];
  if (!digits) return [0, event("stuck", cell)];
  if (least === 1) return [digits, event("digit", cell, lowest(digits))];
  const forced = way === "think" ? onlyPlace(grid, opened) : null;
  return forced ?? [digits, event("guess", cell, lowest(digits))];
}

// ── the search, step by step ─────────────────────────────────────────────────

export function newSearch({ clues, way }: SudokuRequest): Search {
  const grid = read(clues);
  const known = WAYS.find((one) => one === way);
  if (!known) throw new Error(`the way is one of ${WAYS.join(", ")}`);
  return {
    grid,
    way: known,
    frames: [],
    retreat: false,
    sets: 0,
    tries: 0,
    backs: 0,
    found: 0,
    done: false,
    event: event("start"),
    trail: [filled(grid)],
  };
}

/** The smallest of `digits` into the cell, the others kept for later. */
function put(search: Search, digits: number, choice: boolean, what: SearchEvent): void {
  search.frames.push({ cell: what.cell, digit: what.digit, rest: digits & (digits - 1), choice });
  search.grid[what.cell] = what.digit;
  search.sets += 1;
  if (choice) search.tries += 1;
  if (!search.grid.includes(0)) search.found += 1;
  search.event = what;
  search.retreat = false;
}

/** One digit taken back, or, where one waits, the next set in its place; done once there is nothing left to take back. */
function back(search: Search): void {
  const last = search.frames.pop();
  if (!last) {
    search.done = true;
    return;
  }
  if (!last.digit) {
    put(search, last.rest, last.choice, event("next", last.cell, lowest(last.rest)));
    return;
  }
  search.retreat = true;
  search.grid[last.cell] = 0;
  search.backs += 1;
  search.event = event("back", last.cell, last.digit);
  if (last.rest) search.frames.push({ ...last, digit: 0 });
}

function step(search: Search): void {
  if (search.retreat || !search.grid.includes(0)) back(search);
  else {
    const [digits, what] = choose(search.grid, search.way);
    if (digits) put(search, digits, sizeOf(digits) > 1, what);
    else {
      search.retreat = true;
      search.event = what;
    }
  }
  if (search.done) return;
  search.trail.push(filled(search.grid));
  if (search.trail.length > 2 * TRAIL) search.trail = search.trail.slice(-TRAIL);
}

/** A copy, so many steps on, or until so many digits are set, so many solutions found or everything is tried. */
function run(search: Search, steps: number, sets: number, found: number): Search {
  const after = { ...search, grid: [...search.grid], frames: [...search.frames], trail: [...search.trail] };
  for (let left = steps; left > 0 && after.sets < sets && after.found < found && !after.done; left--) step(after);
  after.trail = after.trail.slice(-TRAIL);
  return after;
}

/** So many steps on; it stops at a solution and when everything is tried. */
export const advance = (search: Search, steps: number): Search => run(search, steps, Infinity, 1);

/** On to the solution, or to the end, or `LEAP` digits further. */
export const leap = (search: Search): Search => run(search, Infinity, search.sets + LEAP, 1);

/** How many solutions the puzzle has, two at most, and whether the search came far enough to be sure. */
export function solutions(clues: string): Count {
  const search = run(newSearch({ clues, way: "think" }), Infinity, SURE, 2);
  return { found: search.found, sure: search.done || search.found === 2 };
}

/** How many ways there are to give every empty cell one of its digits, once all that follows without a guess is filled in. */
export function fillings(clues: string): number {
  let search = newSearch({ clues, way: "think" });
  for (;;) {
    const ahead = advance(search, 1);
    if (ahead.tries || ahead.retreat || ahead.done || ahead.found > search.found) break;
    search = ahead;
  }
  return search.grid.reduce((ways, digit, cell) => (digit ? ways : ways * fits(search.grid, cell).length), 1);
}
