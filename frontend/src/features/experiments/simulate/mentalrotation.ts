/**
 * Turning in the head, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mental_rotation.py` — the time of a pair, the ten cubes as they are drawn, the
 * visitor's run and the line through his times — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor's own times never leave the page, and the drawing turns at the screen's pace. The draws are the
 * site's Mulberry32 (`./stroop`), so a seed gives the same run here as in the engine. There is no route; a change to the
 * model is made in Python first.
 */

import { draw } from "./stroop";

export const START_1971_S = 1.0;
export const HALF_TURN_1971_S = [4.0, 6.0];
export const ANGLES_2015 = [0.0, 50.0, 100.0, 150.0];
export const TIMES_2015_S = [1.801, 2.415, 3.026, 3.191];
export const SPREAD_2015_S = [0.077, 0.106, 0.12, 0.117];
export const SHAPES = ["yyxxyyyZZ", "yxxYYYzzz", "xYYYXXXzz", "yzzzyyyxx", "yXXyyyZZZ"];
export const REPEATS = [3, 6];
export const PRACTICE = 4;

const EYE_DEG = 25;
const MIRROR_S = 1;
const ANGLES = [0, 60, 120, 180];
const YAWS = Array.from({ length: 12 }, (_, k) => 15 + 30 * k);
const FEWEST = 6;
const MASK = 0xffffffff;
const LAMP: Point = [-0.35, 0.8, 0.49];
const AXES = "xyz";

type Point = [number, number, number];

/** The engine's `Pair`: which thing, mirrored or not, turned in space or in the sheet, by how much, and how fast it is
 *  turned back in the head, with the time for everything else. */
export interface Pair {
  shape: number;
  mirrored: boolean;
  in_depth: boolean;
  angle_deg: number;
  rate_deg_s: number;
  start_s: number;
}

/** The engine's `PairFigures`. */
export interface PairFigures {
  turn_s: number;
  answer_s: number;
  turn_share: number;
  half_turn_s: number;
  ms_a_degree: number;
  fitting: number;
}

/** The engine's `Face`: its corners in cubes, y up, its light and its cube's number. */
export interface Face {
  corners: [number, number][];
  light: number;
  cube: number;
}

/** The engine's `Trial`. */
export interface Trial {
  shape: number;
  mirrored: boolean;
  angle_deg: number;
  yaw_deg: number;
}

/** The engine's `Answer`. */
export interface Answer {
  angle_deg: number;
  mirrored: boolean;
  right: boolean;
  seconds: number;
}

