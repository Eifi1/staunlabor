/**
 * Why dots seem to stop changing once their ring turns, in the browser: a port of
 * `backend/staunlabor/domain/experiments/motion_silencing.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the ring and the threshold follows every slider at once. Closed forms, no time loop. There
 * is no route; a change to the model is made in Python first.
 */

import type { MotionsilenceRequest } from "@/shared/types/experiments";
import { draw } from "./stroop";

const SLOPE = -1.4622;
const OFFSET = 6.972;
const POWER = 0.2725;
export const RING_DEG = 6.42;
export const DOT_DEG = 0.92;
export const DOTS = [10, 24] as const;
export const PERIOD_S = [2.0, 12.0] as const;
export const SPEED_DEG_S = [0.0, 260.0] as const;
export const TURN_S = 3.0;
const STEPS_A_DOUBLING = 4;
export const MATCH_STEPS = [-4, 16] as const;
const LOOK_S = 10.0;
const MOST_SEEDS = 2 ** 32;

/** The engine's `Ring`: its dots, a dot's round of colours, s, and the turning, °/s. */
export type Ring = MotionsilenceRequest;

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;
const radians = (deg: number) => (deg * Math.PI) / 180;

/** The engine's refusals. */
function check(ring: Ring): void {
  if (!Number.isInteger(ring.dots) || !within(ring.dots, DOTS))
    throw new RangeError("the ring has 10 to 24 whole dots");
  if (!within(ring.period_s, PERIOD_S)) throw new RangeError("a dot goes through its round in 2 to 12 s");
  if (!within(ring.speed_deg_s, SPEED_DEG_S)) throw new RangeError("the ring turns at 0 to 260 degrees a second");
}

export interface MotionsilenceFigures {
  /** The turning from which the change counts as silenced in the fit, °/s, and in turns a second. */
  threshold_deg_s: number;
  threshold_turns_s: number;
  /** The same and the ring's own speed as the eye sees them 6.42° from the cross, °/s. */
  threshold_eye_deg_s: number;
  eye_deg_s: number;
  /** The turning over the threshold; silenced from 1 on. */
  index: number;
  silenced: boolean;
  /** How long until the next dot stands where one stood, and how long one covers a place, s; null at rest. */
  replace_s: number | null;
  stay_s: number | null;
  /** The share of its round that a dot goes through meanwhile, at most the whole. */
  stay_share: number;
  /** From how far to look, in widths of the ring, so that it stands 6.42° from the cross. */
  distance_widths: number;
}

/** The ring's turning as the eye sees it at its edge. */
const eye = (degS: number) => radians(degS) * RING_DEG;

export function figures(ring: Ring): MotionsilenceFigures {
  check(ring);
  const spacing = (2 * Math.PI) / ring.dots;
  const threshold = spacing * Math.exp(SLOPE * spacing + OFFSET) * ring.period_s ** -POWER;
  const speed = ring.speed_deg_s;
  const stay = speed === 0 ? null : ((DOT_DEG / RING_DEG) * 180) / Math.PI / speed;
  return {
    threshold_deg_s: threshold,
    threshold_turns_s: threshold / 360,
    threshold_eye_deg_s: eye(threshold),
    eye_deg_s: eye(speed),
    index: speed / threshold,
    silenced: speed >= threshold,
    replace_s: speed === 0 ? null : 360 / ring.dots / speed,
    stay_s: stay,
    stay_share: stay === null ? 1 : Math.min(1, stay / ring.period_s),
    distance_widths: 1 / (2 * Math.tan(radians(RING_DEG))),
  };
}

/** Where in its round each dot begins, 0 to 1, drawn by `seed`. */
export function starts(dots: number, seed: number): number[] {
  if (!Number.isInteger(seed) || seed < 0 || seed >= MOST_SEEDS) {
    throw new RangeError("a seed is a whole number of 32 bits");
  }
  return Array.from({ length: dots }, (_, i) => draw(seed, i));
}

/** Which dot covers the place, from when to when, s, and where in its round it is half way through. */
export interface Passage {
  dot: number;
  from_s: number;
  to_s: number;
  cycle: number;
}

/** The dots that cover one place on the turning ring within `lookS`, in order; none is cut at the end. */
export function passages(ring: Ring, seed: number, lookS: number): Passage[] {
  if (!(lookS > 0 && lookS <= LOOK_S)) throw new RangeError("a look lasts up to 10 s");
  const f = figures(ring);
  if (f.replace_s === null || f.stay_s === null) throw new RangeError("no dot passes while the ring stands");
  const begin = starts(ring.dots, seed);
  const seen: Passage[] = [];
  for (let k = 0; k * f.replace_s + f.stay_s / 2 <= lookS; k++) {
    const middle = k * f.replace_s;
    const dot = k % ring.dots;
    seen.push({
      dot,
      from_s: Math.max(0, middle - f.stay_s / 2),
      to_s: middle + f.stay_s / 2,
      cycle: (begin[dot] + middle / ring.period_s) % 1,
    });
  }
  return seen;
}

/** `2^(k/4)`: how many times as slowly the standing ring changes at the match's `step`. */
export function factor(step: number): number {
  if (!Number.isInteger(step) || !within(step, MATCH_STEPS)) throw new RangeError("the match has the steps -4 to 16");
  return 2 ** (step / STEPS_A_DOUBLING);
}
