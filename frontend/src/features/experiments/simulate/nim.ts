/**
 * The browser port of the engine's matches (`domain/experiments/nim_game.py`): the nim-sum, the
 * groups, the good moves, the page's own play, who only guesses, and the map of safe starts.
 * Held to the engine by `simulate.test.ts`.
 *
 * Why here: the page answers every move of the visitor's at once. What only the text states (how
 * many starts are safe, `safe_starts`) stays with the engine and its tests.
 */

export type Last = "wins" | "loses";
export type Heaps = readonly [number, number, number, number];
/** A move: from which heap, and how many matches. */
export type Move = readonly [heap: number, take: number];

/** The heaps the game begins with, the fourth empty for a game with three, and what the last match does. */
export interface Start {
  a: number;
  b: number;
  c: number;
  d: number;
  last: Last;
}

export const LASTS: readonly Last[] = ["wins", "loses"];
/** The groups a heap is laid out in, and the most a heap holds: one of each. */
export const GROUPS = [8, 4, 2, 1] as const;
export const MOST = 15;

const NO_MATCH = "no match is left to take";

const total = (heaps: Heaps) => heaps[0] + heaps[1] + heaps[2] + heaps[3];
const largest = (heaps: Heaps) => Math.max(...heaps);

function checked(heaps: Heaps, last: Last): void {
  if (!LASTS.includes(last)) throw new Error(`the last match one of ${LASTS.join()}`);
  if (heaps.length !== 4 || heaps.some((h) => !Number.isInteger(h) || h < 0 || h > MOST)) {
    throw new Error(`four heaps of 0 to ${MOST} matches`);
  }
}

/** The start's four heaps; only the fourth may be empty. */
export function heapsOf({ a, b, c, d, last }: Start): Heaps {
  checked([a, b, c, d], last);
  if (Math.min(a, b, c) < 1) throw new Error("the first three heaps hold at least one match");
  return [a, b, c, d];
}

/** The heaps added in the binary system without carrying. */
export function nimSum([a, b, c, d]: Heaps): number {
  return a ^ b ^ c ^ d;
}

/** How many heaps hold an eight, a four, a two and a one. */
export function columns(heaps: Heaps): number[] {
  return GROUPS.map((group) => heaps.filter((h) => h & group).length);
}

/** Whether whoever leaves these heaps can win whatever the other does. */
function safe(heaps: Heaps, last: Last): boolean {
  if (last === "loses" && largest(heaps) <= 1) return total(heaps) % 2 === 1;
  return nimSum(heaps) === 0;
}

/** The heaps once the move is made. */
export function after(heaps: Heaps, [heap, take]: Move): Heaps {
  if (!(heap in heaps) || !Number.isInteger(take) || take < 1 || take > heaps[heap]) {
    throw new Error("a move takes at least one match, and from one heap no more than it holds");
  }
  const [a, b, c, d] = heaps.map((h, k) => (k === heap ? h - take : h));
  return [a, b, c, d];
}

/** Every move allowed: as many as there are matches. */
function moves(heaps: Heaps): Move[] {
  return heaps.flatMap((h, k) => Array.from({ length: h }, (_, i): Move => [k, i + 1]));
}

/** The moves that leave a safe position. */
export function goodMoves(heaps: Heaps, last: Last): Move[] {
  checked(heaps, last);
  return moves(heaps).filter((move) => safe(after(heaps, move), last));
}

/** The page's move: the good one that takes the fewest, of the larger heap if two do; without a
 *  good one a single match from the largest heap, which keeps the game long. */
export function reply(heaps: Heaps, last: Last): Move {
  const good = goodMoves(heaps, last);
  if (good.length > 0) {
    return good.reduce((best, move) =>
      move[1] < best[1] || (move[1] === best[1] && heaps[move[0]] > heaps[best[0]]) ? move : best,
    );
  }
  if (total(heaps) === 0) throw new Error(NO_MATCH);
  return [heaps.indexOf(largest(heaps)), 1];
}

/** The chances already worked out, by the heaps in order and the way to play. */
const known = new Map<string, number>();

function guess(heaps: Heaps, last: Last): number {
  const [a, b, c, d] = [...heaps].sort((x, y) => x - y);
  const sorted: Heaps = [a, b, c, d];
  const key = `${sorted.join()} ${last}`;
  const before = known.get(key);
  if (before !== undefined) return before;
  const allowed = moves(sorted);
  let sum = 0;
  for (const move of allowed) {
    let left = after(sorted, move);
    if (total(left) === 0) {
      sum += last === "wins" ? 1 : 0;
      continue;
    }
    left = after(left, reply(left, last));
    if (total(left) === 0) sum += last === "wins" ? 0 : 1;
    else sum += guess(left, last);
  }
  const chance = sum / allowed.length;
  known.set(key, chance);
  return chance;
}

/** How likely one who is to move and draws every move by lot wins against `reply`. */
export function guessChance(heaps: Heaps, last: Last): number {
  checked(heaps, last);
  if (total(heaps) === 0) throw new Error(NO_MATCH);
  return guess(heaps, last);
}

/** For a first heap of 0 to 15 matches, the second heap that makes the four safe beside `c` and `d`. */
export function partners(c: number, d: number, last: Last): number[] {
  checked([0, 0, c, d], last);
  const sizes = Array.from({ length: MOST + 1 }, (_, size) => size);
  return sizes.map((a) => sizes.findIndex((b) => safe([a, b, c, d], last)));
}
