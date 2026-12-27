/**
 * The browser port of the engine's opponent (`domain/experiments/minimax.py`): what a position is worth, the page's move,
 * what lies ahead of a position with and without pruning, and how a visitor who only guesses fares.
 * Held to the engine by `simulate.test.ts`.
 *
 * Why here: the page answers every move at once and writes a value on every empty square.
 */

export type Mark = "x" | "o";

/** The board a game begins with, the visitor's mark, and how often the page moves by lot (0 to 1). */
interface Start {
  board: string;
  you: Mark;
  mistakes: number;
}

/** What lies ahead of a position: the games and how they end, the positions in all of them, those met with pruning, and
 *  those that differ. The position itself counts. */
interface Figures {
  games: number;
  cross: number;
  nought: number;
  drawn: number;
  positions: number;
  pruned: number;
  different: number;
}

/** The chances to win, to draw and to lose. */
export type Chances = readonly [wins: number, draws: number, losses: number];

/** The cross first: it begins. */
export const MARKS: readonly Mark[] = ["x", "o"];
export const SQUARES = 9;
export const EMPTY = ".........";
/** Three rows, three columns, two diagonals. */
export const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

const hasLine = (board: string, mark: Mark) => LINES.some((line) => line.every((k) => board[k] === mark));
const count = (board: string, mark: string) => board.split(mark).length - 1;

/** Who has three in a line. */
export function winner(board: string): Mark | null {
  return MARKS.find((mark) => hasLine(board, mark)) ?? null;
}

/** Whose move it is: the cross's while both have as many marks. */
export function turn(board: string): Mark {
  return count(board, "x") === count(board, "o") ? "x" : "o";
}

export const over = (board: string) => !board.includes(".") || winner(board) !== null;

/** The board, if a game can lead to it. */
export function checked(board: string): string {
  if (!/^[xo.]{9}$/.test(board)) throw new Error("a board is nine squares, each x, o or a point");
  if (![0, 1].includes(count(board, "x") - count(board, "o"))) {
    throw new Error("the marks take turns, and the cross begins");
  }
  const won = winner(board);
  if ((hasLine(board, "x") && hasLine(board, "o")) || (won !== null && turn(board) === won)) {
    throw new Error("a game ends with the first three in a line");
  }
  return board;
}

/** The empty squares, 0 to 8. */
export const empty = (board: string) => Array.from({ length: SQUARES }, (_, k) => k).filter((k) => board[k] === ".");
const put = (board: string, square: number) => board.slice(0, square) + turn(board) + board.slice(square + 1);

/** The board once the one whose turn it is has marked `square`. */
export function after(board: string, square: number): string {
  checked(board);
  if (over(board) || !empty(board).includes(square)) {
    throw new Error("a move marks an empty square while the game runs");
  }
  return put(board, square);
}

/** What a finished game is worth to the cross. */
function worth(board: string): number {
  const won = winner(board);
  if (won === null) return 0;
  const left = 1 + count(board, ".");
  return won === "x" ? left : -left;
}

/** A position reached: who has won, whether it is the end, who moves, and the boards one move on, in the squares' order. */
interface Position {
  won: Mark | null;
  over: boolean;
  mover: Mark;
  next: readonly string[];
}
/** The positions already looked at, 5478 at most: each is met many thousand times. */
const met = new Map<string, Position>();

function position(board: string): Position {
  const before = met.get(board);
  if (before) return before;
  const ended = over(board);
  const next = ended ? [] : empty(board).map((k) => put(board, k));
  const found = { won: winner(board), over: ended, mover: turn(board), next };
  met.set(board, found);
  return found;
}

/** The values already worked out: 5478 positions at most. */
const known = new Map<string, number>();

function valueOf(board: string): number {
  const before = known.get(board);
  if (before !== undefined) return before;
  const { over: ended, mover, next } = position(board);
  let found: number;
  if (ended) found = worth(board);
  else {
    const values = next.map(valueOf);
    found = mover === "x" ? Math.max(...values) : Math.min(...values);
  }
  known.set(board, found);
  return found;
}

/** What the position is worth to the cross if neither makes a mistake. */
export const value = (board: string) => valueOf(checked(board));

