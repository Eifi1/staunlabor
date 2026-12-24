/**
 * The Game of Life, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/game_of_life.py` — Conway's rule
 * B3/S23 on the open plane and on the page's torus, the patterns and where they
 * stand, the soup from Mulberry32, a pattern's history as it runs and what it
 * shows (dies, repeats, moves, settles, grows), the page's figures and the
 * trick's two curves — held to it by `simulate.test.ts`.
 *
 * Why here: the page steps a generation a frame, and more, while the reader
 * draws cells into it; a round trip a generation would be a stutter. The plane
 * is the set of its live cells, each a whole number (`x` and `y` packed); the
 * torus a byte a cell, summed over its eight neighbours (the engine keeps it as
 * one whole number of bits; the generations are the same, which the cases
 * hold). Not ported: the exhibit's start (its pattern, its soup's seed and
 * density), which comes with the defaults. A change to the model is made in
 * Python first.
 */

export const BIRTH = [3] as const;
export const SURVIVE = [2, 3] as const;
export const FIELD_W = 112;
export const FIELD_H = 56;
export const SIDE = [8, 256] as const;
export const PATTERNS = ["glider", "pulsar", "rpentomino", "pi", "diehard", "gun", "soup", "empty"] as const;
export type Pattern = (typeof PATTERNS)[number];
type Shaped = Exclude<Pattern, "soup" | "empty">;
export const SHAPES: Record<Shaped, readonly string[]> = {
  glider: [".O.", "..O", "OOO"],
  pulsar: ["OOOOO", "O...O"],
  rpentomino: [".OO", "OO.", ".O."],
  pi: ["OOO", "O.O", "O.O"],
  diehard: ["......O.", "OO......", ".O...OOO"],
  gun: [
    "........................O...........",
    "......................O.O...........",
    "............OO......OO............OO",
    "...........O...O....OO............OO",
    "OO........O.....O...OO..............",
    "OO........O...O.OO....O.O...........",
    "..........O.....O.......O...........",
    "...........O...O....................",
    "............OO......................",
  ],
};
export const PLACES: Record<Shaped, readonly [number, number]> = {
  glider: [1, 1],
  pulsar: [54, 28],
  rpentomino: [42, 20],
  pi: [55, 26],
  diehard: [53, 21],
  gun: [2, 2],
};
export const LONGEST_PERIOD = 30;
export const HOLD = 120;
export const MOST_GENERATIONS = 10_000;
export const MOST_CELLS = 5_000;
export const TRICK_GENERATIONS = 1200;
export const SETTLED_DENSITY = 0.02872;
export const REACH = 4096;

const STEP = 0x6d2b79f5;
const MASK = 0xffffffff;
const OFF = 2 ** 14;
const SPAN = 2 ** 15;
const AROUND = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].flatMap((dx) => (dx || dy ? [[dx, dy] as const] : [])));

export type Cell = readonly [number, number];

/** The engine's `Setup`: a pattern on the open plane or the torus; for the soup its seed and density. */
export interface Setup {
  pattern: Pattern;
  torus: boolean;
  seed: number;
  density: number;
}

/** The engine's `Verdict`. */
export interface Verdict {
  kind: "dies" | "still" | "oscillates" | "moves" | "settles" | "grows";
  start: number;
  period: number;
  seen: number;
  dx: number;
  dy: number;
  more: number;
}

/** The engine's `Figures`. */
export interface LifeFigures {
  generation: number;
  cells: number;
  peak: number;
  peak_at: number;
  density: number | null;
  verdict: Verdict | null;
}

function whole(value: number, lowest: number, highest: number, what: string): void {
  if (!Number.isInteger(value) || value < lowest || value > highest) {
    throw new Error(`${what} is a whole number from ${lowest} to ${highest}`);
  }
}

/** The engine's `Setup.__post_init__`. */
export function checkSetup(setup: Setup): Setup {
  if (!PATTERNS.includes(setup.pattern)) throw new Error(`a pattern is one of ${PATTERNS.join(", ")}`);
  whole(setup.seed, 0, MASK, "a seed");
  if (!(setup.density >= 0 && setup.density <= 1)) throw new Error("a soup's density is a share from naught to one");
  return setup;
}

/** The engine's `World.__post_init__`, for a torus of `width` × `height`. */
function checkSides(width: number, height: number): void {
  whole(width, SIDE[0], SIDE[1], "a torus's width");
  whole(height, SIDE[0], SIDE[1], "a torus's height");
}

/** Cells in the engine's order: by `x`, then `y`. */
const sorted = (cells: Cell[]): Cell[] => cells.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

