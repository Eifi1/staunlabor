/**
 * A thread out of a beaker, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/chain_growth.py` — Carothers' mean length, the
 * chains of each length, the net of Flory and Stockmayer, and the beaker of 1200
 * molecules that join hands by a seeded draw (Mulberry32) — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the slider moves the joining while a hand holds it, and the drawing needs who
 * holds whom. There is no route; a change is made in Python first. The engine's module
 * docstring says what is modelled, from which sources, and what is left out.
 */

/** The beaker's blue molecules, each with two arms; the red ones follow from the mix. */
export const BLUES = 600;
/** The sliders' ends: the share of the red arms joined, and the red arms for each blue one. */
export const MOST_PROGRESS = 0.999;
export const LEAST_BALANCE = 0.5;
/** Nylon 6,6: C12H22N2O2 for each pair of molecules, water gone (g/mol for one of the two). */
export const UNIT_MASS = (12 * 12.011 + 22 * 1.008 + 2 * 14.007 + 2 * 15.999) / 2;
/** Carothers' "not less than 10,000", as a mean length in nylon 6,6. */
export const THREAD_LENGTH = 10_000 / UNIT_MASS;

/** The engine's `Batch`. */
export interface Batch {
  progress: number;
  balance: number;
  branched: number;
  seed: number;
}

/** The engine's `Beaker`. */
export interface Beaker {
  arms: number[];
  joins: [number, number][];
  part_of: number[];
  sizes: number[];
}

export type PolymerState = "short" | "thread" | "net";

/** The engine's `PolymerFigures`. */
export interface PolymerFigures {
  start: number;
  joins: number;
  left: number;
  mean: number;
  at_most: number | null;
  largest: number;
  alone: number;
  gel_at: number | null;
  gel_share: number;
  mass: number;
  state: PolymerState;
}

function check({ progress, balance, branched, seed }: Batch): void {
  if (!(progress >= 0 && progress <= MOST_PROGRESS)) {
    throw new Error(`the progress lies between 0 and ${MOST_PROGRESS}`);
  }
  if (!(balance >= LEAST_BALANCE && balance <= 1)) throw new Error(`the balance lies between ${LEAST_BALANCE} and 1`);
  if (!(branched >= 0 && branched <= 1)) throw new Error("the share on three-armed molecules lies between 0 and 1");
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
}

/** Where the net appears, `1/√(r·(1 + ρ))`; null where even the last join brings none. */
function gelProgress(balance: number, branched: number): number | null {
  const reach = balance * (1 + branched);
  return branched > 0 && reach >= 1 ? 1 / Math.sqrt(reach) : null;
}

/** Molecules at the start over molecules left; null past the gel point. */
export function meanLength(progress: number, balance = 1, branched = 0): number | null {
  const gel = gelProgress(balance, branched);
  if (gel !== null && progress > gel) return null;
  const start = 1 + balance * (1 - branched / 3);
  const left = start - 2 * balance * progress;
  return left > 1e-12 ? start / left : null;
}

/** Two-armed molecules only: how many chains of `length` there are, for each small molecule at the start. */
export function chains(length: number, progress: number, balance = 1): number {
  const red = progress;
  const blue = balance * progress;
  const pairs = (red * blue) ** Math.floor((length - 1) / 2);
  const count =
    length % 2 === 1
      ? pairs * (balance * (1 - red) ** 2 + (1 - blue) ** 2)
      : pairs * 2 * balance * red * (1 - red) * (1 - blue);
  return count / (1 + balance);
}

