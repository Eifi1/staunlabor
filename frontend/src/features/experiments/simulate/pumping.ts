/**
 * The pendulum pumped by its rope, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pumped_pendulum.py` — the swing
 * stepped by Runge–Kutta every 2 ms, the rope's length jumping as the hand
 * pulls in and lets out with the angular momentum kept, the automatic hand's
 * moments found within a step by halving it, the turning points, the rope's
 * pull and where it goes slack, a run, the timing's gain and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader's own hand pulls at any moment, so the swing is stepped
 * frame by frame in the browser, as the engine steps it. Not ported: the
 * page's start, which the page takes from the defaults. A change to the model
 * is made in Python first.
 */

import { G } from "./constants";
import { degrees, radians, roundHalfEven } from "./python";

export const STEP_S = 0.002;
export const QUALITY = 100.0;
export const HALVINGS = 40;
export const SAMPLES_PER_S = 50;
export const MOST_S = 300.0;
export const LEAST_LENGTH_M = 0.5;
export const MOST_LENGTH_M = 25.0;
export const MOST_PULL = 0.25;
export const MOST_START_DEG = 90.0;
export const SMALL_DEG = 2.0;

/** The engine's `Rope`: the rope let out, the share a pull takes in, the start, friction, the hand's timing. */
export interface Rope {
  length_m: number;
  pull: number;
  start_deg: number;
  friction: boolean;
  timing_deg: number;
}

/** The engine's `State`: the time, the angle and its rate, whether the rope is in, the hand's work a kilogram. */
export interface State {
  t_s: number;
  theta_rad: number;
  omega_rad_s: number;
  short: boolean;
  work_j_kg: number;
}

export type EventKind = "pull" | "let_out" | "turn" | "slack";
/** The engine's `Event`: when, what, and the energy a jump gave (J/kg) or the angle (°). */
export type PumpEvent = [number, EventKind, number];

/** The engine's `PumpRun`. */
export interface PumpRun {
  t_s: number[];
  angle_deg: number[];
  length_m: number[];
  tension: number[];
  events: PumpEvent[];
  end: State;
  slack_s: number | null;
}

