/**
 * The clock's escapement, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/escapement.py` — the seconds pendulum
 * stepped by Runge–Kutta every 5 ms, the deadbeat's push and the anchor's
 * torque turning over placed within a step by halving, the turning points, the
 * beat map and its fixed point by the secant method, the clock's rate and its
 * circular part, Hoyng's averaged swing and its settling, and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the pendulum swings frame by frame while the reader changes the
 * weight, the push and the Q, and the trick's chart asks for twenty steady
 * swings at once. Not ported: the page's clock, which comes with the defaults,
 * and the free decay counted swing by swing (`decay_swings`), which the checks
 * use and the page, showing `Q/π`, does not. A change to the model is made in
 * Python first.
 */

import { G } from "./constants";
import { periodFactor } from "./pendulum";
import { copysign, degrees, radians } from "./python";

export const LB_KG = 0.45359237;
export const FOOT_M = 0.3048;
export const DAY_S = 86_400.0;
export const SMALL_PERIOD_S = 2.0;
export const OMEGA0 = (2 * Math.PI) / SMALL_PERIOD_S;
export const LENGTH_M = G / OMEGA0 ** 2;
export const BOB_KG = 15 * LB_KG;
export const INERTIA = BOB_KG * LENGTH_M ** 2;
export const START_WEIGHT_KG = 12 * LB_KG;
export const FALL_M = 5 * FOOT_M;
export const RUN_S = 8 * DAY_S;
export const BEATS = RUN_S / (SMALL_PERIOD_S / 2);
export const REACH = 0.25;
export const ANCHOR_DROP_RAD = 0.03;
export const STEP_S = 0.005;
export const HALVINGS = 40;
export const START_DEG = 5.0;
export const HEAVIER = 1.1;
export const KINDS = ["deadbeat", "anchor"] as const;
export const WEIGHT_KG = [0.5, 20.0] as const;
export const MOST_PLACE_DEG = 2.0;
export const QUALITY = [300.0, 110_000.0] as const;
const SECANT_TOL = 1e-13;
const SECANT_ROUNDS = 40;

export type Kind = (typeof KINDS)[number];

/** The engine's `Clock`: the weight, the escapement, the deadbeat's push, the Q, the weight hooked on. */
export interface Clock {
  weight_kg: number;
  kind: Kind;
  place_deg: number;
  q: number;
  hooked: boolean;
}

/** The engine's `State`: the time, the angle and its rate, the side the escapement acts on next, the beats. */
export interface State {
  t_s: number;
  theta_rad: number;
  omega_rad_s: number;
  side: number;
  beats: number;
}

/** The engine's `Event`: when, what, and a turn's angle (°) or the beats so far. */
export type ClockEvent = [number, "beat" | "turn", number];

/** The engine's `Beat`. */
export interface Beat {
  beat_s: number;
  omega_rad_s: number;
  amplitude_rad: number;
}

/** The engine's `Steady`. */
export interface Steady {
  amplitude_rad: number;
  beat_s: number;
  gain_s_day: number;
  circular_s_day: number;
  escapement_s_day: number;
}

