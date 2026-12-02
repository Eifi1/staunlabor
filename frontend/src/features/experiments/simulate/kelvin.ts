/**
 * Kelvin's thunderstorm, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/kelvin.py` — the cans' exact step,
 * the sparks, the drops' charges and the figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page steps the cans every frame, and a hand that moves the
 * drop rate or the gap must change the growth or bring the spark at once.
 * There is no route; a change to the physics is made in Python first. Not
 * ported: the engine's `run` (the page steps by its own frames with `advance`,
 * which `simulate.test.ts` replays the engine's runs through), the cans'
 * energy and the drops' power (the page writes them as equations, no number),
 * and the bounds the server takes.
 */

import { G } from "./constants";

/** Air's breakdown field, V/m. */
export const BREAKDOWN_V_M = 3.0e6;
/** The stray volt on the left can the water starts from, V. */
export const START_V = 1.0;
/** What a spark leaves between the cans, V, its sign kept: assumed. */
export const REMAINDER_V = 100.0;

/** The engine's `Dropper`. */
export interface Dropper {
  drops_per_s: number;
  gap_m: number;
  coupling_f: number;
  can_f: number;
  drop_kg: number;
  fall_m: number;
}

/** The engine's `Cans`: each can's voltage against its surroundings, V. */
export interface Cans {
  left_v: number;
  right_v: number;
}

export function start(): Cans {
  return { left_v: START_V, right_v: 0.0 };
}

/** `α = n·c/C`, 1/s. */
export function growthPerS(dropper: Dropper): number {
  return (dropper.drops_per_s * dropper.coupling_f) / dropper.can_f;
}

/** `V_b`: air's breakdown field over the gap, V. */
export function breakdownV(dropper: Dropper): number {
  return BREAKDOWN_V_M * dropper.gap_m;
}

/** `U = V_L − V_R`, V. */
export function betweenV(cans: Cans): number {
  return cans.left_v - cans.right_v;
}

/** `[q_L, q_R]`: a drop's charge from each jet, C, from the ring wired to the other can. */
export function dropChargesC(dropper: Dropper, cans: Cans): [number, number] {
  return [-dropper.coupling_f * cans.right_v, -dropper.coupling_f * cans.left_v];
}

/** How long until the next spark, s: `0` past the breakdown voltage, `null` for even cans. */
export function toSparkS(dropper: Dropper, cans: Cans): number | null {
  const between = betweenV(cans);
  if (between === 0) return null;
  return Math.max(0.0, Math.log(breakdownV(dropper) / Math.abs(between)) / growthPerS(dropper));
}

/** The engine's `Spark`: when in the step, s, and the voltage it jumped at, V. */
export interface Spark {
  at_s: number;
  peak_v: number;
}

/** The engine's `Step`. */
export interface Step {
  cans: Cans;
  sparks: Spark[];
}

/** The cans `dtS` later, exactly, as the engine's `advance`. */
export function advance(dropper: Dropper, cans: Cans, dtS: number): Step {
  const alpha = growthPerS(dropper);
  const top = breakdownV(dropper);
  let total = cans.left_v + cans.right_v;
  let between = betweenV(cans);
  let done = 0.0;
  const sparks: Spark[] = [];
  while (between !== 0) {
    const wait = Math.max(0.0, Math.log(top / Math.abs(between)) / alpha);
    if (done + wait > dtS) break;
    done += wait;
    sparks.push({ at_s: done, peak_v: between * Math.exp(alpha * wait) });
    between = Math.sign(between) * REMAINDER_V;
  }
  between *= Math.exp(alpha * (dtS - done));
  total *= Math.exp(-alpha * dtS);
  return { cans: { left_v: (total + between) / 2, right_v: (total - between) / 2 }, sparks };
}

/** The engine's `DropperFigures`. */
export interface DropperFigures {
  growth_per_s: number;
  e_fold_s: number;
  breakdown_v: number;
  first_spark_s: number;
  interval_s: number;
  spark_j: number;
  drop_charge_c: number;
  current_a: number;
  field_share: number;
  stall_v: number;
  fall_s: number;
  per_drop: number;
}

export function figures(dropper: Dropper): DropperFigures {
  const alpha = growthPerS(dropper);
  const top = breakdownV(dropper);
  const half = top / 2;
  const fallJ = dropper.drop_kg * G * dropper.fall_m;
  return {
    growth_per_s: alpha,
    e_fold_s: 1 / alpha,
    breakdown_v: top,
    first_spark_s: Math.log(top / START_V) / alpha,
    interval_s: Math.log(top / REMAINDER_V) / alpha,
    spark_j: (dropper.can_f * (top * top - REMAINDER_V * REMAINDER_V)) / 4,
    drop_charge_c: dropper.coupling_f * half,
    current_a: dropper.drops_per_s * dropper.coupling_f * half,
    field_share: (dropper.coupling_f * half * half) / fallJ,
    stall_v: 2 * Math.sqrt(fallJ / dropper.coupling_f),
    fall_s: Math.sqrt((2 * dropper.fall_m) / G),
    per_drop: dropper.coupling_f / dropper.can_f,
  };
}
