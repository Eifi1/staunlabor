/**
 * The ball in the tower, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tuned_mass_damper.py` — the steady sway of a tower with
 * a ball hung in it for a wind of any beat, the best ropes and pistons, the worst beat, the sway
 * in gusts and the live swing — held to it by `simulate.test.ts`.
 *
 * Why here: the tower sways while the reader moves the ropes, the pistons and the wind, and the
 * curve follows at once. Written in real and imaginary parts, where the engine takes complex
 * numbers. A change to the model is made in Python first.
 */

import { G } from "./constants";
import { rk4, type Rhs } from "./numerics";

export const HOUSE_HZ = 0.15;
export const HOUSE_T = 66_000.0;
export const LEAN_CM = 1.0;
export const MOST_BALL_T = 3300.0;
export const LEAST_ROPE_M = 2.0;
export const MOST_ROPE_M = 30.0;
export const MOST_DAMPING = 0.6;
export const MOST_OWN = 0.05;
export const LEAST_WIND_S = 3.0;
export const MOST_WIND_S = 15.0;
export const STEP_S = 0.01;
export const SWEEP_FROM = 0.4;
export const SWEEP_TO = 2.0;
export const SWEEP_POINTS = 320;
export const SLOPE_STEP = 1e-5;

/** The engine's `Setup`: the ball in tonnes (naught: none), its ropes in metres, the pistons' and
 *  the tower's own damping as shares of the critical, the time of one push back and forth. */
export interface Setup {
  ball_t: number;
  rope_m: number;
  damping: number;
  own: number;
  wind_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ ball_t, rope_m, damping, own, wind_s }: Setup): void {
  if (!(ball_t >= 0 && ball_t <= MOST_BALL_T)) throw new RangeError(`the ball weighs naught to ${MOST_BALL_T} t`);
  if (!(rope_m >= LEAST_ROPE_M && rope_m <= MOST_ROPE_M))
    throw new RangeError(`the ropes are ${LEAST_ROPE_M} to ${MOST_ROPE_M} m long`);
  if (!(damping >= 0 && damping <= MOST_DAMPING))
    throw new RangeError(`the pistons' damping is naught to ${MOST_DAMPING}`);
  if (!(own >= 0 && own <= MOST_OWN)) throw new RangeError(`the tower's own damping is naught to ${MOST_OWN}`);
  if (!(wind_s >= LEAST_WIND_S && wind_s <= MOST_WIND_S))
    throw new RangeError(`the wind's beat is ${LEAST_WIND_S} to ${MOST_WIND_S} s`);
}

const massRatio = (s: Setup) => s.ball_t / HOUSE_T;
const tuning = (s: Setup) => Math.sqrt(G / s.rope_m) / (2 * Math.PI * HOUSE_HZ);

/** `L = g/(f·ω₁)²`: the rope that gives the ball `f` times the tower's beat. */
export const ropeFor = (f: number) => G / (f * 2 * Math.PI * HOUSE_HZ) ** 2;
/** `1/(1 + µ)`: both fixed points equally high. */
export const bestTuning = (mu: number) => 1 / (1 + mu);
/** `√(3µ/(8·(1 + µ)))`: the curve nearly level at both. */
export const bestDamping = (mu: number) => Math.sqrt((3 * mu) / (8 * (1 + mu)));

/** The two beats, as shares of the tower's, at which the pistons do not count, for a tower
 *  without damping of its own. */
export function fixedPoints(mu: number, f: number): [number, number] {
  const half = 1 + f * f * (1 + mu);
  const root = Math.sqrt(half * half - 2 * f * f * (2 + mu));
  return [Math.sqrt((half - root) / (2 + mu)), Math.sqrt((half + root) / (2 + mu))];
}

/** A complex number: its real and its imaginary part. */
type Complex = readonly [number, number];

const times = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c];
function over([a, b]: Complex, [c, d]: Complex): Complex {
  const size = c * c + d * d;
  return [(a * c + b * d) / size, (b * c - a * d) / size];
}
const size = ([a, b]: Complex) => Math.hypot(a, b);

/** The tower's sway and the ball's place in space at `g` times the tower's beat, as multiples of
 *  the standing lean, with their lag behind the push; `null` where they would grow without end. */
