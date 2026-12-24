/**
 * After the best comes the middling, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/regression_mean.py` — the crowd's two tests (Mulberry32 and
 * Marsaglia's polar method, drawn bit for bit as there), the best and the worst with and without a word,
 * what a large crowd would do, and Galton's table with its two slopes — held to it by `simulate.test.ts`.
 *
 * Why here: the skill's share and the words' effect are sliders, and every step tests a thousand people
 * again. There is no route; a change is made in Python first. Not ported: the exhibit's seed, which comes
 * with the defaults, and Galton's own three figures, which the page's words carry.
 */

import type { RegressionRequest } from "@/shared/types/experiments";
import { normalCdf } from "./guess";

/** The points' mean and spread, both tests. */
export const MEAN = 50;
export const SPREAD = 10;
/** The crowds and the shares picked at either end which the page offers. */
export const CROWDS = [100, 1000] as const;
export const SHARES = [0.05, 0.1, 0.25] as const;
/** The most a word may move a score, points. */
export const MOST_EFFECT = 5;

/** Galton's Table I: the headings in inches, the open ends one step beyond, and the children. */
export const CHILD_IN = [61.2, 62.2, 63.2, 64.2, 65.2, 66.2, 67.2, 68.2, 69.2, 70.2, 71.2, 72.2, 73.2, 74.2] as const;
export const PARENT_IN = [73.5, 72.5, 71.5, 70.5, 69.5, 68.5, 67.5, 66.5, 65.5, 64.5, 63.5] as const;
export const CHILDREN = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 3, 0],
  [0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 7, 2, 4],
  [0, 0, 0, 0, 1, 3, 4, 3, 5, 10, 4, 9, 2, 2],
  [1, 0, 1, 0, 1, 1, 3, 12, 18, 14, 7, 4, 3, 3],
  [0, 0, 1, 16, 4, 17, 27, 20, 33, 25, 20, 11, 4, 5],
  [1, 0, 7, 11, 16, 25, 31, 34, 48, 21, 18, 4, 3, 0],
  [0, 3, 5, 14, 15, 36, 38, 28, 38, 19, 11, 4, 0, 0],
  [0, 3, 3, 5, 2, 17, 17, 14, 13, 4, 0, 0, 0, 0],
  [1, 0, 9, 5, 7, 11, 11, 7, 7, 5, 2, 1, 0, 0],
  [1, 1, 4, 4, 1, 5, 5, 0, 2, 0, 0, 0, 0, 0],
  [1, 0, 2, 4, 1, 2, 2, 1, 1, 0, 0, 0, 0, 0],
] as const;

const LOT = 0x80000000;
const LN_ROOT_TWO_PI = 0.9189385332046728;
const REACH = 8;
const HALVINGS = 60;

/** The engine's `Crowd`: every setting of the page. */
export type Crowd = RegressionRequest;

/** The engine's `Tests`. */
export interface Tests {
  first: number[];
  second: number[];
  best: number[];
  worst: number[];
  praised: number[];
  scolded: number[];
}

/** The engine's `Group`. */
export interface Group {
  first: number;
  second: number;
  change: number;
  back: number;
  told: number | null;
  left: number | null;
  difference: number | null;
}

/** The engine's `Figures`. */
export interface RegressionFigures {
  best: Group;
  worst: Group;
  picked: number;
  spread_first: number;
  spread_second: number;
  ahead: number;
  falls: number;
  doubt: number | null;
}

/** The engine's `Slopes`. */
export interface Slopes {
  child: number;
  parent: number;
  children: number;
  mean_child_in: number;
  mean_parent_in: number;
}

function skilled(skill: number): void {
  if (!(skill >= 0 && skill <= 1)) throw new RangeError("the skill's share lies between 0 and 1");
}

function finite(score: number): void {
  if (!Number.isFinite(score)) throw new RangeError("a score is a finite number");
}

