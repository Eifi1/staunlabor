/**
 * Galileo's bells, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/galileo_ramp.py` — the rolling ball's
 * acceleration on a flat track or in a groove, its place and speed let go at
 * the top or pushed up from the foot, every ring in the order heard, the bells
 * spaced evenly or for an even beat, their tones and how they fade — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader drags the bells, tilts the track and lets the ball go,
 * and the drawing, the chart, the intervals and the sound follow at once, sixty
 * times a second. Closed forms, no time loop: the ball in the drawing is its
 * place at the frame's time, and a change to the model is made in Python
 * first. Not ported: the exhibit's track and its count of bells, which the page
 * takes from the defaults.
 */

import { G, SOLID_BALL_INERTIA } from "./constants";

export const LEAST_ANGLE_DEG = 0.5;
export const MOST_ANGLE_DEG = 10.0;
export const SHORTEST_M = 0.5;
export const LONGEST_M = 6.0;
const SMALLEST_BALL_M = 0.01;
const LARGEST_BALL_M = 0.1;
export const WIDEST_GROOVE = 0.9;
export const LIGHTEST_KG = 0.01;
export const HEAVIEST_KG = 5.0;
export const CLOSEST_M = 0.01;
const FEWEST_BELLS = 1;
const MOST_BELLS = 7;
const BELL_NOTES = [84, 86, 88, 91, 93, 96, 98];
const A4_HZ = 440.0;
const A4_NUMBER = 69;
export const RING_S = 0.3;

/** The engine's `Ramp`: the slope, the track's length, the ball's diameter,
 *  the groove's width (0 a flat track) and the ball's mass. */
export interface Ramp {
  angle_deg: number;
  length_m: number;
  ball_m: number;
  groove_m: number;
  mass_kg: number;
}

/** The engine's `Ring`: when, and which bell, 0 the one nearest the top. */
export interface Ring {
  time_s: number;
  bell: number;
}

/** The engine's `RampFigures`. */
export interface RampFigures {
  share: number;
  contact_radius_m: number;
  acceleration_m_s2: number;
  run_s: number;
  foot_speed_m_s: number;
  force_n: number;
  foot_momentum: number;
  rings_s: number[];
  intervals_s: number[];
  gaps_m: number[];
  gap_ratios: number[];
  unevenness: number;
}

/** The engine's `Ramp.__post_init__`: a track the engine would refuse, refused. */
export function checkRamp(ramp: Ramp): Ramp {
  if (!(ramp.angle_deg >= LEAST_ANGLE_DEG && ramp.angle_deg <= MOST_ANGLE_DEG))
    throw new Error(`the slope stands ${LEAST_ANGLE_DEG}° to ${MOST_ANGLE_DEG}°`);
  if (!(ramp.length_m >= SHORTEST_M && ramp.length_m <= LONGEST_M))
    throw new Error(`the track runs ${SHORTEST_M} to ${LONGEST_M} m`);
  if (!(ramp.ball_m >= SMALLEST_BALL_M && ramp.ball_m <= LARGEST_BALL_M))
    throw new Error(`the ball is ${SMALLEST_BALL_M} to ${LARGEST_BALL_M} m across`);
  if (!(ramp.groove_m >= 0 && ramp.groove_m <= WIDEST_GROOVE * ramp.ball_m))
    throw new Error(`the groove is at most ${WIDEST_GROOVE} of the ball's diameter wide`);
  if (!(ramp.mass_kg >= LIGHTEST_KG && ramp.mass_kg <= HEAVIEST_KG))
    throw new Error(`the ball weighs ${LIGHTEST_KG} to ${HEAVIEST_KG} kg`);
  return ramp;
}

function contactRadiusM(ramp: Ramp): number {
  const r = ramp.ball_m / 2;
  const half = ramp.groove_m / 2;
  return Math.sqrt(r * r - half * half);
}

function share(ramp: Ramp): number {
  const r = ramp.ball_m / 2;
  const rc = contactRadiusM(ramp);
  return 1 / (1 + SOLID_BALL_INERTIA * (r / rc) ** 2);
}

function accelerationMS2(ramp: Ramp): number {
  // As Python's `math.radians`: the degree times π/180, taken once.
  return G * Math.sin(ramp.angle_deg * (Math.PI / 180)) * share(ramp);
}

export function runS(ramp: Ramp): number {
  return Math.sqrt((2 * ramp.length_m) / accelerationMS2(ramp));
}