export function answers(s: Setup, g: number): [Complex, Complex] | null {
  const mu = massRatio(s);
  const f = tuning(s);
  const pull: Complex = [f * f, 2 * s.damping * f * g];
  const ball: Complex = [pull[0] - g * g, pull[1]];
  const own: Complex = [1 - g * g, 2 * s.own * g];
  if (mu === 0) return size(own) === 0 ? null : [over([1, 0], own), [0, 0]];
  const both = times([own[0] + mu * pull[0], own[1] + mu * pull[1]], ball);
  const square = times(pull, pull);
  const whole: Complex = [both[0] - mu * square[0], both[1] - mu * square[1]];
  return size(whole) === 0 ? null : [over(ball, whole), over(pull, whole)];
}

/** How far the tower sways to one side at `g` times its beat, in standing leans; `null` without end. */
export function sway(s: Setup, g: number): number | null {
  const both = answers(s, g);
  return both === null ? null : size(both[0]);
}

/** The beats the worst one is looked for between: the engine's `_candidates`. */
function candidates(s: Setup): number[] {
  const step = (SWEEP_TO - SWEEP_FROM) / SWEEP_POINTS;
  const beats = Array.from({ length: SWEEP_POINTS + 1 }, (_, i) => SWEEP_FROM + i * step);
  const mu = massRatio(s);
  const f = tuning(s);
  const half = (1 + f * f * (1 + mu)) / 2;
  const root = Math.sqrt(half * half - f * f);
  beats.push(Math.sqrt(half - root), Math.sqrt(half + root), 1 / Math.sqrt(1 + mu));
  return beats.filter((g) => g >= SWEEP_FROM && g <= SWEEP_TO).sort((a, b) => a - b);
}

/** The top of the one peak between `low` and `high`, by the slope: the heights agree to the last bit around it. */
function climbed(at: (g: number) => number, low: number, high: number): number {
  let [from, to] = [low, high];
  for (let i = 0; i < 50; i++) {
    const middle = (from + to) / 2;
    if (at(middle + SLOPE_STEP) > at(middle - SLOPE_STEP)) from = middle;
    else to = middle;
  }
  return (from + to) / 2;
}

/** The wind's beat that sways the tower furthest, and how far; `null` where some beat has no end. */
function worst(s: Setup): [number, number] | null {
  if (s.own === 0 && (s.ball_t === 0 || s.damping === 0)) return null;
  const at = (g: number) => sway(s, g) ?? 0;
  const beats = candidates(s);
  const heights = beats.map(at);
  // A tuned ball leaves two peaks almost equally high: each is climbed, not only the one the sweep saw higher.
  const highest = Math.max(...heights);
  let found: [number, number] = [beats[0], -1];
  heights.forEach((height, i) => {
    if (height < Math.max(...heights.slice(Math.max(0, i - 1), i + 2)) || height < 0.9 * highest) return;
    const g = climbed(at, beats[Math.max(0, i - 1)], beats[Math.min(beats.length - 1, i + 1)]);
    if (at(g) > found[1]) found = [g, at(g)];
  });
  return found;
}

/** The sway in gusts (a push equally strong at every beat) against the tower without the ball. */
function gustShare(s: Setup): number | null {
  if (s.own === 0) return null;
  const mu = massRatio(s);
  const f = tuning(s);
  if (mu === 0) return 1.0;
  const c1 = 2 * s.own;
  const c2 = 2 * s.damping * f;
  const b0 = f * f;
  const b1 = c2;
  const a0 = f * f;
  const a1 = c2 + c1 * f * f;
  const a2 = 1 + f * f * (1 + mu) + c1 * c2;
  const a3 = c1 + c2 * (1 + mu);
  const top = -a0 * a1 - a0 * a3 * (b1 * b1 - 2 * b0) + b0 * b0 * (a1 - a2 * a3);
  const square = top / (a0 * (a0 * a3 * a3 + a1 * a1 - a1 * a2 * a3));
  return Math.sqrt(square * 2 * s.own);
}

/** The engine's `DamperFigures`. */
export interface DamperFigures {
  mass_ratio: number;
  tuning: number;
  ball_s: number;
  best_rope_m: number | null;
  best_damping: number | null;
  house_cm: number | null;
  bare_cm: number | null;
  swing_cm: number | null;
  behind_deg: number | null;
  taken: number | null;
  worst_cm: number | null;
  worst_s: number | null;
  gusts: number | null;
}