/** The engine's `EscapementFigures`. */
export interface EscapementFigures {
  power_w: number;
  beat_j: number;
  fall_m: number;
  averaged_deg: number;
  stops: boolean;
  amplitude_deg: number | null;
  beat_s: number | null;
  gain_s_day: number | null;
  circular_s_day: number | null;
  escapement_s_day: number | null;
  averaged_escapement_s_day: number | null;
  heavier_s_day: number | null;
  bob_j: number | null;
  settle_s: number | null;
  decay_s: number;
  decay_swings: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Clock.__post_init__`: the same bounds, the same refusals. */
export function checkClock(c: Clock): void {
  if (!(finite(c.weight_kg) && WEIGHT_KG[0] <= c.weight_kg && c.weight_kg <= WEIGHT_KG[1])) {
    throw new Error(`the weight is ${WEIGHT_KG[0]} to ${WEIGHT_KG[1]} kg`);
  }
  if (!KINDS.includes(c.kind)) throw new Error("the escapement is the deadbeat or the anchor");
  if (!(finite(c.place_deg) && Math.abs(c.place_deg) <= MOST_PLACE_DEG)) {
    throw new Error(`the push comes at most ${MOST_PLACE_DEG}° before or after the middle`);
  }
  if (!(finite(c.q) && QUALITY[0] <= c.q && c.q <= QUALITY[1])) {
    throw new Error(`the quality factor is ${QUALITY[0]} to ${QUALITY[1]}`);
  }
  if (typeof c.hooked !== "boolean") throw new Error("the weight is hooked on or not");
}

export const powerW = (weightKg: number) => (weightKg * G * FALL_M) / RUN_S;
export const beatJ = (c: Clock) => (c.hooked ? (REACH * powerW(c.weight_kg) * RUN_S) / BEATS : 0.0);
export const placeRad = (c: Clock) => (c.kind === "deadbeat" ? radians(c.place_deg) : ANCHOR_DROP_RAD);

function drive(c: Clock, beat: number, side: number): number {
  if (c.kind !== "anchor" || beat === 0) return 0.0;
  return (side * beat) / (2 * ANCHOR_DROP_RAD) / INERTIA;
}

export const bobJ = (amplitudeRad: number) => BOB_KG * G * LENGTH_M * (1 - Math.cos(amplitudeRad));

/** Hoyng's steady swing, `√(2·Q·E/(π·M·g·L))`. */
export const averagedRad = (q: number, beat: number) => Math.sqrt((2 * q * beat) / (Math.PI * BOB_KG * G * LENGTH_M));

/** What the swing's size alone costs the clock a day. */
export const circularSDay = (amplitudeRad: number) => DAY_S * (1 / periodFactor(degrees(amplitudeRad)) - 1);

/** The engine's `averaged_escapement_s_day`: Hoyng's escapement error a day at his averaged swing. */
export function averagedEscapementSDay(c: Clock): number | null {
  const beat = beatJ(c);
  const place = placeRad(c);
  const lam = averagedRad(c.q, beat);
  const eps = 1 / (2 * c.q);
  if (beat === 0 || lam <= Math.abs(place)) return null;
  if (c.kind === "anchor") return DAY_S * eps * Math.sqrt((lam * lam) / (place * place) - 1);
  return -DAY_S * eps * Math.tan(Math.asin(place / lam));
}

/** The pendulum let go by hand at `startDeg` to the right, at rest. */
export function start(startDeg: number = START_DEG): State {
  if (!(finite(startDeg) && startDeg > 0 && startDeg < 90)) {
    throw new Error("the hand starts the swing more than 0° and less than 90° out");
  }
  return { t_s: 0.0, theta_rad: radians(startDeg), omega_rad_s: 0.0, side: -1, beats: 0 };
}

function rk4(c: Clock, beat: number, s: State, h: number): State {
  const w2 = OMEGA0 * OMEGA0;
  const k = OMEGA0 / c.q;
  const d = drive(c, beat, s.side);
  const th = s.theta_rad;
  const om = s.omega_rad_s;
  const k1t = om;
  const k1o = -w2 * Math.sin(th) - k * om + d;
  const t2 = th + (h / 2) * k1t;
  const o2 = om + (h / 2) * k1o;
  const k2t = o2;
  const k2o = -w2 * Math.sin(t2) - k * o2 + d;
  const t3 = th + (h / 2) * k2t;
  const o3 = om + (h / 2) * k2o;
  const k3t = o3;
  const k3o = -w2 * Math.sin(t3) - k * o3 + d;
  const t4 = th + h * k3t;
  const o4 = om + h * k3o;
  const k4t = o4;
  const k4o = -w2 * Math.sin(t4) - k * o4 + d;
  return {
    ...s,
    t_s: s.t_s + h,
    theta_rad: th + (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t),
    omega_rad_s: om + (h / 6) * (k1o + 2 * k2o + 2 * k3o + k4o),
  };
}

const watch = (c: Clock, s: State) => s.side * s.theta_rad - placeRad(c);
const crossed = (before: number, after: number) => before < 0 && 0 <= after;
const turned = (before: number, after: number) => before !== 0 && (after === 0 || before < 0 !== after < 0);

function locate(c: Clock, beat: number, s: State, h: number, what: "beat" | "turn"): number {
  let lo = 0.0;
  let hi = 1.0;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    const next = rk4(c, beat, s, h * mid);
    const past = what === "beat" ? crossed(watch(c, s), watch(c, next)) : turned(s.omega_rad_s, next.omega_rad_s);
    if (past) hi = mid;
    else lo = mid;
  }
  return hi;
}

function act(c: Clock, beat: number, s: State): State {
  let omega = s.omega_rad_s;
  if (c.kind === "deadbeat" && beat > 0) omega = copysign(Math.sqrt(omega * omega + (2 * beat) / INERTIA), s.side);
  return { ...s, omega_rad_s: omega, side: -s.side, beats: s.beats + 1 };
}

const turnBetween = (c: Clock, beat: number, s: State, h: number) =>
  Math.abs(rk4(c, beat, s, h * locate(c, beat, s, h, "turn")).theta_rad);

/** The engine's `advance`: `s` stepped on by `h`, the escapement's acts and the turning points within it. */
export function advance(c: Clock, s: State, h: number = STEP_S): [State, ClockEvent[]] {
  if (!(finite(h) && h > 0 && h <= STEP_S)) {
    throw new Error(`a step lasts more than nothing and at most ${STEP_S * 1000} ms`);
  }
  const beat = beatJ(c);
  const events: ClockEvent[] = [];
  let left = h;
  let now = s;
  while (left > 0) {
    let next = rk4(c, beat, now, left);
    let used = left;
    const acts = c.hooked && crossed(watch(c, now), watch(c, next));
    if (acts) {
      used = left * locate(c, beat, now, left, "beat");
      next = rk4(c, beat, now, used);
    }
    if (turned(now.omega_rad_s, next.omega_rad_s)) {
      events.push([next.t_s, "turn", degrees(turnBetween(c, beat, now, used))]);
    }
    if (acts) {
      next = act(c, beat, next);
      events.push([next.t_s, "beat", next.beats]);
    }
    now = next;
    left -= used;
  }
  return [now, events];
}

/** The engine's `beat_map`: one beat from just after an act on a swing to the left. */
export function beatMap(c: Clock, beat: number, omega: number): Beat | null {
  let s: State = { t_s: 0.0, theta_rad: -placeRad(c), omega_rad_s: -omega, side: 1, beats: 0 };
  let amplitude: number | null = null;
  while (s.t_s < SMALL_PERIOD_S * 2) {
    const next = rk4(c, beat, s, STEP_S);
    if (amplitude === null && turned(s.omega_rad_s, next.omega_rad_s)) amplitude = turnBetween(c, beat, s, STEP_S);
    if (crossed(watch(c, s), watch(c, next))) {
      const done = act(c, beat, rk4(c, beat, s, STEP_S * locate(c, beat, s, STEP_S, "beat")));
      if (amplitude === null) return null;
      return { beat_s: done.t_s, omega_rad_s: done.omega_rad_s, amplitude_rad: amplitude };
    }
    s = next;
  }
  return null;
}

function steadyFor(c: Clock, beat: number): Steady | null {
  const place = placeRad(c);
  const guess = averagedRad(c.q, beat);
  if (beat === 0 || guess <= Math.abs(place)) return null;
  let w0 = OMEGA0 * Math.sqrt(2 * (Math.cos(place) - Math.cos(guess)));
  let w1 = w0 * 1.001;
  let b0 = beatMap(c, beat, w0);
  let b1 = beatMap(c, beat, w1);
  for (let i = 0; i < SECANT_ROUNDS; i++) {
    if (b0 === null || b1 === null) return null;
    const f0 = b0.omega_rad_s - w0;
    const f1 = b1.omega_rad_s - w1;
    if (f1 === f0 || Math.abs(w1 - w0) <= SECANT_TOL * w1) break;
    [w0, w1] = [w1, w1 - (f1 * (w1 - w0)) / (f1 - f0)];
    [b0, b1] = [b1, beatMap(c, beat, w1)];
  }
  if (b1 === null) return null;
  const gain = DAY_S * (SMALL_PERIOD_S / (2 * b1.beat_s) - 1);
  const circular = circularSDay(b1.amplitude_rad);
  return {
    amplitude_rad: b1.amplitude_rad,
    beat_s: b1.beat_s,
    gain_s_day: gain,
    circular_s_day: circular,
    escapement_s_day: gain - circular,
  };
}

/** The engine's `steady`: the steady swing and rate, or null where the clock stops. */
export const steady = (c: Clock) => steadyFor(c, beatJ(c));

/** The engine's `swing_at`: Hoyng's averaged swing `t_s` after a start at `startRad`. */
export function swingAt(c: Clock, startRad: number, tS: number): number {
  if (!(finite(tS) && tS >= 0)) throw new Error("a time is naught or more");
  const rate = OMEGA0 / c.q;
  const place = Math.abs(placeRad(c));
  const steadySq = averagedRad(c.q, beatJ(c)) ** 2;
  if (!c.hooked || startRad <= place) return startRad * Math.exp((-rate * tS) / 2);
  if (steadySq > place * place) return Math.sqrt(steadySq + (startRad ** 2 - steadySq) * Math.exp(-rate * tS));
  const reachS = Math.log((startRad ** 2 - steadySq) / (place * place - steadySq)) / rate;
  if (tS <= reachS) return Math.sqrt(steadySq + (startRad ** 2 - steadySq) * Math.exp(-rate * tS));
  return place * Math.exp((-rate * (tS - reachS)) / 2);
}

/** The engine's `settle_s`: when the averaged swing comes within a hundredth of the steady one. */
export function settleS(c: Clock, startRad: number): number | null {
  const steadySq = averagedRad(c.q, beatJ(c)) ** 2;
  const place = Math.abs(placeRad(c));
  if (!c.hooked || steadySq <= place * place) return null;
  const near = (startRad ** 2 > steadySq ? 1.01 ** 2 : 0.99 ** 2) * steadySq;
  if ((startRad ** 2 - steadySq) * (startRad ** 2 - near) <= 0) return 0.0;
  return (Math.log((startRad ** 2 - steadySq) / (near - steadySq)) * c.q) / OMEGA0;
}

/** The engine's `figures`: the page's numbers for `c`. */
export function figures(c: Clock): EscapementFigures {
  checkClock(c);
  const beat = beatJ(c);
  const now = steady(c);
  const heavier = now !== null ? steadyFor(c, beat * HEAVIER) : null;
  return {
    power_w: powerW(c.weight_kg),
    beat_j: beat,
    fall_m: FALL_M / BEATS,
    averaged_deg: degrees(averagedRad(c.q, beat)),
    stops: now === null,
    amplitude_deg: now === null ? null : degrees(now.amplitude_rad),
    beat_s: now === null ? null : now.beat_s,
    gain_s_day: now === null ? null : now.gain_s_day,
    circular_s_day: now === null ? null : now.circular_s_day,
    escapement_s_day: now === null ? null : now.escapement_s_day,
    averaged_escapement_s_day: averagedEscapementSDay(c),
    heavier_s_day: now === null || heavier === null ? null : heavier.gain_s_day - now.gain_s_day,
    bob_j: now === null ? null : bobJ(now.amplitude_rad),
    settle_s: settleS(c, radians(START_DEG)),
    decay_s: (2 * c.q) / OMEGA0,
    decay_swings: c.q / Math.PI,
  };
}
