/**
 * The browser's port of the golden ratio, measured (`domain/experiments/golden_ratio.py`, the page `goldenratio`), held to it by
 * `simulate.test.ts`: the lengths of a pentagram, of the Parthenon's front and of sticks drawn by lot, the ratio of every pair,
 * which of them hit the ratio looked for, and how many hits chance alone would give.
 *
 * Why here: the drawing follows the tolerance at once. No time loop; the draw (Mulberry32) works on 32-bit integers and gives the
 * engine's sticks bit for bit. A change to the model is made in Python first.
 */

export type Thing = "pentagram" | "parthenon" | "sticks";
export type Target = "root2" | "threehalves" | "phi" | "root3" | "two";

const THINGS: readonly Thing[] = ["pentagram", "parthenon", "sticks"];
/** The ratios one can look for. */
export const TARGETS: Readonly<Record<Target, number>> = {
  root2: Math.sqrt(2),
  threehalves: 1.5,
  phi: (1 + Math.sqrt(5)) / 2,
  root3: Math.sqrt(3),
  two: 2,
};

const FOOT_M = 0.3048;
/** The front's heights above the ground, feet: the ground, the top step, the columns' top, the beams' upper edge, the apex. */
export const LEVELS_FT: readonly number[] = [0, 6, 40, 6 + 45 + 1 / 12, 65];
/** Its widths, feet: the lowest step, the top step, a column, the gap between two columns. */
export const WIDTHS_FT: readonly number[] = [111, 101 + 3.75 / 12, 6, 8];

export const STICKS_MIN = 2;
export const STICKS_MAX = 20;
export const TOLERANCE_MIN = 0.01;
export const TOLERANCE_MAX = 10;
export const SEED_MAX = 9999;

export type Point = readonly [number, number];
type Pair = readonly [number, number];

/** The engine's `Setup`. */
export interface Setup {
  thing: Thing;
  sticks: number;
  seed: number;
  target: Target;
  tolerance_pct: number;
  first: number;
  second: number;
}

/** The engine's `RatioFigures`. */
export interface RatioFigures {
  lengths: number[];
  ratios: number[];
  hits: Pair[];
  ratio: number;
  off_pct: number;
  expected: number;
}

const whole = (value: number, least: number, most: number) =>
  Number.isInteger(value) && value >= least && value <= most;

function check(s: Setup): void {
  if (!THINGS.includes(s.thing)) throw new Error("one measures the pentagram, the Parthenon or the sticks");
  if (!Object.hasOwn(TARGETS, s.target)) throw new Error("the ratio looked for is one of the page's five");
  if (!whole(s.sticks, STICKS_MIN, STICKS_MAX)) throw new Error("there are 2 to 20 sticks");
  if (!whole(s.seed, 0, SEED_MAX)) throw new Error("the draw is numbered 0 to 9999");
  if (!(s.tolerance_pct >= TOLERANCE_MIN && s.tolerance_pct <= TOLERANCE_MAX)) {
    throw new Error("the tolerance is 0.01 to 10 percent");
  }
}

/** Every two places among `many`, the lower first: (0, 1), (0, 2) … (1, 2) … */
export const pairsOf = (many: number): Pair[] =>
  Array.from({ length: many }, (_, i) => Array.from({ length: many - 1 - i }, (_, k): Pair => [i, i + 1 + k])).flat();

const between = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(bx - ax, by - ay);

/** Where the line from corner 0 to corner 2 meets the one from corner 1 to `other`. */
function crossing(corners: readonly Point[], other: number): Point {
  const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = [corners[0], corners[2], corners[1], corners[other]];
  const [ux, uy, vx, vy] = [bx - ax, by - ay, dx - cx, dy - cy];
  const along = ((cx - ax) * vy - (cy - ay) * vx) / (ux * vy - uy * vx);
  return [ax + along * ux, ay + along * uy];
}

/** The five corners, the first on top and on clockwise, of a pentagram whose lines are 1 long, and the two points where the line
 *  from the first corner to the third is cut: the one near the first corner and the far one. */
export function pentagram(): { corners: Point[]; near: Point; far: Point } {
  const radius = 0.5 / Math.sin((72 * Math.PI) / 180);
  const corners = Array.from({ length: 5 }, (_, k): Point => {
    const turn = (72 * k * Math.PI) / 180;
    return [radius * Math.sin(turn), -radius * Math.cos(turn)];
  });
  return { corners, near: crossing(corners, 4), far: crossing(corners, 3) };
}

/** `sticks` lengths above 0 and up to 1, every one alike, by Mulberry32. */
function drawn(sticks: number, seed: number): number[] {
  let state = seed;
  return Array.from({ length: sticks }, () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return 1 - ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  });
}

/** The lengths of the thing: the pentagram's in units of its line, the Parthenon's and the sticks' in metres. */
function lengthsOf({ thing, sticks, seed }: Setup): number[] {
  if (thing === "sticks") return drawn(sticks, seed);
  if (thing === "parthenon") {
    const heights = pairsOf(LEVELS_FT.length).map(([low, high]) => LEVELS_FT[high] - LEVELS_FT[low]);
    return [...WIDTHS_FT, ...heights].map((feet) => FOOT_M * feet);
  }
  const { corners, near, far } = pentagram();
  return [between(corners[0], corners[2]), between(corners[0], far), between(corners[0], near), between(near, far)];
}

/** The longer of two lengths over the shorter. */
export const ratioOf = (a: number, b: number) => Math.max(a, b) / Math.min(a, b);

/** The chance that two sticks drawn by lot hit `target`. */
export function chance(target: Target, tolerancePct: number): number {
  const share = tolerancePct / 100;
  return (2 * share) / (TARGETS[target] * (1 - share * share));
}

/** The page's numbers for `s`. */
export function figures(s: Setup): RatioFigures {
  check(s);
  const lengths = lengthsOf(s);
  const last = lengths.length - 1;
  if (!whole(s.first, 0, last) || !whole(s.second, 0, last) || s.first === s.second) {
    throw new Error("the two lengths shown are two of the thing's");
  }
  const pairs = pairsOf(lengths.length);
  const ratios = pairs.map(([i, j]) => ratioOf(lengths[i], lengths[j]));
  const lookedFor = TARGETS[s.target];
  const shown = ratioOf(lengths[s.first], lengths[s.second]);
  return {
    lengths,
    ratios,
    hits: pairs.filter((_, k) => 100 * Math.abs(ratios[k] / lookedFor - 1) <= s.tolerance_pct),
    ratio: shown,
    off_pct: 100 * (shown / lookedFor - 1),
    expected: pairs.length * chance(s.target, s.tolerance_pct),
  };
}
