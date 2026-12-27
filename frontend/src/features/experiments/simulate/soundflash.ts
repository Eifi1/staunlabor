/**
 * The browser's port of one flash and two beeps (`domain/experiments/sound_induced_flash.py`, the page `soundflash`),
 * held to the engine by `simulate.test.ts` over `simulate/cases`: how often the model of Zhu et al. (2026) sees two
 * flashes, by an integral over the blurred readings of eye and ear. What it leaves out stands in the engine's
 * docstring. Here, because the sliders and the chart must answer at once.
 */

import { erf } from "./hermann";

const EXPECTED = 1.43;
const EXPECTED_SPREAD = 1.33;
const EYE_MS = 60;
const EAR_MS = 40;
const EXPECTED_MS = 100;
const EXPECTED_SPREAD_MS = 500;
const GAP_MS = 60;
/** Above this a number counts as two. */
export const TWO = 1.5;
/** What Zhu et al. measured, counted wrongly: one flash with two beeps, two with one; at once and 500 ms later. */
export const MEASURED = { 1: [0.57, 0.22], 2: [0.29, 0.11] } as const;

export const BLUR_MIN = 0.2;
export const BLUR_MAX = 1.5;
export const DELAY_MAX_MS = 500;
const MOST = 2;
/** The chart's delays, ms. */
export const DELAYS_MS = Array.from({ length: 21 }, (_, k) => 25 * k);

const REACH = 6;
const PLACES = 17;
const CELLS = 80;
const THREE = [
  [-Math.sqrt(3), 1 / 6],
  [0, 2 / 3],
  [Math.sqrt(3), 1 / 6],
] as const;

/** The engine's `Trial`: flashes, beeps, the sound's delay, ms, the blur of eye and ear, the belief in one event. */
export interface Trial {
  flashes: number;
  beeps: number;
  delay_ms: number;
  eye: number;
  ear: number;
  common: number;
}

/** The engine's `SoundflashFigures`; `one_event` is null without a sound. */
export interface SoundflashFigures {
  two: number;
  alone: number;
  one_event: number | null;
  eye_weight: number;
  ear_weight: number;
  expected_weight: number;
  fused: number;
}

/** The engine's `Trial.__post_init__`: the same bounds, the same refusals. */
function checkTrial(t: Trial): void {
  if (t.flashes !== 1 && t.flashes !== MOST) throw new Error("there are one or two flashes");
  if (t.beeps !== 0 && t.beeps !== 1 && t.beeps !== MOST) throw new Error("there are no, one or two beeps");
  if (!(t.delay_ms >= 0 && t.delay_ms <= DELAY_MAX_MS)) throw new Error("the sound comes 0 to 500 ms later");
  const allowed = (blur: number) => blur >= BLUR_MIN && blur <= BLUR_MAX;
  if (!(allowed(t.eye) && allowed(t.ear))) throw new Error("eye and ear are blurred by 0.2 to 1.5");
  if (!(t.common >= 0 && t.common <= 1)) throw new Error("a belief is a share from 0 to 1");
}

/** When the flashes or the beeps of a trial begin, ms after the first flash. */
export function onsets(count: number, firstMs: number): number[] {
  return Array.from({ length: count }, (_, k) => firstMs + k * GAP_MS);
}

/** The share of a standard normal variable below `x`. */
const below = (x: number) => (1 + erf(x / Math.SQRT2)) / 2;

const logDensity = (x: number, mean: number, variance: number) =>
  -((x - mean) ** 2) / (2 * variance) - Math.log(2 * Math.PI * variance) / 2;

/** How many times better two separate values explain the two readings than one common value. */
function against(eye: number, ear: number, varEye: number, varEar: number, mean: number, spread: number): number {
  const whole = varEye + varEar;
  const mid = (eye * varEar + ear * varEye) / whole;
  const variance = spread ** 2;
  const one = logDensity(ear - eye, 0, whole) + logDensity(mid, mean, variance + (varEye * varEar) / whole);
  return Math.exp(logDensity(eye, mean, variance + varEye) + logDensity(ear, mean, variance + varEar) - one);
}

/** Bayes' rule: the belief in one event after the readings. */
const beliefIn = (common: number, two: number) => common / (common + (1 - common) * two);

/** What eye, ear and expectation count for; the ear naught where there is none (`null`). */
function weights(eye: number, ear: number | null): [number, number, number] {
  const sure = [1 / eye ** 2, ear === null ? 0 : 1 / ear ** 2, 1 / EXPECTED_SPREAD ** 2];
  const whole = sure[0] + sure[1] + sure[2];
  return [sure[0] / whole, sure[1] / whole, sure[2] / whole];
}

/** The share of trials that count as two by the eye alone, in closed form. */
function unheard(t: Trial): number {
  const [wEye, , wExpected] = weights(t.eye, null);
  return 1 - below(((TWO - wExpected * EXPECTED) / wEye - t.flashes) / t.eye);
}

