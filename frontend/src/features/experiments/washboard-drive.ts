/**
 * The washboard's play between two frames: the road as it lies, the passes made,
 * how far the blade is on the pass under way, and the last roads for the picture of
 * the passes. No physics: a pass is the port's `drive` (`simulate/washboard.ts`).
 */

import { drive, graded, heights, type Blade, type Road } from "./simulate/washboard";

/** The places a kept road is drawn at, and how many are kept. */
const KEPT_PLACES = 125;
export const KEPT = 41;

/** A road kept for the picture: after how many passes, and its heights, metres. */
export interface KeptRoad {
  passes: number;
  at: readonly number[];
}

export interface Drive {
  road: Road;
  passes: number;
  /** How far round the lap the blade is, 0 to 1. */
  sweep: number;
  past: readonly KeptRoad[];
}

/** A road fresh from the grader. */
export function begun(seed: number): Drive {
  const road = graded(seed);
  return { road, passes: 0, sweep: 0, past: [{ passes: 0, at: heights(road, KEPT_PLACES) }] };
}

/** `count` passes more, or as many as the blade makes before it takes off. */
export function passed(run: Drive, blade: Blade, count: number): Drive {
  let now = run;
  for (let i = 0; i < count; i += 1) {
    const after = drive(now.road, blade);
    if (after.leaves) return { ...now, sweep: 0 };
    const passes = now.passes + 1;
    const kept = { passes, at: heights(after.road, KEPT_PLACES) };
    now = { road: after.road, passes, sweep: 0, past: [...now.past, kept].slice(-KEPT) };
  }
  return now;
}
