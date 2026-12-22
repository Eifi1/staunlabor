/**
 * A machine that learns from its mistakes, in the browser: a line-for-line port
 * of `backend/staunlabor/domain/experiments/perceptron.py` — the boards, the
 * order, the lesson dot by dot, the margin and Novikoff's limit, the dots never
 * taught and the second layer set by hand — held to it by `simulate.test.ts`.
 *
 * Why here: the reader sets dots and watches the line jump, up to a thousand
 * dots a second. Dots and weights are whole parts of a unit, so both sides find
 * the same mistakes to the last one; only the margin needs quotients and a
 * root. A change to the model is made in Python first.
 */

/** Whole parts east and north, and the colour, +1 or −1. */
export type Dot = readonly [number, number, number];
/** w1 and w2, and b; in steps, the parts still in them. */
type Weights = readonly [number, number, number];
type Vector = readonly [number, number, number];
export type BoardName = "rule" | "own" | "corners" | "iris" | "mixed";

export const BOARDS: readonly BoardName[] = ["rule", "own", "corners", "iris", "mixed"];
export const LEAST_DOTS = 2;
export const MOST_DOTS = 100;
export const LEAST_GAP = 0.05;
export const MOST_GAP = 0.4;
export const SIDE = 1.5;
export const MOST_OWN = 40;
export const OWN_PER = 20;
export const FRESH = 1000;
const CURVE_DOTS = [2, 5, 10, 20, 50, 100] as const;
const CURVE_BOARDS = 100;
export const ROUNDS = 40;
export const OWN: readonly Dot[] = [
  [-20, 6, -1],
  [-6, 22, -1],
  [2, 3, 1],
  [12, 19, -1],
  [-4, -17, 1],
  [21, -9, 1],
];
export const CORNERS: readonly Dot[] = [
  [0, 0, -1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, -1],
];
const LENGTHS =
  "5114 4914 4713 4615 5014 5417 4614 5015 4414 4915 5415 4816 4814 4311 5812 5715 5413 5114 5717 5115 " +
  "5417 5115 4610 5117 4819 5016 5016 5215 5214 4716 4816 5415 5215 5514 4915 5012 5513 4915 4413 5115 " +
  "5013 4513 4413 5016 5119 4814 5116 4614 5315 5014 7047 6445 6949 5540 6546 5745 6347 4933 6646 5239 " +
  "5035 5942 6040 6147 5636 6744 5645 5841 6245 5639 5948 6140 6349 6147 6443 6644 6848 6750 6045 5735 " +
  "5538 5537 5839 6051 5445 6045 6747 6344 5641 5540 5544 6146 5840 5033 5642 5742 5742 6243 5130 5741";
const WIDTHS =
  "3214 3215 3115 2313 2815 2813 3316 2410 2913 2714 2010 3015 2210 2914 2913 3114 3015 2710 2215 2511 " +
  "3218 2813 2515 2812 2913 3014 2814 3017 2915 2610 2411 2410 2712 2716 3015 3416 3115 2313 3013 2513 " +
  "2612 3014 2612 2310 2713 3012 2913 2913 2511 2813 3325 2719 3021 2918 3022 3021 2517 2918 2518 3625 " +
  "3220 2719 3021 2520 2824 3223 3018 3822 2623 2215 3223 2820 2820 2718 3321 3218 2818 3018 2821 3016 " +
  "2819 3820 2822 2815 2614 3023 3424 3118 3018 3121 3124 3123 2719 3223 3325 3023 2519 3020 3423 3018";
const STEP = 0x6d2b79f5;
const ALIKE = 1e-10;
const TOUCHES = 1e-9;

/** The engine's `Board`: the dots, `per` parts to a unit, and the hidden line that coloured them. */
export interface Board {
  per: number;
  dots: readonly Dot[];
  rule: Weights | null;
}

