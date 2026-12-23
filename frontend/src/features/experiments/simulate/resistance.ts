/**
 * The one that is left, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/drug_resistance.py` — the mutations of
 * every culture from the dice, a mutation's family at any moment of the growth,
 * who is left when the drug has come by either story, a tray counted, and
 * without a throw the distribution of the survivors and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader sets the rate and the size and throws again while the
 * cultures grow. The generator is 32-bit integer steps, so the port lands on the
 * engine's survivors culture for culture. A change to the model is made in Python
 * first.
 */

/** Luria and Delbrück's experiment 23: its cultures, and how many had 0, 1, 2, 3–5, 6–20 … survivors. */
export const CULTURES = 87;
export const LD_CELLS = 2.4e8;
export const START_CELLS = 135;
export const BINS: readonly number[] = [0, 1, 2, 3, 6, 21, 101, 501];
export const LD_BINS: readonly number[] = [29, 17, 4, 8, 11, 12, 6, 0];
export const DOUBLING_MIN = 20;
export const MOST_COUNTED = 1_000;
export const LEAST_RATE = 1e-11;
export const MOST_RATE = 1e-6;
export const LEAST_CELLS = 1e5;
export const MOST_CELLS = 1e10;
export const MOST_MEAN = 100;
export const MOST_MUTATIONS = 300;

const STEP = 0x6d2b79f5;
const STRIDE = 2 * MOST_MUTATIONS + 1;

/** The engine's `Culture`: the chance that a new cell is resistant, and the cells when the drug comes. */
export interface Culture {
  rate: number;
  cells: number;
}

/** The engine's `Mutation`: the doubling it fell in, and the throw its family is read from. */
export interface Mutation {
  born: number;
  luck: number;
}

export type Tray = readonly (readonly Mutation[])[];

/** The engine's `Tally`. */
export interface Tally {
  bins: number[];
  empty: number;
  most: number;
  mean: number;
  spread: number | null;
  rate: number | null;
}

/** The engine's `ResistanceFigures`. */
export interface ResistanceFigures {
  mutations: number;
  doublings: number;
  empty: number;
  mean: number;
  variance: number;
  median: number | null;
  both: number;
  refill: number;
  refill_h: number;
}

export const mutationsOf = (c: Culture): number => c.rate * (c.cells - START_CELLS);
export const doublingsOf = (c: Culture): number => Math.log2(c.cells / START_CELLS);

