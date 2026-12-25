/**
 * Why the room keeps turning, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/semicircular_canals.py` — the chair's turning, what a sense with a time constant
 * makes of it, the angle felt, the liquid's shift in its ring, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing asks at every frame, and the reader brakes whenever he likes. Closed forms, no time loop.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const RAMP_S = 0.5;
export const FADED_DEG_S = 2.8;
const LIQUID_S = 0.005;
const CUPULA_S = 4.2;
export const UNTRAINED_S = 8.89;
export const DANCERS_S = 7.24;
export const SPEED_DEG_S: readonly [number, number] = [10, 180];
export const TURN_S: readonly [number, number] = [1, 120];
export const BRAKE_S: readonly [number, number] = [0.5, 60];
export const TAU_S: readonly [number, number] = [2, 30];

/** The engine's `Spin`: the chair's speed, the time until the brake, the braking and the feeling's time constant. */
export interface Spin {
  speed_deg_s: number;
  turn_s: number;
  brake_s: number;
  tau_s: number;
}

/** The engine's `State`. */
export interface State {
  speed_deg_s: number;
  angle_deg: number;
  felt_deg_s: number;
  felt_angle_deg: number;
  shift_deg: number;
}

/** The engine's `DizzyFigures`. */
export interface DizzyFigures {
  turns: number;
  felt_turns: number;
  unfelt_s: number | null;
  before_deg_s: number;
  after_deg_s: number;
  lasts_s: number;
  shift_deg: number;
}

/** The engine's `Spin.__post_init__`: the same bounds, the same refusals. */
function checkSpin(spin: Spin): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the chair's speed, °/s,", spin.speed_deg_s, SPEED_DEG_S],
    ["the time until the brake, s,", spin.turn_s, TURN_S],
    ["the braking, s,", spin.brake_s, BRAKE_S],
    ["the feeling's time constant, s,", spin.tau_s, TAU_S],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

function followed(start: number, slope: number, s: number, tau: number): number {
  return start * Math.exp(-s / tau) - slope * tau * Math.expm1(-s / tau);
}

function followedDegS(spin: Spin, t: number, tau: number): number {
  let value = followed(0, spin.speed_deg_s / RAMP_S, Math.min(t, RAMP_S), tau);
  if (t > RAMP_S) value = followed(value, 0, Math.min(t, spin.turn_s) - RAMP_S, tau);
  if (t > spin.turn_s) {
    value = followed(value, -spin.speed_deg_s / spin.brake_s, Math.min(t - spin.turn_s, spin.brake_s), tau);
  }
  return followed(value, 0, Math.max(0, t - spin.turn_s - spin.brake_s), tau);
}

export function state(spin: Spin, t: number): State {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time runs from the start");
  const begun = Math.min(t, RAMP_S);
  const braked = Math.min(Math.max(0, t - spin.turn_s), spin.brake_s);
  const speed = spin.speed_deg_s * (begun / RAMP_S - braked / spin.brake_s);
  const steady = Math.max(0, Math.min(t, spin.turn_s) - RAMP_S);
  const ways = begun ** 2 / (2 * RAMP_S) + steady + braked - braked ** 2 / (2 * spin.brake_s);
  const felt = followedDegS(spin, t, spin.tau_s);
  return {
    speed_deg_s: speed,
    angle_deg: spin.speed_deg_s * ways,
    felt_deg_s: felt,
    felt_angle_deg: spin.tau_s * (speed - felt),
    shift_deg: -LIQUID_S * followedDegS(spin, t, CUPULA_S),
  };
}

function fadesS(degS: number, tau: number): number {
  return tau * Math.log(Math.max(1, Math.abs(degS) / FADED_DEG_S));
}

export function figures(spin: Spin): DizzyFigures {
  checkSpin(spin);
  const { speed_deg_s: w, tau_s: tau, turn_s: turn, brake_s: brake } = spin;
  const stands = turn + brake;
  const before = followedDegS(spin, turn, tau);
  const after = followedDegS(spin, stands, tau);
  const unfelt = RAMP_S + fadesS(followedDegS(spin, RAMP_S, tau), tau);
  const turnsOver = tau * Math.log1p((before * brake) / (w * tau));
  return {
    turns: state(spin, stands).angle_deg / 360,
    felt_turns: (tau * w * (1 - turnsOver / brake)) / 360,
    unfelt_s: unfelt <= turn ? unfelt : null,
    before_deg_s: before,
    after_deg_s: after,
    lasts_s: fadesS(after, tau),
    shift_deg: Math.max(...[RAMP_S, stands].map((t) => Math.abs(state(spin, t).shift_deg))),
  };
}
