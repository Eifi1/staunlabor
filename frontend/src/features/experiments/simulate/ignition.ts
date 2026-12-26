/**
 * The browser port of the ignition coil's engine (`backend/staunlabor/domain/experiments/inductive_kick.py`): the current that
 * grows in the primary winding, the voltage once it is broken off, and when that jumps a gap. Held to the engine by
 * `cases/ignition.json` (`simulate.test.ts`); the model, its sources and its limits stand in the engine's docstring. A change
 * to the model is made in Python first.
 */

import type { IgnitionRequest } from "@/shared/types/experiments";

export type Setup = IgnitionRequest;

/** The sliders' ends: how long the switch is closed, how long the break takes, the turns of the secondary for one, the gap. */
export const CLOSED_MS = [0.5, 15] as const;
export const BREAK_US = [1, 10000] as const;
export const TURNS = [1, 200] as const;
export const GAP_MM = [1, 15] as const;
/** The battery. */
export const BATTERY_V = 12;

const HENRY = 9.7e-3;
const OHM = 3.1;
const OWN_PF = 22;
const CAPACITOR_UF = 0.22;
const PLUG_PF = 50;
const AIR_KV_MM = 3;

/** The engine's `IgnitionFigures`. */
export interface IgnitionFigures {
  amps: number;
  energy_mj: number;
  capacitance_uf: number;
  primary_v: number;
  peak_v: number;
  peak_us: number;
  swing_us: number;
  needed_v: number;
  reach_mm: number;
  spark_us: number | null;
  closing_v: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => x >= low && x <= high;

function check(s: Setup) {
  if (!within(s.closed_ms, CLOSED_MS)) throw new Error("the switch is closed for 0.5 to 15 ms");
  if (!within(s.break_us, BREAK_US)) throw new Error("the break takes 1 to 10,000 µs");
  if (!within(s.turns, TURNS)) throw new Error("the secondary has 1 to 200 turns for one of the primary");
  if (!within(s.gap_mm, GAP_MM)) throw new Error("the gap is 1 to 15 mm wide");
}

function checkTime(t: number) {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("a time is naught or more");
}

/** The primary's current `t_ms` after the switch was closed. */
export function grownA(t_ms: number): number {
  checkTime(t_ms);
  return (-BATTERY_V / OHM) * Math.expm1((-OHM * t_ms) / 1000 / HENRY);
}

/** The secondary's voltage while the current grows. */
export function fillingV(turns: number, t_ms: number): number {
  checkTime(t_ms);
  return turns * BATTERY_V * Math.exp((-OHM * t_ms) / 1000 / HENRY);
}

/** All the capacitance, seen from the primary. */
const farad = (turns: number) => CAPACITOR_UF * 1e-6 + turns ** 2 * (OWN_PF + PLUG_PF) * 1e-12;

/** ω of the coil and that capacitance, per second. */
const swing = (turns: number) => 1 / Math.sqrt(HENRY * farad(turns));

/** The secondary's voltage `t_us` after the switch began to open, as long as no spark jumps. */
export function brokenV(s: Setup, t_us: number): number {
  checkTime(t_us);
  const w = swing(s.turns);
  const t = t_us * 1e-6;
  const long = s.break_us * 1e-6;
  const push = (s.turns * HENRY * grownA(s.closed_ms)) / long;
  if (t <= long) return 2 * push * Math.sin((w * t) / 2) ** 2;
  return 2 * push * Math.sin((w * long) / 2) * Math.sin(w * (t - long / 2));
}

/** When the voltage first reaches what the gap needs, or never. */
function sparkUs(s: Setup, peak_v: number, needed_v: number): number | null {
  if (peak_v < needed_v) return null;
  const w = swing(s.turns);
  const push = (s.turns * HENRY * grownA(s.closed_ms)) / (s.break_us * 1e-6);
  if (brokenV(s, Math.min(s.break_us, (1e6 * Math.PI) / w)) >= needed_v) {
    return (2e6 / w) * Math.asin(Math.sqrt(needed_v / (2 * push)));
  }
  return s.break_us / 2 + (1e6 / w) * Math.asin(needed_v / peak_v);
}

export function figures(s: Setup): IgnitionFigures {
  check(s);
  const amps = grownA(s.closed_ms);
  const half_us = (1e6 * Math.PI) / swing(s.turns);
  const peak_us = Math.min(half_us, (s.break_us + half_us) / 2);
  const peak_v = brokenV(s, peak_us);
  const needed_v = 1000 * AIR_KV_MM * s.gap_mm;
  return {
    amps,
    energy_mj: 500 * HENRY * amps ** 2,
    capacitance_uf: 1e6 * farad(s.turns),
    primary_v: peak_v / s.turns,
    peak_v,
    peak_us,
    swing_us: Math.min(2 * half_us, s.break_us / 2 + half_us),
    needed_v,
    reach_mm: peak_v / 1000 / AIR_KV_MM,
    spark_us: sparkUs(s, peak_v, needed_v),
    closing_v: fillingV(s.turns, 0),
  };
}
