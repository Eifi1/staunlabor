/**
 * The snowflake grown cell by cell, in the browser: a port of
 * `backend/staunlabor/domain/experiments/snow_crystal.py` — Reiter's rule on a grid of
 * hexagons, the look of a flake, and what a plate's side is given from corner to corner —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the flake takes a thousand steps and more while the visitor watches and changes
 * the weather. Water is counted in whole units of 2⁻⁴⁰ and every sum stays below 2⁵³, so the
 * same air grows the same flake here as in the engine, cell for cell. There is no route; a
 * change is made in Python first. The page's own draw comes with the defaults.
 */

import type { SnowflakeRequest } from "@/shared/types/experiments";

export const ONE = 2 ** 40;
export const RADIUS = 60;
export const REACH = 48;
export const MOST_VAPOUR = 0.8;
export const MOST_ADDED = 0.1;
export const MOST_UNEVEN_PCT = 50;
export const GIVEN = [0.0005, 0.01, 0.05];
export const PLATE = 8;
export const PLATE_AIR = 40;

const SWEEPS = 400;
const PULL = 1.9;
const STEP = 0x6d2b79f5;
const TWO_20 = 2 ** 20;

/** What a cell is. */
export const OUTSIDE = 0;
const AIR = 1;
export const RIM = 2;
export const ICE = 3;
/** The six neighbours, each 60° on from the one before, as steps along the grid's two axes. */
const SIX = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
] as const;

/** The engine's `Air`. */
export type Air = Pick<SnowflakeRequest, "vapour" | "added" | "uneven_pct">;

/** The engine's `Look`. */
export interface Look {
  steps: number;
  ice: number;
  arms: number[];
  hollows: number[];
  alike_pct: number;
}

const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;
const whole = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;

function checkAir(air: Air): void {
  if (!within(air.vapour, 0, MOST_VAPOUR)) throw new Error(`the air holds 0 to ${MOST_VAPOUR} of a cell of ice`);
  if (!whole(air.uneven_pct, 0, MOST_UNEVEN_PCT)) {
    throw new Error(`the air is uneven by 0 to ${MOST_UNEVEN_PCT} whole per cent`);
  }
}

function given(added: number): number {
  if (!within(added, 0, MOST_ADDED)) throw new Error(`a step adds 0 to ${MOST_ADDED} of a cell of ice`);
  return Math.floor(added * ONE + 0.5);
}

/** How far a cell is from the middle, in steps from neighbour to neighbour. */
const ring = (q: number, r: number) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));

/** The engine's `Crystal`: a flake and its air. */
export class Crystal {
  readonly half: number;
  readonly width: number;
  readonly middle: number;
  readonly reach: number;
  readonly dry: boolean;
  readonly kind: Uint8Array;
  vapour: Float64Array;
  readonly kept: Float64Array;
  steps = 0;
  ice = 0;
  furthest = 0;
  state: number;
  private next: Float64Array;
  private rim: number[] = [];
  private readonly spans: [number, number][] = [];
  private readonly neighbours: number[];
  private given: number;

  constructor(air: Air, seed: number, radius = RADIUS) {
    checkAir(air);
    if (!whole(seed, 0, 2 ** 32 - 1)) throw new Error("a seed is a whole number from 0 to 2³² − 1");
    if (!whole(radius, 3, RADIUS)) throw new Error(`the grid reaches 3 to ${RADIUS} cells`);
    const half = Math.floor((radius * 7) / 6) + 2;
    const w = 2 * half + 1;
    this.half = half;
    this.width = w;
    this.middle = half * w + half;
    this.reach = Math.floor((radius * REACH) / RADIUS);
    this.state = seed;
    this.given = given(air.added);
    this.dry = air.vapour === 0;
    this.neighbours = SIX.map(([q, r]) => q + r * w);
    const full = Math.floor(air.vapour * ONE + 0.5);
    this.vapour = new Float64Array(w * w).fill(full);
    this.next = new Float64Array(this.vapour);
    this.kept = new Float64Array(w * w);
    this.kind = new Uint8Array(w * w);
    this.fill(radius, Math.floor(full / TWO_20), air.uneven_pct);
    this.kept[this.middle] = ONE;
    this.freeze(this.middle);
  }

  /** The free cells row by row, each off by its drawn share where the air is uneven. */
  private fill(radius: number, share: number, uneven: number): void {
    const { half } = this;
    for (let r = 1 - half; r < half; r++) {
      let first = -1;
      let last = -1;
      for (let q = 1 - half; q < half; q++) {
        if (q * q + q * r + r * r >= radius * radius) continue;
        const i = this.at(q, r);
        if (first < 0) first = i;
        last = i;
        this.kind[i] = AIR;
        if (uneven) this.vapour[i] += Math.floor((share * (2 * (this.draw() >>> 12) - TWO_20) * uneven) / 100);
      }
      if (first >= 0) this.spans.push([first, last + 1]);
    }
  }

  /** Mulberry32's next 32 bits. */
  private draw(): number {
    const s = (this.state = (this.state + STEP) >>> 0);
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }

