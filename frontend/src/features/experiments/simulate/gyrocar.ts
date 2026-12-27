/**
 * The car on two wheels, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gyro_car.py` (the car's lean and the wheel's tip step by step with
 * the frame's stops and the side wheels, where a run ends, and the page's figures), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the car moves frame by frame and the figures follow the sliders at once. A change to the model
 * is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

const CAR_KG = 2.75 * 1016.047;
const WHEEL_KG = 12 * 50.80235;
const WHEEL_M = 40 * 0.0254;
const HEIGHT_M = 0.8;
const GYRATION_M = 0.5;
const FRAME_KGM2 = 60.0;
const START_DEG = 1.0;
const RUN_S = 120.0;
const READ_S = 20.0;
export const BOARD_M = 0.8;
export const STOP_DEG = 50.0;
export const SIDE_WHEEL_DEG = 12.0;
export const SPINS_RPM = [0.0, 3_000.0] as const;
export const PUSHES_NM = [0.0, 600.0] as const;
export const CENTRES_NM = [-200.0, 200.0] as const;
export const BRAKES_NMS = [0.0, 2_000.0] as const;
export const LOADS_KG = [0.0, 300.0] as const;
export const STEP_S = 0.005;

const RAD = Math.PI / 180;
const CAR_KGM2 = CAR_KG * (HEIGHT_M ** 2 + GYRATION_M ** 2);
const TOPPLES_NM = CAR_KG * G * HEIGHT_M;
const WHEEL_KGM2 = (WHEEL_KG * (WHEEL_M / 2) ** 2) / 2;
const STOP = STOP_DEG * RAD;
const SIDE = SIDE_WHEEL_DEG * RAD;

/** What holds the wheel's frame. */
export type Frame = "locked" | "free" | "driven";

/** The engine's `Drive`: the frame, the wheel's speed, the motor's two pushes, the brake and the load. */
export interface Drive {
  frame: Frame;
  spin_rpm: number;
  push_nm_deg: number;
  centre_nm_deg: number;
  brake_nms: number;
  load_kg: number;
}

/** The engine's `Car`: the time, the lean and its rate, the wheel's tip and its rate, and whether it lies. */
export interface Car {
  t: number;
  lean: number;
  lean_rate: number;
  tip: number;
  tip_rate: number;
  down: boolean;
}

/** The engine's `End`. */
export interface End {
  fell_s: number | null;
  lean: [number, number];
  tip: [number, number];
}

