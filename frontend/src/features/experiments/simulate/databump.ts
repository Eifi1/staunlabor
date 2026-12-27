/**
 * The bump in the data, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/particle_bump.py`, held to it by `simulate.test.ts`: the ground and the particle's
 * peak, the drawn collisions slice by slice, the search for the strongest bump, a thousand searches without a particle.
 *
 * Why here: the counts grow at every frame and answer the sliders at once. The draws are the engine's, so both count the same
 * pairs. Not ported: `tail`, whose figures stand in the texts. A change to the model is made in Python first.
 */

const PAIRS = 59_039;
const EXTRA = 190.1;
const SMEAR_GEV = 1.6;
export const RANGE_GEV = [100, 160] as const;
const FALL_GEV = 43;
const BIN_GEV = 0.5;
const BINS = 120;
const WINDOW = 8;
export const SLICES_PER_DATA = 10;
const SLICES = 100;
export const DATA = [0.1, 10] as const;
export const STRENGTH = [0, 2] as const;
export const MASS_GEV = [110, 150] as const;
export const MOST_SEED = 4_294_967_295;
export const HINT = 3;
export const DISCOVERY = 5;
export const SEARCHES = 1000;
const SEARCHES_SEED = 1964;
/** Mulberry32's step. */
const STEP = 0x6d2b79f5;
/** Beyond this `erf` is ±1 to sixteen digits. */
const ERF_REACH = 6;

/** Half the window's width, GeV: it reaches this far either way of its middle. */
export const HALF_WINDOW_GEV = (WINDOW * BIN_GEV) / 2;

/** The engine's `Setup`: the data against the summer of 2012, the particle's frequency, its mass, the draw. */
export interface Setup {
  data: number;
  strength: number;
  mass_gev: number;
  seed: number;
}

/** The engine's `Look`: the strongest bump's middle, the pairs in it, those of the ground, its significance. */
export interface Look {
  at_gev: number;
  seen: number;
  ground: number;
  sigma: number;
}

/** The engine's `BumpFigures`. */
export interface BumpFigures {
  pairs: number;
  extra: number;
  window_extra: number;
  window_ground: number;
  expected_sigma: number;
  needed_data: number | null;
  best: Look;
  there: boolean;
  alike: number;
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup(setup: Setup): void {
  const between = (value: number, [low, high]: readonly [number, number], says: string) => {
    if (!(value >= low && value <= high)) throw new Error(says);
  };
  between(setup.data, DATA, "the data are a tenth to ten times those of 2012");
  between(setup.strength, STRENGTH, "the particle is 0 to 2 times as frequent as expected");
  between(setup.mass_gev, MASS_GEV, "the particle's mass is 110 to 150 GeV");
  if (!Number.isInteger(setup.seed)) throw new Error("the seed is a whole number from 0 to 4294967295");
  between(setup.seed, [0, MOST_SEED], "the seed is a whole number from 0 to 4294967295");
}

/** Python's `math.erf`, by the series `(2/√π)·e^{−x²}·Σ 2ⁿx^{2n+1}/(1·3·…·(2n+1))`: the browser has none. */
function erf(x: number): number {
  if (Math.abs(x) >= ERF_REACH) return Math.sign(x);
  let term = x;
  let total = x;
  for (let n = 1; Math.abs(term) > 1e-17 * Math.abs(total); n += 1) {
    term *= (2 * x * x) / (2 * n + 1);
    total += term;
  }
  return (2 / Math.sqrt(Math.PI)) * Math.exp(-x * x) * total;
}

/** The pairs expected from the ground between two masses, for `data = 1`. */
export function background(low: number, high: number): number {
  const whole = 1 - Math.exp(-(RANGE_GEV[1] - RANGE_GEV[0]) / FALL_GEV);
  const left = (m: number) => Math.exp(-(m - RANGE_GEV[0]) / FALL_GEV);
  return ((PAIRS - EXTRA) * (left(low) - left(high))) / whole;
}

/** The pairs expected of the particle between two masses, for `data = 1` and `strength = 1`. */
function peak(low: number, high: number, mass: number): number {
  const at = (m: number) => erf((m - mass) / (SMEAR_GEV * Math.SQRT2));
  return (EXTRA * (at(high) - at(low))) / 2;
}

const edge = (k: number) => RANGE_GEV[0] + k * BIN_GEV;

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The least count, and the running sums of the Poisson chances from it on. */
interface Chances {
  least: number;
  sums: number[];
}

/** The Poisson chances of a mean, built outwards from the likeliest count, ten standard deviations either way. */
function chances(mean: number): Chances {
  const middle = Math.floor(mean);
  const reach = Math.ceil(10 * Math.sqrt(mean)) + 10;
  const least = Math.max(0, middle - reach);
  const all = new Array<number>(middle + reach - least + 1);
  all[middle - least] = 1;
  for (let n = middle; n > least; n -= 1) all[n - 1 - least] = (all[n - least] * n) / mean;
  for (let n = middle + 1; n <= middle + reach; n += 1) all[n - least] = (all[n - 1 - least] * mean) / n;
  let sum = 0;
  const sums = all.map((chance) => (sum += chance));
  return { least, sums: sums.map((s) => s / sum) };
}

/** The count a draw stands for: how many of the running sums are not above it (Python's `bisect_right`). */
function count({ least, sums }: Chances, at: number): number {
  let low = 0;
  let high = sums.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (at < sums[middle]) high = middle;
    else low = middle + 1;
  }
  return least + low;
}