/** The engine's `Line`: its start, a degree's cost and its error, and the rates it stands for. */
export interface Line {
  start_s: number;
  ms_a_degree: number;
  error_ms: number;
  rate: number | null;
  fastest: number | null;
  slowest: number | null;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;
const sum = (row: readonly number[]) => row.reduce((a, b) => a + b, 0);
const radians = (degrees: number) => (degrees * Math.PI) / 180;

function checkShape(shape: number): void {
  if (!Number.isInteger(shape) || !within(shape, 0, SHAPES.length - 1)) throw new Error("there are things 0 to 4");
}

/** The engine's `Pair.__post_init__`: the same bounds, the same refusals. */
function checkPair(p: Pair): void {
  checkShape(p.shape);
  if (!within(p.angle_deg, 0, 180)) throw new Error("the angle is 0 to 180 degrees");
  if (!within(p.rate_deg_s, 20, 300)) throw new Error("the rate is 20 to 300 degrees a second");
  if (!within(p.start_s, 0.3, 3)) throw new Error("everything but the turning takes 0.3 to 3 s");
}

// ── the things ───────────────────────────────────────────────────────────────

/** The ten cubes in their order; mirrored in the plane of the first two arms. */
function cubesOf(shape: number, mirrored: boolean): Point[] {
  const steps = [...SHAPES[shape]].map((step) => ({
    axis: AXES.indexOf(step.toLowerCase()),
    way: step === step.toLowerCase() ? 1 : -1,
  }));
  const first = steps[0].axis;
  const second = steps.find((step) => step.axis !== first)!.axis;
  const flipped = 3 - first - second;
  const at: Point = [0, 0, 0];
  return [
    [0, 0, 0],
    ...steps.map(({ axis, way }): Point => {
      at[axis] += mirrored && axis === flipped ? -way : way;
      return [...at];
    }),
  ];
}

/** The middle of the box around them, about which they are turned. */
function middleOf(cubes: readonly Point[]): Point {
  const middle = (k: number) => (Math.min(...cubes.map((c) => c[k])) + Math.max(...cubes.map((c) => c[k]))) / 2;
  return [middle(0), middle(1), middle(2)];
}

const ORDERS = [
  { order: [0, 1, 2], sign: 1 },
  { order: [0, 2, 1], sign: -1 },
  { order: [1, 0, 2], sign: -1 },
  { order: [1, 2, 0], sign: 1 },
  { order: [2, 0, 1], sign: 1 },
  { order: [2, 1, 0], sign: -1 },
];
const SIGNS = [1, -1].flatMap((a) => [1, -1].flatMap((b) => [1, -1].map((c) => [a, b, c])));

/** The most cubes of `others` that lie in `cubes` after one of the 24 turns of a cube and any shift. */
function bestFit(cubes: readonly Point[], others: readonly Point[]): number {
  let best = 0;
  for (const { order, sign } of ORDERS) {
    for (const signs of SIGNS) {
      if (signs[0] * signs[1] * signs[2] * sign !== 1) continue;
      const shifts = new Map<string, number>();
      for (const a of cubes) {
        for (const b of others) {
          const shift = a.map((value, k) => value - signs[k] * b[order[k]]).join();
          shifts.set(shift, (shifts.get(shift) ?? 0) + 1);
        }
      }
      best = Math.max(best, ...shifts.values());
    }
  }
  return best;
}

/** The page's numbers for `p`. */
export function figures(p: Pair): PairFigures {
  checkPair(p);
  const turn = p.angle_deg / p.rate_deg_s;
  const answer = p.start_s + turn + (p.mirrored ? MIRROR_S : 0);
  return {
    turn_s: turn,
    answer_s: answer,
    turn_share: turn / answer,
    half_turn_s: p.start_s + 180 / p.rate_deg_s,
    ms_a_degree: 1000 / p.rate_deg_s,
    fitting: bestFit(cubesOf(p.shape, false), cubesOf(p.shape, p.mirrored)),
  };
}

/** How far the right thing is turned back in the head `seconds` after the pair appeared, degrees. */
export function turnedBack(p: Pair, seconds: number): number {
  return Math.min(p.angle_deg, Math.max(0, seconds - p.start_s) * p.rate_deg_s);
}

// ── the drawing ──────────────────────────────────────────────────────────────

/** `at` turned about the upright axis and seen from above: to the right, up, and towards the eye. */
function seen(at: Point, yawDeg: number): Point {
  const [yaw, eye] = [radians(yawDeg), radians(EYE_DEG)];
  const x = at[0] * Math.cos(yaw) + at[2] * Math.sin(yaw);
  const z = at[2] * Math.cos(yaw) - at[0] * Math.sin(yaw);
  return [x, at[1] * Math.cos(eye) - z * Math.sin(eye), at[1] * Math.sin(eye) + z * Math.cos(eye)];
}

const ROUND = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5],
];

/** The corners of a unit cube's face on `side` of `axis`, round it. */
function cornersOf(axis: number, side: number): Point[] {
  return ROUND.map(([a, b]) => {
    const corner: Point = [0, 0, 0];
    corner[axis] = side / 2;
    corner[(axis + 1) % 3] = a;
    corner[(axis + 2) % 3] = b;
    return corner;
  });
}

const depth = (z: number) => Math.round(z * 1e6) / 1e6;

/** The faces to draw, one over the other: turned by `yawDeg` in space, then by `rollDeg` in the sheet, against the
 *  clock; a mirrored thing on its own middle or on the unmirrored one's. */
