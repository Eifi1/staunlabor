/**
 * The Brazil nut in the shaken jar, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/shaken_nuts.py`, the Monte Carlo model of A. Rosato and others (1987), its survey and its
 * figures, held to the engine by `simulate.test.ts`.
 *
 * Why here: a hundred grains fall at 60 frames a second. Only sums, products and comparisons decide a try, in the engine's order, and
 * the draws are the engine's: both shake the same heap to the last bit. A change to the model is made in Python first.
 */

export const BOX = 10;
export const GRAINS = 100;
export const SIZE = [1, 4] as const;
export const LIFT = [0.25, 2] as const;
export const REACH = 0.5;
const CALM = 0.003;
const SURFACE = 10;

export const SIZES = [1.5, 2, 2.5, 3, 3.5, 4] as const;
export const LIFTS = [0.5, 1] as const;
/** The shakes until ten nuts lay on top for the first time: by lift, by size. */
export const SHAKES_TO_TOP: readonly (readonly (readonly number[])[])[] = [
  [
    [115, 120, 163, 152, 127, 138, 138, 191, 135, 213],
    [117, 90, 87, 84, 75, 54, 70, 96, 148, 97],
    [66, 74, 79, 57, 73, 59, 45, 61, 66, 96],
    [49, 47, 53, 63, 63, 57, 67, 50, 74, 64],
    [56, 52, 55, 48, 43, 48, 56, 50, 54, 54],
    [38, 52, 43, 46, 47, 48, 51, 58, 53, 53],
  ],
  [
    [49, 91, 89, 92, 84, 94, 59, 91, 73, 117],
    [47, 51, 42, 31, 36, 39, 48, 61, 46, 45],
    [39, 38, 35, 36, 45, 35, 40, 40, 44, 44],
    [35, 30, 32, 32, 42, 33, 39, 33, 30, 43],
    [25, 23, 28, 30, 21, 23, 24, 34, 30, 22],
    [25, 28, 23, 25, 28, 26, 23, 25, 33, 26],
  ],
];
/** A marked grain as big as the others, followed for so many shakes: when it was on top for the first time, if at all. */
export const EQUAL_SHAKES = 400;
export const EQUAL_TO_TOP: readonly (number | null)[] = [null, null, null, null, null, 278, null, null, 265, null];
export const SCAN_CYCLES = [70, 150] as const;
export const OTHER_MODEL_SIZE = 2.8;

/** Mulberry32's step. */
const STEP = 0x6d2b79f5;

/** The engine's `Setup`: the nut's width and the height of a shake, in grain widths, and the draw. */
export interface Setup {
  size: number;
  lift: number;
  seed: number;
}

type Pair = [number, number];

/** The engine's `Heap`: the centres, the nut first; the draws' state; what has happened since the start. */
export interface Heap {
  x: number[];
  y: number[];
  state: number;
  calm: boolean;
  shakes: number;
  top: number | null;
  under: number[];
  surface: number[];
  tries: Pair;
  moves: Pair;
}

/** The engine's `HeapFigures`: the nut's lowest point, the grains below it, whether it is on top, and the tries that succeed. */
export interface HeapFigures {
  under: number;
  below: number;
  on_top: boolean;
  nut_of_100: number | null;
  grain_of_100: number | null;
}

type Cells = Map<number, number[]>;

/** The engine's bounds, which its `Setup` checks as it is made. */
function check({ size, lift, seed }: Setup): void {
  if (!(size >= SIZE[0] && size <= SIZE[1])) throw new RangeError("the nut is 1 to 4 grains wide");
  if (!(lift >= LIFT[0] && lift <= LIFT[1])) throw new RangeError("a shake lifts by 0.25 to 2 grain widths");
  if (!Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32) {
    throw new RangeError("the seed is a whole number from 0 to 4294967295");
  }
}

