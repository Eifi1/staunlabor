/**
 * The browser's port of the cube that flips by itself (`domain/experiments/bistable_cube.py`, the page `neckercube`),
 * held to the engine by `simulate.test.ts` over `simulate/cases`: two readings that hold each other down, tire and are
 * jolted by chance (Pastukhov et al. 2013, after Laing and Chow), and what a row of waits says, the visitor's own as
 * well as the model's. What it leaves out stands in the engine's docstring.
 */

import { draw } from "./stroop";

const DRIVE = 0.5;
const SOFT = 0.1;
const FOLLOW_S = 0.01;
const JOLT_S = 0.1;
const AHEAD = 1.25;
const STEP_S = 0.002;
const EVERY = 50;
/** From one sample of a run to the next, s. */
export const SAMPLE_S = STEP_S * EVERY;
/** How long the page's run is, s, and how much of its beginning the numbers leave out. */
export const RUN_S = 600;
export const EARLY_S = 60;
/** Fewer waits than this say nothing of their scatter. */
export const FEWEST = 6;
/** Polgári et al. 2020: how long twelve people looked, s, and how often they pressed on average, by what they were asked. */
export const LOOK_S = 60;
export const PEOPLE = { look: 14.75, hold: 13.83, hurry: 23.67 } as const;

const MASK = 0xffffffff;

export interface Rivalry {
  /** φ: how much a reading's fatigue weakens it. */
  fatigue: number;
  /** σ: the scatter of the noise. */
  noise: number;
  /** β: how hard the readings hold each other down. */
  grip: number;
  /** τ_a: how slowly a reading tires and recovers, s. */
  recover_s: number;
}

/** The two activities and the two fatigues at one moment. */
export type Sample = [number, number, number, number];

export interface Run {
  /** When the reading flipped, s; the second reading rules at the start. */
  flips: number[];
  /** Every `SAMPLE_S`. */
  samples: Sample[];
}

/** What a row of waits says; `null` where there are fewer than `FEWEST`, or they do not scatter. */
export interface Reading {
  count: number;
  mean_s: number | null;
  scatter_s: number | null;
  shape: number | null;
  likely_s: number | null;
}

/** The engine's `NeckerFigures`. */
export interface NeckerFigures {
  reading: Reading;
  per_minute: number;
  /** The wait without any noise, s; `null` where the model then never flips. */
  own_s: number | null;
}

const within = (v: number, low: number, high: number) => Number.isFinite(v) && v >= low && v <= high;

function check(r: Rivalry): void {
  if (!within(r.fatigue, 0, 1)) throw new Error("the fatigue weakens by naught to 1");
  if (!within(r.noise, 0, 0.35)) throw new Error("the noise scatters by naught to 0.35");
  if (!within(r.grip, 1, 2)) throw new Error("the readings hold each other down by 1 to 2");
  if (!within(r.recover_s, 1, 8)) throw new Error("a reading tires in 1 to 8 seconds");
}

const activity = (x: number) => 1 / (1 + Math.exp(-x / SOFT));