export function faces(shape: number, mirrored: boolean, yawDeg: number, rollDeg: number, ownMiddle: boolean): Face[] {
  checkShape(shape);
  const cubes = cubesOf(shape, mirrored);
  const middle = middleOf(ownMiddle ? cubes : cubesOf(shape, false));
  const roll = radians(rollDeg);
  const placed = cubes.map((c) => seen([c[0] - middle[0], c[1] - middle[1], c[2] - middle[2]], yawDeg));
  const taken = new Set(cubes.map((c) => c.join()));
  const sides = [0, 1, 2].flatMap((axis) =>
    [1, -1].map((side) => {
      const out: Point = [0, 0, 0];
      out[axis] = side;
      return { out, normal: seen(out, yawDeg), flat: cornersOf(axis, side).map((corner) => seen(corner, yawDeg)) };
    }),
  );
  const order = cubes.map((_, i) => i).sort((a, b) => depth(placed[a][2]) - depth(placed[b][2]));
  return order.flatMap((i) =>
    sides
      .filter(({ out, normal }) => normal[2] > 1e-9 && !taken.has(cubes[i].map((c, k) => c + out[k]).join()))
      .map(({ normal, flat }) => ({
        corners: flat.map(([dx, dy]): [number, number] => {
          const [x, y] = [placed[i][0] + dx, placed[i][1] + dy];
          return [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll)];
        }),
        light: Math.max(0, sum(normal.map((n, k) => n * LAMP[k]))),
        cube: i,
      })),
  );
}

// ── the visitor's run ────────────────────────────────────────────────────────

/** A run: `PRACTICE` pairs that do not count, then every angle `repeats` times the same and mirrored. */
export function session(seed: number, repeats: number): Trial[] {
  if (!Number.isInteger(seed) || !within(seed, 0, MASK)) throw new Error("a seed is a whole number of 32 bits");
  if (!Number.isInteger(repeats) || !within(repeats, 1, 20)) throw new Error("every pair comes 1 to 20 times");
  const kinds = ANGLES.flatMap((angle_deg) =>
    [false, true].flatMap((mirrored) => Array.from({ length: repeats }, () => ({ angle_deg, mirrored }))),
  );
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(draw(seed, i) * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const practice = Array.from({ length: PRACTICE }, (_, k) => ({
    angle_deg: ANGLES[k % ANGLES.length],
    mirrored: k % 2 === 1,
  }));
  const past = kinds.length;
  return [...practice, ...kinds].map((kind, i) => ({
    ...kind,
    shape: Math.floor(draw(seed, past + 2 * i) * SHAPES.length),
    yaw_deg: YAWS[Math.floor(draw(seed, past + 2 * i + 1) * YAWS.length)],
  }));
}

/** The least-squares line through the times of the right answers to the same pairs; `null` for fewer than `FEWEST` or a
 *  single angle. */
export function fit(answers: readonly Answer[]): Line | null {
  const points = answers.filter((a) => a.right && !a.mirrored).map((a): [number, number] => [a.angle_deg, a.seconds]);
  if (points.length < FEWEST || new Set(points.map(([angle]) => angle)).size < 2) return null;
  return line(points);
}

/** The least-squares line through at least three points, angle and seconds, of two angles or more. */
export function line(points: readonly (readonly [number, number])[]): Line {
  const middle = sum(points.map(([angle]) => angle)) / points.length;
  const mean = sum(points.map(([, seconds]) => seconds)) / points.length;
  const across = sum(points.map(([angle]) => (angle - middle) ** 2));
  const slope = sum(points.map(([angle, seconds]) => (angle - middle) * (seconds - mean))) / across;
  const start = mean - slope * middle;
  const left = sum(points.map(([angle, seconds]) => (seconds - start - slope * angle) ** 2));
  const error = Math.sqrt(left / (points.length - 2) / across);
  const rate = (steepness: number) => (steepness > 0 ? 1 / steepness : null);
  return {
    start_s: start,
    ms_a_degree: 1000 * slope,
    error_ms: 1000 * error,
    rate: rate(slope),
    fastest: rate(slope - 2 * error),
    slowest: rate(slope + 2 * error),
  };
}
