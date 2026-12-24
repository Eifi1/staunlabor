/**
 * The balls that throttle the steam, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/centrifugal_governor.py` — where the balls circle, the
 * speed the engine settles at under a load, the offset, the friction it needs, the gain at which it
 * begins to hunt, how a small disturbance dies away, and the live run — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the balls whirl while the reader moves the load, the lever and the brake, and the curve
 * follows at once. A change to the model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

export const ARM_M = 0.5;
export const RATED_RPM = 50.0;
export const RATED = (RATED_RPM * 2 * Math.PI) / 60;
export const LEAST_DEG = 10.0;
export const MOST_DEG = 75.0;
export const TOP_RPM = 100.0;
export const LEAST_LOAD = 0.1;
export const MOST_LOAD = 0.9;
export const LEAST_GAIN = 2.0;
export const MOST_GAIN = 20.0;
export const MOST_FRICTION = 6.0;
export const LEAST_SPIN_UP_S = 2.0;
export const MOST_SPIN_UP_S = 20.0;
export const STEP_S = 0.005;
export const MOST_RUN_S = 600.0;
export const HALVINGS = 80;

/** The engine's `Setup`: the load as a share of the engine's full force, the valve's way closed by a
 *  metre of the sleeve's lift, the arms' friction, 1/s, the flywheel's seconds from rest to its
 *  speed, and whether the governor works the valve. */
export interface Setup {
  load: number;
  gain: number;
  friction: number;
  spin_up_s: number;
  regulated: boolean;
}

/** The engine's `GovernorFigures`. */
export interface GovernorFigures {
  speed_rpm: number;
  angle_deg: number;
  lift_cm: number;
  light_rpm: number;
  heavy_rpm: number;
  droop: number;
  offset_rpm: number;
  friction_needed: number;
  settles: boolean;
  gain_edge: number | null;
  fade_s: number | null;
  swing_s: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ load, gain, friction, spin_up_s }: Setup): void {
  if (!(load >= LEAST_LOAD && load <= MOST_LOAD))
    throw new RangeError(`the load is ${LEAST_LOAD} to ${MOST_LOAD} of the engine's full force`);
  if (!(gain >= LEAST_GAIN && gain <= MOST_GAIN))
    throw new RangeError(`a metre of lift closes ${LEAST_GAIN} to ${MOST_GAIN} times the valve's way`);
  if (!(friction >= 0 && friction <= MOST_FRICTION))
    throw new RangeError(`the friction is naught to ${MOST_FRICTION} a second`);
  if (!(spin_up_s >= LEAST_SPIN_UP_S && spin_up_s <= MOST_SPIN_UP_S))
    throw new RangeError(`the flywheel takes ${LEAST_SPIN_UP_S} to ${MOST_SPIN_UP_S} s to its speed`);
}

/** rad/s as turns a minute. */
export const rpm = (omega: number) => (omega * 60) / (2 * Math.PI);
/** `cos φ = g/(l·ω²)`: where the balls circle at `ω`; one while they hang. */
const cosAt = (omega: number) => (omega * omega * ARM_M <= G ? 1 : G / (ARM_M * omega * omega));

export const LIFT_RPM = rpm(Math.sqrt(G / ARM_M));
export const COS_RATED = cosAt(RATED);

/** `u = ½ − k·2l·(cos φ_n − cos φ)`, between shut and open. */
const valve = (gain: number, phi: number) =>
  Math.min(1, Math.max(0, 0.5 - gain * 2 * ARM_M * (COS_RATED - Math.cos(phi))));

/** The arms' angle and the shaft's speed at which the steam equals the load. */
export function settled(load: number, gain: number): [phi: number, omega: number] {
  const cos = COS_RATED + (load - 0.5) / (gain * 2 * ARM_M);
  return [Math.acos(cos), Math.sqrt(G / (ARM_M * cos))];
}

/** `δ = |dω/dL| = ω/(4·l·k·cos φ)`, rad/s. */
function offset(load: number, gain: number): number {
  const [phi, omega] = settled(load, gain);
  return omega / (4 * ARM_M * gain * Math.cos(phi));
}

/** `ω_n/(S·δ)`: with less friction the engine hunts. */
const frictionNeeded = (s: Setup) => RATED / (s.spin_up_s * offset(s.load, s.gain));

