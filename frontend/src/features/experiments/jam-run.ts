/**
 * The ring's run as the page keeps it: the second it is in, the last hundred for
 * the picture under it, when a car first stood, and whether the marked car is to
 * brake. Apart from `jam-page.tsx`, which holds the clock and the controls; the
 * cars themselves are the port's (`simulate/jam.ts`).
 */

import { start, step, type Road, type Traffic } from "./simulate/jam";

/** How many seconds the picture of place and time shows. */
export const ROWS = 100;
/** The car that is marked in both drawings, and that brakes when it is asked to. */
export const MARKED = 0;

export interface Run {
  seed: number;
  now: Traffic;
  /** The last seconds up to now, at most `ROWS` of them. */
  past: readonly Traffic[];
  /** The second in which a car first stood; null while none has. */
  first: number | null;
  /** Whether the marked car stops in the next second. */
  brakes: boolean;
}

export const standingOf = (traffic: Traffic): number => traffic.speeds.filter((speed) => speed === 0).length;

/** The cars evenly spread, before the first second. */
export function begin(road: Road, seed: number, brakes = false): Run {
  const now = start(road);
  return { seed, now, past: [now], first: null, brakes };
}

/** The run so many seconds later. */
export function advance(run: Run, road: Road, seconds: number): Run {
  let { now, first, brakes } = run;
  const past = [...run.past];
  for (let k = 0; k < seconds; k++) {
    now = step(road, now, run.seed, brakes ? MARKED : null);
    brakes = false;
    if (first === null && standingOf(now) > 0) first = now.second;
    past.push(now);
  }
  return { seed: run.seed, now, past: past.slice(-ROWS), first, brakes };
}