/** The engine's `PumpingFigures`. */
export interface PumpingFigures {
  short_m: number;
  ratio: number;
  spin: number;
  gain: number;
  depth: number;
  period_long_s: number;
  period_short_s: number;
  damping_per_s: number;
  threshold_pull: number;
  tension_bottom: number;
  tension_turn: number;
  timing_gain: number;
  timing_rule: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Rope.__post_init__`: the same bounds, the same refusals. */
export function checkRope(r: Rope): void {
  if (!(finite(r.length_m) && LEAST_LENGTH_M <= r.length_m && r.length_m <= MOST_LENGTH_M)) {
    throw new Error(`the rope is ${LEAST_LENGTH_M} to ${MOST_LENGTH_M} m long`);
  }
  if (!(finite(r.pull) && r.pull >= 0 && r.pull <= MOST_PULL)) {
    throw new Error("a pull takes in naught to a quarter of the rope");
  }
  if (!(finite(r.start_deg) && r.start_deg >= 0 && r.start_deg <= MOST_START_DEG)) {
    throw new Error(`the bob starts naught to ${MOST_START_DEG}° out`);
  }
  if (typeof r.friction !== "boolean") throw new Error("friction is on or off");
  if (!(finite(r.timing_deg) && r.timing_deg >= -90 && r.timing_deg <= 90)) {
    throw new Error("the hand pulls between 90° before and 90° after the bottom");
  }
}

export const shortM = (r: Rope) => r.length_m * (1 - r.pull);
export const lengthOf = (r: Rope, short: boolean) => (short ? shortM(r) : r.length_m);
export const ratio = (r: Rope) => r.length_m / shortM(r);
export const depth = (r: Rope) => (r.length_m - shortM(r)) / (r.length_m + shortM(r));
export const dampingPerS = (r: Rope) => (r.friction ? Math.sqrt(G / r.length_m) / QUALITY : 0.0);
export const smallPeriodS = (lengthM: number) => 2 * Math.PI * Math.sqrt(lengthM / G);

/** Butikov's `m_min = π/(6Q)` as a share of the rope: `2m/(1 + m)`. */
export function thresholdPull(): number {
  const m = Math.PI / (6 * QUALITY);
  return (2 * m) / (1 + m);
}

/** `½·L²·θ'² − g·L·cos θ`, J/kg. */
export function energyJKg(r: Rope, s: State): number {
  const length = lengthOf(r, s.short);
  return 0.5 * length * length * s.omega_rad_s * s.omega_rad_s - G * length * Math.cos(s.theta_rad);
}

/** `T/(m·g) = cos θ + L·θ'²/g`. */
export function tension(r: Rope, s: State): number {
  const length = lengthOf(r, s.short);
  return Math.cos(s.theta_rad) + (length * s.omega_rad_s * s.omega_rad_s) / G;
}

export function start(r: Rope): State {
  checkRope(r);
  return { t_s: 0.0, theta_rad: radians(r.start_deg), omega_rad_s: 0.0, short: false, work_j_kg: 0.0 };
}

function jump(r: Rope, s: State, short: boolean): State {
  if (s.short === short) return s;
  const k = lengthOf(r, s.short) / lengthOf(r, short);
  const moved = { ...s, omega_rad_s: s.omega_rad_s * k * k, short };
  return { ...moved, work_j_kg: s.work_j_kg + energyJKg(r, moved) - energyJKg(r, s) };
}

export const pullIn = (r: Rope, s: State) => jump(r, s, true);
export const letOut = (r: Rope, s: State) => jump(r, s, false);

function rk4(r: Rope, s: State, h: number): State {
  const w2 = G / lengthOf(r, s.short);
  const c = dampingPerS(r);
  const th = s.theta_rad;
  const om = s.omega_rad_s;
  const k1t = om;
  const k1o = -w2 * Math.sin(th) - c * om;
  const t2 = th + (h / 2) * k1t;
  const o2 = om + (h / 2) * k1o;
  const k2t = o2;
  const k2o = -w2 * Math.sin(t2) - c * o2;
  const t3 = th + (h / 2) * k2t;
  const o3 = om + (h / 2) * k2o;
  const k3t = o3;
  const k3o = -w2 * Math.sin(t3) - c * o3;
  const t4 = th + h * k3t;
  const o4 = om + h * k3o;
  const k4t = o4;
  const k4o = -w2 * Math.sin(t4) - c * o4;
  return {
    ...s,
    t_s: s.t_s + h,
    theta_rad: th + (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t),
    omega_rad_s: om + (h / 6) * (k1o + 2 * k2o + 2 * k3o + k4o),
  };
}

function watch(r: Rope, s: State): number {
  const a = radians(r.timing_deg + (s.short ? 90.0 : 0.0));
  const w = Math.sqrt(G / lengthOf(r, s.short));
  return s.theta_rad * w * Math.cos(a) - s.omega_rad_s * Math.sin(a);
}

const crossed = (before: number, after: number) => before !== 0 && (after === 0 || before < 0 !== after < 0);

function locate(r: Rope, s: State, h: number, before: number): number {
  let lo = 0.0;
  let hi = 1.0;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (crossed(before, watch(r, rk4(r, s, h * mid)))) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** The engine's `advance`: `s` stepped on by `h`, the automatic hand's jumps, the turns and the slack. */
export function advance(r: Rope, s: State, h: number, auto: boolean): [State, PumpEvent[]] {
  if (!(h > 0 && h <= STEP_S) || !finite(h)) {
    throw new Error(`a step lasts more than nothing and at most ${STEP_S * 1000} ms`);
  }
  const events: PumpEvent[] = [];
  let left = h;
  let now = s;
  while (left > 0) {
    let next = rk4(r, now, left);
    let used = left;
    const hand = auto && crossed(watch(r, now), watch(r, next));
    if (hand) {
      used = left * locate(r, now, left, watch(r, now));
      next = rk4(r, now, used);
    }
    if (crossed(now.omega_rad_s, next.omega_rad_s)) events.push([next.t_s, "turn", degrees(Math.abs(next.theta_rad))]);
    if (tension(r, next) < 0) {
      events.push([next.t_s, "slack", degrees(next.theta_rad)]);
      return [next, events];
    }
    if (hand) {
      const jumped = next.short ? letOut(r, next) : pullIn(r, next);
      events.push([next.t_s, next.short ? "let_out" : "pull", jumped.work_j_kg - next.work_j_kg]);
      next = jumped;
    }
    now = next;
    left -= used;
  }
  return [now, events];
}

/** The engine's `run`: the bob let go and the automatic hand at work (or none). */
export function run(r: Rope, durationS: number, auto = true): PumpRun {
  if (!(finite(durationS) && durationS > 0 && durationS <= MOST_S)) {
    throw new Error(`a run lasts more than nothing and at most ${MOST_S} s`);
  }
  let s = start(r);
  const every = roundHalfEven(1 / (SAMPLES_PER_S * STEP_S));
  const steps = roundHalfEven(durationS / STEP_S);
  const out: PumpRun = { t_s: [], angle_deg: [], length_m: [], tension: [], events: [], end: s, slack_s: null };
  for (let i = 0; i <= steps; i++) {
    if (i % every === 0) {
      out.t_s.push(s.t_s);
      out.angle_deg.push(degrees(s.theta_rad));
      out.length_m.push(lengthOf(r, s.short));
      out.tension.push(tension(r, s));
    }
    if (i === steps) break;
    const [next, happened] = advance(r, s, STEP_S, auto);
    s = next;
    out.events.push(...happened);
    if (happened.length && happened[happened.length - 1][1] === "slack") return { ...out, end: s, slack_s: s.t_s };
  }
  return { ...out, end: s };
}

/** The engine's `gain_at`: what one pull and one let-out at `timingDeg` do to a small swing without friction. */
export function gainAt(r: Rope, timingDeg: number): number {
  const small: Rope = { ...r, start_deg: SMALL_DEG, friction: false, timing_deg: timingDeg };
  let s = start(small);
  const found: number[] = [];
  while (found.length < 2) {
    const [next, happened] = advance(small, s, STEP_S, true);
    s = next;
    for (const [, kind, v] of happened) if (kind === "turn") found.push(v);
    if (s.t_s > 4 * smallPeriodS(small.length_m)) throw new Error("a small swing turns twice within four periods");
  }
  const a = radians(found[0]);
  const b = radians(found[1]);
  return (1 - Math.cos(b)) / (1 - Math.cos(a));
}

/** The engine's `gain_rule`: `1 + 3·(ΔL/L₁)·cos 2δ`, `gainAt` to first order (derived). */
export const gainRule = (r: Rope, timingDeg: number) => 1 + 3 * r.pull * Math.cos(radians(2 * timingDeg));

/** The engine's `figures`. */
export function figures(r: Rope): PumpingFigures {
  checkRope(r);
  const q = ratio(r);
  const a = radians(r.start_deg);
  return {
    short_m: shortM(r),
    ratio: q,
    spin: q * q,
    gain: q * q * q,
    depth: depth(r),
    period_long_s: smallPeriodS(r.length_m),
    period_short_s: smallPeriodS(shortM(r)),
    damping_per_s: dampingPerS(r),
    threshold_pull: thresholdPull(),
    tension_bottom: 3 - 2 * Math.cos(a),
    tension_turn: Math.cos(a),
    timing_gain: gainAt(r, r.timing_deg),
    timing_rule: gainRule(r, r.timing_deg),
  };
}
