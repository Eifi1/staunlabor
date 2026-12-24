/**
 * The compass without a magnet, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gyro_compass.py` — the level part of the stand's turn, the pull it
 * gives a spinning wheel's axle, where the axle comes to rest and how it swings there — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the axle swings before the reader's eyes while latitude, spin and travel change under the hand.
 * A change to the model is made in Python first.
 */

import { rk4 } from "./numerics";

export const EARTH_RAD_S = 7.292115e-5;
export const EARTH_M = 6_371_000.0;
export const WHEEL_KG = 10 * 0.45359237;
export const WHEEL_M = 6 * 0.0254;
export const ACROSS = 0.5;
export const LEAST_RPM = 1_000.0;
export const MOST_RPM = 30_000.0;
export const MOST_DAMPING = 1.0;
export const MOST_START_DEG = 175.0;
export const MOST_KMH = 2_000.0;
export const STEP_S = 0.05;
export const MOST_RUN_S = 1_200.0;
export const NEAR_DEG = 1.0;
export const LEAST_TURN = 1e-12;

const RAD = Math.PI / 180;

/** The engine's `Setup`: the latitude, the wheel's spin, the damping, where the axle starts, and the travel
 *  of its stand, both angles from north towards east. */
export interface Setup {
  latitude_deg: number;
  spin_rpm: number;
  damping_per_s: number;
  start_deg: number;
  speed_kmh: number;
  course_deg: number;
}

/** The engine's `State`: where the axle points, from north towards east, and how fast it turns. */
export interface State {
  heading_deg: number;
  rate_deg_s: number;
}

/** The engine's `CompassFigures`. */
export interface CompassFigures {
  north_deg_h: number;
  west_deg_h: number;
  turn_deg_h: number;
  rest_deg: number | null;
  period_s: number | null;
  moment_nm: number;
  settled_s: number | null;
}

const between = (v: number, low: number, high: number) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!between(s.latitude_deg, 0, 90)) throw new RangeError("the latitude is 0 to 90 degrees");
  if (!between(s.spin_rpm, LEAST_RPM, MOST_RPM))
    throw new RangeError(`the wheel spins ${LEAST_RPM} to ${MOST_RPM} times a minute`);
  if (!between(s.damping_per_s, 0, MOST_DAMPING))
    throw new RangeError(`the damping is naught to ${MOST_DAMPING} a second`);
  if (!between(s.start_deg, -MOST_START_DEG, MOST_START_DEG))
    throw new RangeError(`the axle starts at most ${MOST_START_DEG} degrees off north`);
  if (!between(s.speed_kmh, 0, MOST_KMH)) throw new RangeError(`the stand travels at naught to ${MOST_KMH} km/h`);
  if (!between(s.course_deg, 0, 360)) throw new RangeError("the course is 0 to 360 degrees");
}

/** The part of the stand's turn that lies along the ground, rad/s: to the north and to the west. */
export function turnParts(s: Setup): readonly [number, number] {
  const course = s.course_deg * RAD;
  const travel = s.speed_kmh / 3.6 / EARTH_M;
  const north = EARTH_RAD_S * Math.cos(s.latitude_deg * RAD) + travel * Math.sin(course);
  return [north, travel * Math.cos(course)];
}

/** The wheel's spin, rad/s. */
const spinRadS = (s: Setup) => (2 * Math.PI * s.spin_rpm) / 60;

/** The wheel as a plain disc about its axle, kg·m². */
const discInertia = () => (WHEEL_KG * (WHEEL_M / 2) ** 2) / 2;

/** Where the axle comes to rest, from north towards east (west is negative); null where nothing directs it. */
export function restDeg(s: Setup): number | null {
  const [north, west] = turnParts(s);
  if (Math.hypot(north, west) < LEAST_TURN) return null;
  // The naught added turns −0 into 0.
  return Math.atan2(-west, north) / RAD + 0;
}

/** How strongly the axle is drawn to its rest, 1/s². */
const stiffness = (s: Setup) => (spinRadS(s) * Math.hypot(...turnParts(s))) / ACROSS;

/** An angle taken the short way round, −180 to 180 degrees. */
export const off = (angle: number) => angle - 360 * Math.floor(angle / 360 + 0.5);

/** The axle held where it is to start, just let go. */
export const begin = (s: Setup): State => ({ heading_deg: s.start_deg, rate_deg_s: 0 });

/** One step of `h` seconds, angle and rate in radians, for a setup whose pull and rest are worked out once. */
function stepper(s: Setup): (y: number[], h: number) => number[] {
  const pull = stiffness(s);
  const rest = (restDeg(s) ?? 0) * RAD;
  const rhs = (_t: number, now: readonly number[]) => [
    now[1],
    -pull * Math.sin(now[0] - rest) - s.damping_per_s * now[1],
  ];
  return (y, h) => rk4(rhs, 0, y, h);
}

/** The axle `seconds` later, in even steps of at most `STEP_S`. */
export function advance(s: Setup, start: State, seconds: number): State {
  checkSetup(s);
  if (!between(seconds, 0, MOST_RUN_S)) throw new RangeError(`a run is naught to ${MOST_RUN_S} s long`);
  const steps = Math.ceil(seconds / STEP_S - 1e-9);
  const step = stepper(s);
  let y = [start.heading_deg * RAD, start.rate_deg_s * RAD];
  for (let i = 0; i < steps; i++) y = step(y, seconds / steps);
  return { heading_deg: y[0] / RAD, rate_deg_s: y[1] / RAD };
}

/** Where the axle points at `samples` even steps through the next `seconds`, the start included. */
export function path(s: Setup, start: State, seconds: number, samples: number): number[] {
  const out = [start.heading_deg];
  let y = start;
  for (let i = 0; i < samples; i++) {
    y = advance(s, y, seconds / samples);
    out.push(y.heading_deg);
  }
  return out;
}

/** How long from the start until the axle stays within `NEAR_DEG` of its rest; null if it does not in time. */
function settledS(s: Setup): number | null {
  const rest = restDeg(s);
  if (rest === null || s.damping_per_s === 0) return null;
  const pull = stiffness(s);
  const held = pull * (1 - Math.cos(NEAR_DEG * RAD));
  const step = stepper(s);
  let y = [s.start_deg * RAD, 0];
  let last = 0;
  for (let i = 0; i <= Math.round(MOST_RUN_S / STEP_S); i++) {
    const away = off(y[0] / RAD - rest);
    if (Math.abs(away) > NEAR_DEG) last = (i + 1) * STEP_S;
    // Too little swing is left ever to leave the degree again.
    else if (y[1] ** 2 / 2 + pull * (1 - Math.cos(away * RAD)) <= held) return last;
    y = step(y, STEP_S);
  }
  return null;
}

/** The page's numbers for `s`. */
export function figures(s: Setup): CompassFigures {
  checkSetup(s);
  const [north, west] = turnParts(s);
  const turn = Math.hypot(north, west);
  const rest = restDeg(s);
  const hour = 3600 / RAD;
  return {
    north_deg_h: north * hour,
    west_deg_h: west * hour,
    turn_deg_h: turn * hour,
    rest_deg: rest,
    period_s: rest === null ? null : (2 * Math.PI) / Math.sqrt(stiffness(s)),
    moment_nm: discInertia() * spinRadS(s) * turn,
    settled_s: settledS(s),
  };
}