/** The net's share of the small molecules: those from which some way out has no end. */
function gelShare(progress: number, balance: number, branched: number): number {
  const gel = gelProgress(balance, branched);
  if (gel === null || progress <= gel) return 0;
  const q = balance * progress ** 2;
  const a = (1 - q) / (q * branched);
  const behind = branched * a ** 2 + (1 - branched) * a;
  const b = 1 - balance * progress * (1 - behind);
  const three = (balance * branched * 2) / 3;
  const two = balance * (1 - branched);
  return 1 - (three * a ** 3 + two * a ** 2 + b ** 2) / (three + two + 1);
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher and Yates' shuffle, from the end. */
function shuffled(owners: readonly number[], draw: () => number): number[] {
  const out = [...owners];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(draw() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Every small molecule's arms: 600 blue ones, then as many red ones as the mix wants. */
function weighed({ balance, branched }: Batch): number[] {
  const wanted = 2 * BLUES * balance;
  const three = Math.floor((wanted * branched) / 3 + 0.5);
  const two = Math.floor((wanted - 3 * three) / 2 + 1e-9);
  const of = (n: number, arms: number) => Array.from({ length: n }, () => arms);
  return [...of(BLUES, 2), ...of(three, 3), ...of(two, 2)];
}

/** Who hangs together: union by size, and whether a three-armed molecule is among them. */
class Parts {
  readonly parent: number[];
  readonly size: number[];
  readonly branched: boolean[];

  constructor(arms: readonly number[]) {
    this.parent = arms.map((_, i) => i);
    this.size = arms.map(() => 1);
    this.branched = arms.map((a) => a > 2);
  }

  find(i: number): number {
    let at = i;
    while (this.parent[at] !== at) {
      this.parent[at] = this.parent[this.parent[at]];
      at = this.parent[at];
    }
    return at;
  }

  /** Whether joining the two would shut a chain of two-armed molecules into a ring. */
  rings(i: number, j: number): boolean {
    const root = this.find(i);
    return root === this.find(j) && !this.branched[root];
  }

  join(i: number, j: number): void {
    let a = this.find(i);
    let b = this.find(j);
    if (a === b) return;
    if (this.size[a] < this.size[b]) [a, b] = [b, a];
    this.parent[b] = a;
    this.size[a] += this.size[b];
    this.branched[a] = this.branched[a] || this.branched[b];
  }
}

/** The beaker after its share of joins, arm by arm; a further step only adds joins to those before. */
export function run(batch: Batch): Beaker {
  check(batch);
  const arms = weighed(batch);
  const draw = mulberry(batch.seed);
  const reds = shuffled(
    arms.flatMap((n, i) => (i < BLUES ? [] : Array.from({ length: n }, () => i))),
    draw,
  );
  const blues = shuffled(
    Array.from({ length: 2 * BLUES }, (_, k) => Math.floor(k / 2)),
    draw,
  );
  const parts = new Parts(arms);
  const joins: [number, number][] = [];
  const all = Math.floor(reds.length * batch.progress + 0.5);
  for (let k = 0; k < all; k += 1) {
    let other = k;
    while (other < blues.length && parts.rings(reds[k], blues[other])) other += 1;
    if (other < blues.length) [blues[k], blues[other]] = [blues[other], blues[k]];
    parts.join(reds[k], blues[k]);
    joins.push([reds[k], blues[k]]);
  }
  const number = new Map<number, number>();
  const partOf = arms.map((_, i) => {
    const root = parts.find(i);
    const known = number.get(root) ?? number.size;
    number.set(root, known);
    return known;
  });
  return { arms, joins, part_of: partOf, sizes: [...number.keys()].map((root) => parts.size[root]) };
}

/** The beaker's count and the formulas beside it. */
export function figures(batch: Batch, beaker: Beaker = run(batch)): PolymerFigures {
  const { progress, balance, branched } = batch;
  const start = beaker.arms.length;
  const left = beaker.sizes.length;
  const mean = start / left;
  const gelAt = gelProgress(balance, branched);
  const length = meanLength(progress, balance, branched);
  const long = length !== null && length >= THREAD_LENGTH;
  return {
    start,
    joins: beaker.joins.length,
    left,
    mean,
    at_most: meanLength(1, balance, branched),
    largest: Math.max(...beaker.sizes),
    alone: beaker.sizes.filter((size) => size === 1).length,
    gel_at: gelAt,
    gel_share: gelShare(progress, balance, branched),
    mass: mean * UNIT_MASS,
    state: gelAt !== null && progress > gelAt ? "net" : long ? "thread" : "short",
  };
}
