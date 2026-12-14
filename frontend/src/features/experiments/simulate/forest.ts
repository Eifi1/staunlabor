/**
 * The forest fire, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/forest_fire.py` — the seeded generator
 * (Mulberry32), the neighbours on the square and the triangular grid, a forest
 * planted, its fire step by step, its own crossing density by invasion from the
 * left edge, many forests' densities with the share crossing and their middle,
 * small forests counted exactly, and the fire's steps and burnt share against
 * the density — held to it by `simulate.test.ts`.
 *
 * Why here: the page plants and burns a forest at every move of a slider, and
 * draws the crossing chance of 1600 forests and the sweep of 3100 fires. The
 * generator works on 32-bit integers (`Math.imul`, `>>>`), so a seed gives the
 * same forest here as in the engine, bit for bit. There is no route; a change is
 * made in Python first. Not ported: the exhibit's forest, which comes with the
 * defaults the page fetches; the most forests of a run and the largest forest
 * counted exactly, which only the engine's refusals need (the page's chart
 * plants 400, its counts stop at 4 × 4); and the forests' spread, which only
 * the engine's tests read.
 */

export type Lattice = "square" | "triangular";

/** The two grids: four neighbours, or six. */
export const LATTICES: readonly Lattice[] = ["square", "triangular"];
/** The endless grids' percolation thresholds: Newman and Ziff's (2000), and one half. */
export const THRESHOLDS: Record<Lattice, number> = { square: 0.59274621, triangular: 0.5 };
/** The largest forest. */
export const MOST_SIZE = 100;
/** The chart of the crossing chance: four sizes, each doubling the one before. */
export const CHART_SIZES = [8, 16, 32, 64] as const;
export const CHART_FORESTS = 400;
/** The fire against the density: forests of 32 × 32, fifty at each density. */
export const SWEEP_SIZE = 32;
export const SWEEP_FORESTS = 50;

/** Each lattice's neighbours, as [row, column] offsets, in the engine's order. */
const OFFSETS: Record<Lattice, [number, number][]> = {
  square: [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ],
  triangular: [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, -1],
  ],
};

/** A fire lit along the left edge: each place's step (−1 where none burns). */
export interface Fire {
  times: number[];
  trees: number;
  burnt: number;
  share: number;
  crossed: boolean;
  steps: number;
}

/** Many fires at each density: the mean steps and burnt share. */
export interface Sweep {
  densities: number[];
  steps: number[];
  shares: number[];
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

const near = new Map<string, number[][]>();

/** Each place's neighbours inside the forest, places counted row by row. */
export function neighbours(size: number, lattice: Lattice): number[][] {
  const key = `${size} ${lattice}`;
  const known = near.get(key);
  if (known) return known;
  const out: number[][] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const here: number[] = [];
      for (const [dr, dc] of OFFSETS[lattice]) {
        if (r + dr >= 0 && r + dr < size && c + dc >= 0 && c + dc < size) here.push((r + dr) * size + c + dc);
      }
      out.push(here);
    }
  }
  near.set(key, out);
  return out;
}

/** The forest: place i holds a tree where its draw is below the density. */
export function plant(size: number, density: number, seed: number): boolean[] {
  return uniforms(seed, size * size).map((u) => u < density);
}

/** The fire from the left column's trees, step by step (a breadth-first search). */
export function fireIn(size: number, lattice: Lattice, trees: readonly boolean[]): Fire {
  const adjacent = neighbours(size, lattice);
  const times = new Array<number>(size * size).fill(-1);
  let front: number[] = [];
  for (let i = 0; i < size * size; i += size) if (trees[i]) front.push(i);
  for (const i of front) times[i] = 0;
  let step = 0;
  while (front.length > 0) {
    step += 1;
    const next: number[] = [];
    for (const i of front) {
      for (const j of adjacent[i]) {
        if (trees[j] && times[j] < 0) {
          times[j] = step;
          next.push(j);
        }
      }
    }
    front = next;
  }
  const count = trees.filter(Boolean).length;
  const burnt = times.filter((t) => t >= 0).length;
  let crossed = false;
  for (let r = 0; r < size; r++) if (times[r * size + size - 1] >= 0) crossed = true;
  return { times, trees: count, burnt, share: count ? burnt / count : 0, crossed, steps: step };
}

/** The forest from `seed` at `density`, set alight along its left edge. */
export function burn(size: number, lattice: Lattice, density: number, seed: number): Fire {
  return fireIn(size, lattice, plant(size, density, seed));
}

/** A binary heap of [draw, place], the lowest draw (then place) on top:
 *  Python's `heapq` of tuples, which the invasion's ties never reach. */