/** The gain at which hunting begins; `MOST_GAIN` if none does, null if already the gentlest hunts. */
function gainEdge(s: Setup): number | null {
  const calm = (gain: number) => s.friction > RATED / (s.spin_up_s * offset(s.load, gain));
  let low = LEAST_GAIN;
  let high = MOST_GAIN;
  if (!calm(low)) return null;
  if (calm(high)) return MOST_GAIN;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (calm(middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** `c, p, q` of `λ³ + c·λ² + p·λ + q`, the small disturbances' equation. */
function coefficients(s: Setup): [c: number, p: number, q: number] {
  const [phi, omega] = settled(s.load, s.gain);
  const sin2 = Math.sin(phi) ** 2;
  const feedback = 2 * omega * (RATED / s.spin_up_s) * 2 * ARM_M * s.gain * sin2 * Math.cos(phi);
  return [s.friction, omega * omega * sin2, feedback];
}

/** The slowest disturbance's rate, 1/s, and the time of one swing, s; null where nothing swings. */
function modes(s: Setup): [rate: number, swing: number | null] {
  const [c, p, q] = coefficients(s);
  let low = -c - Math.cbrt(q);
  let high = 0;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (((middle + c) * middle + p) * middle + q > 0) high = middle;
    else low = middle;
  }
  const real = (low + high) / 2;
  const half = (-c - real) / 2;
  const square = half * half + q / real;
  if (square >= 0) return [Math.max(real, half + Math.sqrt(square)), null];
  return [Math.max(real, half), (2 * Math.PI) / Math.sqrt(-square)];
}

/** The page's numbers for a governor at work. */
export function figures(s: Setup): GovernorFigures {
  checkSetup(s);
  const [phi, omega] = settled(s.load, s.gain);
  const light = settled(LEAST_LOAD, s.gain)[1];
  const heavy = settled(MOST_LOAD, s.gain)[1];
  const needed = frictionNeeded(s);
  const [rate, swing] = modes(s);
  const settles = s.friction > needed;
  return {
    speed_rpm: rpm(omega),
    angle_deg: (phi * 180) / Math.PI,
    lift_cm: 100 * 2 * ARM_M * (COS_RATED - Math.cos(phi)),
    light_rpm: rpm(light),
    heavy_rpm: rpm(heavy),
    droop: (light - heavy) / light,
    offset_rpm: rpm(offset(s.load, s.gain)),
    friction_needed: needed,
    settles,
    gain_edge: gainEdge(s),
    fade_s: settles && rate < 0 ? -1 / rate : null,
    swing_s: swing,
  };
}

/** The live run: the arms' angle, rad, its rate, rad/s, the shaft's speed, rad/s, the valve's opening
 *  and the angle the shaft has turned by, rad. */
export type State = readonly number[];

/** The engine settled at its load, the governor at work. */
export function atRest(s: Setup): State {
  const [phi, omega] = settled(s.load, s.gain);
  return [phi, 0, omega, s.load, 0];
}

/** `seconds` on from `y`, in even steps of at most `STEP_S`. */
export function step(s: Setup, y: State, seconds: number): State {
  if (!(seconds >= 0 && seconds <= MOST_RUN_S)) throw new RangeError(`a run is naught to ${MOST_RUN_S} s long`);
  const n = Math.ceil(seconds / STEP_S);
  const least = (LEAST_DEG * Math.PI) / 180;
  const most = (MOST_DEG * Math.PI) / 180;
  const top = (TOP_RPM * 2 * Math.PI) / 60;
  const held = y[3];
  const rates = (_t: number, [phi, turning, omega]: readonly number[]) => {
    const steam = s.regulated ? valve(s.gain, phi) : held;
    const swing = Math.sin(phi) * (omega * omega * Math.cos(phi) - G / ARM_M) - s.friction * turning;
    return [turning, swing, (RATED / s.spin_up_s) * (steam - s.load), 0, omega];
  };
  for (let i = 0; i < n; i++) {
    const [phi, turning, omega, steam, turned] = rk4(rates, 0, y, seconds / n);
    // The arms' stops take all their swing; an engine does not run backwards under its load.
    const angle = Math.min(most, Math.max(least, phi));
    const rate = phi < least ? Math.max(0, turning) : phi > most ? Math.min(0, turning) : turning;
    const speed = Math.min(top, Math.max(0, omega));
    y = [angle, rate, speed, s.regulated ? valve(s.gain, angle) : steam, turned];
  }
  return y;
}