/** A pattern's cells, its top left cell at (0, 0). */
export function shape(name: Shaped): Cell[] {
  if (!(name in SHAPES)) throw new Error(`a shape is one of ${Object.keys(SHAPES).join(", ")}`);
  return sorted(SHAPES[name].flatMap((row, y) => [...row].flatMap((c, x) => (c === "O" ? [[x, y] as const] : []))));
}

/** Mulberry32's draw `index` (from 0) from `seed`, in `[0, 1)`. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1) >>> 0;
  t = ((t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0)) >>> 0) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Every cell of a field alive if its draw is below `density`, draw `y·width + x`. */
export function soup(seed: number, density: number, width = FIELD_W, height = FIELD_H): Cell[] {
  checkSetup({ pattern: "soup", torus: true, seed, density });
  checkSides(width, height);
  const out: Cell[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) if (draw(seed, y * width + x) < density) out.push([x, y]);
  }
  return sorted(out);
}

/** The page's first generation for `setup`, on its field. */
export function start(setup: Setup): Cell[] {
  checkSetup(setup);
  if (setup.pattern === "soup") return soup(setup.seed, setup.density);
  if (setup.pattern === "empty") return [];
  const [x0, y0] = PLACES[setup.pattern];
  return shape(setup.pattern).map(([x, y]) => [x0 + x, y0 + y] as const);
}

/**
 * A board at one generation, for the repeat the engine finds by comparing
 * sets: its cells moved so the leftmost and topmost stand at naught (as they
 * stand, on the torus), where that corner was, and a sum over the cells that
 * two different shapes almost never share, so most comparisons end there;
 * equal sums are compared cell by cell, so the answer is the engine's.
 */
interface Snap {
  cells: Int32Array;
  x: number;
  y: number;
  sum: number;
}

/** A cell's share of a snap's sum: a 32-bit mix of its number. */
const mix = (k: number) => Math.imul(k ^ (k >>> 16), 0x45d9f3b) >>> 0;
const snapOf = (cells: Int32Array, x: number, y: number): Snap => ({
  cells,
  x,
  y,
  sum: cells.reduce((s, k) => (s + mix(k)) >>> 0, 0),
});

/** Whether two snaps are the same shape. */
function same(a: Snap, b: Snap): boolean {
  if (a.sum !== b.sum || a.cells.length !== b.cells.length) return false;
  const there = new Set(b.cells);
  return a.cells.every((k) => there.has(k));
}

interface Board {
  step(): void;
  count(): number;
  snap(): Snap;
  cells(): Cell[];
}

/** The plane's cells as small whole numbers, `(x + OFF)·SPAN + (y + OFF)`, below 2³⁰ (the
 *  engine's 4096 cells about the field and 10,000 generations at a cell each stay inside). */
const pack = (x: number, y: number) => (x + OFF) * SPAN + (y + OFF);
const unpack = (k: number): Cell => [Math.floor(k / SPAN) - OFF, (k % SPAN) - OFF];
const DELTAS = AROUND.map(([dx, dy]) => dx * SPAN + dy);
/** The rule as two tables over the neighbours' count, naught to eight: born, surviving. */
const BORN = Array.from({ length: 9 }, (_, n) => (BIRTH as readonly number[]).includes(n));
const KEPT = Array.from({ length: 9 }, (_, n) => (SURVIVE as readonly number[]).includes(n));
const lives = (n: number, alive: boolean) => BORN[n] || (alive && KEPT[n]);

/** Where `k` goes in a table of `2^(32 − shift)` slots: Fibonacci hashing, then the next free one. */
function slot(keys: Int32Array, k: number, shift: number): number {
  const mask = keys.length - 1;
  let i = Math.imul(k, 0x9e3779b1) >>> shift;
  while (keys[i] !== -1 && keys[i] !== k) i = (i + 1) & mask;
  return i;
}

/**
 * The open plane as the list of its live cells: each adds one to its eight
 * neighbours' counts and sixteen to its own, in a table made for the step (a
 * map of numbers did the same three times slower: the trick's two curves took
 * a fifth of a second as the page opened), and the rule is read off the counts.
 */
class Plane implements Board {
  private live: Int32Array;

  constructor(cells: readonly Cell[]) {
    this.live = Int32Array.from(new Set(cells.map(([x, y]) => pack(x, y))));
  }

