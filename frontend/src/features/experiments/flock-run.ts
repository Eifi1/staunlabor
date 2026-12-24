/**
 * The flock's flight as the page keeps it: the birds now, how they were ordered in
 * the last four hundred steps, and the seed they fly from. Apart from
 * `flock-page.tsx`, which holds the clock and the controls; the birds themselves
 * are the port's (`simulate/flock.ts`).
 */

import { order, start, startled, step, type Birds, type Flock } from "./simulate/flock";

/** How many steps the picture of the order shows. */
export const PAST = 400;
/** The bird that is marked, with those it watches. */
export const MARKED = 0;

export interface Run {
  seed: number;
  now: Birds;
  /** The order in the last steps up to now, at most `PAST` and one of them. */
  past: readonly number[];
}

/** The birds anywhere, flying any way, or all the same if `aligned`. */
export function begin(seed: number, aligned = false): Run {
  const now = start(seed, aligned);
  return { seed, now, past: [order(now)] };
}

/** The run so many steps later. */
export function advance(run: Run, flock: Flock, steps: number): Run {
  let { now } = run;
  const past = [...run.past];
  for (let k = 0; k < steps; k++) {
    now = step(flock, now, run.seed);
    past.push(order(now));
  }
  return { seed: run.seed, now, past: past.slice(-PAST - 1) };
}

/** Every bird where it is, but flying any way, and other luck from here on. */
export function startle(run: Run): Run {
  const seed = (run.seed + 1) >>> 0;
  const now = startled(run.now, seed);
  return { seed, now, past: [...run.past.slice(0, -1), order(now)] };
}