/** The engine's `Lesson`: how far the machine is. */
export interface Lesson {
  weights: Weights;
  before: Weights;
  next: number;
  looks: number;
  mistakes: number;
  streak: number;
  rounds: number;
  tail: readonly number[];
  last: number | null;
  missed: boolean;
}

export const BEGIN: Lesson = {
  weights: [0, 0, 0],
  before: [0, 0, 0],
  next: 0,
  looks: 0,
  mistakes: 0,
  streak: 0,
  rounds: 0,
  tail: [],
  last: null,
  missed: false,
};

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function thrown(n: number, gap: number, seed: number): Board {
  const [per, reach] = [100, 150];
  let index = 0;
  const within = (most: number) => Math.floor((2 * most + 1) * draw(seed, index++)) - most;
  let [a, b] = [0, 0];
  do [a, b] = [within(100), within(100)];
  while (a * a + b * b < 2500 || a * a + b * b > 10_000);
  const [east, north] = [within(60), within(60)];
  const c = -(a * east + b * north);
  const least = gap * per * Math.sqrt(a * a + b * b);
  // By place, so that no two lie on one another: a dot never taught must not lie on one that was.
  const dots = new Map<string, Dot>();
  while (dots.size < n) {
    const [x, y] = [within(reach), within(reach)];
    const side = a * x + b * y + c;
    if (Math.abs(side) >= least) dots.set(`${x},${y}`, [x, y, side > 0 ? 1 : -1]);
  }
  return { per, dots: [...dots.values()], rule: [a * per, b * per, c] };
}

function flowers(table: string): Board {
  const first = table === WIDTHS ? 1 : -1;
  const dots = table
    .split(" ")
    .map((pair, k): Dot => [Number(pair.slice(0, 2)), Number(pair.slice(2)), k < 50 ? first : -first]);
  return { per: 10, dots, rule: null };
}

/** A board by its name; `n`, `gap` and `seed` count for the rule board alone. */
export function board(name: BoardName, n: number, gap: number, seed: number): Board {
  if (!BOARDS.includes(name)) throw new Error("no such board");
  if (!(n >= LEAST_DOTS && n <= MOST_DOTS))
    throw new Error(`the rule board teaches ${LEAST_DOTS} to ${MOST_DOTS} dots`);
  if (!(gap >= LEAST_GAP && gap <= MOST_GAP))
    throw new Error(`the dots stay ${LEAST_GAP} to ${MOST_GAP} away from the line`);
  if (!(seed >= 0 && seed < 2 ** 32)) throw new Error("a seed is a whole number of 32 bits");
  if (name === "rule") return thrown(n, gap, seed);
  if (name === "own") return own(OWN);
  if (name === "corners") return { per: 1, dots: CORNERS, rule: null };
  return flowers(name === "iris" ? LENGTHS : WIDTHS);
}

/** A board of the reader's dots. */
export function own(dots: readonly Dot[]): Board {
  const reach = Math.round(SIDE * OWN_PER);
  if (dots.length > MOST_OWN) throw new Error(`an own board has at most ${MOST_OWN} dots`);
  if (dots.some(([x, y, c]) => Math.max(Math.abs(x), Math.abs(y)) > reach || Math.abs(c) !== 1))
    throw new Error("a dot lies on the board and has one of two colours");
  return { per: OWN_PER, dots, rule: null };
}

/** The order the dots are shown in: as they come for seed 0, else shuffled. */
export function order(n: number, seed: number): readonly number[] {
  const row = Array.from({ length: n }, (_, k) => k);
  if (!seed) return row;
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor((i + 1) * draw(seed, n - 1 - i));
    [row[i], row[j]] = [row[j], row[i]];
  }
  return row;
}

/** `w1·x1 + w2·x2 + b` for a dot, in whole parts of parts; the sign is the colour said. */
const score = (at: Board, w: Weights, x: number, y: number) => w[0] * x + w[1] * y + w[2] * at.per;

