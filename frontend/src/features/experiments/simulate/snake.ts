/**
 * The dice snake, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/snake.py` — the mean step, a path's
 * chance to land on a die, the exact chance that paths stay apart (the chain of
 * the gaps between them, for every row length at once), the card trick's
 * failure, how fast the chance to stay apart falls, the seeded generator
 * (Mulberry32), a row thrown, a path through it, where the paths meet, and a
 * run of rows counted — held to it by `simulate.test.ts`.
 *
 * Why here: the page throws a row, or a thousand, at a press, and draws the
 * chance against the row's length for every start the reader ticks. The
 * generator works on 32-bit integers (`Math.imul`, `>>>`), so a seed gives the
 * same row here as in the engine, bit for bit. There is no route; a change is
 * made in Python first. Not ported: the exhibit's row, starts and seed, which
 * come with the defaults the page fetches, and the longest row, which only
 * the engine's refusals need (the page's slider stops well short of it).
 */

/** The dice the page offers, by their faces. */
export const DICE = [4, 6, 8, 10, 12] as const;
/** The most rows of one run. */
export const MOST_ROWS = 10_000;
/** The row's length at which `fade` reads the chance to stay apart falling. */
export const FADE_AT = 150;

/** How far a path steps on average: the mean face, (s + 1)/2. */
export function meanStep(sides: number): number {
  return (sides + 1) / 2;
}

/** The chance a path from the first die lands on die `die`: u₁ = 1, uₙ = (1/s)·Σ uₙ₋ₐ. */
export function landing(die: number, sides: number): number {
  const u = [1];
  for (let n = 2; n <= die; n++) {
    let sum = 0;
    for (let a = 1; a <= sides; a++) if (n - a >= 1) sum += u[n - 1 - a];
    u.push(sum / sides);
  }
  return u[die - 1];
}

/** The farthest offset in `mask`: bit k − 1 is the offset k. */
function top(mask: number): number {
  return 32 - Math.clz32(mask);
}

/** Where the last path's step by a = 1 … s takes the paths at the offsets in `mask`:
 *  how many dice the front one gains, and the offsets after it (0 when every path is one). */
function moves(mask: number, sides: number): [number, number][] {
  const far = top(mask);
  const out: [number, number][] = [];
  for (let a = 1; a <= sides; a++) {
    const grow = Math.max(0, a - far);
    const stand = mask | (1 << (a - 1));
    const low = top(stand & -stand);
    out.push([grow, (stand & ~(1 << (low - 1))) >> low]);
  }
  return out;
}

/** The chance the paths at the offsets `start` stay apart, the front one 0 … `ahead` dice from the end. */
function table(start: number, sides: number, ahead: number): number[] {
  const steps = new Map<number, [number, number][]>();
  const todo = [start];
  while (todo.length > 0) {
    const mask = todo.pop()!;
    if (steps.has(mask)) continue;
    const m = moves(mask, sides);
    steps.set(mask, m);
    for (const [, rest] of m) if (rest !== 0 && !steps.has(rest)) todo.push(rest);
  }
  // Python's `sorted(..., key=_top)` is stable over the dict's insertion order; so is this sort.
  const order = [...steps.keys()].sort((a, b) => top(a) - top(b));
  const rows: Map<number, number>[] = [];
  for (let m = 0; m <= ahead; m++) {
    const here = new Map<number, number>();
    for (const mask of order) {
      let total = 0;
      for (const [grow, rest] of steps.get(mask)!) {
        if (grow > m) total += 1;
        else if (rest !== 0) total += (grow === 0 ? here : rows[m - grow]).get(rest)!;
      }
      here.set(mask, total / sides);
    }
    rows.push(here);
  }
  return rows.map((row) => row.get(start)!);
}

/** The starts in order, each once. */
function ordered(starts: readonly number[]): number[] {
  return [...new Set(starts)].sort((a, b) => a - b);
}

/** The chance the paths from `starts` do not all end on the same die, for every row from
 *  max(starts) to `most` dice. */
export function apartCurve(starts: readonly number[], sides: number, most: number): number[] {
  const s = ordered(starts);
  const far = s[s.length - 1];
  if (s.length === 1) return Array.from({ length: most - far + 1 }, () => 0);
  let mask = 0;
  for (const x of s.slice(1)) mask |= 1 << (x - s[0] - 1);
  return table(mask, sides, most - far);
}

/** The chance the paths from `starts` in a row of `dice` dice do not all end on the same die. */
export function apart(starts: readonly number[], dice: number, sides: number): number {
  const curve = apartCurve(starts, sides, dice);
  return curve[curve.length - 1];
}

/** The card trick's chance of failing, for rows of `sides` to `most` dice: the magician on the
 *  first die, the visitor on one of the first `sides` drawn at random. */
export function magicianMisses(sides: number, most: number): number[] {
  const curves: number[][] = [];
  for (let start = 2; start <= sides; start++) curves.push(apartCurve([1, start], sides, most));
  const out: number[] = [];
  for (let n = sides; n <= most; n++) {
    let sum = 0;
    curves.forEach((c, k) => (sum += c[n - (k + 2)]));
    out.push(sum / sides);
  }
  return out;
}

/** How fast the chance to stay apart falls with the row's length, per die: −ln(q_(N+1)/q_N) at FADE_AT. */
export function fade(sides: number): number {
  const q = apartCurve([1, 2], sides, FADE_AT + 1);
  return -Math.log(q[q.length - 1] / q[q.length - 2]);
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A row of `dice` dice of `sides` faces from `seed`: die i shows ⌊s·uᵢ⌋ + 1. */
export function throwRow(dice: number, sides: number, seed: number): number[] {
  const next = draws(seed);
  return Array.from({ length: dice }, () => Math.floor(next() * sides) + 1);
}

/** The dice a path from `start` lands on, counted from 1, up to its last die. */
export function path(faces: readonly number[], start: number): number[] {
  const out = [start];
  while (out[out.length - 1] + faces[out[out.length - 1] - 1] <= faces.length) {
    out.push(out[out.length - 1] + faces[out[out.length - 1] - 1]);
  }
  return out;
}

/** The first die every path from `starts` lands on, or null where they do not all end on the same die. */
export function meeting(faces: readonly number[], starts: readonly number[]): number | null {
  let common = new Set(path(faces, starts[0]));
  for (const start of starts.slice(1)) {
    const mine = new Set(path(faces, start));
    common = new Set([...common].filter((die) => mine.has(die)));
  }
  return common.size > 0 ? Math.min(...common) : null;
}

/** In how many of `rows` rows, thrown from the seeds seed, seed + 1, …, every path from `starts`
 *  ends on the same die. */
export function tally(dice: number, sides: number, starts: readonly number[], rows: number, seed: number): number {
  const s = ordered(starts);
  let met = 0;
  for (let k = 0; k < rows; k++) if (meeting(throwRow(dice, sides, (seed + k) >>> 0), s) !== null) met += 1;
  return met;
}