/** The ball's swing seen in the tower, its lag behind the tower and its pistons' share of the heat. */
function ballFigures(s: Setup, both: [Complex, Complex] | null) {
  const mu = massRatio(s);
  if (mu === 0 || both === null) return { swing_cm: null, behind_deg: null, taken: null };
  const [house, ball] = both;
  const swing = size([ball[0] - house[0], ball[1] - house[1]]);
  const sways = size(house) > 0;
  const f = tuning(s);
  const g = 1 / (HOUSE_HZ * s.wind_s);
  const brake = 2 * s.damping * f * g;
  // The angle of (P − g²)/P, P the pull of ropes and pistons.
  const behind = ((Math.atan2(brake, f * f - g * g) - Math.atan2(brake, f * f)) * 180) / Math.PI;
  const pistons = mu * s.damping * tuning(s) * swing ** 2;
  const lost = pistons + s.own * size(house) ** 2;
  return {
    swing_cm: swing * LEAN_CM,
    behind_deg: sways ? behind : null,
    taken: lost > 0 ? pistons / lost : null,
  };
}

/** The page's numbers for the steady swing. */
export function figures(s: Setup): DamperFigures {
  checkSetup(s);
  const mu = massRatio(s);
  const f = tuning(s);
  const g = 1 / (HOUSE_HZ * s.wind_s);
  const both = answers(s, g);
  const bare = sway({ ...s, ball_t: 0 }, g);
  const peak = worst(s);
  return {
    mass_ratio: mu,
    tuning: f,
    ball_s: 1 / (HOUSE_HZ * f),
    best_rope_m: mu > 0 ? ropeFor(bestTuning(mu)) : null,
    best_damping: mu > 0 ? bestDamping(mu) : null,
    house_cm: both === null ? null : size(both[0]) * LEAN_CM,
    bare_cm: bare === null ? null : bare * LEAN_CM,
    ...ballFigures(s, both),
    worst_cm: peak === null ? null : peak[1] * LEAN_CM,
    worst_s: peak === null ? null : 1 / (HOUSE_HZ * peak[0]),
    gusts: gustShare(s),
  };
}

/** The live swing: the tower's sway and the ball's swing in it, cm; their speeds; the wind's phase. */
export type State = number[];
export const REST: State = [0.0, 0.0, 0.0, 0.0, 0.0];

/** The settled swing as the wind's push passes through naught; `null` where there is none. */
export function steady(s: Setup): State | null {
  const both = answers(s, 1 / (HOUSE_HZ * s.wind_s));
  if (both === null) return null;
  const [house, ball] = both.map(([re, im]) => [re * LEAN_CM, im * LEAN_CM]);
  const swing = s.ball_t > 0 ? [ball[0] - house[0], ball[1] - house[1]] : [0, 0];
  const wind = (2 * Math.PI) / s.wind_s;
  return [house[1], swing[1], house[0] * wind, swing[0] * wind, 0.0];
}

/** The two swings and the wind's phase as five first-order equations. */
function rates(s: Setup): Rhs {
  const mu = massRatio(s);
  const w1 = 2 * Math.PI * HOUSE_HZ;
  const w2 = w1 * tuning(s);
  const wind = (2 * Math.PI) / s.wind_s;
  return (_t, [x, r, vx, vr, phase]) => {
    const pull = w2 * w2 * r + 2 * s.damping * w2 * vr;
    const ax = w1 * w1 * (LEAN_CM * Math.sin(phase) - x) - 2 * s.own * w1 * vx + mu * pull;
    return mu > 0 ? [vx, vr, ax, -pull - ax, wind] : [vx, 0.0, ax, 0.0, wind];
  };
}

/** `seconds` on from `y`, in even steps of at most `STEP_S`. */
export function step(s: Setup, y: State, seconds: number): State {
  if (!(seconds >= 0 && seconds <= 3600)) throw new RangeError("a run is naught to an hour long");
  const n = Math.ceil(seconds / STEP_S);
  const rhs = rates(s);
  let now = y;
  for (let i = 0; i < n; i++) now = rk4(rhs, 0.0, now, seconds / n);
  return now;
}
