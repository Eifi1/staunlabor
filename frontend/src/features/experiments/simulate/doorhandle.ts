/**
 * The browser port of the door handle's engine (`backend/staunlabor/domain/experiments/static_shock.py`): the voltage that steps
 * over a carpet leave on the body, the spark's length and the shock. Held to the engine by `cases/doorhandle.json`
 * (`simulate.test.ts`); the model, its sources and its limits stand in the engine's docstring. A change to the model is made in
 * Python first.
 */

import type { DoorhandleRequest } from "@/shared/types/experiments";
import { paschen1889 } from "./spark";

export type Walk = DoorhandleRequest;

/** The sliders' ends: steps, the charge of a step, the soles' and the floor's resistance, the body's capacitance. */
export const STEPS = [1, 20] as const;
export const STEP_UC = [0.01, 0.1] as const;
export const LEAK_GOHM = [0.1, 1000] as const;
export const BODY_PF = [100, 300] as const;
/** How long a step takes, s. */
export const STEP_S = 0.5;
const SHOCK_OHM = 1500;
/** The least charge felt, µC, from the most to the least sensitive of the ways it was given. */
export const FELT_UC = [0.09, 0.26] as const;
const PAINFUL = 3.5;

const ATM_PA = 101_325;
/** Paschen's measured points at one atmosphere: mm and kV. */
const POINTS = paschen1889().map(([pd, v]) => [(1000 * pd) / ATM_PA, v / 1000] as const);

/** What the thresholds say of a charge. */
export type Level = "under" | "maybe" | "felt" | "painful";

/** The engine's `ShockFigures`. */
export interface ShockFigures {
  voltage_kv: number;
  settled_kv: number;
  leak_s: number;
  charge_uc: number;
  energy_mj: number;
  peak_a: number;
  tau_ns: number;
  gap_mm: number;
  level: Level;
}

const within = (x: number, [low, high]: readonly [number, number]) => x >= low && x <= high;

function check(w: Walk) {
  if (!(within(w.steps, STEPS) && Number.isInteger(w.steps))) throw new Error("the walk has 1 to 20 whole steps");
  if (!within(w.step_uc, STEP_UC)) throw new Error("a step leaves 0.01 to 0.1 µC");
  if (!within(w.leak_gohm, LEAK_GOHM)) throw new Error("soles and floor have 0.1 to 1000 GΩ");
  if (!within(w.body_pf, BODY_PF)) throw new Error("the body has 100 to 300 pF");
}

function checkTime(t: number) {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("a time after the start is naught or more");
}

/** How long until a standing walker has 1/e of his voltage left. */
const leakS = (w: Walk) => (w.leak_gohm * w.body_pf) / 1000;
/** Where the voltage would end, did the walk never end. */
const settledKv = (w: Walk) => (w.step_uc / STEP_S) * w.leak_gohm;

/** The body's voltage `t_s` after the first step. */
export function voltageKv(w: Walk, t_s: number): number {
  checkTime(t_s);
  return -settledKv(w) * Math.expm1(-t_s / leakS(w));
}

/** How far a spark of `kv` jumps, between Paschen's measured points; naught below the first. */
export function gapMm(kv: number): number {
  if (!(kv >= 0 && kv <= POINTS[POINTS.length - 1][1])) throw new Error("Paschen's table ends at 19.8 kV");
  for (let n = 1; n < POINTS.length; n++) {
    const [d0, v0] = POINTS[n - 1];
    const [d1, v1] = POINTS[n];
    if (v0 <= kv && kv <= v1) return d0 + ((d1 - d0) * (kv - v0)) / (v1 - v0);
  }
  return 0;
}

function level(charge: number): Level {
  if (charge < FELT_UC[0]) return "under";
  if (charge < FELT_UC[1]) return "maybe";
  return charge < PAINFUL * FELT_UC[1] ? "felt" : "painful";
}

/** The current through the finger `t_ns` after the spark. */
export function currentA(w: Walk, t_ns: number): number {
  checkTime(t_ns);
  const { peak_a, tau_ns } = figures(w);
  return peak_a * Math.exp(-t_ns / tau_ns);
}

export function figures(w: Walk): ShockFigures {
  check(w);
  const kv = voltageKv(w, w.steps * STEP_S);
  const charge = (w.body_pf * kv) / 1000;
  return {
    voltage_kv: kv,
    settled_kv: settledKv(w),
    leak_s: leakS(w),
    charge_uc: charge,
    energy_mj: (w.body_pf * kv ** 2) / 2000,
    peak_a: (1000 * kv) / SHOCK_OHM,
    tau_ns: (SHOCK_OHM * w.body_pf) / 1000,
    gap_mm: gapMm(kv),
    level: level(charge),
  };
}