function check(c: Crowd): void {
  if (!(CROWDS as readonly number[]).includes(c.people)) throw new RangeError(`a crowd is one of ${CROWDS.join(", ")}`);
  if (!(SHARES as readonly number[]).includes(c.share)) {
    throw new RangeError(`the share picked is one of ${SHARES.join(", ")}`);
  }
  skilled(c.skill);
  if (!(Math.abs(c.praise) <= MOST_EFFECT && Math.abs(c.blame) <= MOST_EFFECT)) {
    throw new RangeError(`a word moves a score by at most ${MOST_EFFECT} points`);
  }
  if (!(Number.isInteger(c.seed) && c.seed >= 0 && c.seed < 2 ** 32)) {
    throw new RangeError("a seed is a whole number from 0 to 2³² − 1");
  }
}

/** Mulberry32 from `seed`: a draw in [0, 1) per call. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normals from `seed` by Marsaglia's polar method, both of a pair in turn. */
function normals(seed: number): () => number {
  const draw = draws(seed);
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const z = spare;
      spare = null;
      return z;
    }
    for (;;) {
      const u = 2 * draw() - 1;
      const v = 2 * draw() - 1;
      const s = u * u + v * v;
      if (s > 0 && s < 1) {
        const f = Math.sqrt((-2 * Math.log(s)) / s);
        spare = v * f;
        return u * f;
      }
    }
  };
}

/** Everybody's two scores without any words. */
function scores(c: Crowd): [number[], number[]] {
  const normal = normals(c.seed);
  const steady = Math.sqrt(c.skill);
  const chance = Math.sqrt(1 - c.skill);
  const first: number[] = [];
  const second: number[] = [];
  for (let k = 0; k < c.people; k++) {
    const s = normal();
    const one = normal();
    const two = normal();
    first.push(MEAN + SPREAD * (steady * s + chance * one));
    second.push(MEAN + SPREAD * (steady * s + chance * two));
  }
  return [first, second];
}

/** The best `share` from the top and the worst from the bottom; a tie to the one who came first. */
function ends(values: readonly number[], share: number): [number[], number[]] {
  const count = Math.round(values.length * share);
  const order = values.map((_, i) => i).sort((a, b) => values[b] - values[a] || a - b);
  return [order.slice(0, count), order.reverse().slice(0, count)];
}

/** The crowd's two tests, with the words the best and the worst hear between them. */
export function tests(c: Crowd): Tests {
  check(c);
  const [first, second] = scores(c);
  const [best, worst] = ends(first, c.share);
  let [praised, scolded] = [best, worst];
  if (c.lot) {
    const lot = draws((c.seed + LOT) >>> 0);
    const half = (group: number[]) =>
      group
        .map((i) => ({ drawn: lot(), i }))
        .sort((a, b) => a.drawn - b.drawn || a.i - b.i)
        .slice(0, Math.floor(group.length / 2))
        .map(({ i }) => i);
    praised = half(best);
    scolded = half(worst);
  }
  for (const i of praised) second[i] += c.praise;
  for (const i of scolded) second[i] += c.blame;
  return { first, second, best, worst, praised, scolded };
}

function mean(values: readonly number[]): number {
  let total = 0;
  for (const v of values) total += v;
  return total / values.length;
}

function spread(values: readonly number[]): number {
  const middle = mean(values);
  return Math.sqrt(mean(values.map((v) => (v - middle) * (v - middle))));
}

function group(run: Tests, members: number[], spoken: number[], down: boolean): Group {
  const first = mean(members.map((i) => run.first[i]));
  const second = mean(members.map((i) => run.second[i]));
  const back = members.filter((i) => (down ? run.second[i] < run.first[i] : run.second[i] > run.first[i])).length;
  if (spoken.length === members.length) {
    return { first, second, change: second - first, back, told: null, left: null, difference: null };
  }
  const told = mean(spoken.map((i) => run.second[i]));
  const left = mean(members.filter((i) => !spoken.includes(i)).map((i) => run.second[i]));
  return { first, second, change: second - first, back, told, left, difference: told - left };
}