class Edge {
  private items: [number, number][] = [];
  private static less(a: [number, number], b: [number, number]): boolean {
    return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  }
  push(item: [number, number]) {
    const h = this.items;
    h.push(item);
    let k = h.length - 1;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (!Edge.less(h[k], h[up])) break;
      [h[k], h[up]] = [h[up], h[k]];
      k = up;
    }
  }
  pop(): [number, number] {
    const h = this.items;
    const top = h[0];
    const last = h.pop()!;
    if (h.length > 0) {
      h[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let low = k;
        if (l < h.length && Edge.less(h[l], h[low])) low = l;
        if (r < h.length && Edge.less(h[r], h[low])) low = r;
        if (low === k) break;
        [h[k], h[low]] = [h[low], h[k]];
        k = low;
      }
    }
    return top;
  }
}

/** The forest's own crossing density: invaded from the left column, always into
 *  the neighbouring place with the lowest draw, the largest draw taken by the
 *  time the right column is reached. */
export function threshold(size: number, lattice: Lattice, seed: number): number {
  const u = uniforms(seed, size * size);
  const adjacent = neighbours(size, lattice);
  const seen = new Uint8Array(size * size);
  const edge = new Edge();
  for (let i = 0; i < size * size; i += size) {
    seen[i] = 1;
    edge.push([u[i], i]);
  }
  let top = 0;
  for (;;) {
    const [draw, i] = edge.pop();
    top = Math.max(top, draw);
    if (i % size === size - 1) return top;
    for (const j of adjacent[i]) {
      if (!seen[j]) {
        seen[j] = 1;
        edge.push([u[j], j]);
      }
    }
  }
}

/** The crossing densities of `forests` forests, from the seeds `seed`, `seed + 1`, … */
export function thresholds(size: number, lattice: Lattice, forests: number, seed: number): number[] {
  return Array.from({ length: forests }, (_, k) => threshold(size, lattice, (seed + k) >>> 0));
}

/** The share of forests crossing at `density`: those whose own density lies below it. */
export function crossingShare(values: readonly number[], density: number): number {
  return values.filter((v) => v < density).length / values.length;
}

/** The density at which half the forests cross: the middle of their densities. */
export function halfPoint(values: readonly number[]): number {
  const ordered = [...values].sort((a, b) => a - b);
  const mid = Math.floor(ordered.length / 2);
  return ordered.length % 2 ? ordered[mid] : (ordered[mid - 1] + ordered[mid]) / 2;
}

/** Whether the trees in the bit set `forest` join the left column to the right. */
function crosses(forest: number, size: number, lattice: Lattice): boolean {
  const adjacent = neighbours(size, lattice);
  const seen = new Uint8Array(size * size);
  const todo: number[] = [];
  for (let i = 0; i < size * size; i += size) {
    if (forest & (1 << i)) {
      seen[i] = 1;
      todo.push(i);
    }
  }
  while (todo.length > 0) {
    const i = todo.pop()!;
    if (i % size === size - 1) return true;
    for (const j of adjacent[i]) {
      if (!seen[j] && forest & (1 << j)) {
        seen[j] = 1;
        todo.push(j);
      }
    }
  }
  return false;
}

const counted = new Map<string, number[]>();

/** How many of the plantings with k trees cross, k from 0 to L²: every planting tried. */
export function crossingCounts(size: number, lattice: Lattice): number[] {
  const key = `${size} ${lattice}`;
  const known = counted.get(key);
  if (known) return known;
  const n = size * size;
  const counts = new Array<number>(n + 1).fill(0);
  for (let forest = 0; forest < 2 ** n; forest++) {
    if (crosses(forest, size, lattice)) {
      let k = 0;
      for (let i = 0; i < n; i++) if (forest & (1 << i)) k += 1;
      counts[k] += 1;
    }
  }
  counted.set(key, counts);
  return counts;
}

/** The exact chance that a forest of size × size places crosses: Σ A_k·p^k·(1 − p)^(L² − k). */
export function crossingChance(size: number, lattice: Lattice, density: number): number {
  const n = size * size;
  return crossingCounts(size, lattice).reduce((s, a, k) => s + a * density ** k * (1 - density) ** (n - k), 0);
}

/** At each density, `forests` forests set alight: the mean steps and the mean burnt share. */
export function sweep(size: number, lattice: Lattice, densities: number[], forests: number, seed: number): Sweep {
  const steps: number[] = [];
  const shares: number[] = [];
  for (const p of densities) {
    let s = 0;
    let b = 0;
    for (let k = 0; k < forests; k++) {
      const f = burn(size, lattice, p, (seed + k) >>> 0);
      s += f.steps;
      b += f.share;
    }
    steps.push(s / forests);
    shares.push(b / forests);
  }
  return { densities, steps, shares };
}