/** The next of Mulberry32's draws, in [0, 1). */
function draw(heap: Heap): number {
  heap.state = (heap.state + STEP) >>> 0;
  const s = heap.state;
  let t = Math.imul(s ^ (s >>> 15), s | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The nut on the floor in the middle, the grains in loose rows round and over it, all of it fallen to rest. */
export function start(setup: Setup): Heap {
  check(setup);
  const r = setup.size / 2;
  const x = [BOX / 2];
  const y = [r];
  for (let row = 0; x.length <= GRAINS; row++) {
    for (let column = 0; column < 9; column++) {
      const gx = 0.5 + column * 1.125;
      const gy = 0.5 + row * 1.01;
      const dx = gx - x[0];
      const dy = gy - y[0];
      if (dx * dx + dy * dy >= (r + 0.5) * (r + 0.5) && x.length <= GRAINS) {
        x.push(gx);
        y.push(gy);
      }
    }
  }
  const heap: Heap = {
    x,
    y,
    state: setup.seed,
    calm: false,
    shakes: 0,
    top: null,
    under: [],
    surface: [],
    tries: [0, 0],
    moves: [0, 0],
  };
  while (!heap.calm) round(heap, setup);
  heap.tries = [0, 0];
  heap.moves = [0, 0];
  return heap;
}

/** The unit square a centre is in, as one number: rows of 16, so that the squares beside the jar have their own. */
const cellAt = (column: number, row: number) => (row + 1) * 16 + column + 1;
const columnOf = (x: number) => Math.min(Math.floor(x), BOX - 1);
const cellOf = (x: number, y: number) => cellAt(columnOf(x), Math.floor(y));

function put(cells: Cells, cell: number, i: number) {
  const there = cells.get(cell);
  if (there) there.push(i);
  else cells.set(cell, [i]);
}

/** Whether disc `i` could lie at `(x, y)` without overlapping another. */
function isFree(heap: Heap, size: number, i: number, x: number, y: number, cells: Cells): boolean {
  const apart = (size + 1) / 2;
  const clear = (j: number, least: number) => {
    const dx = heap.x[j] - x;
    const dy = heap.y[j] - y;
    return dx * dx + dy * dy >= least;
  };
  if (i === 0) {
    for (let j = 1; j < heap.x.length; j++) if (!clear(j, apart * apart)) return false;
    return true;
  }
  if (!clear(0, apart * apart)) return false;
  const column = columnOf(x);
  const row = Math.floor(y);
  for (let c = column - 1; c <= column + 1; c++) {
    for (let r = row - 1; r <= row + 1; r++) {
      for (const j of cells.get(cellAt(c, r)) ?? []) if (j !== i && !clear(j, 1)) return false;
    }
  }
  return true;
}

/** As many tries as there are discs, each by one drawn by lot; and whether that lowered them by next to nothing. */
function round(heap: Heap, setup: Setup): void {
  const n = heap.x.length;
  const cells: Cells = new Map();
  for (let i = 1; i < n; i++) put(cells, cellOf(heap.x[i], heap.y[i]), i);
  let fallen = 0;
  for (let k = 0; k < n; k++) {
    const i = Math.floor(draw(heap) * n);
    const x = heap.x[i] + (2 * draw(heap) - 1) * REACH;
    const y = heap.y[i] - draw(heap) * REACH;
    const kind = i ? 1 : 0;
    const r = i ? 0.5 : setup.size / 2;
    heap.tries[kind] += 1;
    if (x < r || x > BOX - r || y < r || !isFree(heap, setup.size, i, x, y, cells)) continue;
    heap.moves[kind] += 1;
    fallen += heap.y[i] - y;
    if (i) {
      const from = cells.get(cellOf(heap.x[i], heap.y[i])) ?? [];
      from.splice(from.indexOf(i), 1);
      put(cells, cellOf(x, y), i);
    }
    heap.x[i] = x;
    heap.y[i] = y;
  }
  heap.calm = fallen < CALM * n;
  if (heap.calm) rest(heap, setup);
}

/** What is kept of a heap at rest: where the nut and the surface are, and whether the nut is on top for the first time. */
function rest(heap: Heap, setup: Setup): void {
  const highest = heap.y
    .slice(1)
    .sort((a, b) => b - a)
    .slice(0, SURFACE);
  const under = heap.y[0] - setup.size / 2;
  const surface = highest.length ? highest.reduce((sum, y) => sum + y, 0) / highest.length + 0.5 : 0;
  heap.under.push(under);
  heap.surface.push(surface);
  if (heap.top === null && under + setup.size >= surface) heap.top = heap.shakes;
}

/** A heap of its own, so that the one given stays as it was. */
const copy = (heap: Heap): Heap => ({
  ...heap,
  x: [...heap.x],
  y: [...heap.y],
  under: [...heap.under],
  surface: [...heap.surface],
  tries: [...heap.tries],
  moves: [...heap.moves],
});

/** One round of tries; a heap at rest is shaken first. */
function step(heap: Heap, setup: Setup): void {
  if (heap.calm) {
    heap.y = heap.y.map((y) => y + setup.lift);
    heap.shakes += 1;
  }
  round(heap, setup);
}

/** So many rounds of tries on. */
export function advance(heap: Heap, setup: Setup, rounds: number): Heap {
  const next = copy(heap);
  for (let k = 0; k < rounds; k++) step(next, setup);
  return next;
}

/** One whole shake: up, and down until all is at rest. */
export function shake(heap: Heap, setup: Setup): Heap {
  const next = copy(heap);
  do step(next, setup);
  while (!next.calm);
  return next;
}

/** The page's numbers. Under way the nut's height and whether it is on top are those of the last rest. */
export function figures(heap: Heap, setup: Setup): HeapFigures {
  const lowest = heap.y[0] - setup.size / 2;
  const under = heap.under[heap.under.length - 1];
  const of100 = (kind: 0 | 1) => (heap.tries[kind] ? (100 * heap.moves[kind]) / heap.tries[kind] : null);
  return {
    under,
    below: heap.y.filter((y, i) => i > 0 && y < lowest).length,
    on_top: under + setup.size >= heap.surface[heap.surface.length - 1],
    nut_of_100: of100(0),
    grain_of_100: of100(1),
  };
}

/** How high above the floor a nut is held by a single grain lying on the floor, whose middle is `aside` of the nut's. */
export function held(size: number, aside: number): number {
  if (!(aside >= 0 && aside <= Math.sqrt(size))) {
    throw new RangeError("beyond where the two touch on the floor the grain does not hold the nut");
  }
  const apart = (size + 1) / 2;
  return 0.5 + Math.sqrt(apart * apart - aside * aside) - size / 2;
}

/** From this width on grains fit through the gap between three nuts that touch. */
export const sieveSize = () => Math.sqrt(3) / (2 - Math.sqrt(3));

export const mean = (shakes: readonly number[]) => shakes.reduce((sum, n) => sum + n, 0) / shakes.length;

/** The standard deviation of a survey's ten. */
export function scatter(shakes: readonly number[]): number {
  const middle = mean(shakes);
  return Math.sqrt(shakes.reduce((sum, n) => sum + (n - middle) ** 2, 0) / (shakes.length - 1));
}
