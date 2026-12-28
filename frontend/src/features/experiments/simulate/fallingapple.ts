/**
 * The falling apple, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/falling_target.py` — the ball's path by
 * Runge and Kutta, the apple's fall, the touch, the gap as the ball passes and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the aim and sees at once what comes of it. Not ported: the page's throw, which comes with the defaults. A change to
 * the model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

export type Apple = "falls" | "stays";
export type Air = "without" | "with";
export const APPLES: readonly Apple[] = ["falls", "stays"];
export const AIRS: readonly Air[] = ["without", "with"];
/** `(x, y, vₓ, v_y)`, m and m/s from the hand. */
type State = readonly number[];

const BALL_KG = 0.057;
const BALL_RADIUS_M = 0.033;
const BALL_CD = 0.55;
const AIR_KG_M3 = 1.21;
const APPLE_KG = 0.11843;
const APPLE_RADIUS_M = 0.03169;
const APPLE_CD = 0.47;
/** The hand over the ground, m. */
export const HAND_M = 1.5;
/** So far past the branch the ball is followed, m. */
export const PAST_M = 2;
const STEP_S = 0.01;
const HALVINGS = 50;

/** The engine's `Throw`: the branch from the hand, m, the speed, m/s, how far above the apple is aimed, m, what the apple does and how late, s, and
 *  the air. */
export interface Throw {
  apart_m: number;
  up_m: number;
  speed_m_s: number;
  above_m: number;
  apple: Apple;
  late_s: number;
  air: Air;
}

/** The engine's `Shot`. */
export interface Shot {
  path: readonly State[];
  end_s: number;
  hit: boolean;
  pass_s: number | null;
  gap_m: number | null;
}

/** The engine's `Moment`. */
export interface Moment {
  x_m: number;
  y_m: number;
  apple_m: number;
  under_m: number;
  fallen_m: number;
}

/** The engine's `ThrowFigures`. */
export interface ThrowFigures {
  least_m_s: number;
  still_above_m: number | null;
}

