/**
 * The thread that folds itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/protein_folding.py` — the contacts, the three changes and which of them are
 * kept, every shape counted, the share of the time spent folded, and Levinthal's count — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader folds the thread by hand, and lets it take 20,000 steps a second. There is no route; a change is
 * made in Python first. The engine's module docstring says what is modelled, from which sources, and what is left out.
 */

/** The threads of the page, by their number of beads: H shuns water, P does not. */
export const THREADS = { 4: "HPPH", 8: "HPPHHPPH", 13: "HPPHPHPHHPPHH", 20: "HPHPPHHPHPPHPHHPPHPH" } as const;
export type Beads = keyof typeof THREADS;
/** A best fold of each, step by step: right, up, left, down. */
export const BEST: Record<Beads, string> = {
  4: "RUL",
  8: "RULLLDR",
  13: "RDLDLLUUURDD",
  20: "RDDLULDLLURURULURRD",
};
/** The shapes of the thread of 20 beads with 0, 1, 2 … 9 contacts, as the engine counted them. */
export const COUNTED: readonly number[] = [18049040, 15828467, 6236723, 1471987, 258992, 38540, 5182, 597, 48, 2];
export const LONGEST_COUNTED = 13;

export const COLDEST = 0.1;
export const HOTTEST = 2.0;
export const FEWEST = 20;
export const MOST = 150;
export const MOST_STEPS = 1_000_000;
export const TURNS = 0.5;

export const ANGLES = 2;
export const POSITIONS = 3;
export const TRIED_PER_S = 1e12;
export const YEAR_S = 31_557_600;
export const UNIVERSE_YEARS = 13.8e9;

const WAYS: Record<string, Cell> = { R: [1, 0], U: [0, 1], L: [-1, 0], D: [0, -1] };
const AROUND = Object.values(WAYS);
const STEP = 0x6d2b79f5;

export type Cell = readonly [number, number];
export type Cells = readonly Cell[];

/** The engine's `Setup`. */
export interface Setup {
  beads: Beads;
  temperature: number;
  seed: number;
  residues: number;
}

/** The engine's `Thread`. */
export interface Thread {
  cells: Cells;
  contacts: number;
  steps: number;
  folded: number;
  first: number | null;
  draw: number;
}

/** The engine's `FoldingFigures`. */
export interface FoldingFigures {
  goal: number;
  total: number;
  best: number;
  counts: readonly number[];
  blind: number;
  share: number;
  log_shapes: number;
  log_years: number;
  outlasts: number;
}

/** Whether `beads` is one of the page's threads. */
export const isBeads = (beads: number): beads is Beads => Object.hasOwn(THREADS, beads);

function check({ beads, temperature, seed, residues }: Setup): void {
  if (!isBeads(beads)) throw new Error("the threads have 4, 8, 13 or 20 beads");
  if (!(temperature >= COLDEST && temperature <= HOTTEST)) {
    throw new Error(`the temperature lies between ${COLDEST} and ${HOTTEST}`);
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  if (!Number.isInteger(residues) || residues < FEWEST || residues > MOST) {
    throw new Error(`the protein has ${FEWEST} to ${MOST} amino acids`);
  }
}

/** A cell as one number; the thread never gets further than its length from its first bead. */
const key = (x: number, y: number) => (x + 128) * 256 + (y + 128);

/** The pairs of H beads side by side that are not neighbours along the thread, each as their places in it. */
export function contactPairs(beads: Beads, cells: Cells): [number, number][] {
  const kinds = THREADS[beads];
  const at = new Map<number, number>();
  cells.forEach(([x, y], i) => {
    if (kinds[i] === "H") at.set(key(x, y), i);
  });
  const pairs: [number, number][] = [];
  for (const i of at.values()) {
    const [x, y] = cells[i];
    for (const near of [key(x + 1, y), key(x, y + 1)]) {
      const j = at.get(near);
      if (j !== undefined && Math.abs(i - j) > 1) pairs.push([i, j]);
    }
  }
  return pairs;
}

/** The thread laid step by step, or straight. */
export function laid(beads: Beads, ways = ""): Cells {
  const cells: Cell[] = [[0, 0]];
  for (const way of ways || "R".repeat(beads - 1)) {
    const [x, y] = cells[cells.length - 1];
    cells.push([x + WAYS[way][0], y + WAYS[way][1]]);
  }
  return cells;
}

/** The thread stretched out, nothing drawn yet. */
export function begin(setup: Setup): Thread {
  check(setup);
  return { cells: laid(setup.beads), contacts: 0, steps: 0, folded: 0, first: null, draw: setup.seed };
}

const taken = (cells: Cells, [x, y]: Cell) => cells.some(([a, b]) => a === x && b === y);

/** All beads behind `bead` turned round it by a quarter, to the left (1) or right (−1); null if the thread would cross itself. */
export function turned(cells: Cells, bead: number, way: 1 | -1): Cells | null {
  const [x, y] = cells[bead];
  const next = cells.map(([u, v], i): Cell => (i <= bead ? [u, v] : [x - way * (v - y), y + way * (u - x)]));
  return new Set(next.map(([u, v]) => key(u, v))).size === next.length ? next : null;
}

/** One bead at a corner flipped to the corner opposite; null where that cannot be. */
export function flipped(cells: Cells, bead: number): Cells | null {
  if (!(bead > 0 && bead < cells.length - 1)) return null;
  const [before, own, after] = [cells[bead - 1], cells[bead], cells[bead + 1]];
  const next: Cell = [before[0] + after[0] - own[0], before[1] + after[1] - own[1]];
  return taken(cells, next) ? null : cells.map((cell, i) => (i === bead ? next : cell));
}

/** `bead` and the next swung to the other side of the two they hang between, if those lie side by side. */
function cranked(cells: Cells, bead: number): Cells | null {
  const [a, u, v, c] = cells.slice(bead - 1, bead + 3);
  if (Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) !== 1) return null;
  const first: Cell = [2 * a[0] - u[0], 2 * a[1] - u[1]];
  const second: Cell = [2 * c[0] - v[0], 2 * c[1] - v[1]];
  if (taken(cells, first) || taken(cells, second)) return null;
  return cells.map((cell, i) => (i === bead ? first : i === bead + 1 ? second : cell));
}