/** The engine's `DriveFigures`. */
export interface DriveFigures {
  momentum_nms: number;
  topples_nm: number;
  yields_rad_s: number | null;
  least_push_nm_deg: number | null;
  least_rpm: number | null;
  turn_rad_s: number | null;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Drive.__post_init__`: the same bounds, the same refusals. */
function checkDrive(drive: Drive): void {
  if (!["locked", "free", "driven"].includes(drive.frame)) throw new Error("the frame is locked, free or driven");
  if (!within(drive.spin_rpm, SPINS_RPM)) throw new Error("the wheel makes 0 to 3000 turns a minute");
  if (!within(drive.push_nm_deg, PUSHES_NM)) throw new Error("the push by the lean is 0 to 600 N m a degree");
  if (!within(drive.centre_nm_deg, CENTRES_NM)) throw new Error("the push from the middle is -200 to 200 N m a degree");
  if (!within(drive.brake_nms, BRAKES_NMS)) throw new Error("the brake is 0 to 2000 N m s");
  if (!within(drive.load_kg, LOADS_KG)) throw new Error("the load is 0 to 300 kg");
}

export function start(): Car {
  return { t: 0, lean: START_DEG * RAD, lean_rate: 0, tip: 0, tip_rate: 0, down: false };
}

function momentum(drive: Drive): number {
  return (WHEEL_KGM2 * drive.spin_rpm * 2 * Math.PI) / 60;
}

function pushes(drive: Drive): [number, number] {
  return drive.frame === "driven" ? [drive.push_nm_deg / RAD, drive.centre_nm_deg / RAD] : [0, 0];
}

/** The motor's torque on the frame, N·m: what the drawing's arrow stands for. */
export function motorNm(drive: Drive, { lean, tip }: Pick<Car, "lean" | "tip">): number {
  const [push, centre] = pushes(drive);
  return push * lean + centre * tip;
}

export function advance(drive: Drive, car: Car, steps: number): Car {
  checkDrive(drive);
  if (car.down) return car;
  const spin = momentum(drive);
  const load = drive.load_kg * G * BOARD_M;
  const topples = (lean: number) => TOPPLES_NM * Math.sin(lean) + load * Math.cos(lean);
  const frame = (lean: number, rate: number, tip: number, tipRate: number) =>
    spin * rate * Math.cos(tip) + motorNm(drive, { lean, tip }) - drive.brake_nms * tipRate;
  const tipping = (_t: number, [lean, rate, tip, tipRate]: readonly number[]) => {
    const rights = spin * tipRate * Math.cos(tip);
    return [rate, (topples(lean) - rights) / CAR_KGM2, tipRate, frame(lean, rate, tip, tipRate) / FRAME_KGM2];
  };
  const held = (_t: number, y: readonly number[]) => [y[1], topples(y[0]) / CAR_KGM2, 0, 0];
  const moves = drive.frame !== "locked";
  let y = [car.lean, car.lean_rate, car.tip, moves ? car.tip_rate : 0];
  for (let i = 0; i < steps; i += 1) {
    // On a stop the frame rests for as long as it is pressed there.
    const rests = Math.abs(y[2]) >= STOP && frame(y[0], y[1], y[2], 0) * y[2] >= 0;
    y = rk4(moves && !rests ? tipping : held, 0, y, STEP_S);
    if (Math.abs(y[2]) >= STOP) {
      const tip = y[2] < 0 ? -STOP : STOP;
      y = [y[0], y[1], tip, y[3] * tip > 0 ? 0 : y[3]];
    }
    if (Math.abs(y[0]) >= SIDE) {
      const lean = y[0] < 0 ? -SIDE : SIDE;
      return { t: car.t + (i + 1) * STEP_S, lean, lean_rate: 0, tip: y[2], tip_rate: 0, down: true };
    }
  }
  const [lean, lean_rate, tip, tip_rate] = y;
  return { t: car.t + steps * STEP_S, lean, lean_rate, tip, tip_rate, down: false };
}

export function end(drive: Drive): End {
  const read = Math.round(READ_S / STEP_S);
  let car = advance(drive, start(), Math.round(RUN_S / STEP_S) - read);
  const lean: [number, number] = [car.lean, car.lean];
  const tip: [number, number] = [car.tip, car.tip];
  const lies = (): End => ({ fell_s: car.t, lean: [car.lean, car.lean], tip: [car.tip, car.tip] });
  for (let i = 0; i < read; i += 1) {
    if (car.down) return lies();
    car = advance(drive, car, 1);
    [lean[0], lean[1]] = [Math.min(lean[0], car.lean), Math.max(lean[1], car.lean)];
    [tip[0], tip[1]] = [Math.min(tip[0], car.tip), Math.max(tip[1], car.tip)];
  }
  return { fell_s: car.down ? car.t : null, lean, tip };
}

export function figures(drive: Drive): DriveFigures {
  checkDrive(drive);
  const spin = momentum(drive);
  const [, centre] = pushes(drive);
  const spins = spin > 0;
  const topples = TOPPLES_NM * Math.sin(RAD);
  const least = Math.sqrt(TOPPLES_NM * FRAME_KGM2 + CAR_KGM2 * Math.max(centre, 0));
  return {
    momentum_nms: spin,
    topples_nm: topples,
    yields_rad_s: spins ? topples / spin : null,
    least_push_nm_deg: drive.frame === "driven" && spins ? ((drive.brake_nms * TOPPLES_NM) / spin) * RAD : null,
    least_rpm: centre > 0 ? ((least / WHEEL_KGM2) * 60) / (2 * Math.PI) : null,
    turn_rad_s: centre > 0 && spins ? Math.min(centre, TOPPLES_NM) / spin : null,
  };
}
