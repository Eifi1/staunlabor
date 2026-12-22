/**
 * Chance in heredity, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/genetic_drift.py` — Buri's bottles by
 * generation, the draw of each copy from the generation before, one bottle's
 * flies, a generation counted, and without a throw what the model expects and
 * the mean times until a bottle is decided — held to it by `simulate.test.ts`.
 *
 * Why here: the reader sets the flies and the share and throws again while the
 * generations run. The generator is 32-bit integer steps, so the port lands on
 * the engine's copies bottle for bottle. A change to the model is made in Python
 * first.
 */

export const BOTTLES = 107;
export const BURI_ANIMALS = 16;
/** Buri's series I by generation from 0: lost, taken over, the mean share, the mean of `2x(1 − x)`. */
export const BURI_LOST: readonly number[] = [0, 0, 0, 0, 0, 0, 1, 3, 5, 5, 7, 11, 12, 12, 15, 18, 23, 26, 27, 30];
export const BURI_TAKEN: readonly number[] = [0, 0, 0, 0, 1, 2, 3, 3, 5, 6, 8, 10, 17, 18, 21, 23, 25, 26, 28, 28];
export const BURI_SHARE: readonly number[] = [
  0.5, 0.506, 0.494, 0.495, 0.49, 0.494, 0.469, 0.482, 0.48, 0.476, 0.484, 0.492, 0.499, 0.495, 0.493, 0.5, 0.505, 0.49,
  0.481, 0.472,
];
export const BURI_MIXED: readonly number[] = [
  0.5, 0.487, 0.455, 0.438, 0.418, 0.401, 0.389, 0.377, 0.356, 0.334, 0.321, 0.292, 0.279, 0.257, 0.23, 0.204, 0.192,
  0.183, 0.173, 0.162,
];
export const MOST_ANIMALS = 100;
export const MOST_GENERATIONS = 2_000;

const STEP = 0x6d2b79f5;

/** The engine's `Population`: the flies of a bottle and the variant's share at the start. */
export interface Population {
  animals: number;
  share: number;
}

/** The engine's `Run`: the variant's copies in each bottle, generation by generation. */
export interface Run {
  seed: number;
  history: readonly (readonly number[])[];
}

/** The engine's `Tally`: a generation's bottles counted. */
export interface Tally {
  lost: number;
  taken: number;
  both: number;
  share: number;
  mixed: number;
}

/** The engine's `Outlook`: the share of bottles that still hold both and the mean of `2x(1 − x)`, by generation. */
export interface Outlook {
  both: number[];
  mixed: number[];
}

/** The engine's `DriftFigures`. */
export interface DriftFigures {
  takes_over: number;
  decided: number;
  decided_taken: number;
  decided_lost: number;
  kept: number;
}

/** The engine's `Population.__post_init__`: the same bounds, the same refusals. */
function check(p: Population): void {
  if (!Number.isInteger(p.animals) || p.animals < 2 || p.animals > MOST_ANIMALS)
    throw new Error(`a bottle holds 2 to ${MOST_ANIMALS} animals`);
  if (!(p.share > 0 && p.share < 1)) throw new Error("the variant's share lies between 0 and 1");
}

/** `2N`, the copies of the gene in a bottle. */
export const copiesOf = (p: Population): number => 2 * p.animals;

