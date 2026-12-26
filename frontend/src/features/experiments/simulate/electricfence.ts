/**
 * The browser port of the electric fence's engine (`backend/staunlabor/domain/experiments/fence_pulse.py`): the pulse
 * through whoever touches the wire, its charge, the line from which fibrillation sets in, and the mains beside it. Held to the
 * engine by `cases/electricfence.json` (`simulate.test.ts`); the model, its sources and its limits stand in the engine's
 * docstring. A change to the model is made in Python first.
 */

import type { ElectricfenceRequest } from "@/shared/types/experiments";

export type Fence = ElectricfenceRequest;

/** The sliders' ends: the wire's voltage untouched, the energy stored, the body's resistance. */
export const VOLTAGE_KV = [5, 10] as const;
export const ENERGY_J = [1, 5] as const;
export const BODY_OHM = [400, 2000] as const;
/** What stands for the energizer's transformer, the wire and the ground rod. */
const INSIDE_OHM = 500;

const PERIOD_S = 1;
const SHARE = 0.95;
const WEISS_MC = 1;
const WEISS_SLOPE = 0.494;
const PLATEAU_MC = 100;
const LONG_MA = 38;
const SOCKET_V = 230;
const SOCKET_OHM = 1000;

/** The engine's `FenceFigures`. */
export interface FenceFigures {
  capacitance_nf: number;
  tau_ms: number;
  peak_a: number;
  touched_kv: number;
  duration_ms: number;
  charge_mc: number;
  body_j: number;
  mean_ma: number;
  nearest: number;
  nearest_ms: number;
  socket_ma: number;
  socket_ms: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => x >= low && x <= high;

function check(f: Fence) {
  if (!within(f.voltage_kv, VOLTAGE_KV)) throw new Error("the wire has 5 to 10 kV");
  if (!within(f.energy_j, ENERGY_J)) throw new Error("the capacitor holds 1 to 5 J");
  if (!within(f.body_ohm, BODY_OHM)) throw new Error("the body has 400 to 2000 Ω");
}

function checkTime(t_ms: number) {
  if (!(Number.isFinite(t_ms) && t_ms >= 0)) throw new Error("a time after the start is naught or more");
}

/** How long until the current has fallen to 1/e. */
function tauMs(f: Fence): number {
  return (((INSIDE_OHM + f.body_ohm) * 2 * f.energy_j) / (1000 * f.voltage_kv) ** 2) * 1000;
}

/** The current through the body `t_ms` after the pulse began. */
export function currentA(f: Fence, t_ms: number): number {
  checkTime(t_ms);
  return ((1000 * f.voltage_kv) / (INSIDE_OHM + f.body_ohm)) * Math.exp(-t_ms / tauMs(f));
}

/** What has flowed through the body by then. */
export function chargeMc(f: Fence, t_ms: number): number {
  checkTime(t_ms);
  return ((-2 * f.energy_j) / f.voltage_kv) * Math.expm1(-t_ms / tauMs(f));
}

/** What the mains have driven through their body by then. */
export function socketMc(t_ms: number): number {
  checkTime(t_ms);
  return (SOCKET_V / SOCKET_OHM) * t_ms;
}

/** The charge from which fibrillation sets in, in the model, for a shock `t_ms` long. */
export function lineMc(t_ms: number): number {
  checkTime(t_ms);
  return Math.max(Math.min(WEISS_MC + WEISS_SLOPE * t_ms, PLATEAU_MC), (LONG_MA * t_ms) / 1000);
}

/** When the charge comes nearest to the line, as a share of it. */
function nearestMs(f: Fence): number {
  const c = (WEISS_SLOPE * tauMs(f)) / WEISS_MC;
  let low = 0;
  let high = 50;
  for (let n = 0; n < 80; n++) {
    const middle = (low + high) / 2;
    if ((1 + c + c * middle) * Math.exp(-middle) > c) low = middle;
    else high = middle;
  }
  return low * tauMs(f);
}

export function figures(f: Fence): FenceFigures {
  check(f);
  const tau = tauMs(f);
  const peak = currentA(f, 0);
  const charge = (2 * f.energy_j) / f.voltage_kv;
  const near = nearestMs(f);
  return {
    capacitance_nf: (2000 * f.energy_j) / f.voltage_kv ** 2,
    tau_ms: tau,
    peak_a: peak,
    touched_kv: (peak * f.body_ohm) / 1000,
    duration_ms: (-Math.log(1 - SHARE) / 2) * tau,
    charge_mc: charge,
    body_j: (f.energy_j * f.body_ohm) / (INSIDE_OHM + f.body_ohm),
    mean_ma: charge / PERIOD_S,
    nearest: chargeMc(f, near) / lineMc(near),
    nearest_ms: near,
    socket_ma: (1000 * SOCKET_V) / SOCKET_OHM,
    socket_ms: (PLATEAU_MC * SOCKET_OHM) / SOCKET_V,
  };
}