/** The weights in units, learnt in steps of `step`. */
export function shown(at: Board, [w1, w2, b]: Weights, step: number): Vector {
  if (!(step > 0 && step <= 10)) throw new Error("a step is above 0 and at most 10");
  return [(step * w1) / at.per, (step * w2) / at.per, (step * b) / at.per];
}

function look(at: Board, row: readonly number[], lesson: Lesson): Lesson {
  const k = row[lesson.next];
  const [x, y, colour] = at.dots[k];
  const { weights } = lesson;
  const missed = score(at, weights, x, y) >= 0 !== colour > 0;
  const fresh = lesson.next === 0 || !lesson.tail.length;
  const tail = fresh ? [...lesson.tail, 0].slice(-ROUNDS) : [...lesson.tail];
  tail[tail.length - 1] += Number(missed);
  const [w1, w2, b] = weights;
  return {
    weights: missed ? [w1 + colour * x, w2 + colour * y, b + colour * at.per] : weights,
    before: weights,
    next: (lesson.next + 1) % row.length,
    looks: lesson.looks + 1,
    mistakes: lesson.mistakes + Number(missed),
    streak: missed ? 0 : lesson.streak + 1,
    rounds: lesson.rounds + Number(fresh),
    tail,
    last: k,
    missed,
  };
}

/** Whether it has got every dot right, one after the other; never on an empty board. */
export function done(at: Board, lesson: Lesson): boolean {
  return at.dots.length > 0 && lesson.streak >= at.dots.length;
}

/** Up to `looks` more dots, fewer once all are right or, if asked, at the next mistake. */
export function goOn(at: Board, row: readonly number[], lesson: Lesson, looks: number, toMistake = false): Lesson {
  if (row.length !== at.dots.length || new Set(row).size !== row.length || row.some((k) => !(k in at.dots)))
    throw new Error("the order holds every dot of the board once");
  let now = lesson;
  for (let k = 0; k < looks && at.dots.length && !done(at, now); k++) {
    now = look(at, row, now);
    if (toMistake && now.missed) break;
  }
  return now;
}

/** The lesson after a dot joined the board's end: what was learnt stays, but nothing is right in a row. */
export function joined(lesson: Lesson): Lesson {
  return { ...lesson, streak: 0, last: null, missed: false };
}

/** How many of `dots` the weights give their colour. */
export function rightOn(at: Board, weights: Weights, dots: readonly Dot[]): number {
  return dots.filter(([x, y, colour]) => score(at, weights, x, y) >= 0 === colour > 0).length;
}

/** The `FRESH` dots of a rule board that are never taught: those thrown after the most it teaches. */
export function fresh(gap: number, seed: number): readonly Dot[] {
  return thrown(MOST_DOTS + FRESH, gap, seed).dots.slice(MOST_DOTS);
}

/** How many dots were taught, and the share of fresh dots then right, %, averaged over `CURVE_BOARDS` boards. */
export function curve(gap: number): [number, number][] {
  const right = CURVE_DOTS.map(() => 0);
  for (let seed = 1; seed <= CURVE_BOARDS; seed++) {
    const whole = thrown(MOST_DOTS + FRESH, gap, seed);
    const unseen = whole.dots.slice(MOST_DOTS);
    CURVE_DOTS.forEach((n, k) => {
      const taught: Board = { ...whole, dots: whole.dots.slice(0, n) };
      const row = order(n, 0);
      let lesson = BEGIN;
      while (!done(taught, lesson)) lesson = goOn(taught, row, lesson, 1000);
      right[k] += rightOn(whole, lesson.weights, unseen);
    });
  }
  return CURVE_DOTS.map((n, k) => [n, (100 * right[k]) / (FRESH * CURVE_BOARDS)]);
}

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Every dot with a 1 as its third number, turned round if its colour is −1, in units. */
const signed = (at: Board) => at.dots.map(([x, y, c]): Vector => [(c * x) / at.per, (c * y) / at.per, c]);