  at(q: number, r: number): number {
    return this.middle + q + r * this.width;
  }

  place(i: number): [number, number] {
    return [(i % this.width) - this.half, Math.floor(i / this.width) - this.half];
  }

  private freeze(i: number): void {
    const { kind, vapour, kept } = this;
    kind[i] = ICE;
    vapour[i] = 0;
    this.ice += 1;
    this.furthest = Math.max(this.furthest, ring(...this.place(i)));
    for (const o of this.neighbours) {
      const j = i + o;
      if (kind[j] !== AIR) continue;
      kind[j] = RIM;
      kept[j] = vapour[j];
      vapour[j] = 0;
      this.rim.push(j);
    }
  }

  /** Another amount from outside the plane from the next step on. */
  add(added: number): void {
    this.given = given(added);
  }

  /** What a cell that is not ice holds, as a share of a cell of ice. */
  water(q: number, r: number): number {
    const i = this.at(q, r);
    return (this.kind[i] === RIM ? this.kept[i] : this.vapour[i]) / ONE;
  }

  get done(): boolean {
    return this.furthest >= this.reach;
  }

  /** One step: the vapour spreads, the rim receives, what is full freezes. False once the flake is done. */
  step(): boolean {
    if (this.done) return false;
    if (!this.dry) this.spread();
    this.steps += 1;
    const { vapour, kept, rim } = this;
    const full: number[] = [];
    this.rim = [];
    for (const i of rim) {
      kept[i] += this.given + vapour[i];
      vapour[i] = 0;
      (kept[i] >= ONE ? full : this.rim).push(i);
    }
    for (const i of full) this.freeze(i);
    return true;
  }

  private spread(): void {
    const { vapour: v, next, width: w, kind } = this;
    for (const [a, b] of this.spans) {
      for (let i = a; i < b; i++) {
        next[i] =
          kind[i] === ICE
            ? 0
            : Math.floor((6 * v[i] + v[i + 1] + v[i - 1] + v[i + w] + v[i - w] + v[i + w - 1] + v[i - w + 1]) / 12);
      }
    }
    this.vapour = next;
    this.next = v;
  }

  grow(steps: number): void {
    if (!whole(steps, 0, 1_000_000)) throw new Error("naught to a million steps at a time");
    for (let n = 0; n < steps; n++) if (!this.step()) return;
  }

  /** How many times `(q, r)` out from the middle the last ice on that line stands. */
  private out(q: number, r: number): number {
    let far = 0;
    for (let n = 1; n * ring(q, r) <= this.furthest; n++) if (this.kind[this.at(n * q, n * r)] === ICE) far = n;
    return far;
  }

  look(): Look {
    let turned = 0;
    this.kind.forEach((kind, i) => {
      if (kind !== ICE) return;
      let [q, r] = this.place(i);
      let same = 0;
      for (let k = 0; k < 6; k++) {
        [q, r] = [-r, q + r];
        if (this.kind[this.at(q, r)] === ICE) same += 1;
      }
      if (same === 6) turned += 1;
    });
    return {
      steps: this.steps,
      ice: this.ice,
      arms: SIX.map(([q, r]) => this.out(q, r)),
      hollows: SIX.map(([q, r], k) => {
        const [p, s] = SIX[(k + 1) % 6];
        return Math.sqrt(3) * this.out(q + p, r + s);
      }),
      alike_pct: (100 * turned) / this.ice,
    };
  }
}

/** What the cells along one side of a hexagonal plate of ice are given a step, from corner to corner,
 *  once the vapour about it rests, as shares of what the air far off holds. */
export function uptake(side = PLATE): number[] {
  if (!whole(side, 1, PLATE_AIR / 2)) throw new Error(`the plate reaches 1 to ${PLATE_AIR / 2} cells`);
  const half = Math.floor((PLATE_AIR * 7) / 6) + 2;
  const w = 2 * half + 1;
  const middle = half * (w + 1);
  const u = new Float64Array(w * w).fill(1);
  const free: number[] = [];
  for (let r = 1 - half; r < half; r++) {
    for (let q = 1 - half; q < half; q++) {
      const i = middle + q + r * w;
      if (ring(q, r) <= side + 1) u[i] = 0;
      else if (q * q + q * r + r * r < PLATE_AIR * PLATE_AIR) free.push(i);
    }
  }
  const about = (i: number) => u[i + 1] + u[i - 1] + u[i + w] + u[i - w] + u[i + w - 1] + u[i - w + 1];
  relax(u, free, about);
  const n = side + 1;
  return Array.from({ length: n + 1 }, (_, k) => about(middle + (n - k) + k * w) / 12);
}

function relax(u: Float64Array, free: readonly number[], about: (i: number) => number): void {
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    let most = 0;
    for (const i of free) {
      const change = about(i) / 6 - u[i];
      u[i] += PULL * change;
      most = Math.max(most, Math.abs(change));
    }
    if (most < 1e-13) return;
  }
  throw new Error("the vapour does not settle");
}