/** The model for `seconds`, the first reading fresh and the second ruling and tired. */
export function run(r: Rivalry, seed: number, seconds: number): Run {
  check(r);
  if (!Number.isInteger(seed) || seed < 0 || seed > MASK) throw new Error("a seed is a whole number of 32 bits");
  if (!within(seconds, 1, RUN_S)) throw new Error(`a run lasts 1 to ${RUN_S} seconds`);
  const keep = Math.exp(-STEP_S / JOLT_S);
  const push = r.noise * Math.sqrt(1 - keep ** 2);
  const follow = STEP_S / FOLLOW_S;
  const tire = STEP_S / r.recover_s;
  let [r1, r2, a1, a2, n1, n2] = [0, 1, 0, 1, 0, 0];
  let first = false;
  const flips: number[] = [];
  const samples: Sample[] = [[r1, r2, a1, a2]];
  const steps = Math.round(seconds / STEP_S);
  for (let i = 0; i < steps; i++) {
    if (push > 0) {
      const far = push * Math.sqrt(-2 * Math.log(1 - draw(seed, 2 * i)));
      const turn = 2 * Math.PI * draw(seed, 2 * i + 1);
      n1 = keep * n1 + far * Math.cos(turn);
      n2 = keep * n2 + far * Math.sin(turn);
    }
    const up1 = activity(DRIVE - r.grip * r2 - r.fatigue * a1 + n1);
    const up2 = activity(DRIVE - r.grip * r1 - r.fatigue * a2 + n2);
    a1 += tire * (r1 - a1);
    a2 += tire * (r2 - a2);
    r1 += follow * (up1 - r1);
    r2 += follow * (up2 - r2);
    if (first ? r2 > AHEAD * r1 : r1 > AHEAD * r2) {
      first = !first;
      flips.push((i + 1) * STEP_S);
    }
    if ((i + 1) % EVERY === 0) samples.push([r1, r2, a1, a2]);
  }
  return { flips, samples };
}

/** The times between two flips, s; what stands before the first and after the last is cut off, so it is left out. */
export function waits(flips: readonly number[]): number[] {
  if (flips.some((t, i) => !Number.isFinite(t) || (i > 0 && t <= flips[i - 1]))) {
    throw new Error("the flips come one after another");
  }
  return flips.slice(1).map((t, i) => t - flips[i]);
}

/** The mean, the scatter and the gamma distribution of the same two for a row of waits. */
export function read(row: readonly number[]): Reading {
  const count = row.length;
  if (count < FEWEST) return { count, mean_s: null, scatter_s: null, shape: null, likely_s: null };
  const mean = row.reduce((sum, w) => sum + w, 0) / count;
  const variance = row.reduce((sum, w) => sum + (w - mean) ** 2, 0) / (count - 1);
  // Equal waits differ by a rounding of the step: a clock, whose shape has no bound.
  if (Math.sqrt(variance) < 2 * STEP_S) return { count, mean_s: mean, scatter_s: 0, shape: null, likely_s: mean };
  const shape = mean ** 2 / variance;
  const likely_s = (Math.max(0, shape - 1) * variance) / mean;
  return { count, mean_s: mean, scatter_s: Math.sqrt(variance), shape, likely_s };
}

/** `ln Γ(s)`: carried up to 10 by `Γ(s + 1) = s·Γ(s)`, there Stirling's series. */
function logGamma(s: number): number {
  let below = 0;
  let x = s;
  for (; x < 10; x++) below += Math.log(x);
  const series = 1 / (12 * x) - 1 / (360 * x ** 3) + 1 / (1260 * x ** 5) - 1 / (1680 * x ** 7) + 1 / (1188 * x ** 9);
  return (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + series - below;
}

/** The gamma distribution's density at `waitS`, one over seconds. */
export function density(meanS: number, shape: number, waitS: number): number {
  if (!(meanS > 0 && shape > 0 && waitS > 0)) throw new Error("a mean, a shape and a wait are above naught");
  const x = (waitS * shape) / meanS;
  return Math.exp(shape * Math.log(x) - x - logGamma(shape)) / waitS;
}

const settled = (flips: readonly number[]) => flips.filter((t) => t > EARLY_S);

/** The mean wait without noise; `null` where the model then stays with one reading. */
function ownS(r: Rivalry): number | null {
  const late = waits(settled(run({ ...r, noise: 0 }, 0, RUN_S).flips));
  return late.length > 0 ? late.reduce((sum, w) => sum + w, 0) / late.length : null;
}

/** The page's numbers for the `flips` of a run of `RUN_S`, its first minute left out. */
export function figures(r: Rivalry, flips: readonly number[]): NeckerFigures {
  const late = settled(flips);
  return { reading: read(waits(late)), per_minute: (60 * late.length) / (RUN_S - EARLY_S), own_s: ownS(r) };
}
