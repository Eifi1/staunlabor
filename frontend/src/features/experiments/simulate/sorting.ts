/**
 * Who sorts faster?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sorting.py` — the deck dealt sorted,
 * reversed or shuffled by Mulberry32 and Fisher–Yates, every step of bubble,
 * insertion, merge and quicksort, the questions counted, the fewest possible,
 * each method's mean and worst, the bits a question tells and how long many
 * cards take — held to it by `simulate.test.ts`.
 *
 * Why here: the page plays the four methods step by step on the reader's deck
 * and moves through a billion cards on a slider, and the race and the figures
 * follow at once. Steps and sums, no time loop; the generator's 32-bit integer
 * steps (`Math.imul`, `>>>`) give the same decks as the engine, bit for bit.
 * Not ported: the exhibit's start (its deck, many cards and speed), which comes
 * with the defaults. A change to the model is made in Python first.
 */

export const METHODS = ["bubble", "insertion", "merge", "quick"] as const;
export type Method = (typeof METHODS)[number];
export const ORDERS = ["shuffled", "sorted", "reversed"] as const;
export type Order = (typeof ORDERS)[number];

export const MOST_CARDS = 200;
export const MOST_MANY = 1_000_000_000;
export const SUMMED = 1_000;
export const EULER_GAMMA = 0.5772156649015329;
export const TINY = 1e-20;
export const HAND_SPEED = 1.0;
export const SLOWEST = 0.1;
export const FASTEST = 1e10;

const STEP = 0x6d2b79f5;
const MASK = 0xffffffff;

/** The engine's `Deck`: the cards, sorted, reversed or shuffled from the seed. */
export interface Deck {
  cards: number;
  order: Order;
  seed: number;
}

/** One step: `["compare", i, j]`, `["swap", i, j]`, or `["move", i, j]` (the card at `i` put in at `j < i`). */
export type Event = readonly ["compare" | "swap" | "move", number, number];

/** The engine's `SortingFigures`. */
export interface SortingFigures {
  cards: number;
  orders_log10: number;
  bits: number;
  bound: number;
  inversions: number;
  counts: number[];
  means: number[];
  worst: number[];
}

/** The engine's `ManyFigures`. */
interface ManyFigures {
  cards: number;
  speed: number;
  bits: number;
  bound: number;
  bound_s: number;
  means: number[];
  times_s: number[];
  bits_per_question: number[];
}

function whole(value: number, lowest: number, highest: number, what: string): void {
  if (!Number.isInteger(value) || value < lowest || value > highest) {
    throw new Error(`${what} is a whole number from ${lowest} to ${highest}`);
  }
}

function checkMethod(method: Method): void {
  if (!METHODS.includes(method)) throw new Error(`a method is one of ${METHODS.join(", ")}`);
}

/** The engine's `Deck.__post_init__`. */
function checkDeck(deck: Deck): Deck {
  whole(deck.cards, 1, MOST_CARDS, "the cards");
  if (!ORDERS.includes(deck.order)) throw new Error(`a deck is one of ${ORDERS.join(", ")}`);
  whole(deck.seed, 0, MASK, "a seed");
  return deck;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1) >>> 0;
  t = ((t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0)) >>> 0) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The deck's cards from left to right. */
