/**
 * What the little rotor at the back is for, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/helicopter_tail.py` — the power of a rotor, the
 * torque it leaves on the cabin, the push that holds it, the figures and the turn — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the cabin turns at 60 frames a second and answers the pedal at once. The turn's
 * step is exact, whatever a frame's length. A change to the model is made in Python first.
 */

export const G_M_S2 = 9.80665;
export const AIR_KG_M3 = 1.225;
const FOOT_M = 0.3048;
const INCH_M = 0.0254;

/** The engine's `Rotor`: radius, the disc's share of blade, the tips' speed, how many times the least power a push
 *  costs, the blades' drag coefficient. */
interface Rotor {
  radius_m: number;
  solidity: number;
  tip_m_s: number;
  kappa: number;
  drag: number;
}

export const MAIN: Rotor = {
  radius_m: 4.013,
  solidity: (4 * 0.171) / (Math.PI * 4.013),
  tip_m_s: 666 * FOOT_M,
  kappa: 1.15,
  drag: 0.008,
};
export const TAIL: Rotor = {
  radius_m: 0.648,
  solidity: (2 * 0.12) / (Math.PI * 0.648),
  tip_m_s: 692 * FOOT_M,
  kappa: 1.4,
  drag: 0.0107,
};

export const ARM_M = (282 - 100) * INCH_M;
export const MASS_KG = 1089;
export const LOADINGS = [
  [998, 934],
  [1157, 979],
] as const;
export const BRAKE_PER_S = 0.8645;
/** Read in free hover: the rotor's push, lb, the engine's power, hp, the tail rotor's push, lb, and power, hp. */
export const MEASURED = [
  [2800, 263, 158, 27.5],
  [2400, 215, 130, 20.9],
  [2000, 177, 112, 15.8],
  [1700, 151, 93, 13.1],
] as const;

export const LAYOUTS = ["tail", "stopped", "pair"] as const;
export const DRIVES = ["engine", "none"] as const;
/** What holds the cabin: a running tail rotor, one that stands still, or two rotors on one mast. */
export type Layout = (typeof LAYOUTS)[number];
/** What turns the rotor: the engine, or without it the air. */
type Drive = (typeof DRIVES)[number];

/** The engine's `Setup`. */
export interface Setup {
  layout: Layout;
  drive: Drive;
  mass_kg: number;
  arm_m: number;
  push_n: number;
}

/** The engine's `HelicopterFigures`. */
export interface HelicopterFigures {
  main_w: number;
  torque_nm: number;
  back_nm: number;
  hold_n: number;
  held_w: number;
  tail_w: number;
  share: number;
  inertia_kg_m2: number;
  accel_rad_s2: number;
  settle_rad_s: number;
  first_turn_s: number;
}

/** The engine's `Turn`: the cabin's rate and how far it has come, the nose to the right positive. */
export interface Turn {
  rate_rad_s: number;
  angle_rad: number;
}

const within = (x: number, lo: number, hi: number) => x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!LAYOUTS.includes(s.layout)) throw new Error("the layout is tail, stopped or pair");
  if (!DRIVES.includes(s.drive)) throw new Error("the drive is engine or none");
  if (!within(s.mass_kg, 600, 1270)) throw new Error("the mass is 600 to 1270 kg");
  if (!within(s.arm_m, 4, 7)) throw new Error("the lever arm is 4 to 7 m");
  if (!within(s.push_n, 0, 1200)) throw new Error("the push is 0 to 1200 N");
}

const idealPowerW = (thrustN: number, radiusM: number) =>
  Math.sqrt(thrustN ** 3 / (2 * AIR_KG_M3 * Math.PI * radiusM ** 2));

function rotorPowerW(rotor: Rotor, thrustN: number): number {
  const disc = AIR_KG_M3 * Math.PI * rotor.radius_m ** 2;
  const blades = ((rotor.solidity * rotor.drag) / 8) * disc * rotor.tip_m_s ** 3;
  return rotor.kappa * idealPowerW(thrustN, rotor.radius_m) + blades;
}

const torqueNm = (massKg: number) => (rotorPowerW(MAIN, massKg * G_M_S2) * MAIN.radius_m) / MAIN.tip_m_s;

/** The push at the tail that holds the cabin still. */
export const holdN = (massKg: number, armM: number) => torqueNm(massKg) / armM;

function inertiaKgM2(massKg: number): number {
  const [[light, small], [heavy, large]] = LOADINGS;
  return small + ((massKg - light) * (large - small)) / (heavy - light);
}

/** All the page says of a setup, apart from the turn as it runs. */
export function figures(s: Setup): HelicopterFigures {
  checkSetup(s);
  const driven = s.drive === "engine";
  const main = driven ? rotorPowerW(MAIN, s.mass_kg * G_M_S2) : 0;
  const torque = driven && s.layout !== "pair" ? torqueNm(s.mass_kg) : 0;
  const runs = s.layout === "tail";
  const back = runs ? s.push_n * s.arm_m : 0;
  const tail = runs ? rotorPowerW(TAIL, s.push_n) : 0;
  const inertia = inertiaKgM2(s.mass_kg);
  const accel = (torque - back) / inertia;
  const hold = torque / s.arm_m;
  return {
    main_w: main,
    torque_nm: torque,
    back_nm: back,
    hold_n: hold,
    held_w: rotorPowerW(TAIL, hold),
    tail_w: tail,
    share: driven ? tail / (main + tail) : 0,
    inertia_kg_m2: inertia,
    accel_rad_s2: accel,
    settle_rad_s: runs ? accel / BRAKE_PER_S : 0,
    first_turn_s: s.layout === "stopped" && driven ? Math.sqrt((4 * Math.PI) / accel) : 0,
  };
}

/** The turn `dt` seconds later, exact for a setup that does not change meanwhile. */
export function step(s: Setup, turn: Turn, dt: number): Turn {
  const accel = figures(s).accel_rad_s2;
  if (s.layout !== "tail") {
    const rate = turn.rate_rad_s + accel * dt;
    return { rate_rad_s: rate, angle_rad: turn.angle_rad + ((turn.rate_rad_s + rate) / 2) * dt };
  }
  const settled = accel / BRAKE_PER_S;
  const left = Math.exp(-BRAKE_PER_S * dt);
  const over = turn.rate_rad_s - settled;
  return {
    rate_rad_s: settled + over * left,
    angle_rad: turn.angle_rad + settled * dt + (over * (1 - left)) / BRAKE_PER_S,
  };
}
