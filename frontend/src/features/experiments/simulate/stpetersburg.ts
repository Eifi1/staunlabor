/**
 * What is this game worth?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/st_petersburg.py` — the games drawn from a seed and their average so far, the share of
 * games that pay a stake back, the average payment of a bank with an end, and the price Bernoulli's logarithm allows — held to it
 * by `simulate.test.ts`.
 *
 * Why here: a game more, a million games or a slider moved answers at once. The generator (Mulberry32) works on 32-bit integers,
 * so a seed gives the same tosses here as in the engine. There is no route; a change is made in Python first.
 */

/** The first pot, francs. */
const FIRST = 2;
/** The most tosses of a game: a draw's 32 bits, and heads after them. */
const MOST_TOSSES = 33;
/** The most games played in a row, two to the twentieth. */
export const MOST_GAMES = 1_048_576;
/** The numbers of games at which the average is kept: eight to every doubling. */
export const STEPS: readonly number[] = [
  ...new Set(Array.from({ length: 161 }, (_, j) => Math.round(2 ** (j / 8)))),
].sort((a, b) => a - b);
/** The bounds of the stake, the bank and the wealth, francs. */
export const STAKE_HIGH = 100;
export const BANK_LOW = 10;
export const BANK_HIGH = 1e14;
export const WEALTH_LOW = 10;
export const WEALTH_HIGH = 1e9;
/** How many of Buffon's 2048 games were over after one toss, two, and so on; none took more than nine. */
export const BUFFON: readonly number[] = [1061, 494, 232, 137, 56, 29, 25, 8, 6];
/** The gross domestic product of the world in 2020, dollars. */
export const WORLD = 83.8e12;
/** The median that twenty people bid for one real game whose pot began at one dollar, dollars. */
export const BID = 1.75;

/** Games in a row: what they paid together, the largest payment, how many took one toss, two, and so on, and the average after
 *  some of the games, the last one among them. */
export interface Run {
  total: number;
  largest: number;
  counts: number[];
  trail: [number, number][];
}

/** Mulberry32's draw `index` (from 0) from `seed`, 32 bits. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
}

/** How many tosses game `game` (from 1) takes: the draw's bits from the top, naught for tails, one for heads. */
export function tosses(seed: number, game: number): number {
  return 1 + Math.clz32(draw(seed, game - 1));
}

/** The first `games` games of `seed`. */
export function run(seed: number, games: number): Run {
  if (!(games >= 1 && games <= MOST_GAMES && Number.isInteger(games))) throw new RangeError(`1 to ${MOST_GAMES} games`);
  const counts = new Array<number>(MOST_TOSSES).fill(0);
  const trail: [number, number][] = [];
  let total = 0;
  let largest = 0;
  let at = 0;
  for (let game = 1; game <= games; game++) {
    const took = tosses(seed, game);
    const paid = 2 ** took;
    counts[took - 1] += 1;
    total += paid;
    largest = Math.max(largest, paid);
    if (game === STEPS[at] || game === games) {
      trail.push([game, total / game]);
      at += 1;
    }
  }
  return { total, largest, counts, trail };
}

/** The share of all games that pay at least `stake` francs. */
export function covers(stake: number): number {
  if (!(stake >= 1 && stake <= STAKE_HIGH)) throw new RangeError(`a stake of 1 to ${STAKE_HIGH} francs`);
  let share = 1;
  let pot = FIRST;
  while (pot < stake) {
    share /= 2;
    pot *= 2;
  }
  return share;
}

/** What a game pays on average if the bank has `bank` francs and pays them all where the pot would be more. */
export function bankValue(bank: number): number {
  if (!(bank >= BANK_LOW && bank <= BANK_HIGH)) throw new RangeError("a bank of 10 to 100 million million francs");
  let paid = 0;
  let power = 1;
  while (2 * power <= bank) {
    power *= 2;
    paid += 1;
  }
  return paid + bank / power;
}

/** The most a player with `wealth` francs may pay for a game by Bernoulli's measure, halved down to it. */
export function price(wealth: number): number {
  if (!(wealth >= WEALTH_LOW && wealth <= WEALTH_HIGH))
    throw new RangeError("a wealth of 10 to a thousand million francs");
  const gain = (stake: number) => {
    let out = 0;
    let share = 1;
    let pot = 1;
    for (let toss = 0; toss < 60; toss++) {
      share /= 2;
      pot *= 2;
      out += share * Math.log1p((pot - stake) / wealth);
    }
    return out;
  };
  let low = 0;
  let high = Math.min(wealth, 64);
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2;
    if (gain(middle) > 0) low = middle;
    else high = middle;
  }
  return low;
}

/** What Buffon's games paid on average, in écus: his pot began at one. */
export function buffonMean(): number {
  const games = BUFFON.reduce((sum, count) => sum + count, 0);
  return BUFFON.reduce((sum, count, i) => sum + count * 2 ** i, 0) / games;
}
