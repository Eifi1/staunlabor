/**
 * The stroboscope, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/strobe.py` — the turn a wheel of
 * spokes is seen to make under a flashing lamp, the rates it stands still at,
 * where it stands at each flash — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the lamp's dial and the wheel's with a finger,
 * and the wheel is drawn at every flash. There is no route; a change to the
 * model is made in Python first.
 */

export const STILL = 1e-9;
export const LAMP_LOWEST_HZ = 1.0;
export const LAMP_HIGHEST_HZ = 100.0;
export const STILL_LISTED = 4;

/** The engine's `Strobe`: the wheel's turns a minute, the lamp's flashes a second, the spokes. */
export interface Strobe {
  rpm: number;
  flash_hz: number;
  spokes: number;
}

export type Motion = "still" | "forwards" | "backwards" | "undecided";

export function turnHz(rpm: number): number {
  return rpm / 60;
}

/** Python's `math.ceil(x - 0.5)`: `x − n` in (−½, ½]. */
export function nearest(x: number): number {
  return Math.ceil(x - 0.5);
}

export function seenStep(turnHzValue: number, flashHz: number, symmetry: number): number {
  const x = (symmetry * turnHzValue) / flashHz;
  return x - nearest(x);
}

export function seenHz(turnHzValue: number, flashHz: number, symmetry: number): number {
  const n = nearest((symmetry * turnHzValue) / flashHz);
  return (symmetry * turnHzValue - n * flashHz) / symmetry;
}

export function motion(step: number): Motion {
  if (Math.abs(step) < STILL) return "still";
  if (Math.abs(Math.abs(step) - 0.5) < STILL) return "undecided";
  return step > 0 ? "forwards" : "backwards";
}

export function stillFlashHz(
  turnHzValue: number,
  symmetry: number,
  lowestHz: number = LAMP_LOWEST_HZ,
  highestHz: number = LAMP_HIGHEST_HZ,
  most: number = STILL_LISTED,
): number[] {
  const rate = symmetry * turnHzValue;
  if (rate <= 0) return [];
  const out: number[] = [];
  let n = Math.max(1, Math.ceil(rate / highestHz));
  while (out.length < most && rate / n >= lowestHz) {
    if (rate / n <= highestHz) out.push(rate / n);
    n += 1;
  }
  return out;
}

export function angleDeg(turnHzValue: number, flashHz: number, flash: number): number {
  const turns = (turnHzValue * flash) / flashHz;
  return 360 * (turns - Math.floor(turns));
}

/** The engine's `StrobeFigures`. */
export interface StrobeFigures {
  turn_hz: number;
  step_deg: number;
  seen_step_deg: number;
  seen_rpm: number | null;
  motion: Motion;
  seen_turn_s: number | null;
  mark_step_deg: number;
  mark_rpm: number | null;
  mark_motion: Motion;
  still_hz: number[];
  mark_still_hz: number[];
}

function seenRpm(step: number, f: number, flashHz: number, symmetry: number): number | null {
  const moves = motion(step);
  if (moves === "still") return 0.0;
  if (moves === "undecided") return null;
  return 60 * seenHz(f, flashHz, symmetry);
}

export function figures(wheel: Strobe): StrobeFigures {
  const f = turnHz(wheel.rpm);
  const k = wheel.spokes;
  const step = seenStep(f, wheel.flash_hz, k);
  const mark = seenStep(f, wheel.flash_hz, 1);
  const seen = seenRpm(step, f, wheel.flash_hz, k);
  return {
    turn_hz: f,
    step_deg: (360 * f) / wheel.flash_hz,
    seen_step_deg: (360 * step) / k,
    seen_rpm: seen,
    motion: motion(step),
    // Python's `if seen` is false for naught and for None alike.
    seen_turn_s: seen ? 60 / Math.abs(seen) : null,
    mark_step_deg: 360 * mark,
    mark_rpm: seenRpm(mark, f, wheel.flash_hz, 1),
    mark_motion: motion(mark),
    still_hz: stillFlashHz(f, k),
    mark_still_hz: stillFlashHz(f, 1),
  };
}