/** Every shape laid bead by bead: how many have 0, 1, 2 … contacts. */
function shapes(beads: Beads): number[] {
  const kinds = THREADS[beads];
  const counts = Array<number>(beads + 1).fill(0);
  const at = new Map([
    [key(0, 0), 0],
    [key(1, 0), 1],
  ]);
  const goOn = (i: number, x: number, y: number, now: number, bent: boolean) => {
    if (i === beads) {
      counts[now] += 1;
      return;
    }
    for (const [dx, dy] of AROUND) {
      const [u, v] = [x + dx, y + dy];
      const cell = key(u, v);
      // The first bend goes up: its mirror image is the same shape.
      if ((dy < 0 && !bent) || at.has(cell)) continue;
      let more = 0;
      if (kinds[i] === "H") {
        for (const [ex, ey] of AROUND) {
          const j = at.get(key(u + ex, v + ey));
          if (j !== undefined && j < i - 1 && kinds[j] === "H") more += 1;
        }
      }
      at.set(cell, i);
      goOn(i + 1, u, v, now + more, bent || dy !== 0);
      at.delete(cell);
    }
  };
  goOn(2, 1, 0, 0, false);
  while (counts[counts.length - 1] === 0) counts.pop();
  return counts;
}

const known = new Map<Beads, readonly number[]>();

/** The shapes by their contacts, each thread counted once; the longest from the table. */
function countsOf(beads: Beads): readonly number[] {
  const counts = known.get(beads) ?? (beads <= LONGEST_COUNTED ? shapes(beads) : COUNTED);
  known.set(beads, counts);
  return counts;
}

/** The thread `steps` steps later; with `stop` only up to where it first has its most contacts. */
export function walk(setup: Setup, thread: Thread, steps: number, stop = false): Thread {
  check(setup);
  if (!Number.isInteger(steps) || steps < 0 || steps > MOST_STEPS) {
    throw new Error(`0 to ${MOST_STEPS} steps in one go`);
  }
  let state = thread.draw;
  // Mulberry32, as the site's other draws.
  const draw = () => {
    state = (state + STEP) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const { beads: n, temperature } = setup;
  const goal = countsOf(n).length - 1;
  let { cells, contacts, folded, first } = thread;
  let done = 0;
  while (done < steps && !(stop && first !== null)) {
    done += 1;
    const kind = draw();
    let next: Cells | null;
    if (kind < TURNS) {
      const bead = 1 + Math.floor(draw() * (n - 2));
      next = turned(cells, bead, draw() < 0.5 ? 1 : -1);
    } else if (kind < (1 + TURNS) / 2) next = flipped(cells, 1 + Math.floor(draw() * (n - 2)));
    else next = cranked(cells, 1 + Math.floor(draw() * (n - 3)));
    if (next) {
      const then = contactPairs(n, next).length;
      if (then >= contacts || draw() < Math.exp((then - contacts) / temperature)) {
        cells = next;
        contacts = then;
      }
    }
    if (contacts === goal) {
      folded += 1;
      first ??= thread.steps + done;
    }
  }
  return { cells, contacts, steps: thread.steps + done, folded, first, draw: state };
}

/** The thread laid by hand: no step of the draw, but a best fold counts as found. */
export function placed(setup: Setup, thread: Thread, cells: Cells): Thread {
  const contacts = contactPairs(setup.beads, cells).length;
  const found = contacts === countsOf(setup.beads).length - 1 && thread.first === null;
  return { ...thread, cells, contacts, first: found ? thread.steps : thread.first };
}

/** The share of the time in a best shape in the long run. Every shape but the straight one has a mirror image. */
export function share(beads: Beads, temperature: number): number {
  const counts = countsOf(beads);
  const weights = counts.map(
    (count, k) => (2 * count - (k === 0 ? 1 : 0)) * Math.exp((k - counts.length + 1) / temperature),
  );
  return weights[weights.length - 1] / weights.reduce((sum, w) => sum + w, 0);
}

/** A real protein: the powers of ten of its shapes, and of the years to try them all. */
export function levinthal(residues: number): [logShapes: number, logYears: number] {
  const logShapes = ANGLES * residues * Math.log10(POSITIONS);
  return [logShapes, logShapes - Math.log10(TRIED_PER_S * YEAR_S)];
}

/** The page's numbers for one thread and one real protein. */
export function figures(setup: Setup): FoldingFigures {
  check(setup);
  const counts = countsOf(setup.beads);
  const total = counts.reduce((sum, count) => sum + count, 0);
  const best = counts[counts.length - 1];
  const [log_shapes, log_years] = levinthal(setup.residues);
  const age = Math.log10(UNIVERSE_YEARS);
  let outlasts = FEWEST;
  while (levinthal(outlasts)[1] <= age) outlasts += 1;
  return {
    goal: counts.length - 1,
    total,
    best,
    counts,
    blind: (total + 1) / (best + 1),
    share: share(setup.beads, setup.temperature),
    log_shapes,
    log_years,
    outlasts,
  };
}