/** The engine's `Culture.__post_init__`: the same bounds, the same refusals. */
function check(c: Culture): void {
  if (!(c.rate >= LEAST_RATE && c.rate <= MOST_RATE))
    throw new Error("one cell in a million to one in a hundred thousand million turns resistant");
  if (!(c.cells >= LEAST_CELLS && c.cells <= MOST_CELLS))
    throw new Error("a culture grows to between a hundred thousand and ten thousand million cells");
  if (mutationsOf(c) > MOST_MEAN) throw new Error("a culture has a hundred mutations at most in the mean");
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The Poisson number of a culture's mutations for one throw in [0, 1). */
function mutations(c: Culture, thrown: number): number {
  const m = mutationsOf(c);
  let term = Math.exp(-m);
  let total = term;
  let k = 0;
  while (thrown >= total && k < MOST_MUTATIONS) {
    k += 1;
    term *= m / k;
    total += term;
  }
  return k;
}

/** Every culture's mutations: how many, when each fell and its family's throw. */
export function grow(c: Culture, seed: number): Tray {
  check(c);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  const least = START_CELLS / c.cells;
  const doublings = doublingsOf(c);
  return Array.from({ length: CULTURES }, (_, i) => {
    const at = i * STRIDE;
    return Array.from({ length: mutations(c, draw(seed, at)) }, (_, j) => ({
      born: doublings + Math.log2(least + (1 - least) * draw(seed, at + 1 + 2 * j)),
      luck: draw(seed, at + 2 + 2 * j),
    }));
  });
}

/** How many a mutation's family counts at `doubling`: none before it fell. */
export function family(m: Mutation, doubling: number): number {
  if (doubling < m.born) return 0;
  const share = 2 ** (m.born - doubling);
  if (share >= 1) return 1;
  return 1 + Math.floor(Math.log1p(-m.luck) / Math.log1p(-share));
}

/** The resistant cells in each culture at `doubling` of its growth. */
export function present(tray: Tray, doubling: number): number[] {
  return tray.map((culture) => culture.reduce((sum, m) => sum + family(m, doubling), 0));
}

/** Who is left in each culture: the families that grew before the drug came, or one for each mutation it made. */
export function survivors(c: Culture, tray: Tray, before: boolean): number[] {
  return before ? present(tray, doublingsOf(c)) : tray.map((culture) => culture.length);
}

/** The rate worked out from the cultures without a survivor, `−ln(empty/cultures)/N`. */
export function rateFromEmpty(empty: number, cultures: number, cells: number): number | null {
  if (!(empty >= 0 && empty <= cultures && cultures >= 1)) throw new Error("no more cultures are empty than there are");
  return empty === 0 || empty === cultures ? null : -Math.log(empty / cultures) / cells;
}

/** A tray's survivors counted. */
export function tally(c: Culture, counts: readonly number[]): Tally {
  const n = counts.length;
  const bins = BINS.map((least, i) => counts.filter((k) => k >= least && !(k >= BINS[i + 1])).length);
  const mean = counts.reduce((a, b) => a + b, 0) / n;
  const variance = counts.reduce((sum, k) => sum + (k - mean) ** 2, 0) / (n - 1);
  return {
    bins,
    empty: bins[0],
    most: Math.max(...counts),
    mean,
    spread: mean > 0 ? variance / mean : null,
    rate: rateFromEmpty(bins[0], n, c.cells),
  };
}

/** The chance of 0, 1, … `most` survivors in a culture. */
export function distribution(c: Culture, before: boolean, most = MOST_COUNTED): number[] {
  check(c);
  if (!(most >= 1 && most <= MOST_COUNTED)) throw new Error(`the distribution is worked out up to ${MOST_COUNTED}`);
  const m = mutationsOf(c);
  const p = [Math.exp(-m)];
  if (!before) {
    for (let n = 1; n <= most; n++) p.push((p[n - 1] * m) / n);
    return p;
  }
  const a = 1 - START_CELLS / c.cells;
  const jq = [0];
  let power = 1;
  for (let j = 1; j <= most; j++) {
    jq.push(power * (1 - (a * j) / (j + 1)));
    power *= a;
  }
  for (let n = 1; n <= most; n++) {
    let total = 0;
    for (let j = 1; j <= n; j++) total += jq[j] * p[n - j];
    p.push((m * total) / n);
  }
  return p;
}

/** The share of cultures the model has in each of `BINS`. */
export function expectedBins(p: readonly number[]): number[] {
  if (p.length <= BINS[BINS.length - 1]) throw new Error("the distribution must reach the last bin");
  const inner = BINS.slice(1).map((end, i) => p.slice(BINS[i], end).reduce((a, b) => a + b, 0));
  return [...inner, Math.max(0, 1 - inner.reduce((a, b) => a + b, 0))];
}

/** What the page states of the cultures, without a throw; `p` is their `distribution`. */
export function figures(c: Culture, before: boolean, p: readonly number[]): ResistanceFigures {
  check(c);
  const m = mutationsOf(c);
  const log = Math.log(c.cells / START_CELLS);
  let total = 0;
  const median = p.findIndex((share) => (total += share) >= 0.5);
  const mean = before ? c.rate * c.cells * log : m;
  const refill = Math.log2(c.cells);
  return {
    mutations: m,
    doublings: doublingsOf(c),
    empty: Math.exp(-m),
    mean,
    variance: before ? 2 * c.rate * c.cells * (c.cells / START_CELLS - 1) - mean : m,
    median: median < 0 ? null : median,
    both: c.cells * (before ? c.rate * log : c.rate) ** 2,
    refill,
    refill_h: (refill * DOUBLING_MIN) / 60,
  };
}
