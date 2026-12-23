/**
 * The ion trap, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/paul_trap.py` — the number `q` that decides, one flip
 * of the field stepped for its trace, the slow swing read from it, the bowl the flipping field
 * amounts to, the ion's path until it meets a rod, two ions' distance and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the voltage and the frequency, and the path and the edge follow
 * at once. Not ported: `edge_q`, which finds `EDGE_Q`. A change to the model is made in Python
 * first.
 */

import { type Rhs, rk4 } from "./numerics";

const ELEMENTARY_C = 1.602176634e-19;
const ATOMIC_MASS_KG = 1.66053906892e-27;
const EPSILON_0 = 8.8541878188e-12;

export const IONS = { magnesium: 23.985041689, calcium: 39.96259085, barium: 137.90524706 } as const;
export type Ion = keyof typeof IONS;
export type Field = "flip" | "still";

const ROD_M = 0.8e-3;
export const ALONG_MHZ = 1.2;
export const LEAST_VOLTS = 100.0;
export const MOST_VOLTS = 3000.0;
export const LEAST_MHZ = 12.0;
export const MOST_MHZ = 40.0;
export const EDGE_Q = 0.908046334;
export const START_X = 0.25;
export const START_Y = 0.12;
export const FLIPS = 24;
export const STEPS_PER_FLIP = 100;
const STILL_STEPS = 400;

/** The engine's `Trap`: the ion, the voltage's peak in V, the field's flips a second in millions. */
export interface Trap {
  ion: Ion;
  volts: number;
  mhz: number;
  field: Field;
}

/** The engine's `Trap.__post_init__`: the same bounds, the same refusals. */
function checkTrap({ ion, volts, mhz, field }: Trap): void {
  if (!(ion in IONS)) throw new RangeError("the ion is magnesium, calcium or barium");
  if (field !== "flip" && field !== "still") throw new RangeError("the field flips or stands still");
  if (!(volts >= LEAST_VOLTS && volts <= MOST_VOLTS))
    throw new RangeError(`the voltage is ${LEAST_VOLTS} to ${MOST_VOLTS} V`);
  if (!(mhz >= LEAST_MHZ && mhz <= MOST_MHZ))
    throw new RangeError(`the field flips at ${LEAST_MHZ} to ${MOST_MHZ} MHz`);
}

const massKg = (ion: Ion) => IONS[ion] * ATOMIC_MASS_KG;

/** `m·r₀²·Ω²/(2e)`: the voltage at which `q` would be 1. */
function voltsPerQ(ion: Ion, mhz: number): number {
  return (massKg(ion) * ROD_M ** 2 * (2 * Math.PI * mhz * 1e6) ** 2) / (2 * ELEMENTARY_C);
}

/** `q = 2·e·V₀/(m·r₀²·Ω²)`, the one number that decides. */
export function qOf(trap: Trap): number {
  checkTrap(trap);
  return trap.volts / voltsPerQ(trap.ion, trap.mhz);
}

/** `(x, x', y, y')'` in flips of the field: `y` always feels the opposite of `x`. */
function across(q: number, still: boolean): Rhs {
  const k = ((2 * Math.PI) ** 2 * q) / 2;
  return (t, s) => {
    const push = still ? k : k * Math.cos(2 * Math.PI * t);
    return [s[1], -push * s[0], s[3], push * s[2]];
  };
}

/** The trace of the matrix one flip of the field multiplies `(x, x')` by. */
export function trace(q: number): number {
  const k = ((2 * Math.PI) ** 2 * q) / 2;
  const rhs: Rhs = (t, s) => {
    const push = k * Math.cos(2 * Math.PI * t);
    return [s[1], -push * s[0], s[3], -push * s[2]];
  };
  const steps = 4 * STEPS_PER_FLIP;
  const h = 1 / steps;
  let s = [1.0, 0.0, 0.0, 1.0];
  for (let i = 0; i < steps; i++) s = rk4(rhs, i * h, s, h);
  return s[0] + s[3];
}

/** The slow swing's rate, `β·f/2` with `cos(π·β) = trace/2`; `null` where nothing holds. */
function swingMhz(q: number, mhz: number): number | null {
  if (q >= EDGE_Q) return null;
  return ((Math.acos(Math.max(-1, Math.min(1, trace(q) / 2))) / Math.PI) * mhz) / 2;
}

/** `(e²/(2π·ε₀·m·ω²))^(1/3)`: how far apart two cold ions rest along the axis, µm. */
function pairUm(ion: Ion): number {
  const omega = 2 * Math.PI * ALONG_MHZ * 1e6;
  return (ELEMENTARY_C ** 2 / (2 * Math.PI * EPSILON_0 * massKg(ion) * omega ** 2)) ** (1 / 3) * 1e6;
}

/** The engine's `Track`: the ion's path in shares of the way to the rods, a point every `step` flips. */
export interface Track {
  step: number;
  x: number[];
  y: number[];
  hit: number | null;
}

/** The ion's path from rest until it meets a rod, at most `FLIPS` flips long. */
export function track(trap: Trap): Track {
  const q = qOf(trap);
  const still = trap.field === "still";
  const rhs = across(q, still);
  const steps = still ? STILL_STEPS : FLIPS * STEPS_PER_FLIP;
  const h = still ? (1.25 * Math.acosh(1 / START_Y)) / (2 * Math.PI * Math.sqrt(q / 2)) / steps : 1 / STEPS_PER_FLIP;
  let s = [START_X, 0.0, START_Y, 0.0];
  const xs = [s[0]];
  const ys = [s[2]];
  for (let i = 0; i < steps; i++) {
    const after = rk4(rhs, i * h, s, h);
    const far = Math.max(Math.abs(after[0]), Math.abs(after[2]));
    if (far >= 1) {
      const before = Math.abs(after[0]) >= Math.abs(after[2]) ? Math.abs(s[0]) : Math.abs(s[2]);
      const part = (1 - before) / (far - before);
      xs.push(s[0] + part * (after[0] - s[0]));
      ys.push(s[2] + part * (after[2] - s[2]));
      return { step: h, x: xs, y: ys, hit: (i + part) * h };
    }
    s = after;
    xs.push(s[0]);
    ys.push(s[2]);
  }
  return { step: h, x: xs, y: ys, hit: null };
}

/** The engine's `TrapFigures`. */
export interface TrapFigures {
  q: number;
  holds: boolean;
  edge_volts: number;
  swing_mhz: number | null;
  simple_mhz: number | null;
  depth_ev: number | null;
  hit_ns: number | null;
  pair_um: number;
}

export function figures(trap: Trap): TrapFigures {
  const q = qOf(trap);
  const swing = trap.field === "flip" ? swingMhz(q, trap.mhz) : null;
  const holds = swing !== null;
  const { hit } = track(trap);
  return {
    q,
    holds,
    edge_volts: EDGE_Q * voltsPerQ(trap.ion, trap.mhz),
    swing_mhz: swing,
    simple_mhz: holds ? (q * trap.mhz) / (2 * Math.sqrt(2)) : null,
    depth_ev: holds ? (q * trap.volts) / 8 : null,
    hit_ns: hit === null ? null : (hit / trap.mhz) * 1000,
    pair_um: pairUm(trap.ion),
  };
}