const KS = Array.from({ length: BINS }, (_, k) => k);

/** The bins' counts after each of the hundred slices, whatever `setup.data` says. */
export function collect(setup: Setup): number[][] {
  checkSetup(setup);
  const tables = KS.map((k) => {
    const mean = background(edge(k), edge(k + 1)) + setup.strength * peak(edge(k), edge(k + 1), setup.mass_gev);
    return chances(mean / SLICES_PER_DATA);
  });
  let counts = KS.map(() => 0);
  return Array.from({ length: SLICES }, (_, i) => {
    counts = counts.map((n, k) => n + count(tables[k], draw(setup.seed, i * BINS + k)));
    return counts;
  });
}

/** `√(2·(n·ln(n/b) + b − n))`, naught without an excess. */
function significance(seen: number, ground: number): number {
  if (seen <= ground) return 0;
  return Math.sqrt(2 * (seen * Math.log(seen / ground) + ground - seen));
}

/** The ground in every window, for `data = 1`: worked out once, for the thousand searches look through all of them. */
const GROUNDS = KS.slice(0, BINS - WINDOW + 1).map((k) => background(edge(k), edge(k + WINDOW)));

/** The strongest bump: every window of the range, the first of equals. */
export function look(counts: readonly number[], data: number): Look {
  let best: Look = { at_gev: edge(WINDOW / 2), seen: 0, ground: 0, sigma: -1 };
  let seen = counts.slice(0, WINDOW).reduce((sum, n) => sum + n, 0);
  GROUNDS.forEach((one, k) => {
    if (k > 0) seen += counts[k + WINDOW - 1] - counts[k - 1];
    const ground = data * one;
    const sigma = significance(seen, ground);
    if (sigma > best.sigma) best = { at_gev: edge(k + WINDOW / 2), seen, ground, sigma };
  });
  return best;
}

/** The thousand searches, once drawn: they are always the same, and both the play and the trick ask for them. */
let searched: number[] | null = null;

/** The strongest bump, in sigma, of each of a thousand searches with `data = 1` and no particle. */
export function emptySearches(): readonly number[] {
  searched ??= search();
  return searched;
}

function search(): number[] {
  const tables = KS.map((k) => chances(background(edge(k), edge(k + 1))));
  return Array.from({ length: SEARCHES }, (_, j) => {
    const counts = tables.map((table, k) => count(table, draw(SEARCHES_SEED, j * BINS + k)));
    return look(counts, 1).sigma;
  });
}

/** The page's numbers for one amount of data, to a tenth: `runs` are `collect`'s, `empty` the empty searches'. */
export function figures(setup: Setup, runs: readonly number[][], empty: readonly number[]): BumpFigures {
  checkSetup(setup);
  const slices = Math.floor(setup.data * SLICES_PER_DATA + 0.5);
  const [counts, data] = [runs[slices - 1], slices / SLICES_PER_DATA];
  const [low, high] = [setup.mass_gev - HALF_WINDOW_GEV, setup.mass_gev + HALF_WINDOW_GEV];
  const extra = data * setup.strength * peak(low, high, setup.mass_gev);
  const ground = data * background(low, high);
  const expected = significance(ground + extra, ground);
  const best = look(counts, data);
  return {
    pairs: counts.reduce((sum, n) => sum + n, 0),
    extra: data * setup.strength * EXTRA,
    window_extra: extra,
    window_ground: ground,
    expected_sigma: expected,
    needed_data: expected > 0 ? data * (DISCOVERY / expected) ** 2 : null,
    best,
    there: setup.strength > 0 && Math.abs(best.at_gev - setup.mass_gev) <= HALF_WINDOW_GEV,
    alike: empty.filter((z) => z >= best.sigma).length,
  };
}
