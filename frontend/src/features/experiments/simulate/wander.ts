/**
 * The random walk, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/random_walk.py` — the seeded generator
 * (Mulberry32), a walker's way on a line, a grid or in space, a crowd of
 * walkers with their first returns and distances, and the exact chances to be
 * home, to come home for the first time, to have come home by a step, the
 * expected visits home and the chance ever to return — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page walks three walkers at every move of the slider, sends a
 * thousand walkers out at a press and draws the exact chances for four
 * thousand steps. The generator works on 32-bit integers (`Math.imul`, `>>>`)
 * and the exact chances use only `+`, `−`, `×`, `÷` and square roots, in the
 * engine's order, so both give the same numbers bit for bit. There is no
 * route; a change is made in Python first. Not ported: the exhibit's walk and
 * crowd, which come with the defaults the page fetches, and the most walkers of
 * a crowd, which only the engine's refusals need.
 */

/** The three walkers: on a line, on a street grid, in a lattice in space. */
export const DIMENSIONS = [1, 2, 3] as const;
/** The longest walk. */
export const MOST_STEPS = 4000;
/** The space walk's chance to return: the even steps summed exactly before the
 *  rest is taken by its leading term. */
export const LIMIT_HALF_STEPS = 50000;

/** One walker's way, step by step. */
export interface Walk {
  dimension: number;
  steps: number;
  seed: number;
  /** Where the walker stands after each step, the start first. */
  path: number[][];
  /** The step of the first return home; −1 if none within the steps. */
  first_return: number;
  /** How often the walker stood at home after the start. */
  returns: number;
  /** The straight distance from home after the last step, in blocks. */
  distance: number;
}

/** Many walkers from consecutive seeds, each followed for the same steps. */
export interface Crowd {
  dimension: number;
  steps: number;
  walkers: number;
  seed: number;
  first_returns: number[];
  squares: number[];
  /** The share home at least once within the steps. */
  home: number;
  /** The root of the mean squared distance after the last step, in blocks. */
  rms: number;
}

/** `count` draws in [0, 1) from Mulberry32 started at `seed`. */
export function uniforms(seed: number, count: number): number[] {
  let state = seed >>> 0;
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    out.push(((t ^ (t >>> 14)) >>> 0) / 4294967296);
  }
  return out;
}

/** Each step as [axis, ±1]: k = ⌊2d·u⌋, axis ⌊k/2⌋, forward for an even k. */
function moves(dimension: number, steps: number, seed: number): [number, number][] {
  return uniforms(seed, steps).map((u) => {
    const k = Math.floor(2 * dimension * u);
    return [Math.floor(k / 2), k % 2 === 0 ? 1 : -1];
  });
}

/** The walker from `seed`: a longer walk from the same seed keeps the shorter
 *  one's steps and adds others. */
export function walk(dimension: number, steps: number, seed: number): Walk {
  const here = new Array<number>(dimension).fill(0);
  const path = [[...here]];
  let first = -1;
  let returns = 0;
  moves(dimension, steps, seed).forEach(([axis, sign], i) => {
    here[axis] += sign;
    path.push([...here]);
    if (here.every((x) => x === 0)) {
      returns += 1;
      if (first < 0) first = i + 1;
    }
  });
  return {
    dimension,
    steps,
    seed,
    path,
    first_return: first,
    returns,
    distance: Math.sqrt(here.reduce((s, x) => s + x * x, 0)),
  };
}

/** A crowd's walker without its path: its first return and its squared
 *  distance after the last step. The engine walks each walker whole; a press
 *  here sends out a thousand in each dimension, so only what the crowd keeps is
 *  kept, the same numbers. */
function track(dimension: number, steps: number, seed: number): [number, number] {
  const here = new Array<number>(dimension).fill(0);
  let first = -1;
  moves(dimension, steps, seed).forEach(([axis, sign], i) => {
    here[axis] += sign;
    if (first < 0 && here.every((x) => x === 0)) first = i + 1;
  });
  return [first, here.reduce((s, x) => s + x * x, 0)];
}

/** `walkers` walkers from the seeds `seed`, `seed + 1`, … (past 2³² − 1, from
 *  0 again), each followed for `steps` steps. */
