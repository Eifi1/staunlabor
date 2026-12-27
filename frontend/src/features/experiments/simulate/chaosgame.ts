/**
 * The chaos game, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/chaos_game.py`, the jumps, the
 * page's figures and the fern, held to it by `simulate.test.ts`.
 *
 * Why here: thousands of points are drawn while the reader looks on. The draws are the site's Mulberry32. Lengths are in the
 * polygon's circumradius, its centre at 0, y upwards. A change to the model is made in Python first.
 */

type Range = readonly [number, number];
export type Draw = "free" | "no_repeat" | "in_turn";
type Contact = "overlap" | "touch" | "apart";

const SIDES: Range = [3, 6];
export const SHARE: Range = [0.4, 0.8];
export const POINTS: Range = [0, 10_000];
export const DRAWS: readonly Draw[] = ["free", "no_repeat", "in_turn"];
/** How many jumps deep the small copies are counted. */
export const DEPTH = 5;
/** Copies closer to touching than this count as touching. */
const NEAR = 5e-4;
/** Barnsley's fern, a rule a line: a, b, c, d of the matrix, the shift upwards, and the rule's chance. */
export const FERN: readonly (readonly [number, number, number, number, number, number])[] = [
  [0, 0, 0, 0.16, 0, 0.01],
  [0.85, 0.04, -0.04, 0.85, 1.6, 0.85],
  [0.2, -0.26, 0.23, 0.22, 1.6, 0.07],
  [-0.15, 0.28, 0.26, 0.24, 0.44, 0.07],
];

/** The engine's `Setup`: the polygon's corners, the share of the way that is jumped, how the next corner is found, how many jumps
 *  are done, and the draws' seed. */
export interface Setup {
  sides: number;
  share: number;
  draw: Draw;
  points: number;
  seed: number;
}

/** The engine's `Jump`: where a jump landed, and the corner it went for (in the fern: the rule), counted from 0. */
export interface Jump {
  x: number;
  y: number;
  corner: number;
}

/** The engine's `Figures`: how the copies lie and at which share they touch, the figure's dimension, the small copies, how many of
 *  them are found and what area they cover, what is left of the start, and the last place's distance to its corner, in sides. */
export interface ChaosgameFigures {
  touch_share: number;
  contact: Contact;
  dimension: number | null;
  tiles: number;
  hit: number;
  covered: number | null;
  memory: number;
  corner_gap: number | null;
}

const whole = (value: number, [low, high]: Range) => Number.isInteger(value) && value >= low && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (!whole(s.sides, SIDES)) throw new Error("the polygon has 3 to 6 corners");
  if (!(s.share >= SHARE[0] && s.share <= SHARE[1])) throw new Error("a jump covers 0.4 to 0.8 of the way");
  if (!DRAWS.includes(s.draw)) throw new Error("the corners are drawn free, never twice running, or in turn");
  if (!whole(s.points, POINTS)) throw new Error("0 to 10000 jumps are done");
  if (!whole(s.seed, [0, 0xffffffff])) throw new Error("the seed is a whole number of 32 bits");
}

/** The site's generator, mulberry32: numbers from 0 to 1. */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The polygon's corners, counter-clockwise: the first at the top, or the square's and with it its side level. */
export function corners(sides: number): (readonly [number, number])[] {
  const first = 90 + (sides === 4 ? 45 : 0);
  return Array.from({ length: sides }, (_, n) => {
    const turn = ((first + (360 * n) / sides) * Math.PI) / 180;
    return [Math.cos(turn), Math.sin(turn)] as const;
  });
}

function touchShare(sides: number): number {
  let widest = 0;
  for (let span = 1; span < sides; span += 2) widest = Math.max(widest, Math.sin((Math.PI * span) / sides));
  const width = widest / Math.sin(Math.PI / sides);
  return width / (width + 1);
}

function nextCorner(s: Setup, last: number | null, n: number, chance: number): number {
  if (s.draw === "in_turn") return n % s.sides;
  if (s.draw === "free" || last === null) return Math.floor(chance * s.sides);
  return (last + 1 + Math.floor(chance * (s.sides - 1))) % s.sides;
}

/** Every place landed on, in order; the start itself is not among them. */
export function jumps(s: Setup): Jump[] {
  check(s);
  const draw = mulberry(s.seed);
  const at = corners(s.sides);
  let [x, y] = [0, 0];
  let corner: number | null = null;
  const done: Jump[] = [];
  for (let n = 0; n < s.points; n += 1) {
    corner = nextCorner(s, corner, n, draw());
    x += s.share * (at[corner][0] - x);
    y += s.share * (at[corner][1] - y);
    done.push({ x, y, corner });
  }
  return done;
}

function tilesOf(s: Setup): number {
  if (s.draw === "in_turn") return s.sides;
  return s.sides * (s.sides - (s.draw === "no_repeat" ? 1 : 0)) ** (DEPTH - 1);
}

/** How many different runs of `DEPTH` draws have come: each names one small copy. */
function hitOf(s: Setup, done: readonly Jump[]): number {
  const seen = new Set<number>();
  const names = s.sides ** DEPTH;
  let name = 0;
  done.forEach((jump, n) => {
    name = (name * s.sides + jump.corner) % names;
    if (n + 1 >= DEPTH) seen.add(name);
  });
  return seen.size;
}

function contactOf(off: number): Contact {
  if (Math.abs(off) <= NEAR) return "touch";
  return off > 0 ? "apart" : "overlap";
}

/** The page's numbers. */
export function figures(s: Setup): ChaosgameFigures {
  const done = jumps(s);
  const left = 1 - s.share;
  const touch = touchShare(s.sides);
  const contact = contactOf(s.share - touch);
  const tiles = tilesOf(s);
  const lace = contact !== "overlap" && s.draw !== "in_turn";
  const ways = s.sides - (s.draw === "no_repeat" ? 1 : 0);
  let gap: number | null = null;
  if (done.length > 0) {
    const at = corners(s.sides);
    const last = done[done.length - 1];
    const [cx, cy] = at[last.corner];
    gap = Math.hypot(last.x - cx, last.y - cy) / Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]);
  }
  return {
    touch_share: touch,
    contact,
    dimension: lace ? Math.log(ways) / Math.log(1 / left) : null,
    tiles,
    hit: hitOf(s, done),
    covered: lace ? tiles * left ** (2 * DEPTH) : null,
    memory: left ** s.points,
    corner_gap: gap,
  };
}

/** The same game by the fern's four rules, from the foot of its stem; `corner` is the rule drawn. */
export function fern(points: number, seed: number): Jump[] {
  const draw = mulberry(seed);
  let [x, y] = [0, 0];
  const done: Jump[] = [];
  for (let n = 0; n < points; n += 1) {
    let chance = draw();
    let rule = 0;
    while (rule < FERN.length - 1 && chance >= FERN[rule][5]) {
      chance -= FERN[rule][5];
      rule += 1;
    }
    const [a, b, c, d, up] = FERN[rule];
    [x, y] = [a * x + b * y, c * x + d * y + up];
    done.push({ x, y, corner: rule });
  }
  return done;
}
