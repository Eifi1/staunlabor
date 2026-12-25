/**
 * The shot that brings the ball back, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cue_ball.py` — the cue ball's way to
 * the object ball, the full hit, both balls' ways after it, the farthest way
 * after which the ball still turns round and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawing asks where both balls are at every frame, and the
 * sliders are answered at once. Closed forms, no time loop. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";

export const RADIUS_M = 0.028575;
export const TABLE_M = 2.54;
export const OBJECT_M = 0.75 * TABLE_M;
const BACK_M = OBJECT_M - 3 * RADIUS_M;
const AHEAD_M = TABLE_M - OBJECT_M + RADIUS_M;
const ROLLING = 0.01;
const SPIN = 5 / 2;
const STOP_M = 0.005;
export const HEIGHTS: readonly [number, number] = [-0.5, 0.5];
export const SPEEDS_M_S: readonly [number, number] = [0.5, 5];
export const WAYS_M: readonly [number, number] = [0.05, 1.5];
export const FRICTIONS: readonly [number, number] = [0.15, 0.4];
export const RESTITUTIONS: readonly [number, number] = [0.8, 1];

/** The engine's `Shot`: the cue's height in radii, the speed, the way, the cloth's friction, the restitution. */
export interface Shot {
  height: number;
  speed_m_s: number;
  way_m: number;
  friction: number;
  restitution: number;
}

/** The engine's `Leg`: a stretch of a ball's way with steady accelerations. */
export interface Leg {
  sliding: boolean;
  start_s: number;
  lasts_s: number;
  x_m: number;
  v_m_s: number;
  w_m_s: number;
  turned: number;
  dv_m_s2: number;
  dw_m_s2: number;
}

/** The engine's `Place`: where a ball is, its speed, its rim's from the spin, and how far it has turned. */
export interface Place {
  x_m: number;
  v_m_s: number;
  w_m_s: number;
  turned: number;
}

/** The engine's `Course`: a whole shot, `x` from where the cue ball touches the object ball. */
export interface Course {
  before: readonly Leg[];
  after: readonly Leg[];
  target: readonly Leg[];
  hit_s: number | null;
  cue_cushion: boolean;
  target_cushion: boolean;
}

/** The engine's `CueballFigures`. */
export interface CueballFigures {
  outcome: "short" | "back" | "stop" | "ahead";
  rest_m: number;
  cushion: boolean;
  spin_m_s: number;
  hit_speed_m_s: number | null;
  hit_spin_m_s: number | null;
  after_speed_m_s: number | null;
  roll_speed_m_s: number | null;
  target_speed_m_s: number | null;
  turn_m: number | null;
  roll_from_m: number;
  hit_s: number | null;
  end_s: number;
}

function within(value: number, ends: readonly [number, number], what: string): void {
  if (!(value >= ends[0] && value <= ends[1])) throw new Error(`${what} is ${ends[0]} to ${ends[1]}`);
}

/** The engine's `Shot.__post_init__`: the same bounds, the same refusals. */
function checkShot(shot: Shot): void {
  within(shot.height, HEIGHTS, "the cue's height, in radii,");
  within(shot.speed_m_s, SPEEDS_M_S, "the cue ball's speed, m/s,");
  within(shot.way_m, WAYS_M, "the way to the object ball, m,");
  within(shot.friction, FRICTIONS, "the cloth's friction");
  within(shot.restitution, RESTITUTIONS, "the restitution");
}

function at(leg: Leg, t: number): Place {
  return {
    x_m: leg.x_m + leg.v_m_s * t + (leg.dv_m_s2 * t * t) / 2,
    v_m_s: leg.v_m_s + leg.dv_m_s2 * t,
    w_m_s: leg.w_m_s + leg.dw_m_s2 * t,
    turned: leg.turned + (leg.w_m_s * t + (leg.dw_m_s2 * t * t) / 2) / RADIUS_M,
  };
}

/** Python's `math.copysign`. */
const copysign = (size: number, sign: number) => (sign < 0 || Object.is(sign, -0) ? -Math.abs(size) : Math.abs(size));

function reachesS(leg: Leg, x: number): number | null {
  const gap = leg.x_m - x;
  const root = leg.v_m_s ** 2 - 2 * leg.dv_m_s2 * gap;
  if (root < 0) return null;
  const q = -(leg.v_m_s + copysign(Math.sqrt(root), leg.v_m_s));
  const times = [q / leg.dv_m_s2, q !== 0 ? (2 * gap) / q : -1].filter((t) => t > 0 && t <= leg.lasts_s);
  return times.length > 0 ? Math.min(...times) : null;
}

