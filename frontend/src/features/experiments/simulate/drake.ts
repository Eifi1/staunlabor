/**
 * How many are calling out there, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/drake_equation.py` — Drake's product, what the ranges of
 * Sandberg, Drexler and Ord say of it, the seeded draws (Mulberry32, Box and Muller) and the
 * columns they fall into — held to it by `simulate.test.ts`.
 *
 * Why here: seven sliders move the product at once, and a press draws a thousand times. The
 * generator works on 32-bit integers, so a seed gives the same draws here as in the engine. The
 * page's start comes with the defaults. A change to the model is made in Python first.
 */

export const RANGES: readonly (readonly [number, number])[] = [
  [0, 2],
  [-1, 0],
  [-1, 0],
  [-3, 0],
  [-2, 0],
  [2, 10],
];
const LIFE = 3;
export const SPREADS: readonly [number, number] = [0, 50];
export const UNIVERSE_POWER = -10;
export const COLUMNS = 32;
export const TOP_POWER = 16;
const WIDTHS: readonly (readonly [number, number])[] = [
  [4, 1],
  [15, 2],
  [50, 4],
];
export const MOST_DRAWS = 10_000;
const REACH = 8;
const STEPS = 2000;
const FINE = 1e-7;
const SMALL_POWER = -17;

/** The engine's `Guess`: one number for each factor, in the product's order. */
export interface Guess {
  rate: number;
  planets: number;
  habitable: number;
  life: number;
  mind: number;
  signal: number;
  years: number;
}

export const BOUNDS: Readonly<Record<keyof Guess, readonly [number, number]>> = {
  rate: [1, 100],
  planets: [0.1, 1],
  habitable: [0.1, 10],
  life: [1e-8, 1],
  mind: [0.001, 1],
  signal: [0.01, 1],
  years: [100, 1e10],
};
export const FACTORS = Object.keys(BOUNDS) as (keyof Guess)[];

/** The engine's `Odds`. */
export interface Odds {
  below_one: number;
  below_universe: number;
  median: number;
  mean: number;
  low_power: number;
  high_power: number;
}

/** A node of Simpson's rule over the normal curve: its weight, and life's power of ten there. */
type Life = readonly [weight: number, power: number];

