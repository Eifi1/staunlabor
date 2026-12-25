/**
 * The browser's port of the tone behind the noise (`domain/experiments/continuity_illusion.py`, the page
 * `tonethroughnoise`), held to it by `simulate.test.ts`: how loud a tone the noise in its gap would hide, how far below
 * that the page's tone lies, and how little louder it would get in the ear's filter had the tone gone on.
 *
 * Why here: the drawings follow the sliders at once. Closed forms, no time loop. A change to the model is made in Python
 * first.
 */

import { erbHz } from "./cochlea";
import { quietDb } from "./masking";

export type Fill = "silence" | "noise";
export const FILLS: readonly Fill[] = ["silence", "noise"];
export type State = "gap" | "edge" | "on";

/** The page's tone, Hz. */
export const TONE_HZ = 1000;
/** The tone's power over the noise's in the ear's filter when it is just hidden. */
const RATIO = 0.4;
/** How far below that limit a tone counted as going on, dB. */
export const BELOW_DB = 10;
/** The gaps with which the effect is clear, ms. */
export const CLEAR_MS: readonly [number, number] = [50, 250];

export const TONE_DB: readonly [number, number] = [20, 75];
export const NOISE_DB: readonly [number, number] = [30, 80];
export const NOISE_HZ: readonly [number, number] = [250, 4000];
export const WIDE_OCT: readonly [number, number] = [0.3, 3];
export const GAP_MS: readonly [number, number] = [50, 400];

/** The engine's `Setup`: a tone of 1000 Hz with a gap, and what fills it. */
export interface Setup {
  fill: Fill;
  tone_db: number;
  noise_db: number;
  noise_hz: number;
  wide_oct: number;
  gap_ms: number;
}

/** The engine's `ToneFigures`. */
export interface ToneFigures {
  limit_db: number;
  spare_db: number;
  without_db: number;
  with_db: number;
  louder_db: number;
  state: State;
  clear: boolean;
}

function within(what: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(value >= low && value <= high)) throw new Error(`${what} is ${low} to ${high}`);
}

function check(s: Setup): void {
  if (!FILLS.includes(s.fill)) throw new Error("the gap is filled with silence or noise");
  within("the tone's level in dB", s.tone_db, TONE_DB);
  within("the noise's level in dB", s.noise_db, NOISE_DB);
  within("the noise's pitch in Hz", s.noise_hz, NOISE_HZ);
  within("the noise's width in octaves", s.wide_oct, WIDE_OCT);
  within("the gap in ms", s.gap_ms, GAP_MS);
}

/** The lowest and the highest pitch in the noise, Hz. */
export function bandHz(s: Setup): [number, number] {
  const half = 2 ** (s.wide_oct / 2);
  return [s.noise_hz / half, s.noise_hz * half];
}

/** `∫ W df` from `low` to `high`: as if the filter at `hz` let through so many hertz whole, and the rest not at all. */
function passedHz(hz: number, low: number, high: number): number {
  const p = (4 * hz) / erbHz(hz);
  const beyond = (pitch: number) => {
    const x = (p * Math.abs(pitch - hz)) / hz;
    return (hz / p) * (2 + x) * Math.exp(-x);
  };
  if (low >= hz) return beyond(low) - beyond(high);
  if (high <= hz) return beyond(high) - beyond(low);
  return 2 * beyond(hz) - beyond(low) - beyond(high);
}

/** The loudest tone at `hz` that what fills the gap would hide, dB. */
export function limitDb(s: Setup, hz: number): number {
  let power = 10 ** (quietDb(hz) / 10);
  if (s.fill === "noise") {
    const [low, high] = bandHz(s);
    power += (RATIO * 10 ** (s.noise_db / 10) * passedHz(hz, low, high)) / (high - low);
  }
  return 10 * Math.log10(power);
}

/** The page's numbers for `s`. */
export function figures(s: Setup): ToneFigures {
  check(s);
  const limit = limitDb(s, TONE_HZ);
  const spare = limit - s.tone_db;
  const without = limit - 10 * Math.log10(RATIO);
  const louder = 10 * Math.log10(1 + 10 ** ((s.tone_db - without) / 10));
  return {
    limit_db: limit,
    spare_db: spare,
    without_db: without,
    with_db: without + louder,
    louder_db: louder,
    state: spare < 0 ? "gap" : spare >= BELOW_DB ? "on" : "edge",
    clear: s.gap_ms >= CLEAR_MS[0] && s.gap_ms <= CLEAR_MS[1],
  };
}
