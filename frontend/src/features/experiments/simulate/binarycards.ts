/**
 * The browser's port of the cards that know your number (`domain/experiments/binary_magic.py`, the page `binarycards`), held to it
 * by `simulate.test.ts`: which numbers stand on which card, and what the first numbers of the cards told add up to.
 *
 * Why here: the drawing follows the tap at once. Whole numbers only, no time loop, no random number. A change to the model is made in
 * Python first.
 */

/** The page's sets have so many cards. */
export const FEWEST = 3;
export const MOST = 6;

/** The engine's `Setup`. */
export interface Setup {
  cards: number;
  number: number;
  slip: number;
}

/** The engine's `CardFigures`. */
export interface CardFigures {
  largest: number;
  each: number;
  told: number[];
  found: number;
  off: number;
  count: number;
  alike: number;
}

/** The cards' first numbers: each twice the one before. */
export const firsts = (cards: number): number[] => Array.from({ length: cards }, (_, k) => 2 ** k);

/** Every number on the card that begins with `first`. */
export function card(first: number, cards: number): number[] {
  const all = Array.from({ length: 2 ** cards - 1 }, (_, k) => k + 1);
  return all.filter((n) => Math.floor(n / first) % 2 === 1);
}

const sum = (numbers: readonly number[]) => numbers.reduce((total, n) => total + n, 0);

/** In how many ways `some` can be chosen from `all`. */
function choose(all: number, some: number): number {
  let ways = 1;
  for (let k = 1; k <= some; k++) ways = (ways * (all - some + k)) / k;
  return ways;
}

function check({ cards, number, slip }: Setup): void {
  if (!(cards >= FEWEST && cards <= MOST)) throw new Error(`cards must be ${FEWEST} to ${MOST}`);
  if (!(number >= 1 && number < 2 ** cards)) throw new Error("the number must stand on one of the cards");
  if (slip !== 0 && !firsts(cards).includes(slip)) throw new Error("slip must be 0 or the first number of a card");
}

/** What is told of each card, and what the first numbers of the cards told add up to. */
export function figures(setup: Setup): CardFigures {
  check(setup);
  const { cards, number, slip } = setup;
  const first = firsts(cards);
  const on = first.filter((f) => card(f, cards).includes(number));
  const told = first.filter((f) => on.includes(f) !== (f === slip));
  const found = sum(told);
  return {
    largest: sum(first),
    each: card(first[0], cards).length,
    told,
    found,
    off: found - number,
    count: on.length,
    alike: choose(cards, on.length),
  };
}
