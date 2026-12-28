/**
 * The board that roars, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/bull_roarer.py`, held to it by
 * `simulate.test.ts`: the measured turning of a slat whirled on a cord, its tone and level, how far it is heard, and the run in which the
 * air winds the cord up and the cord flings the slat back.
 *
 * Why here: the drawing, the chart and the sound follow the run frame by frame, and every slider starts it anew. The sources and the
 * page's own choices stand in the engine's docstring. A change to the model is made in Python first.
 */

import { HZ, THRESHOLD_DB } from "./equalloud";

const SLOPE_M = 1.6;
const OFFSET_HZ = -5;
export const MEASURED_M = 4;
const MEASURED_RPM = 120;
const MEASURED_DB = 72;
const POWER = 5.4;
export const PATH_M = 0.8;
export const SLAT_M = 0.335;
const AIR_KG_M3 = 1.2;
const TORQUE = 0.1;
const SLAT_KG_M2 = 4.2;
const CORD_NM = 2.5e-5;
const CORD_MM = 2.5;
const WOUND_TURNS = 5;
export const RUN_S = 30;
const STEP_S = 0.005;
const KEPT = 2;
export const ARM_RPM: readonly [number, number] = [60, 120];
export const WIDTH_MM: readonly [number, number] = [40, 100];
export const CORDS_MM: readonly [number, number] = [2, 4];

/** The engine's `Roarer`: the arm's turns a minute, the slat's width and the cord's thickness. */
export interface Roarer {
  arm_rpm: number;
  width_mm: number;
  cord_mm: number;
}

/** The engine's `Moment`: the cord's twist and the slat's turns a second, both signed, the waves sent out so far, the level at 4 m. */
export interface Moment {
  t: number;
  twist_turns: number;
  spin_hz: number;
  waves: number;
  level_db: number;
}

/** The engine's `RoarerFigures`. */
export interface RoarerFigures {
  turns_hz: number;
  tone_hz: number;
  air_m_s: number;
  edge_share: number;
  level_db: number;
  reach_m: number | null;
  hold_turns: number;
  every_s: number | null;
  wound_turns: number | null;
}

/** The engine's `run`: the moments, and at every reversal the time and the cord's twist in turns. */
interface Run {
  moments: Moment[];
  reversals: [number, number][];
}

/** The engine's `Roarer.__post_init__`: the same bounds, the same refusals. */
function checkRoarer(roarer: Roarer): void {
  const bounds = { arm_rpm: ARM_RPM, width_mm: WIDTH_MM, cord_mm: CORDS_MM };
  for (const [name, [low, high]] of Object.entries(bounds)) {
    const value = roarer[name as keyof Roarer];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

function turnsHz(roarer: Roarer): number {
  return (SLOPE_M * (roarer.arm_rpm / 60)) / (roarer.width_mm / 1000) + OFFSET_HZ;
}

function levelDb(roarer: Roarer): number {
  return MEASURED_DB + 10 * POWER * Math.log10(roarer.arm_rpm / MEASURED_RPM);
}

function thresholdDb(hz: number): number {
  const i = HZ.filter((pitch) => pitch <= hz).length - 1;
  const share = Math.log(hz / HZ[i]) / Math.log(HZ[i + 1] / HZ[i]);
  return THRESHOLD_DB[i] + share * (THRESHOLD_DB[i + 1] - THRESHOLD_DB[i]);
}

function reachM(roarer: Roarer): number | null {
  const over = levelDb(roarer) - thresholdDb(2 * turnsHz(roarer));
  return over >= 0 ? MEASURED_M * 10 ** (over / 20) : null;
}

function rates(roarer: Roarer): { steady: number; air: number; cord: number } {
  const width = roarer.width_mm / 1000;
  const inertia = (SLAT_KG_M2 * SLAT_M * width ** 3) / 12;
  const cord = CORD_NM * (roarer.cord_mm / CORD_MM) ** 4;
  return {
    steady: 2 * Math.PI * turnsHz(roarer),
    air: (TORQUE * AIR_KG_M3 * SLAT_M * width ** 4) / inertia,
    cord: cord / inertia,
  };
}

export function run(roarer: Roarer): Run {
  checkRoarer(roarer);
  const { steady, air, cord } = rates(roarer);
  const loud = levelDb(roarer);
  const pull = (twist: number, spin: number) => air * spin * (steady - Math.abs(spin)) - cord * twist;
  const h = STEP_S;
  let twist = 2 * Math.PI * WOUND_TURNS;
  let spin = 0;
  let waves = 0;
  const moments: Moment[] = [{ t: 0, twist_turns: WOUND_TURNS, spin_hz: 0, waves: 0, level_db: 0 }];
  const reversals: [number, number][] = [];
  for (let k = 1; k <= Math.round(RUN_S / h); k += 1) {
    const a = pull(twist, spin);
    const s2 = spin + (h / 2) * a;
    const b = pull(twist + (h / 2) * spin, s2);
    const s3 = spin + (h / 2) * b;
    const c = pull(twist + (h / 2) * s2, s3);
    const s4 = spin + h * c;
    const d = pull(twist + h * s3, s4);
    const nextTwist = twist + (h / 6) * (spin + 2 * s2 + 2 * s3 + s4);
    const nextSpin = spin + (h / 6) * (a + 2 * b + 2 * c + d);
    if (spin * nextSpin < 0) {
      const share = spin / (spin - nextSpin);
      reversals.push([(k - 1 + share) * h, Math.abs(nextTwist) / (2 * Math.PI)]);
    }
    waves += (h * (Math.abs(spin) + Math.abs(nextSpin))) / (2 * Math.PI);
    twist = nextTwist;
    spin = nextSpin;
    if (k % KEPT === 0) {
      const turning = Math.abs(spin) / steady;
      moments.push({
        t: k * h,
        twist_turns: twist / (2 * Math.PI),
        spin_hz: spin / (2 * Math.PI),
        waves,
        level_db: turning > 0 ? Math.max(0, loud + 40 * Math.log10(turning)) : 0,
      });
    }
  }
  return { moments, reversals };
}

/** The engine's `figures`, from the run the page has already made. */
export function figures(roarer: Roarer, { reversals }: Run): RoarerFigures {
  checkRoarer(roarer);
  const turns = turnsHz(roarer);
  const air_m_s = ((2 * Math.PI * roarer.arm_rpm) / 60) * PATH_M;
  const { steady, air, cord } = rates(roarer);
  const [before, last] = [reversals.at(-2), reversals.at(-1)];
  return {
    turns_hz: turns,
    tone_hz: 2 * turns,
    air_m_s,
    edge_share: (steady * roarer.width_mm) / 2000 / air_m_s,
    level_db: levelDb(roarer),
    reach_m: reachM(roarer),
    hold_turns: (air * steady ** 2) / (4 * cord) / (2 * Math.PI),
    every_s: before && last ? last[0] - before[0] : null,
    wound_turns: last ? last[1] : null,
  };
}
