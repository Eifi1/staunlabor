/**
 * Eleven dots, one person, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/biological_motion.py`
 * — the walker's pose, the scattered paths, the pairs of dots that keep their distance and the page's figures — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the dots are drawn sixty times a second. Closed forms, no time loop. The page's start comes with the defaults. A
 * change to the model is made in Python first.
 */

import { draw } from "./stroop";

export const SHANK = 0.246;
export const THIGH = 0.245;
export const TRUNK = 0.288;
export const NECK = 0.052;
export const HEAD = 0.13;
export const UPPER_ARM = 0.186;
export const FOREARM = 0.146;
export const HIP_DEG: readonly [number, number] = [10, 20];
export const KNEE_DEG: readonly [number, number, number] = [21, 25, 14];
export const SHOULDER_DEG: readonly [number, number] = [4.5, 12.2];
export const ELBOW_DEG: readonly [number, number] = [13.4, 14];
export const HIPS_UP: readonly [number, number] = [0.532, 0.014];
export const KNEE_AT = 0.72;
export const START_AT = 0.25;
export const CYCLE_S: readonly [number, number] = [0.6, 3];
export const GIVE = 0.002;
export const STEPS = 200;
export const LOOK_S = 0.2;
export const SCATTER_X = 0.3;
export const SCATTER_Y: readonly [number, number] = [0.08, 0.92];
export const MOST_SEEDS = 9999;

export type Point = [number, number];
export type Dots = "all" | "inner" | "ends" | "ankles";

/** Which of the pose's dots each choice shows: 0 head, 1 shoulders, 2–5 the arms, 6 hips, 7–10 the legs. */
export const CHOICES: Record<Dots, readonly number[]> = {
  all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  inner: [0, 1, 2, 4, 6, 7, 9],
  ends: [3, 5, 8, 10],
  ankles: [8, 10],
};

/** The engine's `Show`. */
export interface Show {
  dots: Dots;
  upside_down: boolean;
  scattered: boolean;
  seed: number;
  cycle_s: number;
}

/** The engine's `PointwalkerFigures`. */
export interface PointwalkerFigures {
  dots: number;
  pairs: number;
  after_look: number;
  after_cycle: number;
  turn: number;
}

/** The engine's `Show.__post_init__`: the same refusals. */
function checkShow(show: Show): void {
  if (!Object.hasOwn(CHOICES, show.dots)) throw new Error("the dots are all, inner, ends or ankles");
  if (!(Number.isInteger(show.seed) && show.seed >= 1 && show.seed <= MOST_SEEDS)) {
    throw new Error("the scattering is a whole number from 1 to 9999");
  }
  if (!(show.cycle_s >= CYCLE_S[0] && show.cycle_s <= CYCLE_S[1])) {
    throw new Error("a gait cycle takes 0.6 to 3 seconds");
  }
}

function hang(top: Point, length: number, forwardDeg: number): Point {
  const angle = (forwardDeg * Math.PI) / 180;
  return [top[0] + length * Math.sin(angle), top[1] - length * Math.cos(angle)];
}

function leg(hips: Point, p: number): [Point, Point] {
  const hip = HIP_DEG[0] + HIP_DEG[1] * Math.cos(2 * Math.PI * p);
  const since = 2 * Math.PI * (p - KNEE_AT);
  const bend = KNEE_DEG[0] + KNEE_DEG[1] * Math.cos(since) + KNEE_DEG[2] * Math.cos(2 * since);
  const knee = hang(hips, THIGH, hip);
  return [knee, hang(knee, SHANK, hip - bend)];
}

function arm(shoulders: Point, p: number): [Point, Point] {
  const swing = Math.cos(2 * Math.PI * p);
  const lift = SHOULDER_DEG[0] + SHOULDER_DEG[1] * swing;
  const elbow = hang(shoulders, UPPER_ARM, lift);
  return [elbow, hang(elbow, FOREARM, lift + ELBOW_DEG[0] + ELBOW_DEG[1] * swing)];
}