function timeOk(t: number): void {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time is counted from the let-go or the push on");
}

export function placeM(ramp: Ramp, t: number, pushed = false): number {
  timeOk(t);
  const a = accelerationMS2(ramp);
  const run = runS(ramp);
  if (pushed) return t >= 2 * run ? ramp.length_m : 0.5 * a * (t - run) ** 2;
  return t >= run ? ramp.length_m : 0.5 * a * t * t;
}

export function speedMS(ramp: Ramp, t: number, pushed = false): number {
  timeOk(t);
  const a = accelerationMS2(ramp);
  const run = runS(ramp);
  if (pushed) return t > 2 * run ? 0.0 : a * (t - run);
  return t > run ? 0.0 : a * t;
}

function bellsOk(ramp: Ramp, bells: readonly number[]): void {
  if (!(bells.length >= FEWEST_BELLS && bells.length <= MOST_BELLS))
    throw new Error(`the track carries ${FEWEST_BELLS} to ${MOST_BELLS} bells`);
  let before = 0.0;
  for (const s of bells) {
    if (!(Number.isFinite(s) && s - before >= CLOSEST_M - 1e-12 && s <= ramp.length_m))
      throw new Error(`the bells stand down the track in order, at least ${CLOSEST_M} m apart`);
    before = s;
  }
}

function ringS(ramp: Ramp, s: number): number {
  if (!(s >= 0 && s <= ramp.length_m)) throw new Error("a place on the track lies between the top and the foot");
  return Math.sqrt((2 * s) / accelerationMS2(ramp));
}

export function rings(ramp: Ramp, bells: readonly number[], pushed = false): Ring[] {
  bellsOk(ramp, bells);
  const times = bells.map((s) => ringS(ramp, s));
  if (!pushed) return times.map((t, k) => ({ time_s: t, bell: k }));
  const run = runS(ramp);
  const up = times.map((t, k) => ({ time_s: run - t, bell: k })).reverse();
  const down = times.map((t, k) => ({ time_s: run + t, bell: k }));
  return [...up, ...down];
}

function countOk(count: number): void {
  if (!(Number.isInteger(count) && count >= FEWEST_BELLS && count <= MOST_BELLS))
    throw new Error(`the track carries ${FEWEST_BELLS} to ${MOST_BELLS} bells`);
}

export function evenBells(ramp: Ramp, count: number): number[] {
  countOk(count);
  return Array.from({ length: count }, (_, i) => ramp.length_m * ((i + 1) / count) ** 2);
}

export function equalBells(ramp: Ramp, count: number): number[] {
  countOk(count);
  return Array.from({ length: count }, (_, i) => ramp.length_m * ((i + 1) / count));
}

function steps(values: readonly number[]): number[] {
  return values.map((v, i) => v - (i === 0 ? 0.0 : values[i - 1]));
}

function intervalsS(ramp: Ramp, bells: readonly number[]): number[] {
  return steps(rings(ramp, bells).map((r) => r.time_s));
}

export function bellHz(bell: number): number {
  if (!(Number.isInteger(bell) && bell >= 0 && bell < BELL_NOTES.length))
    throw new Error(`the bells are numbered 0 to ${BELL_NOTES.length - 1} from the top`);
  return A4_HZ * 2 ** ((BELL_NOTES[bell] - A4_NUMBER) / 12);
}

export function ringLevel(sinceS: number): number {
  timeOk(sinceS);
  return Math.exp(-sinceS / RING_S);
}

export function figures(ramp: Ramp, bells: readonly number[]): RampFigures {
  const a = accelerationMS2(ramp);
  const run = runS(ramp);
  const intervals = intervalsS(ramp, bells);
  const gaps = steps(bells);
  const mean = intervals.reduce((sum, t) => sum + t, 0) / intervals.length;
  return {
    share: share(ramp),
    contact_radius_m: contactRadiusM(ramp),
    acceleration_m_s2: a,
    run_s: run,
    foot_speed_m_s: a * run,
    force_n: ramp.mass_kg * a,
    foot_momentum: ramp.mass_kg * a * run,
    rings_s: rings(ramp, bells).map((r) => r.time_s),
    intervals_s: intervals,
    gaps_m: gaps,
    gap_ratios: gaps.map((g) => g / gaps[0]),
    unevenness: (Math.max(...intervals) - Math.min(...intervals)) / mean,
  };
}
