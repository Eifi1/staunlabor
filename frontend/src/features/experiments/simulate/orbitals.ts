/**
 * Where is the electron, in the browser: a port of
 * `backend/staunlabor/domain/experiments/hydrogen_orbitals.py` — hydrogen's states from
 * Laguerre's and Legendre's polynomials, the chance of a place and of a distance, the
 * figures, and where the electron is found look by look — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the cloud grows dot by dot at the screen's pace, and another state draws up
 * to ten thousand looks anew at once. The looks are one flat list, `x`, `y` and `z` in
 * turn, instead of the engine's triples. A change to the model is made in Python first.
 */

export const BOHR_PM = 52.9177210544;
export const RYDBERG_EV = 13.60569312299;
export const MOST_N = 4;
export const CELLS = 2000;
export const HALF_BOHR: readonly number[] = [5, 13, 26, 42];
export const MOST_LOOKS = 10_000;

const PIECES = 1000;
const BAR_PIECES = 8;
const STEP = 0x6d2b79f5;

/** The engine's `State`: the step `n`, the shape `l`, the turning `m`. */
export interface State {
  n: number;
  l: number;
  m: number;
}

/** The engine's `OrbitalFigures`. */
export interface OrbitalFigures {
  likeliest_pm: number;
  mean_pm: number;
  ninety_pm: number;
  bohr_pm: number;
  inside: number;
  energy_ev: number;
  empty_pm: number[];
}

function checkState({ n, l, m }: State): void {
  if (![n, l, m].every(Number.isInteger)) throw new Error("a state's three numbers are whole");
  if (!(n >= 1 && n <= MOST_N)) throw new Error(`the step n is 1 to ${MOST_N}`);
  if (!(l >= 0 && l < n)) throw new Error("the shape l is 0 to n - 1");
  if (!(m >= 0 && m <= l)) throw new Error("the turning m is 0 to l");
}

const factorial = (k: number): number => (k < 2 ? 1 : k * factorial(k - 1));

/** Laguerre's polynomial `L_k^(a)(x)`, by the recursion from its first two. */
function laguerre(k: number, a: number, x: number): number {
  let [before, now] = [0, 1];
  for (let i = 0; i < k; i++) [before, now] = [now, ((2 * i + 1 + a - x) * now - (i + a) * before) / (i + 1)];
  return now;
}

/** Legendre's function of `c = cos θ`, scaled so that its square adds up to 1 from −1 to 1. */
function theta(l: number, m: number, c: number): number {
  let now = Math.sqrt((((2 * l + 1) / 2) * factorial(l - m)) / factorial(l + m));
  for (let i = 0; i < m; i++) now *= (2 * i + 1) * Math.sqrt(1 - c * c);
  let before = 0;
  for (let i = m; i < l; i++) [before, now] = [now, ((2 * i + 1) * c * now - (i + m) * before) / (i + 1 - m)];
  return now;
}

/** `R(r)`, with `r` in Bohr radii, scaled so that `r²R²` adds up to 1. */
function radial({ n, l }: State, r: number): number {
  const rho = (2 * r) / n;
  const norm = Math.sqrt(((2 / n) ** 3 * factorial(n - l - 1)) / (2 * n * factorial(n + l)));
  return norm * Math.exp(-rho / 2) * rho ** l * laguerre(n - l - 1, 2 * l + 1, rho);
}

/** `|ψ|²` at `r` Bohr radii from the nucleus and `c = cos θ`: the chance for each cubic Bohr radius. */
export function density(state: State, r: number, c: number): number {
  return (radial(state, r) * theta(state.l, state.m, c)) ** 2 / (2 * Math.PI);
}

/** `P(r) = r²R²`: the chance of a distance, for each Bohr radius of it. */
export function distanceChance(state: State, r: number): number {
  return (r * radial(state, r)) ** 2;
}

/** The chance of a distance from `start` to `end` Bohr radii, by Simpson's rule. */
function simpson(state: State, start: number, end: number, pieces: number): number {
  const wide = (end - start) / pieces;
  let total = distanceChance(state, start) + distanceChance(state, end);
  for (let i = 1; i < pieces; i++) total += (i % 2 ? 4 : 2) * distanceChance(state, start + i * wide);
  return (total * wide) / 3;
}

const within = (state: State, r: number) => simpson(state, 0, r, PIECES);

/** The chance of each of `count` equal distances from the nucleus to the picture's edge. */
export function bars(state: State, count: number): number[] {
  checkState(state);
  const wide = HALF_BOHR[state.n - 1] / count;
  return Array.from({ length: count }, (_, i) => simpson(state, i * wide, (i + 1) * wide, BAR_PIECES));
}