const BOUNDS: readonly (readonly [Exclude<keyof Throw, "apple" | "air">, number, number])[] = [
  ["apart_m", 4, 20],
  ["up_m", 1, 8],
  ["speed_m_s", 5, 30],
  ["above_m", -1, 6],
  ["late_s", 0, 0.5],
];

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(t: Throw): void {
  for (const [name, lowest, highest] of BOUNDS) {
    if (!(t[name] >= lowest && t[name] <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
  if (!APPLES.includes(t.apple)) throw new Error(`apple must be one of ${APPLES.join(", ")}`);
  if (!AIRS.includes(t.air)) throw new Error(`air must be one of ${AIRS.join(", ")}`);
}

/** `k = ρ·C_D·A/(2m)`, 1/m. */
const drag = (kg: number, radius: number, cd: number) => (AIR_KG_M3 * cd * Math.PI * radius ** 2) / (2 * kg);

function step(thrown: Throw, state: State, h: number): State {
  const k = thrown.air === "with" ? drag(BALL_KG, BALL_RADIUS_M, BALL_CD) : 0;
  return rk4(
    (_, [, , vx, vy]) => {
      const speed = Math.hypot(vx, vy);
      return [vx, vy, -k * speed * vx, -G - k * speed * vy];
    },
    0,
    state,
    h,
  );
}

/** The ball every `STEP_S`, up to the first step past the ground or well past the tree. */
function pathOf(thrown: Throw): State[] {
  const aim = Math.atan2(thrown.up_m + thrown.above_m, thrown.apart_m);
  let last: State = [0, 0, thrown.speed_m_s * Math.cos(aim), thrown.speed_m_s * Math.sin(aim)];
  const states = [last];
  while (last[1] > -HAND_M && last[0] < thrown.apart_m + PAST_M) {
    last = step(thrown, last, STEP_S);
    states.push(last);
  }
  return states;
}

/** The ball at `t`, by a shorter step from the one before. */
function ballAt(thrown: Throw, path: readonly State[], t: number): State {
  const k = Math.min(Math.floor(t / STEP_S), path.length - 1);
  return step(thrown, path[k], t - k * STEP_S);
}

/** The apple's height over the hand at `t`, m. */
function appleAt(thrown: Throw, t: number): number {
  if (thrown.apple === "stays" || t <= thrown.late_s) return thrown.up_m;
  const since = t - thrown.late_s;
  const k = drag(APPLE_KG, APPLE_RADIUS_M, APPLE_CD);
  const fallen = thrown.air === "with" ? Math.log(Math.cosh(Math.sqrt(G * k) * since)) / k : (G * since ** 2) / 2;
  return Math.max(thrown.up_m - fallen, -HAND_M);
}

/** When the ball first is `beyond` a line, s, by halving the step in which it gets there; `null` if it never does. */
function crossing(thrown: Throw, path: readonly State[], beyond: (state: State) => boolean): number | null {
  const k = path.findIndex(beyond);
  if (k < 0) return null;
  let [low, high] = [0, STEP_S];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (beyond(step(thrown, path[k - 1], middle))) high = middle;
    else low = middle;
  }
  return (k - 1) * STEP_S + high;
}

type Seen = readonly [number, number];

/** At which share of a straight way, the ball as seen from the apple, the two touch. */
function touch(before: Seen, after: Seen): number | null {
  const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
  const a = dx * dx + dy * dy;
  const b = before[0] * dx + before[1] * dy;
  const c = before[0] ** 2 + before[1] ** 2 - (BALL_RADIUS_M + APPLE_RADIUS_M) ** 2;
  const inside = b * b - a * c;
  if (a === 0 || inside < 0) return null;
  const share = (-b - Math.sqrt(inside)) / a;
  return share >= 0 && share <= 1 ? share : null;
}

/** The whole throw: the ball's path, when it ends and how, and by how much the ball passes over the apple. */
export function shot(thrown: Throw): Shot {
  checkThrow(thrown);
  const path = pathOf(thrown);
  const landed = crossing(thrown, path, (s) => s[1] <= -HAND_M);
  const past = crossing(thrown, path, (s) => s[0] >= thrown.apart_m + PAST_M);
  const end = Math.min(landed ?? Infinity, past ?? Infinity);
  const crossed = crossing(thrown, path, (s) => s[0] >= thrown.apart_m);
  const pass = crossed !== null && crossed <= end ? crossed : null;
  const gap = pass === null ? null : ballAt(thrown, path, pass)[1] - appleAt(thrown, pass);

  const seen = (t: number): Seen => {
    const ball = ballAt(thrown, path, t);
    return [ball[0] - thrown.apart_m, ball[1] - appleAt(thrown, t)];
  };
  let before = seen(0);
  for (let k = 0; k < path.length - 1; k++) {
    const [start, stop] = [k * STEP_S, Math.min((k + 1) * STEP_S, end)];
    const after = seen(stop);
    const share = touch(before, after);
    if (share !== null) return { path, end_s: start + share * (stop - start), hit: true, pass_s: pass, gap_m: gap };
    before = after;
  }
  return { path, end_s: end, hit: false, pass_s: pass, gap_m: gap };
}

/** Where ball and apple are at `t`, and how far each has dropped: the ball below the line of aim, the apple below its branch. */
export function moment(thrown: Throw, path: readonly State[], t: number): Moment {
  const [x, y] = ballAt(thrown, path, t);
  const apple = appleAt(thrown, t);
  const line = (x * (thrown.up_m + thrown.above_m)) / thrown.apart_m;
  return { x_m: x, y_m: y, apple_m: apple, under_m: line - y, fallen_m: thrown.up_m - apple };
}

/** The slowest direct hit and the aim at an apple that stays, both without air. */
export function figures(thrown: Throw): ThrowFigures {
  const [d, up, v2] = [thrown.apart_m, thrown.up_m, thrown.speed_m_s ** 2];
  const inside = v2 ** 2 - G * (G * d ** 2 + 2 * up * v2);
  return {
    least_m_s: Math.hypot(d, up) * Math.sqrt(G / (2 * (up + HAND_M))),
    still_above_m: inside < 0 ? null : (v2 - Math.sqrt(inside)) / G - up,
  };
}
