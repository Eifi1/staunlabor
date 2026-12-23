/**
 * The heap that gets no steeper, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sandpile_slope.py` — the slope of a dry and
 * of a wet heap, its width and its sand, the grid of Bak, Tang and Wiesenfeld with its
 * seeded grains, the count of its slides, their fit, and the exact mean of the
 * topplings a grain sets off — held to it by `simulate.test.ts`.
 *
 * Why here: the grid takes thousands of grains while the visitor watches. Every step of
 * it is a whole number (`Math.imul`, `>>>`, a product below 2⁵³), so a seed pours the
 * same grid here as in the engine, cell for cell. There is no route; a change is made in
 * Python first. Not ported: the page's own side and seed, which come with the defaults.
 */

export const G0 = 9.81;
export const SAND_KG_M3 = 1600.0;
export const SAND_DEG = 34.0;
export const WET_PA = 600.0;
export const FULL = 4;
export const FILL = 3;
export const ENDLESS_LEVEL = 17 / 8;
export const ENDLESS_TAU = 1.293;
export const FIT_SLIDES = 1000;
export const FIT_SHARE = 0.25;
export const EXAMPLE = [3, 1, 3, 2, 1, 2, 3, 3, 3, 0, 1, 1, 2, 0, 2, 3];
export const EXAMPLE_AT = [1, 2];
export const MOST_SIDE = 60;
export const FLATTEST_DEG = 15.0;
export const STEEPEST_DEG = 45.0;
export const LOWEST_M = 0.02;
export const HIGHEST_M = 100.0;
export const MOST_PA = 5000.0;

const STEP = 0x6d2b79f5;
const TWO_32 = 4294967296;
const BINS = 24;

const radians = (deg: number) => (deg * Math.PI) / 180;
const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Heap`: the dry sand's angle of repose, the height, the water's grip. */
export interface Heap {
  repose_deg: number;
  height_m: number;
  cohesion_pa: number;
}

/** The engine's `HeapFigures`. */
export interface HeapFigures {
  friction: number;
  slope_deg: number;
  upright: boolean;
  upright_m: number;
  width_m: number | null;
  sand_m3: number | null;
}

function checkHeap(heap: Heap): void {
  if (!within(heap.repose_deg, FLATTEST_DEG, STEEPEST_DEG)) {
    throw new Error(`the angle of repose is ${FLATTEST_DEG} to ${STEEPEST_DEG} degrees`);
  }
  if (!within(heap.height_m, LOWEST_M, HIGHEST_M)) throw new Error(`the heap is ${LOWEST_M} to ${HIGHEST_M} m high`);
  if (!within(heap.cohesion_pa, 0, MOST_PA)) throw new Error(`the water's grip is naught to ${MOST_PA} Pa`);
}

function friction(reposeDeg: number): number {
  return Math.tan(radians(reposeDeg));
}

function uprightM(heap: Heap): number {
  const phi = radians(heap.repose_deg);
  return (2 * heap.cohesion_pa * Math.cos(phi)) / ((1 - Math.sin(phi)) * SAND_KG_M3 * G0);
}

export function slopeDeg(heap: Heap): number {
  if (heap.height_m <= uprightM(heap)) return 90;
  const k = heap.cohesion_pa / (SAND_KG_M3 * G0 * heap.height_m);
  const hold = friction(heap.repose_deg) + k;
  return (Math.atan((2 * hold) / (1 + Math.sqrt(Math.max(0, 1 - 4 * k * hold)))) * 180) / Math.PI;
}

export function figures(heap: Heap): HeapFigures {
  checkHeap(heap);
  const slope = slopeDeg(heap);
  const upright = slope === 90;
  const t = Math.tan(radians(slope));
  return {
    friction: friction(heap.repose_deg),
    slope_deg: slope,
    upright,
    upright_m: uprightM(heap),
    width_m: upright ? null : (2 * heap.height_m) / t,
    sand_m3: upright ? null : (Math.PI * heap.height_m ** 3) / (3 * t * t),
  };
}

/** The engine's `Slide`. */
export interface Slide {
  size: number;
  cells: number[];
  sweeps: number;
  lost: number;
}

/** The engine's `Grid`: the cells, the generator, and the slides counted since it was full. */
export class Grid {
  readonly side: number;
  state: number;
  readonly cells: number[];
  sand: number;
  grains = 0;
  counted = 0;
  topplings = 0;
  largest = 0;
  level_sum = 0;
  still = 0;
  readonly bins: number[] = Array<number>(BINS).fill(0);

