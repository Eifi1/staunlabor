/**
 * Four propellers, four motions, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/quadcopter.py`: the thrusts
 * that make a tilt, a turn and a climb, and the flight of five seconds that follows from an order; held to it by `simulate.test.ts`.
 *
 * Why here: the page works the flight out anew with every move of a slider and draws it frame by frame. A change to the model is made in
 * Python first.
 */

import { rk4 } from "./numerics";

const G = 9.81;
const MASS_KG = 0.429;
const ARM_M = 0.1785;
const INERTIA_ROLL = 2.24e-3;
const INERTIA_PITCH = 2.98e-3;
const INERTIA_TURN = 4.8e-3;
const THRUST_FACTOR = 8.05e-6;
const TORQUE_FACTOR = 2.42e-7;
const LEAST_RPM = (10_350 * 3300) / 28_000;
const MOST_RPM = (41_400 * 3300) / 28_000;
const LAG_S = 0.0391;

const STIFFNESS = 64;
const TURN_GAIN = 5;
const GUST_NM = 0.05;
export const GUST_S: readonly [number, number] = [3, 3.2];
export const ORDER_S: readonly [number, number, number] = [0.2, 1.2, 2.2];
export const END_S = 5;
export const TIPPED_DEG = 60;
const STEP_S = 0.005;
const STEPS_A_SAMPLE = 4;

type Range = readonly [number, number];
export const TILT_DEG: Range = [-20, 20];
export const TURN_DEG_S: Range = [-90, 90];
export const CLIMB_M_S2: Range = [-2, 2];
export const BRAKE: Range = [0, 20];

const LEVER_M = ARM_M / Math.sqrt(2);
const TORQUE_M = TORQUE_FACTOR / THRUST_FACTOR;
/** Front right, back right, back left, front left: what each adds to a tilt forward, a tilt to the right and a turn to the right. */
export const SIGNS: readonly (readonly [number, number, number])[] = [
  [-1, -1, 1],
  [1, -1, -1],
  [1, 1, 1],
  [-1, 1, -1],
];

/** The engine's `Air`. */
export type Air = "gust" | "calm";

/** The engine's `Setup`. */
export interface Setup {
  pitch_deg: number;
  roll_deg: number;
  turn_deg_s: number;
  climb_m_s2: number;
  brake: number;
  air: Air;
}

/** The engine's `Moment`. */
export interface Moment {
  t: number;
  thrust_n: number[];
  pitch_deg: number;
  roll_deg: number;
  turned_deg: number;
  ahead_m: number;
  aside_m: number;
  height_m: number;
  speed_m_s: number;
}

/** The engine's `Craft`. */
export interface Craft {
  hover_n: number;
  hover_rpm: number;
  least_n: number;
  most_n: number;
  least_brake: number;
  tip_s: number;
  spin_rad_s2: number;
}

