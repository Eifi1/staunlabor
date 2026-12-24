/**
 * The hoop that does not fall, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hula_hoop.py` — the body's shape, how much of its weight
 * the hoop is carried with, the height that holds, the slowest beat, how far the hoop trails, and
 * the live run — held to it by `simulate.test.ts`.
 *
 * Why here: the hoop turns while the reader moves the beat and the swing, and answers at once. A
 * change to the model is made in Python first. Only here: `launched` and `wobble`, the start and
 * the steadiness of the live run.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

export const WAIST_M = 0.11;
export const HIPS_M = 0.25;
export const TOP_M = 0.15;
export const HOURGLASS_DEG = 25.0;
export const CONE_DEG = 14.0;
export const RESISTANCE = 0.01;
export const DRIFT = 0.15;
export const START_M = -0.1;
export const LEAST_BEAT = 0.5;
export const MOST_BEAT = 3.0;
export const LEAST_SWING_M = 0.01;
export const MOST_SWING_M = 0.1;
export const LEAST_HOOP_M = 0.6;
export const MOST_HOOP_M = 1.2;
export const MOST_LAUNCH = 2.0;
export const STEP_S = 0.004;
export const MOST_RUN_S = 600.0;
export const HALVINGS = 80;

/** What people chose for three hoops: across, m, and beats a second. */
export const CHOSEN: readonly (readonly [across: number, beat: number])[] = [
  [0.804, 1.84],
  [0.75, 2.01],
  [0.704, 2.19],
];

export type Body = "hourglass" | "cone" | "straight";
export type End = "down" | "up" | "off";

/** The engine's `Setup`: the hips' circles a second, their radius, m, the hoop across, m, its turning
 *  when it is let go as a share of the beat, and the body's shape. */
export interface Setup {
  beat_hz: number;
  swing_m: number;
  hoop_m: number;
  launch: number;
  body: Body;
}

/** The engine's `HulaFigures`. */
export interface HulaFigures {
  level_m: number | null;
  tipping_m: number | null;
  least_hz: number | null;
  slope_deg: number | null;
  push: number | null;
  lag_deg: number;
  swing_s: number;
  slowest: number;
  fastest: number;
}

/** The live run: how far the hoop's middle leads the body's, rad, its turning, rad/s, the contact's
 *  height from the waist, m, the angle the body's middle has gone round and the hoop has rolled, rad. */
export type State = readonly number[];

const RAD = Math.PI / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ beat_hz, swing_m, hoop_m, launch }: Setup): void {
  if (!(beat_hz >= LEAST_BEAT && beat_hz <= MOST_BEAT))
    throw new RangeError(`the hips make ${LEAST_BEAT} to ${MOST_BEAT} circles a second`);
  if (!(swing_m >= LEAST_SWING_M && swing_m <= MOST_SWING_M))
    throw new RangeError(`the hips' circle has a radius of ${LEAST_SWING_M} to ${MOST_SWING_M} m`);
  if (!(hoop_m >= LEAST_HOOP_M && hoop_m <= MOST_HOOP_M))
    throw new RangeError(`the hoop is ${LEAST_HOOP_M} to ${MOST_HOOP_M} m across`);
  if (!(launch >= 0 && launch <= MOST_LAUNCH))
    throw new RangeError(`the hoop is launched at naught to ${MOST_LAUNCH} times the beat`);
}

const omega = (s: Setup) => 2 * Math.PI * s.beat_hz;

/** The body's radius at the height `z` and `tan β`, how fast it widens downwards. */
export function profile(body: Body, z: number): [radius: number, slope: number] {
  if (body === "straight") return [WAIST_M, 0];
  if (body === "cone") {
    const slope = Math.tan(CONE_DEG * RAD);
    return [WAIST_M - z * slope, slope];
  }
  const slope = Math.tan(HOURGLASS_DEG * RAD);
  const radius = Math.hypot(WAIST_M, z * slope);
  return [radius, (-z * slope * slope) / radius];
}

/** `S = ω²·(a − r + R·cos β)·tan β/g`: how much of its weight the hoop is carried with at `z`. */
export function share(s: Setup, z: number): number {
  const [radius, slope] = profile(s.body, z);
  const reach = s.swing_m - radius + s.hoop_m / 2 / Math.hypot(1, slope);
  return (omega(s) ** 2 * reach * slope) / G;
}

/** `K`: the hourglass's curvature over the one it needs at `z`; above one the hoop comes back. */
function firmness(s: Setup, z: number): number {
  const [radius, slope] = profile("hourglass", z);
  const cos = 1 / Math.hypot(1, slope);
  const widest = Math.tan(HOURGLASS_DEG * RAD);
  const curvature = ((WAIST_M * widest) ** 2 / radius ** 3) * cos ** 3;
  const reach = s.swing_m - radius + (s.hoop_m / 2) * cos ** 3;
  const needed = slope * slope * cos ** 3;
  return needed === 0 ? Infinity : (curvature * reach) / needed;
}

