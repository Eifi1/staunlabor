/**
 * Eight queens at peace, in the browser: a port of
 * `backend/staunlabor/domain/experiments/eight_queens.py` — who threatens whom,
 * the search that turns back at the first clash, all boards without one, the
 * solutions and their families — held to it by `simulate.test.ts`.
 *
 * Why here: every tap counts anew, and the search takes hundreds of steps a
 * second. Whole numbers throughout, the largest 17,310,309,456,440, which a
 * double holds exactly. A change to the model is made in Python first.
 */

export const LEAST_SIDE = 2;
export const MOST_SIDE = 10;

/** A queen's column in each row from the top; shorter than the board while rows are empty. */
export type Queens = readonly number[];

interface Placements {
  anywhere: number;
  one_a_row: number;
  one_a_row_and_column: number;
}

/** Where the search stands and what it has counted. */
export interface Search {
  n: number;
  queens: Queens;
  /** The column from which the next row is tried; above 0 a queen has just been taken back. */
  column: number;
  /** Boards without a clash passed through, the empty one included. */
  boards: number;
  /** How often it was asked whether a square is safe. */
  tests: number;
  found: number;
  done: boolean;
}

function checkSide(n: number): void {
  if (!(Number.isInteger(n) && n >= LEAST_SIDE && n <= MOST_SIDE))
    throw new Error(`the board has ${LEAST_SIDE} to ${MOST_SIDE} rows`);
}

function checkSquares(n: number, squares: readonly number[]): void {
  checkSide(n);
  if (!squares.every((s) => Number.isInteger(s) && s >= 0 && s < n * n)) throw new Error("a queen stands on the board");
  if (new Set(squares).size !== squares.length) throw new Error("a square holds one queen");
}

// ── queens put down anywhere ─────────────────────────────────────────────────

/** Whether two squares, `row·n + column`, share a row, a column or a diagonal. */
function onALine(n: number, one: number, other: number): boolean {
  const down = Math.abs(Math.floor(one / n) - Math.floor(other / n));
  const across = Math.abs((one % n) - (other % n));
  return down === 0 || across === 0 || down === across;
}

/** The pairs of queens that threaten each other. */
export function clashes(n: number, squares: readonly number[]): [number, number][] {
  checkSquares(n, squares);
  return squares.flatMap((a, i) =>
    squares
      .slice(i + 1)
      .filter((b) => onALine(n, a, b))
      .map((b): [number, number] => [a, b]),
  );
}

/** The squares no queen stands on or threatens. */
export function free(n: number, squares: readonly number[]): number[] {
  checkSquares(n, squares);
  return Array.from({ length: n * n }, (_, place) => place).filter(
    (place) => !squares.some((queen) => onALine(n, place, queen)),
  );
}

/** In how many ways `n` queens can be put down, clashes included. */
export function placements(n: number): Placements {
  checkSide(n);
  let anywhere = 1;
  let shuffled = 1;
  for (let k = 1; k <= n; k++) {
    // Whole at every step: a product of k numbers in a row is divisible by k!.
    anywhere = (anywhere * (n * n - k + 1)) / k;
    shuffled *= k;
  }
  return { anywhere, one_a_row: n ** n, one_a_row_and_column: shuffled };
}

// ── the search, step by step ─────────────────────────────────────────────────

export function newSearch(n: number): Search {
  checkSide(n);
  return { n, queens: [], column: 0, boards: 1, tests: 0, found: 0, done: false };
}

/** Whether no queen above threatens this column of the next row. */
function safe(queens: Queens, column: number): boolean {
  for (let r = 0; r < queens.length; r++) {
    const across = Math.abs(queens[r] - column);
    if (across === 0 || across === queens.length - r) return false;
  }
  return true;
}

/** One queen set, or one taken back; done once the first row has been tried through. */
export function step(search: Search): Search {
  const { n, queens } = search;
  if (search.done) return search;
  let { tests } = search;
  if (queens.length < n)
    for (let column = search.column; column < n; column++) {
      tests++;
      if (!safe(queens, column)) continue;
      const found = search.found + (queens.length + 1 === n ? 1 : 0);
      return { ...search, queens: [...queens, column], column: 0, boards: search.boards + 1, tests, found };
    }
  if (queens.length === 0) return { ...search, column: n, tests, done: true };
  return { ...search, queens: queens.slice(0, -1), column: queens[queens.length - 1] + 1, tests };
}

export const stands = (search: Search): boolean => search.queens.length === search.n;

/** On to the next solution, or to the end. */
export function nextSolution(search: Search): Search {
  let next = step(search);
  while (!next.done && !stands(next)) next = step(next);
  return next;
}

export function toTheEnd(search: Search): Search {
  let next = search;
  while (!next.done) next = step(next);
  return next;
}

// ── all boards at once ───────────────────────────────────────────────────────

/** Every board without a clash whose rows are filled from the top, in the search's order,
 *  the empty one first; only those with a queen on each of `squares` whose row they reach. */
export function boards(n: number, squares: readonly number[] = []): Queens[] {
  checkSquares(n, squares);
  const held = Array.from({ length: n }, (_, row) =>
    squares.filter((s) => Math.floor(s / n) === row).map((s) => s % n),
  );
  const all: Queens[] = [];
  const below = (queens: Queens) => {
    all.push(queens);
    if (queens.length === n) return;
    const asked = held[queens.length];
    for (let column = 0; column < n; column++)
      if (asked.every((c) => c === column) && safe(queens, column)) below([...queens, column]);
  };
  below([]);
  return all;
}

/** How many boards there are with no queen, one, two, … `n`. */
export function levels(n: number): number[] {
  const counts = Array.from({ length: n + 1 }, () => 0);
  for (const queens of boards(n)) counts[queens.length]++;
  return counts;
}

/** All of them, in the order the search finds them. */
export const solutions = (n: number): Queens[] => boards(n).filter((queens) => queens.length === n);

/** In how many solutions these queens stand as they do. */
export const completions = (n: number, squares: readonly number[]): number =>
  boards(n, squares).filter((queens) => queens.length === n).length;

// ── turning and mirroring ────────────────────────────────────────────────────

/** The order of two boards of one size, as the search meets them. */
function earlier(a: Queens, b: Queens): boolean {
  const k = a.findIndex((c, row) => c !== b[row]);
  return k >= 0 && a[k] < b[k];
}

/** The solutions with turned and mirrored ones counted once: of each family the first. */
export function forms(n: number): Queens[] {
  const isFirst = (queens: Queens) =>
    [queens, [...queens].reverse()].every((start) => {
      let board: Queens = start;
      for (let quarter = 0; quarter < 4; quarter++) {
        if (earlier(board, queens)) return false;
        const last: Queens = board;
        board = last.map((_, c) => last.length - 1 - last.indexOf(c));
      }
      return true;
    });
  return solutions(n).filter(isFirst);
}
