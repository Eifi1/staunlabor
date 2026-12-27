/**
 * The computer that plays by dice, in the browser: a port of `backend/staunlabor/domain/experiments/monte_carlo_tree.py`, the search,
 * the game by lot and the shares counted out, held to it by `simulate.test.ts`; and what the drawing needs of a game.
 *
 * Why here: the page answers every move with thousands of games. The engine keeps the stones as bits; here they stand in an array,
 * since a number has only 32 bits for them. The lots are the site's Mulberry32, so both find the same. A change to the model is
 * made in Python first.
 */

export type Way = "even" | "tree";
export type Side = "first" | "second";

export const COLUMNS = 7;
export const ROWS = 6;
/** A column's places in the array: its squares from below, and one that stays empty, so no line runs over the top. */
const STRIDE = ROWS + 1;
/** Upwards, to the side, and the two diagonals. */
const WAYS_ON = [1, STRIDE, STRIDE - 1, STRIDE + 1] as const;

export const WAYS: readonly Way[] = ["even", "tree"];
export const SIDES: readonly Side[] = ["first", "second"];
const FEWEST_GAMES = 10;
const MOST_GAMES = 10_000;
const EXPLORE = Math.SQRT2;
const MOST_EMPTY = 10;

/** Ten squares are left, the first player moves: column 4 has the best share and loses at once, column 6 wins. */
export const TRAP = "77776765663373336242422321211111";
/** The games a search has in the trick's chart, and how many of a hundred searches took column 6. */
export const BUDGETS = [10, 30, 100, 300, 1000] as const;
export const RIGHT: Readonly<Record<Way, readonly number[]>> = {
  even: [17, 14, 4, 0, 0],
  tree: [14, 46, 100, 100, 100],
};

/** The engine's `Setup`: the game so far, the reader's side, how the games are shared out, how many a move costs, the lots' seed. */
export interface Setup {
  moves: string;
  you: Side;
  way: Way;
  games: number;
  seed: number;
}

/** The engine's `Column`: the games that began there, the share the one to move won, and how far it scatters (even games). */
export interface Column {
  column: number;
  games: number;
  share: number | null;
  scatter: number | null;
}

/** The engine's `Search`: the open columns, the one taken, and how many moves deep the tree is. */
export interface Search {
  columns: readonly Column[];
  chosen: number;
  deepest: number;
}

/** A position: 1 for the first player's stones and 2 for the second's, how high each column is, the moves made, whether the last
 *  one won, and where it fell. */
interface Position {
  cells: Uint8Array;
  heights: Uint8Array;
  count: number;
  won: boolean;
  last: number;
}

const start = (): Position => ({
  cells: new Uint8Array(COLUMNS * STRIDE),
  heights: new Uint8Array(COLUMNS),
  count: 0,
  won: false,
  last: -1,
});
const copy = (at: Position): Position => ({ ...at, cells: at.cells.slice(), heights: at.heights.slice() });

/** The squares of the longest line through `square` in the direction `way`. */
function lineThrough(cells: Uint8Array, square: number, way: number): number[] {
  const side = cells[square];
  let from = square;
  while (cells[from - way] === side) from -= way;
  const line = [];
  for (let at = from; cells[at] === side; at += way) line.push(at);
  return line;
}

function wins(cells: Uint8Array, square: number): boolean {
  const side = cells[square];
  for (const way of WAYS_ON) {
    let long = 1;
    for (let at = square - way; cells[at] === side; at -= way) long += 1;
    for (let at = square + way; cells[at] === side; at += way) long += 1;
    if (long >= 4) return true;
  }
  return false;
}

/** The one to move drops a stone: the position itself changes. */
function drop(at: Position, column: number): Position {
  at.last = column * STRIDE + at.heights[column];
  at.cells[at.last] = 1 + (at.count % 2);
  at.heights[column] += 1;
  at.count += 1;
  at.won = wins(at.cells, at.last);
  return at;
}

const after = (at: Position, column: number) => drop(copy(at), column);

function openOf(at: Position): number[] {
  const open = [];
  for (let column = 0; column < COLUMNS; column += 1) if (at.heights[column] < ROWS) open.push(column);
  return open;
}

const overAt = (at: Position) => at.won || at.count === COLUMNS * ROWS;

function board(moves: string): Position {
  const at = start();
  for (const move of moves) {
    if (!/[1-7]/.test(move) || at.heights[Number(move) - 1] >= ROWS) {
      throw new Error("a move names an open column, 1 to 7");
    }
    if (at.won) throw new Error("the game ends with the first four in a line");
    drop(at, Number(move) - 1);
  }
  return at;
}

const whole = (value: number, low: number, high: number) => Number.isInteger(value) && value >= low && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (!WAYS.includes(s.way)) throw new Error("the games are shared out evenly or along a tree");
  if (!SIDES.includes(s.you)) throw new Error("the reader has the first or the second move");
  if (!whole(s.games, FEWEST_GAMES, MOST_GAMES)) throw new Error("a move costs 10 to 10000 games");
  if (!whole(s.seed, 0, 0xffffffff)) throw new Error("the seed is a whole number of 32 bits");
}

/** The site's generator, mulberry32: numbers from 0 to below 1. */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The game played to its end by lot: the columns, and what it brings the one who is to move at `from`. */
function playOut(from: Position, draw: () => number): [columns: number[], brings: number] {
  const at = copy(from);
  const columns: number[] = [];
  while (!at.won) {
    const free = openOf(at);
    if (free.length === 0) return [columns, 0.5];
    const column = free[Math.floor(draw() * free.length)];
    columns.push(column);
    drop(at, column);
  }
  return [columns, columns.length % 2];
}

