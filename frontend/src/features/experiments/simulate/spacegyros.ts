/**
 * Four gyros turn a space station, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/control_moment_gyros.py` — what comes of a turn, the station at any moment, and what turns of every
 * length ask of the gyros — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the station, its gyros and the charts follow at once. Closed forms and one integral by
 * Simpson's rule, no time loop. Not ported: the attitude of balance and a gyro's torque, which only the checks ask for. A change to the
 * model is made in Python first.
 */

const GYRO_NMS = 4760.0;
const ORBIT_RAD_S = 1.1461e-3;
const [ALONG, ACROSS, UPRIGHT, SKEW] = [19_886_842.0, 27_966_826.0, 40_507_299.0, 3_039_659.0];
const SLUG_FT2 = 1.3558179483;
export const HOLD_S = 1800.0;
export const QUICKEST_MIN = 20;
export const SLOWEST_MIN = 240;
export const PIECES = 120;

const INERTIA = ACROSS * SLUG_FT2;
const UNEVEN = 2 * Math.hypot((UPRIGHT - ALONG) / 2, SKEW) * SLUG_FT2;
const NO_PULL_NM = 1e-9;
const TAU = 2 * Math.PI;
const RAD = Math.PI / 180;

/** The engine's `Turn`: how far, degrees, in how many minutes, with how many gyros, and whether gravity pulls unevenly. */
export interface Turn {
  angle_deg: number;
  minutes: number;
  gyros: number;
  pull: "on" | "off";
}

/** The engine's `Moment`. */
export interface Moment {
  angle_deg: number;
  rate_deg_min: number;
  pull_nm: number;
  given_nms: number;
  turning_nms: number;
  held_nms: number;
  tilt_deg: number;
}

/** The engine's `Course`; `full_s` is null if the gyros are never full. */
export interface Course {
  capacity_nms: number;
  held_nms: number[];
  most_nms: number;
  hold_nm: number;
  full_s: number | null;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Turn.__post_init__`: the same bounds, the same refusals. */
function checkTurn(turn: Turn): void {
  within("angle_deg", turn.angle_deg, 10, 180);
  within("minutes", turn.minutes, QUICKEST_MIN, SLOWEST_MIN);
  if (![2, 3, 4].includes(turn.gyros)) throw new Error("gyros must be 2, 3 or 4");
  if (turn.pull !== "on" && turn.pull !== "off") throw new Error("pull must be on or off");
}

/** Gravity's torque at `angle`, rad, N·m. */
const pullAt = (turn: Turn, angle: number) =>
  turn.pull === "on" ? 1.5 * ORBIT_RAD_S ** 2 * UNEVEN * Math.sin(2 * angle) : 0;

/** `Θ·(τ − sin(2πτ)/2π)`, rad; `Θ` after the turn. */
function angleAt(turn: Turn, tS: number): number {
  const done = Math.min(tS / (60 * turn.minutes), 1);
  return turn.angle_deg * RAD * (done - Math.sin(TAU * done) / TAU);
}

/** `J·θ̇`, N·m·s. */
function turningAt(turn: Turn, tS: number): number {
  const span = 60 * turn.minutes;
  const done = Math.min(tS / span, 1);
  return ((INERTIA * turn.angle_deg * RAD) / span) * (1 - Math.cos(TAU * done));
}

/** Simpson's rule for what gravity gives between two moments, N·m·s. */
function piece(turn: Turn, start: number, end: number): number {
  const ends = pullAt(turn, angleAt(turn, start)) + pullAt(turn, angleAt(turn, end));
  return ((end - start) / 6) * (ends + 4 * pullAt(turn, angleAt(turn, (start + end) / 2)));
}

/** What gravity has given by `tS`, N·m·s: through the turn, and evenly while the station is held. */
function givenBy(turn: Turn, tS: number): number {
  const span = Math.min(tS, 60 * turn.minutes);
  let total = 0;
  for (let i = 0; i < PIECES; i++) total += piece(turn, (i * span) / PIECES, ((i + 1) * span) / PIECES);
  return total + pullAt(turn, turn.angle_deg * RAD) * (tS - span);
}

/** When the gyros are full, if that is during the turn: the first piece past it, halved until it is found. */
function fullWhileTurning(turn: Turn, held: readonly number[], capacity: number): number | null {
  const step = (60 * turn.minutes) / PIECES;
  const past = held.findIndex((value) => Math.abs(value) >= capacity);
  if (past < 0) return null;
  let [low, high] = [(past - 1) * step, past * step];
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (Math.abs(givenBy(turn, middle) - turningAt(turn, middle)) >= capacity) high = middle;
    else low = middle;
  }
  return high;
}

/** The page's numbers for `turn`. */
export function course(turn: Turn): Course {
  checkTurn(turn);
  const capacity = turn.gyros * GYRO_NMS;
  const span = 60 * turn.minutes;
  const step = span / PIECES;
  const held = [0];
  let given = 0;
  for (let i = 0; i < PIECES; i++) {
    given += piece(turn, i * step, (i + 1) * step);
    held.push(given - turningAt(turn, (i + 1) * step));
  }
  const pull = pullAt(turn, turn.angle_deg * RAD);
  const hold = Math.abs(pull) < NO_PULL_NM ? 0 : pull;
  let full = fullWhileTurning(turn, held, capacity);
  if (full === null && hold !== 0) full = span + (Math.sign(hold) * capacity - held[PIECES]) / hold;
  return {
    capacity_nms: capacity,
    held_nms: held,
    most_nms: Math.max(...held.map(Math.abs)),
    hold_nm: hold,
    full_s: full,
  };
}

/** The station `tS` seconds after the turn began; ask for no moment past the one its gyros are full. */
export function moment(turn: Turn, tS: number): Moment {
  checkTurn(turn);
  within("t_s", tS, 0, 60 * turn.minutes + HOLD_S);
  const angle = angleAt(turn, tS);
  const given = givenBy(turn, tS);
  const turning = turningAt(turn, tS);
  const held = given - turning;
  const share = Math.min(Math.max(held / (turn.gyros * GYRO_NMS), -1), 1);
  return {
    angle_deg: angle / RAD,
    rate_deg_min: (60 * turning) / INERTIA / RAD,
    pull_nm: pullAt(turn, angle),
    given_nms: given,
    turning_nms: turning,
    held_nms: held,
    tilt_deg: Math.asin(share) / RAD,
  };
}

/** What the gyros would have to hold at most for a turn by `angleDeg` under gravity, N·m·s, for every whole minute it may last. */
export function needs(angleDeg: number): number[] {
  return Array.from(
    { length: SLOWEST_MIN - QUICKEST_MIN + 1 },
    (_, i) => course({ angle_deg: angleDeg, minutes: QUICKEST_MIN + i, gyros: 4, pull: "on" }).most_nms,
  );
}
