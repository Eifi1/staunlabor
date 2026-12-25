/**
 * The gyro against rolling, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ship_gyro.py` (the wave from the side, the yacht rolling with its
 * wheel locked, the roll and the wheel's tip step by step with the frame's stops, where they settle, and the
 * page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the yacht rolls frame by frame and the figures follow the sliders at once. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

export const BOAT_KG = 40_000.0;
export const GM_M = 1.2;
export const GYRATION_M = 2.1;
export const DAMPING = 0.05;
export const FULL_NMS = 14_000.0;
export const FULL_RPM = 7_600.0;
export const STOP_DEG = 60.0;
export const FRAME_KGM2 = 15.0;
export const RIGHTING_NM = 200.0;
export const RATED_DEG_S = 150.0;
export const HEIGHTS_M = [0.0, 0.4] as const;
export const WAVES_S = [2.5, 8.0] as const;
export const BRAKES_NMS = [100.0, 5_000.0] as const;
export const SPINS_RPM = [0.0, 7_600.0] as const;
export const STEP_S = 0.005;
export const SETTLE_S = 100.0;
export const READ_WAVES = 3;

const RAD = Math.PI / 180;
const BOAT_KGM2 = BOAT_KG * GYRATION_M ** 2;
const RIGHTS_NM = BOAT_KG * G * GM_M;
const OWN = Math.sqrt(RIGHTS_NM / BOAT_KGM2);
const DAMPS_NMS = 2 * DAMPING * OWN * BOAT_KGM2;
const STOP = STOP_DEG * RAD;

/** The engine's `Sea`: the waves from the side, the brake on the wheel's frame and the wheel's speed. */
export interface Sea {
  height_m: number;
  period_s: number;
  brake_nms: number;
  spin_rpm: number;
}

/** The engine's `Yacht`: the time, the wave's phase, the roll and its rate, the wheel's tip and its rate. */
export interface Yacht {
  t: number;
  phase: number;
  roll: number;
  roll_rate: number;
  tip: number;
  tip_rate: number;
}

/** The engine's `Settled`. */
export interface Settled {
  roll: number;
  tip: number;
  stops: boolean;
}

/** The engine's `GyroFigures`. */
export interface GyroFigures {
  wave_length_m: number;
  wave_torque_nm: number;
  own_s: number;
  momentum_nms: number;
  rated_nm: number;
  locked: number;
  needed: number | null;
  most_m: number;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Sea.__post_init__`: the same bounds, the same refusals. */
function checkSea(sea: Sea): void {
  if (!within(sea.height_m, HEIGHTS_M)) throw new Error("the waves are 0 to 0.4 m high");
  if (!within(sea.period_s, WAVES_S)) throw new Error("the waves' period is 2.5 to 8 s");
  if (!within(sea.brake_nms, BRAKES_NMS)) throw new Error("the brake is 100 to 5000 N m s");
  if (!within(sea.spin_rpm, SPINS_RPM)) throw new Error("the wheel makes 0 to 7600 turns a minute");
}

function waveLengthM(period_s: number): number {
  return (G * period_s ** 2) / (2 * Math.PI);
}

export function slopeRad(sea: Sea): number {
  return (Math.PI * sea.height_m) / waveLengthM(sea.period_s);
}

function momentumNms(sea: Sea): number {
  return (FULL_NMS * sea.spin_rpm) / FULL_RPM;
}

export function locked(sea: Sea): Yacht {
  checkSea(sea);
  const omega = (2 * Math.PI) / sea.period_s;
  const stiff = RIGHTS_NM - BOAT_KGM2 * omega ** 2;
  const damps = DAMPS_NMS * omega;
  const share = (RIGHTS_NM * slopeRad(sea)) / (stiff ** 2 + damps ** 2);
  return { t: 0, phase: 0, roll: -share * damps, roll_rate: share * stiff * omega, tip: 0, tip_rate: 0 };
}

function lockedRoll(sea: Sea): number {
  const start = locked(sea);
  return Math.hypot(start.roll, (start.roll_rate * sea.period_s) / (2 * Math.PI));
}

export function advance(sea: Sea, yacht: Yacht, steps: number, free: boolean): Yacht {
  checkSea(sea);
  const omega = (2 * Math.PI) / sea.period_s;
  const spin = momentumNms(sea);
  const push = RIGHTS_NM * slopeRad(sea);
  const hull = (t: number, roll: number, rate: number) =>
    push * Math.sin(yacht.phase + omega * t) - DAMPS_NMS * rate - RIGHTS_NM * roll;
  const held = (t: number, y: readonly number[]) => [y[1], hull(t, y[0], y[1]) / BOAT_KGM2, 0, 0];
  const tipping = (t: number, y: readonly number[]) => {
    const across = spin * Math.cos(y[2]);
    const frame = across * y[1] - sea.brake_nms * y[3] - RIGHTING_NM * Math.sin(y[2]);
    return [y[1], (hull(t, y[0], y[1]) - across * y[3]) / BOAT_KGM2, y[3], frame / FRAME_KGM2];
  };
  let y = [yacht.roll, yacht.roll_rate, yacht.tip, free ? yacht.tip_rate : 0];
  for (let i = 0; i < steps; i += 1) {
    // On a stop the frame rests for as long as the wheel presses it there.
    const turned = spin * y[1] * Math.cos(y[2]) - RIGHTING_NM * Math.sin(y[2]);
    const rests = Math.abs(y[2]) >= STOP && turned * y[2] >= 0;
    y = rk4(free && !rests ? tipping : held, i * STEP_S, y, STEP_S);
    if (Math.abs(y[2]) >= STOP) {
      const tip = y[2] < 0 ? -STOP : STOP;
      y = [y[0], y[1], tip, y[3] * tip > 0 ? 0 : y[3]];
    }
  }
  const seconds = steps * STEP_S;
  const [roll, roll_rate, tip, tip_rate] = y;
  return { t: yacht.t + seconds, phase: yacht.phase + omega * seconds, roll, roll_rate, tip, tip_rate };
}

export function settled(sea: Sea): Settled {
  const read = Math.round((READ_WAVES * sea.period_s) / STEP_S);
  let yacht = advance(sea, locked(sea), Math.round(SETTLE_S / STEP_S) - read, true);
  let [roll, tip] = [0, 0];
  for (let i = 0; i < read; i += 1) {
    yacht = advance(sea, yacht, 1, true);
    roll = Math.max(roll, Math.abs(yacht.roll));
    tip = Math.max(tip, Math.abs(yacht.tip));
  }
  return { roll, tip, stops: tip >= STOP };
}

export function figures(sea: Sea): GyroFigures {
  checkSea(sea);
  const omega = (2 * Math.PI) / sea.period_s;
  const spin = momentumNms(sea);
  const length = waveLengthM(sea.period_s);
  const torque = RIGHTS_NM * slopeRad(sea);
  const share = spin > 0 ? torque / (spin * omega) : Infinity;
  return {
    wave_length_m: length,
    wave_torque_nm: torque,
    own_s: (2 * Math.PI) / OWN,
    momentum_nms: spin,
    rated_nm: spin * (RATED_DEG_S * RAD),
    locked: lockedRoll(sea),
    needed: share <= 1 ? Math.asin(share) : null,
    most_m: (((spin * omega * Math.sin(STOP)) / RIGHTS_NM) * length) / Math.PI,
  };
}