function way(start: Place, startS: number, friction: number, ends: readonly [number, number]): [Leg[], boolean] {
  const legs: Leg[] = [];
  let now = start;
  let clock = startS;
  for (const sliding of [true, false]) {
    const slip = now.v_m_s - now.w_m_s;
    if (sliding ? Math.abs(slip) < 1e-12 : now.v_m_s === 0) continue;
    const pull = sliding ? -copysign(friction * G, slip) : -copysign(ROLLING * G, now.v_m_s);
    const leg: Leg = {
      sliding,
      start_s: clock,
      lasts_s: sliding ? (2 * Math.abs(slip)) / (7 * friction * G) : Math.abs(now.v_m_s) / (ROLLING * G),
      ...now,
      dv_m_s2: pull,
      dw_m_s2: sliding ? -SPIN * pull : pull,
    };
    const met = ends.map((end) => reachesS(leg, end)).filter((t) => t !== null);
    if (met.length > 0) {
      legs.push({ ...leg, lasts_s: Math.min(...met) });
      return [legs, true];
    }
    legs.push(leg);
    clock += leg.lasts_s;
    const then = at(leg, leg.lasts_s);
    // Rolling, and at rest, the rim and the ball go exactly alike: set, or the last bit would slip on.
    const speed = sliding ? (5 * now.v_m_s + 2 * now.w_m_s) / 7 : 0;
    now = { x_m: then.x_m, v_m_s: speed, w_m_s: speed, turned: then.turned };
  }
  return [legs, false];
}

function endS(legs: readonly Leg[]): number {
  const last = legs[legs.length - 1];
  return last ? last.start_s + last.lasts_s : 0;
}

/** Where the ball is `t` seconds after the cue struck: past its last leg, where that ended. */
export function place(legs: readonly Leg[], t: number): Place {
  let leg = legs[0];
  for (const k of legs) if (k.start_s <= t) leg = k;
  return at(leg, Math.min(Math.max(t - leg.start_s, 0), leg.lasts_s));
}

export function course(shot: Shot): Course {
  checkShot(shot);
  const start: Place = {
    x_m: -shot.way_m,
    v_m_s: shot.speed_m_s,
    w_m_s: SPIN * shot.height * shot.speed_m_s,
    turned: 0,
  };
  const [before, met] = way(start, 0, shot.friction, [-BACK_M, 0]);
  if (!met) return { before, after: [], target: [], hit_s: null, cue_cushion: false, target_cushion: false };
  const hitS = endS(before);
  const hit = place(before, hitS);
  const kept = (1 - shot.restitution) / 2;
  const walls = [-BACK_M, AHEAD_M] as const;
  const [after, cueCushion] = way({ ...hit, x_m: 0, v_m_s: kept * hit.v_m_s }, hitS, shot.friction, walls);
  const pushed: Place = { x_m: 2 * RADIUS_M, v_m_s: (1 - kept) * hit.v_m_s, w_m_s: 0, turned: 0 };
  const [target, targetCushion] = way(pushed, hitS, shot.friction, walls);
  return { before, after, target, hit_s: hitS, cue_cushion: cueCushion, target_cushion: targetCushion };
}

function turnM(shot: Shot): number | null {
  const kept = (1 - shot.restitution) / 2;
  const spent = (-shot.height - kept) / (1 - kept);
  if (spent <= 0) return null;
  return (shot.speed_m_s ** 2 / (shot.friction * G)) * (spent - spent ** 2 / 2);
}

function rollFromM(shot: Shot): number {
  const v = shot.speed_m_s;
  const w = SPIN * shot.height * shot.speed_m_s;
  return (2 * Math.abs(6 * v * v - 5 * v * w - w * w)) / (49 * shot.friction * G);
}

function outcomeOf(restM: number): CueballFigures["outcome"] {
  if (Math.abs(restM) < STOP_M) return "stop";
  return restM < 0 ? "back" : "ahead";
}

export function figures(shot: Shot): CueballFigures {
  const c = course(shot);
  const always = {
    spin_m_s: SPIN * shot.height * shot.speed_m_s,
    turn_m: turnM(shot),
    roll_from_m: rollFromM(shot),
  };
  if (c.hit_s === null) {
    const over = endS(c.before);
    return {
      ...always,
      outcome: "short",
      rest_m: place(c.before, over).x_m,
      cushion: false,
      hit_speed_m_s: null,
      hit_spin_m_s: null,
      after_speed_m_s: null,
      roll_speed_m_s: null,
      target_speed_m_s: null,
      hit_s: null,
      end_s: over,
    };
  }
  const hit = place(c.before, c.hit_s);
  const after = c.after.length > 0 ? place(c.after, c.hit_s) : { ...hit, x_m: 0, v_m_s: 0, w_m_s: 0 };
  const rest = c.after.length > 0 ? place(c.after, endS(c.after)).x_m : 0;
  return {
    ...always,
    outcome: outcomeOf(rest),
    rest_m: rest,
    cushion: c.cue_cushion,
    hit_speed_m_s: hit.v_m_s,
    hit_spin_m_s: hit.w_m_s,
    after_speed_m_s: after.v_m_s,
    roll_speed_m_s: (5 * after.v_m_s + 2 * after.w_m_s) / 7,
    target_speed_m_s: hit.v_m_s - after.v_m_s,
    hit_s: c.hit_s,
    end_s: Math.max(c.hit_s, endS(c.after), endS(c.target)),
  };
}