/** α: how many spreads above the middle only `share` of a large crowd lies, by halving. */
function threshold(share: number): number {
  if (!(share > 0 && share < 1)) throw new RangeError("a share lies between 0 and 1");
  let low = -REACH;
  let high = REACH;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (normalCdf(middle) < 1 - share) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** i = φ(α)/p: how many spreads the best `share` lies above the middle in the mean. */
function ahead(share: number): number {
  const alpha = threshold(share);
  return Math.exp(-0.5 * alpha * alpha - LN_ROOT_TWO_PI) / share;
}

/** By how much the second scores of a group's two halves differ by chance alone (one spread), points. */
export function doubt(c: Crowd): number {
  check(c);
  const i = ahead(c.share);
  const picked = Math.round(c.people * c.share);
  const told = Math.floor(picked / 2);
  const within = 1 - c.skill * c.skill * i * (i - threshold(c.share));
  return SPREAD * Math.sqrt(within) * Math.sqrt(1 / told + 1 / (picked - told));
}

/** What the page's tiles and its line say; of a run already drawn, if there is one. */
export function figures(c: Crowd, run: Tests = tests(c)): RegressionFigures {
  const i = ahead(c.share);
  return {
    best: group(run, run.best, run.praised, true),
    worst: group(run, run.worst, run.scolded, false),
    picked: run.best.length,
    spread_first: spread(run.first),
    spread_second: spread(run.second),
    ahead: SPREAD * i,
    falls: SPREAD * (1 - c.skill) * i,
    doubt: c.lot ? doubt(c) : null,
  };
}

/** Without words, the best of the second test: their mean in the first and in the second. */
export function backwards(c: Crowd): [number, number] {
  check(c);
  const [first, second] = scores(c);
  const [best] = ends(second, c.share);
  return [mean(best.map((i) => first[i])), mean(best.map((i) => second[i]))];
}

/** The second score to expect after `score`, in the mean: mean + r·(score − mean). */
export function foreseen(score: number, skill: number, middle = MEAN): number {
  skilled(skill);
  finite(score);
  return middle + skill * (score - middle);
}

/** The chance to score less the next time after `score`: Φ(z·√((1 − r)/(1 + r))); none if all is skill. */
export function less(score: number, skill: number): number {
  skilled(skill);
  finite(score);
  if (skill === 1) return 0;
  return normalCdf(((score - MEAN) / SPREAD) * Math.sqrt((1 - skill) / (1 + skill)));
}

/** Both slopes of Galton's Table I, by least squares over its 928 children. */
export function galton(): Slopes {
  const cells = PARENT_IN.flatMap((p, row) => CHILD_IN.map((k, column) => ({ p, k, m: CHILDREN[row][column] })));
  const sum = (of: (cell: { p: number; k: number; m: number }) => number) =>
    cells.reduce((total, cell) => total + of(cell), 0);
  const n = sum(({ m }) => m);
  const parent = sum(({ p, m }) => p * m) / n;
  const child = sum(({ k, m }) => k * m) / n;
  const both = sum(({ p, k, m }) => (p - parent) * (k - child) * m);
  return {
    child: both / sum(({ p, m }) => (p - parent) ** 2 * m),
    parent: both / sum(({ k, m }) => (k - child) ** 2 * m),
    children: n,
    mean_child_in: child,
    mean_parent_in: parent,
  };
}

/** Every row of the table with both its ends closed: the parents, their children's mean, how many. */
export function galtonRows(): [number, number, number][] {
  return PARENT_IN.slice(1, -1).map((p, row) => {
    const counts: readonly number[] = CHILDREN[row + 1];
    const n = counts.reduce((total, m) => total + m, 0);
    return [p, counts.reduce((total, m, column) => total + CHILD_IN[column] * m, 0) / n, n];
  });
}