const best = (board: string) => empty(board).filter((k) => valueOf(put(board, k)) === valueOf(board));
/** The boards after one of the best moves. */
const bestNext = (board: string) => position(board).next.filter((next) => valueOf(next) === valueOf(board));

function share(mistakes: number): number {
  if (!(mistakes >= 0 && mistakes <= 1)) throw new Error("the share of moves by lot lies from 0 to 1");
  return mistakes;
}

/** The square the page marks: any empty one if `lot` is below `mistakes`, else one of the best; `pick` draws among them. */
export function move(board: string, mistakes: number, lot: number, pick: number): number {
  checked(board);
  if (over(board)) throw new Error("the game is over");
  if (![lot, pick].every((d) => d >= 0 && d < 1)) throw new Error("a draw lies from 0 to below 1");
  const squares = lot < share(mistakes) ? empty(board) : best(board);
  return squares[Math.floor(pick * squares.length)];
}

type Tally = readonly [cross: number, nought: number, drawn: number, positions: number];
const tallies = new Map<string, Tally>();

function tally(board: string): Tally {
  const before = tallies.get(board);
  if (before) return before;
  let sum: [number, number, number, number];
  const { over: ended, won, next } = position(board);
  if (ended) {
    sum = [won === "x" ? 1 : 0, won === "o" ? 1 : 0, won === null ? 1 : 0, 1];
  } else {
    sum = [0, 0, 0, 1];
    for (const one of next) tally(one).forEach((part, i) => (sum[i] += part));
  }
  tallies.set(board, sum);
  return sum;
}

/** The position's value and the positions met, `alpha` what the cross and `beta` what the nought is sure of. */
function pruned(board: string, alpha: number, beta: number): [value: number, met: number] {
  const { over: ended, mover, next } = position(board);
  if (ended) return [worth(board), 1];
  const cross = mover === "x";
  let found = cross ? -Infinity : Infinity;
  let seen = 1;
  let [low, high] = [alpha, beta];
  for (const one of next) {
    const [below, more] = pruned(one, low, high);
    seen += more;
    if (cross) {
      found = Math.max(found, below);
      low = Math.max(low, found);
    } else {
      found = Math.min(found, below);
      high = Math.min(high, found);
    }
    if (low >= high) break;
  }
  return [found, seen];
}

function different(board: string): number {
  const seen = new Set([board]);
  const left = [board];
  for (let at = left.pop(); at !== undefined; at = left.pop()) {
    for (const next of position(at).next) {
      if (seen.has(next)) continue;
      seen.add(next);
      left.push(next);
    }
  }
  return seen.size;
}

/** What lies ahead of the position. */
export function figures(board: string): Figures {
  const [cross, nought, drawn, positions] = tally(checked(board));
  return {
    games: cross + nought + drawn,
    cross,
    nought,
    drawn,
    positions,
    pruned: pruned(board, -Infinity, Infinity)[1],
    different: different(board),
  };
}

/** How likely a visitor who draws every move by lot wins, draws and loses from the start. */
export function chances({ board, you, mistakes }: Start): Chances {
  const lots = share(mistakes);
  if (!MARKS.includes(you)) throw new Error("the visitor plays x or o");
  const held = new Map<string, Chances>();

  const mean = (boards: readonly string[]): Chances => {
    const sum = [0, 0, 0];
    for (const next of boards) ahead(next).forEach((part, i) => (sum[i] += part));
    return [sum[0] / boards.length, sum[1] / boards.length, sum[2] / boards.length];
  };
  const ahead = (at: string): Chances => {
    const before = held.get(at);
    if (before) return before;
    const { over: ended, won, mover, next } = position(at);
    let found: Chances;
    if (ended) {
      found = won === null ? [0, 1, 0] : won === you ? [1, 0, 0] : [0, 0, 1];
    } else {
      found = mean(next);
      if (mover !== you) {
        const played = mean(bestNext(at));
        const mix = (i: 0 | 1 | 2) => lots * found[i] + (1 - lots) * played[i];
        found = [mix(0), mix(1), mix(2)];
      }
    }
    held.set(at, found);
    return found;
  };
  return ahead(checked(board));
}