/** The eleven dots, the first leg `p` of a cycle after its heel touched down; body heights, forward and up. */
export function pose(p: number): Point[] {
  if (!Number.isFinite(p)) throw new Error("the share of the cycle is a number");
  const hips: Point = [0, HIPS_UP[0] - HIPS_UP[1] * Math.cos(4 * Math.PI * p)];
  const shoulders: Point = [0, hips[1] + TRUNK];
  const head: Point = [0, shoulders[1] + NECK + HEAD / 2];
  return [
    head,
    shoulders,
    ...arm(shoulders, p + 0.5),
    ...arm(shoulders, p),
    hips,
    ...leg(hips, p),
    ...leg(hips, p + 0.5),
  ];
}

const cycle = (): Point[][] => Array.from({ length: STEPS }, (_, k) => pose(START_AT + k / STEPS));

/** How far each of the eleven paths is moved: nowhere, or, scattered, its middle to a place drawn for it. */
export function shifts(show: Show): Point[] {
  checkShow(show);
  const poses = cycle();
  return poses[0].map((_, dot): Point => {
    if (!show.scattered) return [0, 0];
    const x = SCATTER_X * (2 * draw(show.seed, 2 * dot) - 1);
    const y = SCATTER_Y[0] + (SCATTER_Y[1] - SCATTER_Y[0]) * draw(show.seed, 2 * dot + 1);
    const middle = (axis: 0 | 1) => poses.reduce((sum, at) => sum + at[dot][axis], 0) / STEPS;
    return [x - middle(0), y - middle(1)];
  });
}

/** Where the lit dots are `t_s` after the start, their paths `moved` by {@link shifts}. */
export function places(show: Show, moved: readonly Point[], t_s: number): Point[] {
  const dots = pose(START_AT + t_s / show.cycle_s);
  return CHOICES[show.dots].map((i): Point => {
    const y = dots[i][1] + moved[i][1];
    return [dots[i][0] + moved[i][0], show.upside_down ? 1 - y : y];
  });
}

/** How many pairs of lit dots have kept their distance since the start, at every step of a cycle. */
export function pairsLeft(show: Show): number[] {
  const moved = shifts(show);
  const count = CHOICES[show.dots].length;
  const pairs: { a: number; b: number; low: number; high: number }[] = [];
  for (let a = 0; a < count; a += 1) {
    for (let b = a + 1; b < count; b += 1) pairs.push({ a, b, low: Infinity, high: 0 });
  }
  return Array.from({ length: STEPS + 1 }, (_, k) => {
    const at = places(show, moved, (show.cycle_s * k) / STEPS);
    let left = 0;
    for (const pair of pairs) {
      const apart = Math.hypot(at[pair.a][0] - at[pair.b][0], at[pair.a][1] - at[pair.b][1]);
      pair.low = Math.min(pair.low, apart);
      pair.high = Math.max(pair.high, apart);
      if (pair.high - pair.low <= GIVE) left += 1;
    }
    return left;
  });
}

/** Which way the ankles go round: 1 clockwise, −1 the other way, 0 where no ankle is lit. */
function turn(show: Show): number {
  if (!CHOICES[show.dots].includes(8)) return 0;
  const loop = cycle().map((at) => at[8]);
  const twice = loop.reduce((sum, a, k) => {
    const b = loop[(k + 1) % loop.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0);
  const clockwise = twice < 0;
  return clockwise !== show.upside_down ? 1 : -1;
}

/** The page's numbers for what is shown, and the count they come from. */
export function figures(show: Show, left: readonly number[] = pairsLeft(show)): PointwalkerFigures {
  checkShow(show);
  const dots = CHOICES[show.dots].length;
  return {
    dots,
    pairs: (dots * (dots - 1)) / 2,
    after_look: left[Math.min(STEPS, Math.floor((STEPS * LOOK_S) / show.cycle_s + 1e-9))],
    after_cycle: left[STEPS],
    turn: turn(show),
  };
}