/** So many Bohr radii out: beyond, less than one look in a million. */
const reach = (n: number) => 2 * n * (n + 6);

/** The highest place of `P(r)` in Bohr radii: the best cell, then where `r R` stops rising there. */
function likeliest(state: State): number {
  const { n, l } = state;
  const [k, a] = [n - l - 1, 2 * l + 1];
  const slope = (r: number) => {
    const x = (2 * r) / n;
    const falls = k ? (2 / n) * laguerre(k - 1, a + 1, x) : 0;
    return ((l + 1) / r - 1 / n) * laguerre(k, a, x) - falls;
  };
  const wide = reach(n) / CELLS;
  let best = 0;
  for (let j = 1; j < CELLS; j++)
    if (distanceChance(state, (j + 0.5) * wide) > distanceChance(state, (best + 0.5) * wide)) best = j;
  let [low, high] = [(best - 0.5) * wide, (best + 1.5) * wide];
  const sign = slope(low);
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2;
    if (sign * slope(middle) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The distances in Bohr radii at which `R` changes its sign, each found by halving. */
function empty({ n, l }: State): number[] {
  const value = (r: number) => laguerre(n - l - 1, 2 * l + 1, (2 * r) / n);
  const wide = reach(n) / CELLS;
  const found: number[] = [];
  for (let j = 0; j < CELLS; j++) {
    let [low, high] = [(j + 0.5) * wide, (j + 1.5) * wide];
    const sign = value(low);
    if (sign * value(high) >= 0) continue;
    for (let i = 0; i < 50; i++) {
      const middle = (low + high) / 2;
      if (sign * value(middle) > 0) low = middle;
      else high = middle;
    }
    found.push((low + high) / 2);
  }
  return found;
}

/** The distance in Bohr radii within which so great a share of the looks lies. */
function holding(state: State, share: number): number {
  let [low, high] = [0, reach(state.n)];
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (within(state, middle) < share) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** What the page shows for a state. */
export function figures(state: State): OrbitalFigures {
  checkState(state);
  const { n, l } = state;
  return {
    likeliest_pm: likeliest(state) * BOHR_PM,
    mean_pm: ((3 * n * n - l * (l + 1)) / 2) * BOHR_PM,
    ninety_pm: holding(state, 0.9) * BOHR_PM,
    bohr_pm: n * n * BOHR_PM,
    inside: within(state, n * n),
    energy_ev: -RYDBERG_EV / (n * n),
    empty_pm: empty(state).map((r) => r * BOHR_PM),
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const at = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(at ^ (at >>> 15), at | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The chances of `CELLS` cells, summed up from the first. */
function summed(chance: (cell: number) => number): Float64Array {
  let sum = 0;
  return Float64Array.from({ length: CELLS }, (_, j) => (sum += chance(j)));
}

/** Where the chance number `u` falls among the summed chances: the cell and the part of it, in cells. */
function picked(sums: Float64Array, u: number): number {
  const aim = u * sums[CELLS - 1];
  let [low, high] = [0, CELLS - 1];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sums[middle] > aim) high = middle;
    else low = middle + 1;
  }
  const before = low ? sums[low - 1] : 0;
  return low + (aim - before) / (sums[low] - before);
}

/**
 * Where the electron is found in `count` looks, from the `first`-th on: `x`, `y` and `z`
 * in pm from the nucleus in turn, `z` along the axis. Three chance numbers each.
 */
export function look(state: State, seed: number, first: number, count: number): Float64Array {
  checkState(state);
  if (!(seed >= 0 && seed <= 0xffffffff && first >= 0 && count >= 0 && count <= MOST_LOOKS))
    throw new Error(`a seed of 32 bits, and naught to ${MOST_LOOKS} looks at a time`);
  const wide = reach(state.n) / CELLS;
  const radii = summed((j) => distanceChance(state, (j + 0.5) * wide));
  const cosines = summed((j) => theta(state.l, state.m, (2 * j + 1) / CELLS - 1) ** 2);
  const found = new Float64Array(3 * count);
  for (let i = 0; i < 3 * count; i += 3) {
    const at = 3 * first + i;
    const r = picked(radii, draw(seed, at)) * wide * BOHR_PM;
    const c = (2 * picked(cosines, draw(seed, at + 1))) / CELLS - 1;
    const turn = 2 * Math.PI * draw(seed, at + 2);
    const off = r * Math.sqrt(Math.max(0, 1 - c * c));
    found[i] = off * Math.cos(turn);
    found[i + 1] = off * Math.sin(turn);
    found[i + 2] = r * c;
  }
  return found;
}