export function deal(deck: Deck): number[] {
  checkDeck(deck);
  const n = deck.cards;
  if (deck.order === "sorted") return Array.from({ length: n }, (_, i) => i + 1);
  if (deck.order === "reversed") return Array.from({ length: n }, (_, i) => n - i);
  const cards = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(draw(deck.seed, n - 1 - i) * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function checkCards(cards: readonly number[]): number[] {
  const n = cards.length;
  const sorted = [...cards].sort((a, b) => a - b);
  if (n < 1 || n > MOST_CARDS || sorted.some((c, i) => c !== i + 1)) {
    throw new Error(`a deck is the cards 1 to n in some order, n from 1 to ${MOST_CARDS}`);
  }
  return [...cards];
}

function swap(cards: number[], i: number, j: number, out: Event[]): void {
  [cards[i], cards[j]] = [cards[j], cards[i]];
  out.push(["swap", i, j]);
}

function bubble(cards: number[], out: Event[]): void {
  let n = cards.length;
  let swapped = true;
  while (swapped) {
    swapped = false;
    for (let i = 1; i < n; i++) {
      out.push(["compare", i - 1, i]);
      if (cards[i - 1] > cards[i]) {
        swap(cards, i - 1, i, out);
        swapped = true;
      }
    }
    n -= 1;
  }
}

function insertion(cards: number[], out: Event[]): void {
  for (let i = 1; i < cards.length; i++) {
    let j = i;
    while (j > 0) {
      out.push(["compare", j - 1, j]);
      if (cards[j - 1] < cards[j]) break;
      swap(cards, j - 1, j, out);
      j -= 1;
    }
  }
}

function merge(cards: number[], lo: number, hi: number, out: Event[]): void {
  if (hi - lo <= 1) return;
  const mid = Math.floor((lo + hi) / 2);
  merge(cards, lo, mid, out);
  merge(cards, mid, hi, out);
  let i = lo;
  let j = mid;
  while (i < j && j < hi) {
    out.push(["compare", i, j]);
    if (cards[j] < cards[i]) {
      cards.splice(i, 0, ...cards.splice(j, 1));
      out.push(["move", j, i]);
      j += 1;
    }
    i += 1;
  }
}

function quick(cards: number[], out: Event[]): void {
  const stack: [number, number][] = [[0, cards.length - 1]];
  while (stack.length > 0) {
    const [lo, hi] = stack.pop()!;
    if (lo >= hi) continue;
    let i = lo;
    for (let j = lo; j < hi; j++) {
      out.push(["compare", j, hi]);
      if (cards[j] < cards[hi]) {
        if (i !== j) swap(cards, i, j, out);
        i += 1;
      }
    }
    if (i !== hi) swap(cards, i, hi, out);
    stack.push([i + 1, hi]);
    stack.push([lo, i - 1]);
  }
}

/** Every step `method` takes on `cards`, in order. */
export function events(method: Method, cards: readonly number[]): Event[] {
  checkMethod(method);
  const deck = checkCards(cards);
  const out: Event[] = [];
  if (method === "merge") merge(deck, 0, deck.length, out);
  else if (method === "bubble") bubble(deck, out);
  else if (method === "insertion") insertion(deck, out);
  else quick(deck, out);
  if (deck.some((c, i) => c !== i + 1)) throw new Error(`${method} left the deck unsorted`);
  return out;
}

/** How many questions a method's steps ask. */
export function questions(steps: readonly Event[]): number {
  return steps.reduce((sum, [kind]) => sum + (kind === "compare" ? 1 : 0), 0);
}

/** The deck after `steps`: a swap swaps, a move takes a card out and puts it in further left. */
export function apply(cards: readonly number[], steps: readonly Event[]): number[] {
  const deck = [...cards];
  for (const [kind, i, j] of steps) {
    if (kind === "swap") [deck[i], deck[j]] = [deck[j], deck[i]];
    else if (kind === "move") deck.splice(j, 0, ...deck.splice(i, 1));
  }
  return deck;
}

function inversions(cards: readonly number[]): number {
  const deck = checkCards(cards);
  let count = 0;
  for (let i = 0; i < deck.length; i++) for (let j = i + 1; j < deck.length; j++) if (deck[i] > deck[j]) count++;
  return count;
}

function checkMany(n: number): void {
  whole(n, 1, MOST_MANY, "the cards");
}

/** `log₂ n!`: summed up to `SUMMED` cards, Stirling's series beyond. */
function log2Factorial(n: number): number {
  checkMany(n);
  if (n <= SUMMED) {
    let sum = 0;
    for (let k = 2; k <= n; k++) sum += Math.log2(k);
    return sum;
  }
  const x = n;
  const ln =
    x * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI * x) + 1 / (12 * x) - 1 / (360 * x ** 3) + 1 / (1260 * x ** 5);
  return ln / Math.log(2);
}

function bound(n: number): number {
  return Math.ceil(log2Factorial(n));
}

/** `H_n`: summed up to `SUMMED`, its series beyond. */
function harmonic(n: number): number {
  checkMany(n);
  if (n <= SUMMED) {
    let sum = 0;
    for (let k = 1; k <= n; k++) sum += 1 / k;
    return sum;
  }
  const x = n;
  return Math.log(x) + EULER_GAMMA + 1 / (2 * x) - 1 / (12 * x ** 2) + 1 / (120 * x ** 4);
}

/** `⌈log₂ n⌉` for a whole `n ≥ 1`, as Python's `(n − 1).bit_length()`. */
function levelsOf(n: number): number {
  let levels = 0;
  while (2 ** levels < n) levels++;
  return levels;
}

function worst(method: Method, n: number): number {
  checkMethod(method);
  checkMany(n);
  if (method === "merge") {
    const levels = levelsOf(n);
    return n * levels - 2 ** levels + 1;
  }
  return (n * (n - 1)) / 2;
}

function mergeMean(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return a + b - a / (b + 1) - b / (a + 1);
}

function mergeMeans(n: number): number {
  let level = new Map<number, number>([[n, 1]]);
  let total = 0;
  while ([...level.keys()].some((size) => size > 1)) {
    const below = new Map<number, number>();
    for (const [size, times] of level) {
      if (size > 1) {
        const left = Math.floor(size / 2);
        const right = size - left;
        total += times * mergeMean(left, right);
        below.set(left, (below.get(left) ?? 0) + times);
        below.set(right, (below.get(right) ?? 0) + times);
      }
    }
    level = below;
  }
  return total;
}

function bubbleMean(n: number): number {
  const all = (n * (n - 1)) / 2;
  let saved = 0;
  let chance = 1;
  for (let d = 1; d < n; d++) {
    chance *= Math.exp(d * Math.log1p(-1 / (n - d + 1)));
    saved += (d - 1) * chance;
    if (d >= 2 && (d - 1) * chance < TINY * all) break;
  }
  return all - saved;
}

function mean(method: Method, n: number): number {
  checkMethod(method);
  checkMany(n);
  if (method === "bubble") return bubbleMean(n);
  if (method === "insertion") return (n * (n - 1)) / 4 + n - harmonic(n);
  if (method === "merge") return mergeMeans(n);
  return 2 * (n + 1) * harmonic(n) - 4 * n;
}

/** `log₂ n!` over the mean questions: the share of a bit each of the method's questions tells. */
export function bitsPerQuestion(method: Method, n: number): number {
  const asked = mean(method, n);
  return asked === 0 ? 1 : log2Factorial(n) / asked;
}

function seconds(questions: number, speed: number): number {
  if (!(Number.isFinite(questions) && questions >= 0)) throw new Error("questions are naught or more");
  if (!(Number.isFinite(speed) && speed >= SLOWEST && speed <= FASTEST)) {
    throw new Error(`a speed is ${SLOWEST} to ${FASTEST} comparisons a second`);
  }
  return questions / speed;
}

/** The page's numbers for `deck`. */
export function figures(deck: Deck): SortingFigures {
  const cards = deal(deck);
  const n = deck.cards;
  return {
    cards: n,
    orders_log10: log2Factorial(n) * Math.log10(2),
    bits: log2Factorial(n),
    bound: bound(n),
    inversions: inversions(cards),
    counts: METHODS.map((m) => questions(events(m, cards))),
    means: METHODS.map((m) => mean(m, n)),
    worst: METHODS.map((m) => worst(m, n)),
  };
}

/** The page's "many cards": the means for `n` cards and their time at `speed`. */
export function many(n: number, speed: number): ManyFigures {
  const means = METHODS.map((m) => mean(m, n));
  const bits = log2Factorial(n);
  return {
    cards: n,
    speed,
    bits,
    bound: bound(n),
    bound_s: seconds(bits, speed),
    means,
    times_s: means.map((q) => seconds(q, speed)),
    bits_per_question: METHODS.map((m) => bitsPerQuestion(m, n)),
  };
}