export function crowd(dimension: number, steps: number, walkers: number, seed: number): Crowd {
  const firsts: number[] = [];
  const squares: number[] = [];
  for (let j = 0; j < walkers; j++) {
    const [first, square] = track(dimension, steps, (seed + j) >>> 0);
    firsts.push(first);
    squares.push(square);
  }
  return {
    dimension,
    steps,
    walkers,
    seed,
    first_returns: firsts,
    squares,
    home: firsts.filter((f) => f > 0).length / walkers,
    rms: Math.sqrt(squares.reduce((s, x) => s + x, 0) / walkers),
  };
}

/** The share of a crowd home at least once by `step`. */
export function homeBy(firstReturns: readonly number[], step: number): number {
  return firstReturns.filter((f) => f > 0 && f <= step).length / firstReturns.length;
}

/** b(n) = a(n)/9ⁿ, a(n) = Σ_j C(n, j)²·C(2j, j), by its recursion. */
function spaceFactor(half: number): number[] {
  const b = [1.0, 3 / 9];
  for (let n = 2; n <= half; n++) {
    b.push((((10 * n * n - 10 * n + 3) / 9) * b[n - 1] - (((n - 1) * (n - 1)) / 9) * b[n - 2]) / (n * n));
  }
  return b.slice(0, half + 1);
}

/** The chance to be home after 2n steps, n from 0 to `half`. */
function evenChances(dimension: number, half: number): number[] {
  const line = [1.0];
  for (let n = 1; n <= half; n++) line.push((line[n - 1] * (2 * n - 1)) / (2 * n));
  if (dimension === 1) return line;
  if (dimension === 2) return line.map((q) => q * q);
  const b = spaceFactor(half);
  return line.map((q, n) => q * b[n]);
}

/** The first returns from the chances to be home, both at the even steps:
 *  q(n) = Σ f(k)·q(n − k), solved step by step in the engine's order. */
function renewal(q: readonly number[]): number[] {
  const f = new Array<number>(q.length).fill(0);
  for (let m = 1; m < q.length; m++) {
    let s = q[m];
    for (let k = 1; k < m; k++) s -= f[k] * q[m - k];
    f[m] = s;
  }
  return f;
}

/** Values at the even steps laid out over every step, naught at the odd. */
const spread = (even: readonly number[], steps: number) =>
  Array.from({ length: steps + 1 }, (_, n) => (n % 2 === 0 ? even[n / 2] : 0));

/** Running sums, in order. */
function running(values: readonly number[]): number[] {
  let total = 0;
  return values.map((v) => (total += v));
}

const exact = new Map<number, { home: number[]; first: number[] }>();

/** The chances to be home and to be home for the first time, every step to
 *  `MOST_STEPS`, worked once per dimension. */
function exactOf(dimension: number) {
  const known = exact.get(dimension);
  if (known) return known;
  const q = evenChances(dimension, MOST_STEPS / 2);
  const found = { home: spread(q, MOST_STEPS), first: spread(renewal(q), MOST_STEPS) };
  exact.set(dimension, found);
  return found;
}

/** The chance to stand at home after each step, from the start to `steps`. */
export const homeChances = (dimension: number, steps: number) => exactOf(dimension).home.slice(0, steps + 1);

/** The chance to come home for the first time at each step. */
export const firstReturns = (dimension: number, steps: number) => exactOf(dimension).first.slice(0, steps + 1);

/** The chance to have come home at least once by each step. */
export const returnedBy = (dimension: number, steps: number) => running(firstReturns(dimension, steps));

/** The expected number of times at home by each step, the start counted. */
export const expectedVisits = (dimension: number, steps: number) => running(homeChances(dimension, steps));

/** The expected visits home of the walk in space, the start counted: the even
 *  steps summed exactly to 2·LIMIT_HALF_STEPS, the rest by its leading term. */
let visits: number | null = null;

export function spaceVisits(): number {
  if (visits !== null) return visits;
  let total = 0;
  for (const v of evenChances(3, LIMIT_HALF_STEPS)) total += v;
  const c = 3 / (4 * Math.PI);
  visits = total + (2 * c * Math.sqrt(c) * 2) / Math.sqrt(LIMIT_HALF_STEPS + 0.5);
  return visits;
}

/** The chance ever to come home: one on a line and on a grid (Pólya), 1 − 1/U in space. */
export const returnLimit = (dimension: number) => (dimension < 3 ? 1.0 : 1 - 1 / spaceVisits());