/** The variant's copies in every bottle at the start: at least one, at most all but one. */
export function startOf(p: Population): number {
  const m = copiesOf(p);
  return Math.min(m - 1, Math.max(1, Math.floor(p.share * m + 0.5)));
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Whether a copy of generation `g` was drawn from the `parents` variant copies of the one before: 1, or 0. */
function isVariant(m: number, seed: number, g: number, bottle: number, copy: number, parents: number): number {
  return draw(seed, ((g - 1) * BOTTLES + bottle) * m + copy) * m < parents ? 1 : 0;
}

/** Generation 0: every bottle alike. */
export function begin(p: Population, seed: number): Run {
  check(p);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  return { seed, history: [new Array<number>(BOTTLES).fill(startOf(p))] };
}

/** Whether nothing more can happen: every bottle decided, or the last generation reached. */
export function isOver(p: Population, run: Run): boolean {
  const m = copiesOf(p);
  return run.history.length > MOST_GENERATIONS || run.history[run.history.length - 1].every((k) => k === 0 || k === m);
}

/** The run gone on by `generations`, up to where it is over. */
export function breed(p: Population, run: Run, generations: number): Run {
  if (!(generations >= 0)) throw new Error("generations go forward");
  const m = copiesOf(p);
  const history = [...run.history];
  for (let step = 0; step < generations && !isOver(p, { seed: run.seed, history }); step++) {
    const g = history.length;
    history.push(
      history[g - 1].map((k, bottle) => {
        if (k === 0 || k === m) return k;
        let drawn = 0;
        for (let copy = 0; copy < m; copy++) drawn += isVariant(m, run.seed, g, bottle, copy, k);
        return drawn;
      }),
    );
  }
  return { seed: run.seed, history };
}

/** One bottle's flies in the run's last generation, by the variant's copies each carries: 0, 1 or 2. */
export function flies(p: Population, run: Run, bottle: number): number[] {
  if (!Number.isInteger(bottle) || bottle < 0 || bottle >= BOTTLES) throw new Error(`one of the ${BOTTLES} bottles`);
  const m = copiesOf(p);
  const g = run.history.length - 1;
  const every = Array.from({ length: p.animals }, (_, i) => i);
  if (g === 0) {
    const k = run.history[0][bottle];
    return every.map((i) => (i < k ? 1 : 0) + (i < k - p.animals ? 1 : 0));
  }
  const parents = run.history[g - 1][bottle];
  return every.map(
    (i) => isVariant(m, run.seed, g, bottle, 2 * i, parents) + isVariant(m, run.seed, g, bottle, 2 * i + 1, parents),
  );
}

/** The bottles of one generation counted. */
export function tally(p: Population, counts: readonly number[]): Tally {
  const m = copiesOf(p);
  const lost = counts.filter((k) => k === 0).length;
  const taken = counts.filter((k) => k === m).length;
  return {
    lost,
    taken,
    both: counts.length - lost - taken,
    share: counts.reduce((sum, k) => sum + k, 0) / (m * counts.length),
    mixed: counts.reduce((sum, k) => sum + 2 * k * (m - k), 0) / (m * m * counts.length),
  };
}

/** Row `k`: the chances of 0, 1, … `m` variant copies after `k` of `m`. */
function handedOn(m: number): number[][] {
  const ways = [1];
  for (let j = 0; j < m; j++) ways.push((ways[j] * (m - j)) / (j + 1));
  return ways.map((_, k) => {
    const x = k / m;
    return ways.map((w, j) => w * x ** j * (1 - x) ** (m - j));
  });
}

/** The distribution over the copies handed on `generations` times. */
export function outlook(p: Population, generations: number): Outlook {
  check(p);
  if (!(generations >= 0 && generations <= MOST_GENERATIONS)) throw new Error(`0 to ${MOST_GENERATIONS} generations`);
  const m = copiesOf(p);
  const rows = handedOn(m);
  let held = new Array<number>(m + 1).fill(0);
  held[startOf(p)] = 1;
  const both: number[] = [];
  const mixed: number[] = [];
  for (let g = 0; g <= generations; g++) {
    if (g > 0) {
      const after = new Array<number>(m + 1).fill(0);
      for (let k = 0; k <= m; k++) for (let j = 0; j <= m; j++) after[j] += held[k] * rows[k][j];
      held = after;
    }
    let between = 0;
    let differ = 0;
    for (let k = 1; k < m; k++) {
      between += held[k];
      differ += held[k] * 2 * k * (m - k);
    }
    both.push(between);
    mixed.push(differ / (m * m));
  }
  return { both, mixed };
}

/** The chance to take over and the mean times until a bottle is decided, by elimination. */
export function figures(p: Population): DriftFigures {
  check(p);
  const m = copiesOf(p);
  const chances = handedOn(m);
  const n = m - 1;
  const rows = Array.from({ length: n }, (_, i) => [
    ...Array.from({ length: n }, (__, j) => (i === j ? 1 : 0) - chances[i + 1][j + 1]),
    1,
    chances[i + 1][m],
    (i + 1) / m,
  ]);
  for (let k = 0; k < n; k++)
    for (let i = k + 1; i < n; i++) {
      const factor = rows[i][k] / rows[k][k];
      for (let j = k; j < n + 3; j++) rows[i][j] -= factor * rows[k][j];
    }
  const [time, taken, weighted] = [n, n + 1, n + 2].map((column) => {
    const x = new Array<number>(n).fill(0);
    for (let k = n - 1; k >= 0; k--) {
      let rest = rows[k][column];
      for (let j = k + 1; j < n; j++) rest -= rows[k][j] * x[j];
      x[k] = rest / rows[k][k];
    }
    return x[startOf(p) - 1];
  });
  return {
    takes_over: taken,
    decided: time,
    decided_taken: weighted / taken,
    decided_lost: (time - weighted) / (1 - taken),
    kept: 1 - 1 / m,
  };
}