/** The engine's `Outcome`. */
export interface Outcome {
  tipped_s: number | null;
  sway_deg: number;
  gust_deg: number;
  away_m: number;
  drift_m_s: number;
  top_m_s: number;
  least_n: number;
  most_n: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, Range][] = [
    ["pitch_deg", s.pitch_deg, TILT_DEG],
    ["roll_deg", s.roll_deg, TILT_DEG],
    ["turn_deg_s", s.turn_deg_s, TURN_DEG_S],
    ["climb_m_s2", s.climb_m_s2, CLIMB_M_S2],
    ["brake", s.brake, BRAKE],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (s.air !== "gust" && s.air !== "calm") throw new Error("the air is one of gust, calm");
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

export function craft(): Craft {
  const hover = (MASS_KG * G) / 4;
  const perRpm = Math.PI / 30;
  const diagonal = (INERTIA_ROLL + INERTIA_PITCH) / 2;
  return {
    hover_n: hover,
    hover_rpm: Math.sqrt(hover / THRUST_FACTOR) / perRpm,
    least_n: THRUST_FACTOR * (LEAST_RPM * perRpm) ** 2,
    most_n: THRUST_FACTOR * (MOST_RPM * perRpm) ** 2,
    least_brake: LAG_S * STIFFNESS,
    tip_s: Math.sqrt((Math.PI * diagonal) / (hover * ARM_M)),
    spin_rad_s2: (MASS_KG * G * TORQUE_M) / INERTIA_TURN,
  };
}

/** The four thrusts that make a total thrust and three torques, before the motors' limits. */
function mix(total: number, pitch: number, roll: number, turn: number): number[] {
  return SIGNS.map(([p, r, y]) => total / 4 + (p * pitch + r * roll) / (4 * LEVER_M) + (y * turn) / (4 * TORQUE_M));
}

/** The order at `t`: the two tilts, rad, the turn, rad/s, the climb, m/s². */
function order(s: Setup, t: number): [number, number, number, number] {
  const [begins, turns, ends] = ORDER_S;
  if (!(begins <= t && t < ends)) return [0, 0, 0, 0];
  const way = t < turns ? 1 : -1;
  return [way * radians(s.pitch_deg), way * radians(s.roll_deg), radians(s.turn_deg_s), way * s.climb_m_s2];
}

/** The state's rates: four thrusts; tilt forward, to the right, turn and their rates; place ahead, aside, up and its rates. */
function rates(s: Setup, t: number, y: readonly number[], least: number, most: number): number[] {
  const thrust = y.slice(0, 4);
  const [pitch, roll, turned, pitchRate, rollRate, turnRate] = y.slice(4, 10);
  const [wantPitch, wantRoll, wantTurn, climb] = order(s, t);
  const wanted = mix(
    (MASS_KG * (G + climb)) / (Math.cos(pitch) * Math.cos(roll)),
    INERTIA_PITCH * (STIFFNESS * (wantPitch - pitch) - s.brake * pitchRate),
    INERTIA_ROLL * (STIFFNESS * (wantRoll - roll) - s.brake * rollRate),
    INERTIA_TURN * TURN_GAIN * (wantTurn - turnRate),
  );
  const follow = wanted.map((w, i) => (Math.min(most, Math.max(least, w)) - thrust[i]) / LAG_S);
  const torque = (k: 0 | 1 | 2) => {
    const [a, b, c, d] = SIGNS.map((sign, i) => sign[k] * thrust[i]);
    return a + b + (c + d);
  };
  const gust = s.air === "gust" && GUST_S[0] <= t && t < GUST_S[1] ? GUST_NM : 0;
  const lift = thrust.reduce((sum, f) => sum + f, 0) / MASS_KG;
  const ahead = lift * Math.sin(pitch) * Math.cos(roll);
  const aside = lift * Math.sin(roll);
  return [
    ...follow,
    pitchRate,
    rollRate,
    turnRate,
    (LEVER_M * torque(0)) / INERTIA_PITCH,
    (LEVER_M * torque(1) + gust) / INERTIA_ROLL,
    (TORQUE_M * torque(2)) / INERTIA_TURN,
    ...y.slice(13, 16),
    ahead * Math.cos(turned) - aside * Math.sin(turned),
    ahead * Math.sin(turned) + aside * Math.cos(turned),
    lift * Math.cos(pitch) * Math.cos(roll) - G,
  ];
}

const momentOf = (t: number, y: readonly number[]): Moment => ({
  t,
  thrust_n: y.slice(0, 4),
  pitch_deg: degrees(y[4]),
  roll_deg: degrees(y[5]),
  turned_deg: degrees(y[6]),
  ahead_m: y[10],
  aside_m: y[11],
  height_m: y[12],
  speed_m_s: Math.hypot(y[13], y[14]),
});

const tilt = (m: Moment) => Math.max(Math.abs(m.pitch_deg), Math.abs(m.roll_deg));

/** The flight from hover, fifty moments a second, up to the end or to the moment it tips over. */
export function run(s: Setup): Moment[] {
  checkSetup(s);
  const { hover_n, least_n, most_n } = craft();
  let y: number[] = [...Array<number>(4).fill(hover_n), ...Array<number>(12).fill(0)];
  const moments = [momentOf(0, y)];
  for (let k = 0; k < Math.round(END_S / STEP_S); k += 1) {
    // The order in the middle of the step holds for all of it.
    const middle = (k + 0.5) * STEP_S;
    y = rk4((_, state) => rates(s, middle, state, least_n, most_n), 0, y, STEP_S);
    if ((k + 1) % STEPS_A_SAMPLE === 0) {
      const now = momentOf((k + 1) * STEP_S, y);
      moments.push(now);
      if (tilt(now) > TIPPED_DEG) break;
    }
  }
  return moments;
}

/** The engine's `outcome`, of a flight already worked out. */
export function outcome(flight: readonly Moment[]): Outcome {
  const last = flight[flight.length - 1];
  const thrusts = flight.flatMap((m) => m.thrust_n);
  const largest = (since: number) => Math.max(0, ...flight.filter((m) => m.t > since).map(tilt));
  return {
    tipped_s: tilt(last) > TIPPED_DEG ? last.t : null,
    sway_deg: largest(last.t - 0.5),
    gust_deg: largest(GUST_S[0]),
    away_m: Math.hypot(last.ahead_m, last.aside_m, last.height_m),
    drift_m_s: last.speed_m_s,
    top_m_s: Math.max(...flight.map((m) => m.speed_m_s)),
    least_n: Math.min(...thrusts),
    most_n: Math.max(...thrusts),
  };
}