/** N, one guess each; the same refusals as the engine's `Guess`. */
export function civilizations(guess: Guess): number {
  let n = 1;
  for (const name of FACTORS) {
    const [low, high] = BOUNDS[name];
    const value = guess[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
    n *= value;
  }
  return n;
}

function check(spread: number): void {
  const [low, high] = SPREADS;
  if (!(spread >= low && spread <= high)) throw new Error(`the spread is ${low} to ${high} powers of ten`);
}

/** Every sum some of the six widths make, with how often, odd counts of widths negative. */
function knots(): [at: number, n: number][] {
  const counts = new Map<number, number>();
  for (let taken = 0; taken < 1 << RANGES.length; taken++) {
    let at = 0;
    let sign = 1;
    RANGES.forEach(([low, high], i) => {
      if ((taken >> i) & 1) {
        at += high - low;
        sign = -sign;
      }
    });
    counts.set(at, (counts.get(at) ?? 0) + sign);
  }
  return [...counts].filter(([, n]) => n !== 0).sort((a, b) => a[0] - b[0]);
}

const KNOTS = knots();
const FLOOR = RANGES.reduce((sum, [low]) => sum + low, 0);
const CEILING = RANGES.reduce((sum, [, high]) => sum + high, 0);
/** 6!·∏ widths. */
const VOLUME = RANGES.reduce((product, [low, high], i) => product * (i + 1) * (high - low), 1);

/** The chance that the six log-uniform factors' powers of ten add up to less than `power`. */
function sixBelow(power: number): number {
  if (power <= FLOOR) return 0;
  if (power >= CEILING) return 1;
  const above = power - FLOOR;
  let total = 0;
  for (const [at, n] of KNOTS) {
    if (above <= at) break;
    const cube = (above - at) * (above - at) * (above - at);
    total += n * cube * cube;
  }
  return total / VOLUME;
}

/** log₁₀ fl, fl = 1 − e^(−r), at `z` standard deviations: r = 10^(spread·z). */
function lifePower(z: number, spread: number): number {
  const power = spread * z;
  if (power < SMALL_POWER) return power;
  return Math.log10(-Math.expm1(-(10 ** Math.min(power, 6))));
}

function lives(spread: number): Life[] {
  const step = (2 * REACH) / STEPS;
  const nodes: Life[] = [];
  let whole = 0;
  for (let i = 0; i <= STEPS; i++) {
    const z = -REACH + i * step;
    const weight = (i === 0 || i === STEPS ? 1 : i % 2 ? 4 : 2) * Math.exp((-z * z) / 2);
    whole += weight;
    nodes.push([weight, lifePower(z, spread)]);
  }
  return nodes.map(([weight, power]) => [weight / whole, power]);
}

function below(power: number, nodes: readonly Life[]): number {
  let total = 0;
  for (const [weight, life] of nodes) total += weight * sixBelow(power - life);
  return total;
}

function quantile(share: number, nodes: readonly Life[], spread: number): number {
  let low = FLOOR - REACH * spread - 1;
  let high = CEILING;
  while (high - low > FINE) {
    const middle = (low + high) / 2;
    if (below(middle, nodes) < share) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** What the ranges say of N, life's rate uncertain by `spread` powers of ten. */
export function odds(spread: number): Odds {
  check(spread);
  const nodes = lives(spread);
  const others = RANGES.reduce(
    (product, [low, high]) => (product * (10 ** high - 10 ** low)) / ((high - low) * Math.LN10),
    1,
  );
  return {
    below_one: below(0, nodes),
    below_universe: below(UNIVERSE_POWER, nodes),
    median: 10 ** quantile(0.5, nodes, spread),
    mean: others * nodes.reduce((sum, [weight, life]) => sum + weight * 10 ** life, 0),
    low_power: quantile(0.1, nodes, spread),
    high_power: quantile(0.9, nodes, spread),
  };
}

/** How many powers of ten a column is wide at `spread`: N = 1 is always between two. */
export function columnWidth(spread: number): number {
  check(spread);
  return WIDTHS.find(([most]) => spread <= most)![1];
}

/** The share of all draws in each column; what is below the first one counts in it. */
export function expected(spread: number): number[] {
  const width = columnWidth(spread);
  const nodes = lives(spread);
  const out: number[] = [];
  let before = 0;
  for (let i = 1; i <= COLUMNS; i++) {
    const upto = i === COLUMNS ? 1 : below(TOP_POWER - (COLUMNS - i) * width, nodes);
    out.push(upto - before);
    before = upto;
  }
  return out;
}

/** Mulberry32 from `seed`: a draw in [0, 1) per call. */
function uniforms(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draw number `index` of `seed`: the seven factors as powers of ten, in the product's order. */
export function draw(seed: number, index: number, spread: number): number[] {
  if (Math.min(seed, index) < 0) throw new Error("seed and number of a draw are naught or more");
  const chance = uniforms(seed * MOST_DRAWS + index);
  const powers = RANGES.map(([low, high]) => low + (high - low) * chance());
  const radius = Math.sqrt(-2 * Math.log(1 - chance()));
  powers.splice(LIFE, 0, lifePower(radius * Math.cos(2 * Math.PI * chance()), spread));
  return powers;
}

/** How many of the first `count` draws fall into each column. */
export function tally(seed: number, count: number, spread: number): number[] {
  const width = columnWidth(spread);
  if (!(count >= 0 && count <= MOST_DRAWS)) throw new Error(`the page makes at most ${MOST_DRAWS} draws`);
  const columns = new Array<number>(COLUMNS).fill(0);
  for (let index = 0; index < count; index++) {
    const power = draw(seed, index, spread).reduce((sum, p) => sum + p, 0);
    const at = Math.floor((power - TOP_POWER) / width) + COLUMNS;
    columns[Math.min(COLUMNS - 1, Math.max(0, at))] += 1;
  }
  return columns;
}