/** The height between hips and waist at which the hourglass carries most. */
function strongest(s: Setup): number {
  if (firmness(s, -HIPS_M) > 1) return -HIPS_M;
  let low = -HIPS_M;
  let high = 0;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (firmness(s, middle) > 1) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

/** The slowest beat, 1/s, at which the hourglass carries the hoop anywhere. */
export function leastBeat(s: Setup): number | null {
  if (s.body !== "hourglass") return null;
  return s.beat_hz / Math.sqrt(share(s, strongest(s)));
}

/** The height at which the hourglass holds the hoop, m from the waist, or none. */
function level(s: Setup): number | null {
  if (s.body !== "hourglass") return null;
  let low = strongest(s);
  let high = 0;
  if (share(s, low) < 1) return null;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (share(s, middle) > 1) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The cone's one height at which the push just carries the hoop: below it sinks, above it climbs. */
function tipping(s: Setup): number | null {
  if (s.body !== "cone") return null;
  const slope = Math.tan(CONE_DEG * RAD);
  const reach = G / (omega(s) ** 2 * slope);
  const radius = s.swing_m + s.hoop_m / 2 / Math.hypot(1, slope) - reach;
  const z = (WAIST_M - radius) / slope;
  return z >= -HIPS_M && z <= TOP_M ? z : null;
}

/** `√(a/(2D))`: the swing about being in step, in units of the beat. */
const tightness = (s: Setup, z: number) => Math.sqrt(s.swing_m / (2 * (s.hoop_m / 2 - profile(s.body, z)[0])));

/** `δ` in step, rad: the hoop trails by as much as makes good the rolling resistance. */
function lag(s: Setup, z: number): number {
  const radius = profile(s.body, z)[0];
  const reach = s.hoop_m / 2 - radius;
  const p = s.swing_m / (RESISTANCE * radius);
  const q = s.swing_m / reach;
  return -Math.asin(1 / Math.hypot(p, q)) - Math.atan2(q, p);
}

/** How far the hoop swings about being in step, as a share of the beat. */
export function wobble(s: Setup, y: State): number {
  const most = 2 * tightness(s, y[2]) * Math.sin(y[0] / 2);
  return Math.hypot(y[1] / omega(s) - 1, most);
}

/** The page's numbers for a setup. */
export function figures(s: Setup): HulaFigures {
  checkSetup(s);
  const held = level(s);
  const slope = held === null ? null : Math.atan(profile(s.body, held)[1]);
  const z = held ?? START_M;
  const tight = tightness(s, z);
  const reach = 2 * tightness(s, START_M);
  return {
    level_m: held,
    tipping_m: tipping(s),
    least_hz: leastBeat(s),
    slope_deg: slope === null ? null : slope / RAD,
    push: slope === null ? null : 1 / Math.sin(slope),
    lag_deg: lag(s, z) / RAD,
    swing_s: 1 / (s.beat_hz * tight),
    slowest: Math.max(0, 1 - reach),
    fastest: 1 + reach,
  };
}

/** The hoop let go: straight outwards, turning at the launch's share of the beat. */
export const launched = (s: Setup): State => [0, s.launch * omega(s), START_M, 0, 0];

/** The hoop in step at the height that holds, or where it is laid on. */
export function settled(s: Setup): State {
  const z = level(s) ?? START_M;
  return [lag(s, z), omega(s), z, 0, 0];
}

/** How a run is over: off the hips, off the top, or the hoop lost the body. */
export function ended(s: Setup, [delta, turning, z]: State): End | null {
  if (z <= -HIPS_M) return "down";
  if (z >= TOP_M) return "up";
  const reach = s.hoop_m / 2 - profile(s.body, z)[0];
  const pressed = s.swing_m * omega(s) ** 2 * Math.cos(delta) + reach * turning * turning;
  return pressed <= 0 ? "off" : null;
}

/** `seconds` on from `y`, in even steps of at most `STEP_S`; a run that is over stays. */
export function step(s: Setup, y: State, seconds: number): State {
  if (!(seconds >= 0 && seconds <= MOST_RUN_S)) throw new RangeError(`a run is naught to ${MOST_RUN_S} s long`);
  const beat = omega(s);
  const drive = s.swing_m * beat * beat;
  const rates = (_t: number, [delta, turning, z]: readonly number[]) => {
    const [radius, slope] = profile(s.body, z);
    const reach = s.hoop_m / 2 - radius;
    const pressed = Math.max(0, drive * Math.cos(delta) + reach * turning * turning);
    const pull = (-drive * Math.sin(delta)) / (2 * reach);
    const drag = (RESISTANCE * pressed * radius * Math.sign(turning)) / (2 * reach * reach);
    const push = drive * Math.cos(delta) + (s.hoop_m / 2 / Math.hypot(1, slope) - radius) * turning * turning;
    return [turning - beat, pull - drag, DRIFT * ((push * slope) / G - 1), beat, (turning * reach) / (s.hoop_m / 2)];
  };
  const n = Math.ceil(seconds / STEP_S);
  for (let i = 0; i < n && ended(s, y) === null; i++) y = rk4(rates, 0, y, seconds / n);
  return y;
}