  step(): void {
    const live = this.live;
    let bits = 6;
    while (1 << bits < 18 * live.length) bits++;
    const keys = new Int32Array(1 << bits).fill(-1);
    const counts = new Uint8Array(1 << bits);
    for (const k of live) {
      let i = slot(keys, k, 32 - bits);
      keys[i] = k;
      counts[i] += 16;
      for (const d of DELTAS) {
        i = slot(keys, k + d, 32 - bits);
        keys[i] = k + d;
        counts[i] += 1;
      }
    }
    const next: number[] = [];
    keys.forEach((k, i) => {
      if (k !== -1 && lives(counts[i] & 15, counts[i] >= 16)) next.push(k);
    });
    this.live = Int32Array.from(next);
  }

  count(): number {
    return this.live.length;
  }

  snap(): Snap {
    if (this.live.length === 0) return snapOf(new Int32Array(0), 0, 0);
    let x0 = Infinity;
    let y0 = Infinity;
    for (const k of this.live) {
      x0 = Math.min(x0, Math.floor(k / SPAN));
      y0 = Math.min(y0, k % SPAN);
    }
    const corner = x0 * SPAN + y0;
    return snapOf(
      this.live.map((k) => k - corner),
      x0 - OFF,
      y0 - OFF,
    );
  }

  cells(): Cell[] {
    return sorted(Array.from(this.live, unpack));
  }
}

/** The torus a byte a cell, `y·width + x`, its edges joined. */
class Torus implements Board {
  private grid: Uint8Array;
  private live = 0;

  constructor(
    cells: readonly Cell[],
    private readonly w: number,
    private readonly h: number,
  ) {
    this.grid = new Uint8Array(w * h);
    for (const [x, y] of cells) this.grid[y * w + x] = 1;
    this.live = cells.length;
  }

  step(): void {
    const { w, h, grid } = this;
    const next = new Uint8Array(w * h);
    let live = 0;
    for (let y = 0; y < h; y++) {
      const up = ((y + h - 1) % h) * w;
      const row = y * w;
      const down = ((y + 1) % h) * w;
      for (let x = 0; x < w; x++) {
        const l = x === 0 ? w - 1 : x - 1;
        const r = x === w - 1 ? 0 : x + 1;
        const above = grid[up + l] + grid[up + x] + grid[up + r];
        const below = grid[down + l] + grid[down + x] + grid[down + r];
        if (lives(above + grid[row + l] + grid[row + r] + below, grid[row + x] === 1)) {
          next[row + x] = 1;
          live++;
        }
      }
    }
    this.grid = next;
    this.live = live;
  }

  count(): number {
    return this.live;
  }

  private indices(): number[] {
    const out: number[] = [];
    this.grid.forEach((v, i) => {
      if (v) out.push(i);
    });
    return out;
  }

  snap(): Snap {
    return snapOf(Int32Array.from(this.indices()), 0, 0);
  }

  cells(): Cell[] {
    return sorted(this.indices().map((i) => [i % this.w, Math.floor(i / this.w)] as const));
  }
}

function checkCells(cells: readonly Cell[], torus: boolean): void {
  for (const c of cells) {
    if (c.length !== 2 || !Number.isInteger(c[0]) || !Number.isInteger(c[1])) {
      throw new Error("a cell is a pair of whole numbers");
    }
    if (torus && !(c[0] >= 0 && c[0] < FIELD_W && c[1] >= 0 && c[1] < FIELD_H)) {
      throw new Error("a torus's cells lie within its width and height");
    }
    if (!torus && (Math.abs(c[0]) > REACH || Math.abs(c[1]) > REACH)) {
      throw new Error(`a cell of the open plane lies within ${REACH} cells of the field's corner`);
    }
  }
  if (!torus && cells.length > MOST_CELLS) throw new Error(`the open plane steps on at most ${MOST_CELLS} live cells`);
}

/**
 * A pattern's history as it runs (the engine's `_Watch`): its counts, its last
 * generations' shapes, and for each period where the current runs of a
 * repeating count and a steady growth began; a repeat or death once found.
 */
export class Life {
  readonly counts: number[] = [];
  private readonly board: Board;
  private readonly torus: boolean;
  private shapes: Snap[] = [];
  private readonly repeats = new Array<number>(LONGEST_PERIOD + 1).fill(0);
  private readonly growths = new Array<number>(LONGEST_PERIOD + 1).fill(0);
  private final: Verdict | null = null;

  constructor(cells: readonly Cell[], torus: boolean) {
    checkCells(cells, torus);
    this.torus = torus;
    this.board = torus ? new Torus(cells, FIELD_W, FIELD_H) : new Plane(cells);
    this.counts.push(this.board.count());
    this.shapes.push(this.board.snap());
    if (this.counts[0] === 0) this.final = verdictOf("dies", 0, 0, 0);
  }

