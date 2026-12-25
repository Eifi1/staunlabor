/**
 * The browser port of the defibrillator's engine (`backend/staunlabor/domain/experiments/defibrillator.py`): the sheet
 * of excitable tissue the page steps, the jolt on it, and the capacitor the jolt comes from. Held to the engine by
 * `cases/defib.json` (`simulate.test.ts`); the model, its sources and its limits stand in the engine's docstring.
 *
 * The engine changes its sheet in place, the port hands back a new one.
 */

import type { DefibRequest } from "@/shared/types/experiments";

export type Jolt = DefibRequest;

/** Sugimura and Kori's a, b, ε for Bär's model. */
export const A = 0.84;
export const B = 0.07;
export const EPSILON = 0.08;
/** The sheet: its cells across and down, their distance, the time step. */
export const WIDTH = 64;
export const HEIGHT = 48;
export const SPACING = 0.5;
export const STEP = 0.025;
/** The pacemaker: its columns, and the steps from beat to beat. */
export const PACE_COLUMNS = 3;
export const PACE_STEPS = 800;
/** Steps from the broken wave to the page's start. */
export const WARM_STEPS = 1600;
/** A cell counts as excited from here; a sheet is silent where every cell is below the other. */
export const EXCITED = 0.5;
export const SILENT = 0.05;
/** The pulse, ms: turned round half-way. */
export const PULSE_MS = 12;

export interface Sheet {
  /** Row by row: each cell's voltage and how far it is from recovered. */
  u: Float64Array;
  v: Float64Array;
  steps: number;
  next_beat: number;
}

function checkStrength(s: number) {
  if (!(Number.isFinite(s) && s >= 0 && s < 1)) {
    throw new Error("the jolt lifts a cell by naught to under the whole way");
  }
}

function check(jolt: Jolt) {
  const { energy_j, capacitance_uf, resistance_ohm } = jolt;
  if (!(energy_j >= 1 && energy_j <= 1000)) throw new Error("the capacitor holds 1 to 1000 J");
  if (!(capacitance_uf >= 1 && capacitance_uf <= 1000)) throw new Error("the capacitor has 1 to 1000 µF");
  if (!(resistance_ohm >= 10 && resistance_ohm <= 2000)) throw new Error("the chest has 10 to 2000 Ω");
  checkStrength(jolt.strength);
}

/** The left half excited, the upper half not recovered: a wave with a free end, which curls up. */
function brokenWave(): Sheet {
  const u = new Float64Array(WIDTH * HEIGHT);
  const v = new Float64Array(WIDTH * HEIGHT);
  for (let k = 0; k < u.length; k++) {
    u[k] = k % WIDTH < WIDTH / 2 ? 1 : 0;
    v[k] = Math.floor(k / WIDTH) < HEIGHT / 2 ? A / 2 : 0;
  }
  return { u, v, steps: 0, next_beat: PACE_STEPS };
}

/** One step of Euler's rule from `u` into `next`, `v` in place. */
function step(u: Float64Array, v: Float64Array, next: Float64Array) {
  const spread = STEP / (SPACING * SPACING);
  const react = STEP / EPSILON;
  let k = 0;
  for (let y = 0; y < HEIGHT; y++) {
    const up = y > 0 ? -WIDTH : 0;
    const down = y < HEIGHT - 1 ? WIDTH : 0;
    for (let x = 0; x < WIDTH; x++) {
      const c = u[k];
      const g = v[k];
      const around = u[x > 0 ? k - 1 : k] + u[x < WIDTH - 1 ? k + 1 : k] + u[k + up] + u[k + down] - 4 * c;
      const made = c < 1 / 3 ? 0 : c > 1 ? 1 : 1 - 6.75 * c * (c - 1) * (c - 1);
      next[k] = c + react * c * (1 - c) * (c - (g + B) / A) + spread * around;
      v[k] = g + STEP * (made - g);
      k += 1;
    }
  }
}

/** `count` steps on, the pacemaker's columns lifted at each of its beats if it works. */
export function advance(sheet: Sheet, count: number, pacemaker: boolean): Sheet {
  if (!(Number.isInteger(count) && count >= 0)) throw new Error("a sheet goes on by naught or more whole steps");
  let u = sheet.u.slice();
  let spare = new Float64Array(u.length);
  const v = sheet.v.slice();
  let { steps, next_beat } = sheet;
  for (let n = 0; n < count; n++) {
    if (steps >= next_beat) {
      next_beat = steps + PACE_STEPS;
      if (pacemaker) for (let y = 0; y < HEIGHT; y++) u.fill(1, y * WIDTH, y * WIDTH + PACE_COLUMNS);
    }
    step(u, v, spare);
    [u, spare] = [spare, u];
    steps += 1;
  }
  return { u, v, steps, next_beat };
}

let warm: Sheet | null = null;

/** The page's start: the broken wave 40 time units on. Worked out once; nothing here changes a sheet it is handed. */
export function fibrillating(): Sheet {
  warm ??= advance(brokenWave(), WARM_STEPS, true);
  return warm;
}

/** `u + s·(1 − u)` in every cell at once; the pacemaker counts anew. */
export function shock(sheet: Sheet, strength: number): Sheet {
  checkStrength(strength);
  return { ...sheet, u: sheet.u.map((u) => u + strength * (1 - u)), next_beat: sheet.steps + PACE_STEPS };
}

/** The share of the cells that are excited. */
export function excited(sheet: Sheet): number {
  let count = 0;
  for (const u of sheet.u) if (u > EXCITED) count += 1;
  return count / sheet.u.length;
}

/** Whether no cell is excited, nor on the way to it. */
export function silent(sheet: Sheet): boolean {
  return sheet.u.every((u) => u < SILENT);
}

/** The capacitor's voltage `t_ms` after it is connected to the chest. */
export function voltage(jolt: Jolt, t_ms: number): number {
  if (!(Number.isFinite(t_ms) && t_ms >= 0)) throw new Error("a time after the start is naught or more");
  const v0 = Math.sqrt((2 * jolt.energy_j) / (jolt.capacitance_uf * 1e-6));
  return v0 * Math.exp(-t_ms / (jolt.resistance_ohm * jolt.capacitance_uf * 1e-3));
}

/** The current through the chest, turned round half-way through the pulse, naught after it. */
export function current(jolt: Jolt, t_ms: number): number {
  if (t_ms >= PULSE_MS) return 0;
  const flow = voltage(jolt, t_ms) / jolt.resistance_ohm;
  return t_ms < PULSE_MS / 2 ? flow : -flow;
}

/** The engine's `DefibFigures`. */
export interface DefibFigures {
  voltage_v: number;
  peak_a: number;
  tau_ms: number;
  left_v: number;
  delivered_j: number;
  delivered: number;
  rest_threshold: number;
  reach: number;
}

export function figures(jolt: Jolt): DefibFigures {
  check(jolt);
  const v0 = voltage(jolt, 0);
  const left = voltage(jolt, PULSE_MS);
  const share = 1 - (left / v0) ** 2;
  return {
    voltage_v: v0,
    peak_a: current(jolt, 0),
    tau_ms: jolt.resistance_ohm * jolt.capacitance_uf * 1e-3,
    left_v: left,
    delivered_j: share * jolt.energy_j,
    delivered: share,
    rest_threshold: B / A,
    reach: Math.min(1, Math.max(0, A * jolt.strength - B)),
  };
}
