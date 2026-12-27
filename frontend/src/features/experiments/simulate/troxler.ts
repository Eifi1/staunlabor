/**
 * Stare until it is gone, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/troxler_fading.py`
 * — what a jump of the eye brings back, the pause and the wait that follow, and one stare drawn from a seed — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the ring's edge and the numbers follow at once. Closed forms and a list of random jumps, no time loop.
 * The page's start comes with the defaults. A change to the model is made in Python first.
 */

import { uniforms } from "./wander";

const TAU_S = 6;
const JUMP_DEG = 0.375;
const PAUSES: readonly (readonly [number, number])[] = [
  [2, 2.22],
  [4, 2.057],
  [6, 1.903],
];
const PAUSE_PER_DEG = (PAUSES[2][1] - PAUSES[0][1]) / (PAUSES[2][0] - PAUSES[0][0]);
const MIDDLE_DEG = PAUSES[1][0];
const EDGE_DEG: readonly [number, number] = [0.02, 2];
const DISTANCE_DEG: readonly [number, number] = [2, 6];
const STRENGTH: readonly [number, number] = [1.5, 5];
const JUMPS_PER_S: readonly [number, number] = [0.2, 3];
const LENGTH_S = 60;
const STEP_S = 0.5;
const MOST_JUMPS = 400;

export { DISTANCE_DEG, EDGE_DEG, JUMP_DEG, JUMPS_PER_S, LENGTH_S, STRENGTH };

/** The engine's `Ring`: the edge's width and the distance, degrees, the strength in times the faintest seen, the jumps a second. */
export interface Ring {
  edge_deg: number;
  distance_deg: number;
  strength: number;
  jumps_per_s: number;
}

/** The engine's `TroxlerFigures`. */
export interface TroxlerFigures {
  share: number;
  still_s: number;
  pause_s: number;
  pauses_pct: number;
  expected_s: number;
  limit_deg: number;
}

/** The engine's `Stare`. */
export interface Stare {
  jumps_s: number[];
  gone_s: number | null;
  hidden_s: number;
  track: [number, number][];
}

const within = (v: number, [lowest, highest]: readonly [number, number]) => v >= lowest && v <= highest;

function checked(ring: Ring): Ring {
  if (!within(ring.edge_deg, EDGE_DEG)) throw new Error("the edge is 0.02 to 2 degrees wide");
  if (!within(ring.distance_deg, DISTANCE_DEG)) throw new Error("the ring is 2 to 6 degrees from the cross");
  if (!within(ring.strength, STRENGTH)) throw new Error("the ring is 1.5 to 5 times as strong as the faintest seen");
  if (!within(ring.jumps_per_s, JUMPS_PER_S)) throw new Error("the eye jumps 0.2 to 3 times a second");
  return ring;
}

/** How much of the ring's step a jump lays on a place that had got used to the light, at most. */
export function share(edgeDeg: number): number {
  return Math.min(1, JUMP_DEG / edgeDeg);
}

/** How much weaker than at 4 degrees a jump works farther out. */
const farther = (distanceDeg: number) => Math.exp((PAUSE_PER_DEG * (distanceDeg - MIDDLE_DEG)) / TAU_S);

/** How strong a jump makes the ring again, in times the faintest seen. */
const level = (ring: Ring) =>
  Math.min(ring.strength, ring.strength * share(ring.edge_deg) * farther(ring.distance_deg));

/** The page's numbers for one ring. */
export function figures(ring: Ring): TroxlerFigures {
  checked(ring);
  const still = TAU_S * Math.log(ring.strength);
  const pause = Math.max(0, TAU_S * Math.log(level(ring)));
  const rate = ring.jumps_per_s;
  return {
    share: share(ring.edge_deg),
    still_s: still,
    pause_s: pause,
    pauses_pct: 100 * Math.exp(-rate * pause),
    expected_s: still + Math.expm1(rate * pause) / rate - pause,
    limit_deg: ring.strength * JUMP_DEG * farther(ring.distance_deg),
  };
}

function jumpsOf(rate: number, seed: number): number[] {
  const out: number[] = [];
  let t = 0;
  for (const u of uniforms(seed, MOST_JUMPS)) {
    t -= Math.log(1 - u) / rate;
    if (t >= LENGTH_S) break;
    out.push(t);
  }
  return out;
}

/** One example with the jumps drawn from `seed`: between two jumps the ring only fades. */
export function stare(ring: Ring, seed: number): Stare {
  const shown = figures(ring);
  const again = level(ring);
  const jumps = jumpsOf(ring.jumps_per_s, seed);
  let gone: number | null = null;
  let hidden = 0;
  const track: [number, number][] = [];
  [...jumps, LENGTH_S].forEach((end, k) => {
    const start = k ? jumps[k - 1] : 0;
    const fades = k ? Math.max(shown.still_s, start + shown.pause_s) : shown.still_s;
    if (fades < end) {
      hidden += end - Math.max(start, fades);
      gone ??= Math.max(start, fades);
    }
    const steps = Math.max(1, Math.ceil((end - start) / STEP_S));
    for (let i = 0; i <= steps; i += 1) {
      const t = start + ((end - start) * i) / steps;
      const left = ring.strength * Math.exp(-t / TAU_S);
      track.push([t, Math.max(left, k ? again * Math.exp(-(t - start) / TAU_S) : 0)]);
    }
  });
  return { jumps_s: jumps, gone_s: gone, hidden_s: hidden, track };
}
