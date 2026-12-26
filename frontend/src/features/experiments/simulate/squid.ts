/**
 * The browser port of the ring with two gaps (`backend/staunlabor/domain/experiments/squid_ring.py`): what the ring carries
 * without a voltage, the mean voltage above that, and what flows through each gap. Held to the engine by `cases/squid.json`
 * (`simulate.test.ts`); the model, its sources and its limits stand in the engine's docstring. A change to the model is made in
 * Python first.
 */

import type { SquidRequest } from "@/shared/types/experiments";

export type Ring = SquidRequest;

/** The sliders' ends: the field through the ring, its area, the current sent through. */
export const FIELD_NT = [0, 5] as const;
export const AREA_MM2 = [0.1, 4] as const;
export const BIAS_UA = [1, 40] as const;
/** What one gap carries without a voltage. */
export const GAP_UA = 10;
/** A millionth of 50 µT, a round number for the Earth's field. */
export const MILLIONTH_NT = 0.05;

const SHUNT_OHM = 3;
/** h/2e, both exact since 2019. */
const FLUX_QUANTUM_WB = 6.62607015e-34 / (2 * 1.602176634e-19);

/** The engine's `RingFigures`. */
export interface RingFigures {
  quanta: number;
  quantum_nt: number;
  critical_ua: number;
  left_ua: number;
  right_ua: number;
  voltage_uv: number;
  frequency_ghz: number;
  step_uv: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => x >= low && x <= high;

function check(r: Ring) {
  if (!within(r.field_nt, FIELD_NT)) throw new Error("the field is naught to 5 nT");
  if (!within(r.area_mm2, AREA_MM2)) throw new Error("the ring has 0.1 to 4 mm²");
  if (!within(r.bias_ua, BIAS_UA)) throw new Error("the current is 1 to 40 µA");
}

/** The field that puts one flux quantum through the ring. */
function quantumNt(r: Ring): number {
  return (FLUX_QUANTUM_WB / (r.area_mm2 * 1e-6)) * 1e9;
}

/** The flux in quanta less the nearest whole number, −½ to ½: whole quanta change nothing. */
function apart(r: Ring, field_nt: number): number {
  const quanta = field_nt / quantumNt(r);
  return quanta - Math.floor(quanta + 0.5);
}

/** The most the ring carries without a voltage. */
function criticalUa(r: Ring, field_nt: number): number {
  return 2 * GAP_UA * Math.cos(Math.PI * apart(r, field_nt));
}

/** The mean voltage across the ring, naught as long as it carries the current. */
export function voltageUv(r: Ring, field_nt: number): number {
  const most = criticalUa(r, field_nt);
  return r.bias_ua <= most ? 0 : (SHUNT_OHM / 2) * Math.sqrt(r.bias_ua ** 2 - most ** 2);
}

/** What circles in the ring besides; under a voltage it is naught on average. */
function circlingUa(r: Ring): number {
  const most = criticalUa(r, r.field_nt);
  if (r.bias_ua > most) return 0;
  return GAP_UA * Math.cos(Math.asin(r.bias_ua / most)) * Math.sin(Math.PI * apart(r, r.field_nt));
}

export function figures(r: Ring): RingFigures {
  check(r);
  const volts = voltageUv(r, r.field_nt);
  const circling = circlingUa(r);
  return {
    quanta: r.field_nt / quantumNt(r),
    quantum_nt: quantumNt(r),
    critical_ua: criticalUa(r, r.field_nt),
    left_ua: r.bias_ua / 2 + circling,
    right_ua: r.bias_ua / 2 - circling,
    voltage_uv: volts,
    frequency_ghz: (volts * 1e-6) / FLUX_QUANTUM_WB / 1e9,
    step_uv: voltageUv(r, r.field_nt + MILLIONTH_NT) - volts,
  };
}

/** A current rounded down to a tenth: what the ring carries never reads as much as a current that is too much for it. */
export function floorTenth(amps: number): number {
  return Math.floor(amps * 10 + 1e-9) / 10;
}