/** One game by lot from where `moves` lead: its columns up to the end. */
export function playout(moves: string, seed: number): string {
  const [columns] = playOut(board(moves), mulberry(seed));
  return columns.map((column) => column + 1).join("");
}

const upper = (share: number, games: number, allGames: number) =>
  share + EXPLORE * Math.sqrt(Math.log(allGames) / games);
const scatter = (share: number, games: number) => Math.sqrt((share * (1 - share)) / games);

/** A position in the tree: the games through it, and what they brought the one who moved here. */
interface Node {
  at: Position;
  free: number[];
  children: (Node | null)[];
  games: number;
  wins: number;
}

function nodeOf(at: Position): Node {
  const free = overAt(at) ? [] : openOf(at);
  return { at, free, children: free.map(() => null), games: 0, wins: 0 };
}

/** The child with the greatest upper value: all of them have been tried. */
function promising(node: Node): Node {
  let best: Node | null = null;
  let most = -Infinity;
  for (const child of node.children) {
    if (!child) continue;
    const value = upper(child.wins / child.games, child.games, node.games);
    if (value > most) [best, most] = [child, value];
  }
  return best ?? node;
}

/** From the root by the greatest upper value to the first position with an untried move, which is added. */
function descend(root: Node, draw: () => number): Node[] {
  const path = [root];
  let node = root;
  while (!overAt(node.at)) {
    const untried = node.free.map((_, k) => k).filter((k) => !node.children[k]);
    if (untried.length > 0) {
      const k = untried[Math.floor(draw() * untried.length)];
      const child = nodeOf(after(node.at, node.free[k]));
      node.children[k] = child;
      path.push(child);
      return path;
    }
    node = promising(node);
    path.push(node);
  }
  return path;
}

/** The place of the greatest value; among equals by lot. */
function byLot(values: readonly number[], draw: () => number): number {
  const top = Math.max(...values);
  const best = values.map((_, k) => k).filter((k) => values[k] === top);
  return best[Math.floor(draw() * best.length)];
}

function even(root: Node, games: number, draw: () => number): number {
  const children = root.free.map((column) => nodeOf(after(root.at, column)));
  root.children = children;
  for (let game = 0; game < games; game += 1) {
    const node = children[game % children.length];
    node.games += 1;
    node.wins += 1 - playOut(node.at, draw)[1];
  }
  return 1;
}

function tree(root: Node, games: number, draw: () => number): number {
  let deepest = 0;
  for (let game = 0; game < games; game += 1) {
    const path = descend(root, draw);
    deepest = Math.max(deepest, path.length - 1);
    let brings = 1 - playOut(path[path.length - 1].at, draw)[1];
    for (const node of path.reverse()) {
      node.games += 1;
      node.wins += brings;
      brings = 1 - brings;
    }
  }
  return deepest;
}

/** What the page finds out about a position by lot, and the column it takes. The search with fewer games is the start of the one
 *  with more. */
export function search(s: Setup): Search {
  check(s);
  const root = nodeOf(board(s.moves));
  if (overAt(root.at)) throw new Error("the game is over");
  const draw = mulberry(s.seed);
  const alike = s.way === "even";
  const deepest = (alike ? even : tree)(root, s.games, draw);
  const columns = root.free.map((column, k): Column => {
    const node = root.children[k];
    const games = node?.games ?? 0;
    const share = node && games > 0 ? node.wins / games : null;
    return { column: column + 1, games, share, scatter: alike && share !== null ? scatter(share, games) : null };
  });
  const says = columns.map(({ share, games }) => (alike ? (share ?? -1) : games));
  return { columns, chosen: columns[byLot(says, draw)].column, deepest };
}

/** What the one to move wins on average if both draw every move by lot. */
function chance(at: Position): number {
  if (at.won) return 0;
  const free = openOf(at);
  if (free.length === 0) return 0.5;
  return free.reduce((sum, column) => sum + 1 - chance(after(at, column)), 0) / free.length;
}

/** The shares even games would tend to without end, counted out over every game that is left. */
export function endless(moves: string): Column[] {
  const at = board(moves);
  if (overAt(at) || COLUMNS * ROWS - moves.length > MOST_EMPTY) {
    throw new Error("at most ten squares are left, and the game is not over");
  }
  return openOf(at).map((column) => ({
    column: column + 1,
    games: 0,
    share: 1 - chance(after(at, column)),
    scatter: null,
  }));
}

/** Whose move it is. */
export const turn = (moves: string): Side => SIDES[moves.length % 2];

/** A game as it is drawn: the stones in the order they fell (rows from below, from 0), the columns that take another, the squares
 *  of the line that won, and whether it is over and for whom. */
interface Game {
  stones: readonly { column: number; row: number; side: Side }[];
  open: readonly number[];
  line: readonly { column: number; row: number }[];
  over: boolean;
  winner: Side | null;
}

export function gameOf(moves: string): Game {
  const at = board(moves);
  const heights = new Array<number>(COLUMNS).fill(0);
  const stones = Array.from(moves, (move, n) => {
    const column = Number(move);
    heights[column - 1] += 1;
    return { column, row: heights[column - 1] - 1, side: SIDES[n % 2] };
  });
  const lines = at.won ? WAYS_ON.map((way) => lineThrough(at.cells, at.last, way)) : [];
  const line = (lines.find((squares) => squares.length >= 4) ?? []).map((square) => ({
    column: Math.floor(square / STRIDE) + 1,
    row: square % STRIDE,
  }));
  const over = overAt(at);
  return {
    stones,
    open: over ? [] : openOf(at).map((column) => column + 1),
    line,
    over,
    winner: at.won ? SIDES[(moves.length - 1) % 2] : null,
  };
}
