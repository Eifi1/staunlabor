/**
 * What the reader sets on the queens' page and what becomes of it: the board,
 * the queens on it, and the page's own search with its pace.
 *
 * Apart from `queens-page.tsx` for the size limits (Marcel, 2026-12-11) and
 * because its tests go through the page alone. No drawing and no words; the
 * search and the counting are the port's (`simulate/queens.ts`).
 */

import type { QueensRequest } from "@/shared/types/experiments";
import { settingNumber, type CheckSetting } from "./check-setting";
import { clashes, newSearch, nextSolution, stands, step, toTheEnd, type Queens, type Search } from "./simulate/queens";

/** Seconds a step takes, and how long a solution stands before the search goes on. */
export const PACES = {
  slow: { step: 0.35, rest: 1.5 },
  fast: { step: 0.03, rest: 0.6 },
  full: { step: 0.0025, rest: 0.0025 },
} as const;
export type Pace = keyof typeof PACES;

export interface Setup extends QueensRequest {
  /** The queens put down by hand, `row·n + column`; not used while a search stands. */
  squares: readonly number[];
  search: Search | null;
}

export const emptied = (n: number): Setup => ({ n, squares: [], search: null });

/** The squares of queens that stand one in each row from the top. */
export const squaresOf = (n: number, queens: Queens): number[] => queens.map((column, row) => row * n + column);

/** All queens on the board, whoever put them there. */
export const queensOn = ({ n, squares, search }: Setup): readonly number[] =>
  search ? squaresOf(n, search.queens) : squares;

/** A tap: a queen set, or taken away. It ends the search, whose queens stay. */
export function tapped(setup: Setup, square: number): Setup {
  const on = queensOn(setup);
  const squares = on.includes(square) ? on.filter((s) => s !== square) : [...on, square].sort((a, b) => a - b);
  return { ...setup, squares, search: null };
}

/** The queens as the search would have them: row by row from the top and at peace, else none. */
export function pathOf(setup: Setup): Queens {
  if (setup.search) return setup.search.queens;
  const { n, squares } = setup;
  const inTurn = squares.every((s, row) => Math.floor(s / n) === row) && clashes(n, squares).length === 0;
  return inTurn ? squares.map((s) => s % n) : [];
}

/** The search the page is at, or a new one from the empty board. */
const searchOf = ({ n, search }: Setup): Search => (search && !search.done ? search : newSearch(n));

export const begun = (setup: Setup): Setup => ({ ...setup, squares: [], search: searchOf(setup) });
export const jumped = (setup: Setup): Setup => ({ ...begun(setup), search: nextSolution(searchOf(setup)) });

/** The search so many seconds on, and the seconds left over. */
export function ran(search: Search, seconds: number, pace: { step: number; rest: number }): [Search, number] {
  let next = search;
  let left = seconds;
  while (!next.done) {
    const need = stands(next) ? pace.rest : pace.step;
    if (left < need) break;
    left -= need;
    next = step(next);
  }
  return [next, next.done ? 0 : left];
}

/** The board a check case asks for: empty, at the first solution, or searched to the end. */
export function setupFrom(setup: Setup, setting: CheckSetting): Setup {
  const board = emptied(settingNumber(setting, "n", setup.n));
  if (setting.until === "first") return jumped(board);
  return setting.until === "end" ? { ...board, search: toTheEnd(newSearch(board.n)) } : board;
}
