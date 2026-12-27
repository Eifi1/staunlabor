/**
 * Three coins against three, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/penney_game.py` — the
 * second player's rule, Conway's leading numbers with the odds and the tosses they give, and games drawn from a seed — held to it
 * by `simulate.test.ts`.
 *
 * Why here: a toss, a hundred thousand games or another row named answers at once. The generator (Mulberry32) works on 32-bit
 * integers, so a seed gives the same tosses here as in the engine. There is no route; a change is made in Python first.
 */

/** Every row of three, H for heads and T for tails. */
export const TRIPLES: readonly string[] = ["HHH", "HHT", "HTH", "HTT", "THH", "THT", "TTH", "TTT"];
/** The most games played in a row. */
export const MOST_GAMES = 100_000;
/** The numbers of games at which the count is kept: ten to every tenfold. */
export const STEPS: readonly number[] = [
  ...new Set(Array.from({ length: 51 }, (_, j) => Math.round(10 ** (j / 10)))),
].sort((a, b) => a - b);
/** The draws of 32 tosses between one game's first and the next one's. */
const APART = 8;

/** Two rows against each other: the odds for the second in the smallest whole numbers, its chance, the tosses a game takes on
 *  average, and the tosses until each row comes if nobody names the other. */
interface Duel {
  odds: [number, number];
  chance: number;
  length: number;
  wait_first: number;
  wait_second: number;
}

/** Games in a row: how many the second player won, all their tosses, and the games won after some of the games, the last one
 *  among them. */
export interface Match {
  won: number;
  tosses: number;
  trail: [number, number][];
}

function check(first: string, second: string): void {
  if (!TRIPLES.includes(first) || !TRIPLES.includes(second)) throw new RangeError("a row is three of H and T");
  if (first === second) throw new RangeError("two different rows");
}

/** The row to name against `first`: the opposite of its middle coin, then its first two. */
export function answer(first: string): string {
  if (!TRIPLES.includes(first)) throw new RangeError("a row is three of H and T");
  return (first[1] === "H" ? "T" : "H") + first.slice(0, 2);
}

/** Conway's leading number: how far the end of `row` is the beginning of `other`, 4 for all three coins, 2 for two, 1 for one,
 *  added up. */
export function leading(row: string, other: string): number {
  return (
    (row === other ? 4 : 0) +
    (row.slice(1) === other.slice(0, 2) ? 2 : 0) +
    (row.slice(2) === other.slice(0, 1) ? 1 : 0)
  );
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** What two rows come to over all games there are. */
export function duel(first: string, second: string): Duel {
  check(first, second);
  const [aa, ab] = [leading(first, first), leading(first, second)];
  const [bb, ba] = [leading(second, second), leading(second, first)];
  const pro = aa - ab;
  const contra = bb - ba;
  const shared = gcd(pro, contra);
  return {
    odds: [pro / shared, contra / shared],
    chance: pro / (pro + contra),
    length: (2 * (aa * bb - ab * ba)) / (pro + contra),
    wait_first: 2 * aa,
    wait_second: 2 * bb,
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, 32 bits. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

/** The tosses of game `game` (from 1), up to the one that ends it: the draws' bits from the top, one for heads. */
export function tosses(seed: number, game: number, first: string, second: string): string {
  check(first, second);
  let row = "";
  for (let index = (game - 1) * APART; ; index++) {
    const bits = draw(seed, index);
    for (let place = 31; place >= 0; place--) {
      row += (bits >>> place) & 1 ? "H" : "T";
      if (row.endsWith(first) || row.endsWith(second)) return row;
    }
  }
}

/** The first `games` games of `seed`. */
export function match(seed: number, games: number, first: string, second: string): Match {
  if (!(games >= 1 && games <= MOST_GAMES && Number.isInteger(games))) throw new RangeError(`1 to ${MOST_GAMES} games`);
  const trail: [number, number][] = [];
  let won = 0;
  let thrown = 0;
  let at = 0;
  for (let game = 1; game <= games; game++) {
    const row = tosses(seed, game, first, second);
    if (row.endsWith(second)) won += 1;
    thrown += row.length;
    if (game === STEPS[at] || game === games) {
      trail.push([game, won]);
      at += 1;
    }
  }
  return { won, tosses: thrown, trail };
}
