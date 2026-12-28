/**
 * Half of it stays in the rubbing, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/disc_coupling.py` — what
 * comes of pressing the two discs together, and the discs at any moment — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and presses, and the drawing and the charts follow at once. Closed forms, no time loop. Not
 * ported: the exhibit's discs, which the page takes from the defaults. A change to the model is made in Python first.
 */

const FIRST_KG = 2.0;
const RADIUS_M = 0.15;
const GRIP = 0.25;
const STEEL_J_KG_K = 466.0;
const RAD_S_PER_RPM = Math.PI / 30;

/** The engine's `Discs`: the second disc's mass, kg, both speeds before they touch, turns a minute, the press, N. */
export interface Discs {
  second_kg: number;
  first_rpm: number;
  second_rpm: number;
  press_n: number;
}

/** The engine's `Outcome`. */
export interface Outcome {
  torque_nm: number;
  time_s: number;
  slipped: number;
  common_rpm: number;
  before_j: number;
  heat_j: number;
  share: number;
  first_change_j: number;
  second_change_j: number;
  power_w: number;
  warming_k: number;
}

/** The engine's `Moment`. */
export interface Moment {
  first_rpm: number;
  second_rpm: number;
  first_turns: number;
  second_turns: number;
  first_j: number;
  second_j: number;
  heat_j: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Discs.__post_init__`: the same bounds, the same refusals. */
function checkDiscs(d: Discs): void {
  within("second_kg", d.second_kg, 0.2, 20);
  within("first_rpm", d.first_rpm, 100, 600);
  within("second_rpm", d.second_rpm, -600, 600);
  within("press_n", d.press_n, 5, 400);
}

/** `½·m·R²`. */
const inertia = (massKg: number) => 0.5 * massKg * RADIUS_M ** 2;
/** `½·I·ω²`. */
const motionJ = (i: number, rpm: number) => 0.5 * i * (rpm * RAD_S_PER_RPM) ** 2;

/** The page's numbers for `d`. */
export function outcome(d: Discs): Outcome {
  checkDiscs(d);
  const one = inertia(FIRST_KG);
  const two = inertia(d.second_kg);
  const both = one + two;
  const gap = Math.abs(d.first_rpm - d.second_rpm) * RAD_S_PER_RPM;
  const torque = (2 / 3) * GRIP * d.press_n * RADIUS_M;
  const time = (one * two * gap) / (torque * both);
  const common = (one * d.first_rpm + two * d.second_rpm) / both;
  const first = motionJ(one, d.first_rpm);
  const second = motionJ(two, d.second_rpm);
  const heat = (one * two * gap ** 2) / (2 * both);
  return {
    torque_nm: torque,
    time_s: time,
    slipped: (gap * time) / 2 / (2 * Math.PI),
    common_rpm: common,
    before_j: first + second,
    heat_j: heat,
    share: heat / (first + second),
    first_change_j: motionJ(one, common) - first,
    second_change_j: motionJ(two, common) - second,
    power_w: torque * gap,
    warming_k: heat / ((FIRST_KG + d.second_kg) * STEEL_J_KG_K),
  };
}

/** The discs `tS` seconds after they touch; before that, below nought, each turns as it did. */
export function moment(d: Discs, tS: number): Moment {
  if (!Number.isFinite(tS)) throw new Error("t_s must be a number");
  const end = outcome(d);
  const rubbed = Math.min(Math.max(tS, 0), end.time_s);
  // How much of the rubbing is over; without a difference of speeds there is none.
  const done = end.time_s > 0 ? rubbed / end.time_s : 1;
  const after = Math.max(tS - end.time_s, 0);
  const before = Math.min(tS, 0);
  const course = (start: number) => {
    const now = start + (end.common_rpm - start) * done;
    return { now, turns: (start * before + ((start + now) / 2) * rubbed + end.common_rpm * after) / 60 };
  };
  const first = course(d.first_rpm);
  const second = course(d.second_rpm);
  return {
    first_rpm: first.now,
    second_rpm: second.now,
    first_turns: first.turns,
    second_turns: second.turns,
    first_j: motionJ(inertia(FIRST_KG), first.now),
    second_j: motionJ(inertia(d.second_kg), second.now),
    // The slip runs down evenly: what is left of the heat goes as the square of what is left of it.
    heat_j: end.heat_j * (1 - (1 - done) ** 2),
  };
}