  /** The generation the history has reached. */
  get generation(): number {
    return this.counts.length - 1;
  }

  /** Whether another generation may be taken: the engine's bounds. */
  get open(): boolean {
    return this.generation < MOST_GENERATIONS && (this.torus || this.board.count() <= MOST_CELLS);
  }

  /** One generation on, and what it shows. */
  advance(): void {
    if (!this.torus && this.board.count() > MOST_CELLS) {
      throw new Error(`the open plane steps on at most ${MOST_CELLS} live cells`);
    }
    this.board.step();
    const c = this.counts;
    c.push(this.board.count());
    const g = c.length - 1;
    for (let p = 1; p <= Math.min(LONGEST_PERIOD, g); p++) {
      if (c[g] !== c[g - p]) this.repeats[p] = g - p + 1;
      if (g - p >= 1 && c[g] - c[g - p] !== c[g - 1] - c[g - 1 - p]) this.growths[p] = g - p;
    }
    const now = this.board.snap();
    this.final ??= this.exact(now, g);
    this.shapes.push(now);
    if (this.shapes.length > LONGEST_PERIOD) this.shapes.shift();
  }

  /** Dead, or the same as a generation of the last `LONGEST_PERIOD`. */
  private exact(now: Snap, g: number): Verdict | null {
    if (this.counts[g] === 0) return verdictOf("dies", g, 0, g);
    const n = this.shapes.length;
    for (let p = 1; p <= n; p++) {
      const then = this.shapes[n - p];
      if (this.counts[g - p] === this.counts[g] && same(then, now)) {
        const dx = now.x - then.x;
        const dy = now.y - then.y;
        const kind = dx || dy ? "moves" : p === 1 ? "still" : "oscillates";
        return verdictOf(kind, g - p, p, g, dx, dy);
      }
    }
    return null;
  }

  /** What the history shows now (the engine's `_Watch.verdict`). */
  verdict(): Verdict | null {
    if (this.final) return this.final;
    const c = this.counts;
    const g = c.length - 1;
    let held: [number, number] | null = null;
    for (let p = 1; p <= LONGEST_PERIOD; p++) {
      if (g - this.repeats[p] >= HOLD && (held === null || this.repeats[p] < held[0])) held = [this.repeats[p], p];
    }
    if (held) return verdictOf("settles", held[0], held[1], g);
    for (let p = 1; p <= LONGEST_PERIOD; p++) {
      const more = g >= p ? c[g] - c[g - p] : 0;
      if (more > 0 && g - this.growths[p] >= HOLD) return verdictOf("grows", this.growths[p], p, g, 0, 0, more);
    }
    return null;
  }

  /** The live cells now, by `x`, then `y`. */
  cells(): Cell[] {
    return this.board.cells();
  }
}

function verdictOf(kind: Verdict["kind"], start: number, period: number, seen: number, dx = 0, dy = 0, more = 0) {
  return { kind, start, period, seen, dx, dy, more };
}

/** The engine's `run`: `generations` on from `cells`, the last generation and every count. */
export function run(cells: readonly Cell[], torus: boolean, generations: number) {
  whole(generations, 0, MOST_GENERATIONS, "the generations");
  checkCells(cells, torus);
  // The board alone: a run's counts need no history of shapes.
  const board = torus ? new Torus(cells, FIELD_W, FIELD_H) : new Plane(cells);
  const counts = [board.count()];
  for (let i = 0; i < generations; i++) {
    if (!torus && board.count() > MOST_CELLS)
      throw new Error(`the open plane steps on at most ${MOST_CELLS} live cells`);
    board.step();
    counts.push(board.count());
  }
  return { cells: board.cells(), counts };
}

/** What the page shows of a history: the engine's `figures` at the generation it has reached. */
export function shown(life: Life, torus: boolean): LifeFigures {
  const c = life.counts;
  const peak = Math.max(...c);
  return {
    generation: life.generation,
    cells: c[c.length - 1],
    peak,
    peak_at: c.indexOf(peak),
    density: torus ? c[c.length - 1] / (FIELD_W * FIELD_H) : null,
    verdict: life.verdict(),
  };
}

/** The trick's two curves: the R-pentomino's and the gun's live cells on the open plane. */
export function trick(): [number[], number[]] {
  const at = (pattern: Pattern) => run(start({ pattern, torus: false, seed: 0, density: 0 }), false, TRICK_GENERATIONS);
  return [at("rpentomino").counts, at("gun").counts];
}