  constructor(side: number, seed: number, cells?: readonly number[]) {
    if (!(Number.isInteger(side) && side >= 1 && side <= MOST_SIDE)) {
      throw new Error(`the grid is 1 to ${MOST_SIDE} cells wide`);
    }
    if (!(Number.isInteger(seed) && seed >= 0 && seed < TWO_32)) {
      throw new Error("a seed is a whole number from 0 to 2³² − 1");
    }
    if (cells && (cells.length !== side * side || !cells.every((z) => z >= 0 && z < FULL))) {
      throw new Error(`every cell holds 0 to ${FULL - 1} grains`);
    }
    this.side = side;
    this.state = seed;
    this.cells = cells ? [...cells] : Array<number>(side * side).fill(0);
    this.sand = this.cells.reduce((a, b) => a + b, 0);
  }

  private draw(): number {
    this.state = (this.state + STEP) >>> 0;
    const s = this.state;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) * this.side * this.side) / TWO_32);
  }

  drop(at?: number): Slide {
    const n = this.side;
    const z = this.cells;
    const k = at ?? this.draw();
    if (!(k >= 0 && k < n * n)) throw new Error("the grain falls on a cell of the grid");
    z[k] += 1;
    let front = z[k] >= FULL ? [k] : [];
    let size = 0;
    let sweeps = 0;
    let lost = 0;
    const touched = new Set<number>();
    while (front.length > 0) {
      sweeps += 1;
      size += front.length;
      const after: number[] = [];
      const give = (j: number, inside: boolean) => {
        if (!inside) {
          lost += 1;
          return;
        }
        z[j] += 1;
        if (z[j] === FULL) after.push(j);
      };
      for (const i of front) {
        touched.add(i);
        z[i] -= FULL;
        const column = i % n;
        give(i - n, i >= n);
        give(i + n, i < n * n - n);
        give(i - 1, column > 0);
        give(i + 1, column < n - 1);
        if (z[i] >= FULL) after.push(i);
      }
      front = after;
    }
    this.sand += 1 - lost;
    this.count(size);
    return { size, cells: [...touched].sort((a, b) => a - b), sweeps, lost };
  }

  private count(size: number): void {
    const full = this.grains >= FILL * this.side * this.side;
    this.grains += 1;
    if (!full) return;
    this.counted += 1;
    this.topplings += size;
    this.level_sum += this.sand;
    this.largest = Math.max(this.largest, size);
    if (size > 0) this.bins[31 - Math.clz32(size)] += 1;
    else this.still += 1;
  }

  pour(grains: number): Slide {
    if (!(Number.isInteger(grains) && grains >= 1 && grains <= 1_000_000)) {
      throw new Error("one to a million grains at a time");
    }
    for (let i = 1; i < grains; i++) this.drop();
    return this.drop();
  }

  level(): number {
    return this.sand / (this.side * this.side);
  }
}

const total = (bins: readonly number[]) => bins.reduce((a, b) => a + b, 0);

/** The slides of 2^k to 2^(k+1) − 1 topplings: their middle size, and the share of all slides per size. */
export function shareAt(bins: readonly number[], k: number): [number, number] | null {
  if (bins[k] === 0) return null;
  const least = 2 ** k;
  return [Math.sqrt(least * (2 * least - 1)), bins[k] / (least * total(bins))];
}

/** `ln p = a − τ·ln s` by least squares: `[τ, a]`, or null while there are too few slides. */
export function fitted(bins: readonly number[], side: number): [number, number] | null {
  if (total(bins) < FIT_SLIDES) return null;
  const most = FIT_SHARE * side * side;
  const logs = bins
    .map((_, k) => (2 ** (k + 1) <= most ? shareAt(bins, k) : null))
    .filter((p) => p !== null)
    .map(([s, p]) => [Math.log(s), Math.log(p)]);
  if (logs.length < 3) return null;
  const mx = logs.reduce((a, [x]) => a + x, 0) / logs.length;
  const my = logs.reduce((a, [, y]) => a + y, 0) / logs.length;
  const slope =
    logs.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / logs.reduce((a, [x]) => a + (x - mx) ** 2, 0);
  return [-slope, my - slope * mx];
}

export function meanTopplings(side: number): number {
  const n = side + 1;
  const waves: [number, number][] = [];
  for (let a = 1; a < n; a += 2) {
    waves.push([(1 / Math.tan((a * Math.PI) / (2 * n))) ** 2, 2 * Math.cos((a * Math.PI) / n)]);
  }
  let sum = 0;
  for (const [p, x] of waves) for (const [q, y] of waves) sum += (p * q) / (4 - x - y);
  return (sum * 4) / (n * n * side * side);
}