interface Flat {
  square: number;
  point: Vector;
  corners: Vector[];
}

/** The point nearest the origin on the flat through the corners, if it lies between them. */
function nearestFlat(corners: readonly Vector[]): Flat | null {
  const r = corners.length;
  const rows = corners.map((a) => [...corners.map((b) => dot(a, b)), 1, 0]);
  rows.push([...corners.map(() => 1), 0, 1]);
  for (let i = 0; i <= r; i++) {
    let j = i;
    for (let q = i; q <= r; q++) if (Math.abs(rows[q][i]) > Math.abs(rows[j][i])) j = q;
    if (Math.abs(rows[j][i]) < 1e-13) return null;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    for (let q = 0; q <= r; q++) {
      if (q === i) continue;
      const f = rows[q][i] / rows[i][i];
      rows[q] = rows[q].map((u, k) => u - f * rows[i][k]);
    }
  }
  const shares = corners.map((_, i) => rows[i][r + 1] / rows[i][i]);
  if (shares.some((share) => share < 0)) return null;
  const along = (axis: 0 | 1 | 2) => corners.reduce((sum, v, k) => sum + shares[k] * v[axis], 0);
  const point: Vector = [along(0), along(1), along(2)];
  return { square: dot(point, point), point, corners: corners.filter((_, k) => shares[k] > 0) };
}

/** `γ`: how far every dot lies on its right side of the best line there is; 0 if no line has them all right. */
export function margin(at: Board): number {
  const all = signed(at);
  let corners = all.slice(0, 1);
  let square = 0;
  for (let round = 0; all.length && round < 200; round++) {
    let best: Flat | null = null;
    for (let mask = 1; mask < 2 ** corners.length; mask++) {
      const flat = nearestFlat(corners.filter((_, k) => (mask >> k) & 1));
      if (flat && (!best || flat.square < best.square)) best = flat;
    }
    if (!best || best.square < TOUCHES) return 0;
    const { point } = best;
    ({ square, corners } = best);
    const next = all.reduce((least, z) => (dot(z, point) < dot(least, point) ? z : least));
    if (dot(next, point) >= square - ALIKE) break;
    corners = [...corners, next];
  }
  return Math.sqrt(square);
}

/** `R`: the length of the longest dot, taken as `(x1, x2, 1)`. */
export function reach(at: Board): number {
  return Math.sqrt(Math.max(...signed(at).map((z) => dot(z, z))));
}

/** Novikoff's `(R/γ)²`, the most mistakes from weights of nought, in any order; null if no line parts the colours. */
export function most(at: Board): number | null {
  const gamma = margin(at);
  return gamma ? (reach(at) / gamma) ** 2 : null;
}

/** How long the weights are, in units and steps of 1, after each of the first `mistakes`. */
export function lengths(at: Board, row: readonly number[], mistakes: number): number[] {
  const found: number[] = [];
  let lesson = BEGIN;
  while (found.length < mistakes) {
    lesson = goOn(at, row, lesson, row.length, true);
    if (done(at, lesson)) break;
    const w = shown(at, lesson.weights, 1);
    found.push(Math.sqrt(dot(w, w)));
  }
  return found;
}

/** Two machines side by side and a third that looks at them, set by hand: "at least one", "not both", "both of these". */
export const FIRST: Vector = [1, 1, -0.5];
export const SECOND: Vector = [-1, -1, 1.5];
export const LAST: Vector = [1, 1, -1.5];

const fires = (w: Vector, x1: number, x2: number) => (w[0] * x1 + w[1] * x2 + w[2] >= 0 ? 1 : 0);

/** What the two of the first layer and the last one say, 1 or 0, for a dot in units. */
export function layered(x1: number, x2: number): [number, number, number] {
  const [first, second] = [fires(FIRST, x1, x2), fires(SECOND, x1, x2)];
  return [first, second, fires(LAST, first, second)];
}