/** Evenly spaced places in deviations, each with its share of the normal distribution. */
const SPACED: [number, number][] = (() => {
  const at = Array.from({ length: PLACES }, (_, k) => -REACH + (2 * REACH * k) / (PLACES - 1));
  const bell = at.map((u) => Math.exp(-(u ** 2) / 2));
  const whole = bell.reduce((a, b) => a + b, 0);
  return at.map((u, k) => [u, bell[k] / whole]);
})();

/** The blurred times: how many times each pair speaks against one event, and its share of the trials. */
function timesOf(delayMs: number): [number, number][] {
  const v = EYE_MS ** 2;
  const a = EAR_MS ** 2;
  const earShare = v / (v + a);
  const mid = Math.sqrt((v * a) / (v + a));
  const apart = Math.sqrt(v + a);
  return SPACED.flatMap(([u, w]) => {
    const d = delayMs + u * apart;
    return THREE.map(([z, share]): [number, number] => {
      const m = delayMs * earShare + z * mid;
      const eye = m - earShare * d;
      const ear = m + (1 - earShare) * d;
      return [against(eye, ear, v, a, EXPECTED_MS, EXPECTED_SPREAD_MS), w * share];
    });
  });
}

/** The share of the eye's readings at which the number seen is above 1.5; `numbers` at the places `at`. */
function above(numbers: Float64Array, at: readonly number[], mass: readonly number[], t: Trial): number {
  let total = numbers[CELLS] > TWO ? 1 - mass[CELLS] : 0;
  if (numbers[0] > TWO) total += mass[0];
  for (let k = 0; k < CELLS; k++) {
    const low = numbers[k] - TWO;
    const high = numbers[k + 1] - TWO;
    if (low > 0 && high > 0) total += mass[k + 1] - mass[k];
    else if (low > 0 !== high > 0) {
      const crossing = at[k] + ((at[k + 1] - at[k]) * low) / (low - high);
      const here = below((crossing - t.flashes) / t.eye);
      total += high > 0 ? mass[k + 1] - here : here - mass[k];
    }
  }
  return total;
}

/** The share of trials with a sound in which the model sees two flashes, and its mean belief in one event. */
function shareTwo(t: Trial): [number, number] {
  const step = (2 * REACH * t.eye) / CELLS;
  const at = Array.from({ length: CELLS + 1 }, (_, k) => t.flashes - REACH * t.eye + k * step);
  const mass = at.map((x) => below((x - t.flashes) / t.eye));
  const [aloneEye, , aloneExpected] = weights(t.eye, null);
  const [wEye, wEar, wExpected] = weights(t.eye, t.ear);
  const only = at.map((x) => aloneEye * x + aloneExpected * EXPECTED);
  const times = timesOf(t.delay_ms);
  const belief = new Float64Array(CELLS + 1);
  const numbers = new Float64Array(CELLS + 1);
  let two = 0;
  let oneEvent = 0;
  for (const [u, w] of SPACED) {
    const xEar = t.beeps + u * t.ear;
    const apart = at.map((x) => against(x, xEar, t.eye ** 2, t.ear ** 2, EXPECTED, EXPECTED_SPREAD));
    const both = at.map((x) => wEye * x + wEar * xEar + wExpected * EXPECTED);
    for (const [byTime, share] of times) {
      let mean = 0;
      for (let k = 0; k <= CELLS; k++) {
        const b = beliefIn(t.common, apart[k] * byTime);
        belief[k] = b;
        numbers[k] = b * both[k] + (1 - b) * only[k];
        if (k > 0) mean += ((belief[k - 1] + b) / 2) * (mass[k] - mass[k - 1]);
      }
      two += w * share * above(numbers, at, mass, t);
      oneEvent += w * share * mean;
    }
  }
  return [two, oneEvent];
}

/** The page's numbers for one kind of trial. */
export function figures(t: Trial): SoundflashFigures {
  checkTrial(t);
  const alone = unheard(t);
  const [two, one_event] = t.beeps > 0 ? shareTwo(t) : [alone, null];
  const [eye_weight, ear_weight, expected_weight] = weights(t.eye, t.beeps > 0 ? t.ear : null);
  const fused = eye_weight * t.flashes + ear_weight * t.beeps + expected_weight * EXPECTED;
  return { two, alone, one_event, eye_weight, ear_weight, expected_weight, fused };
}

/** The chart: over its delays, how often the flashes are counted wrongly with the other number of beeps. */
export function miscounted(t: Trial, flashes: number): number[] {
  checkTrial(t);
  return DELAYS_MS.map((delay_ms) => {
    const [two] = shareTwo({ ...t, flashes, beeps: MOST + 1 - flashes, delay_ms });
    return flashes === 1 ? two : 1 - two;
  });
}
