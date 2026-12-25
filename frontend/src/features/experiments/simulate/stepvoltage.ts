/**
 * The lightning in the ground, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/step_voltage.py` — the ground's potential round a strike, the two feet's distances
 * and the voltage between them — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the drawings follow at once. Closed forms, no time loop. The page's start comes
 * with the defaults. A change to the model is made in Python first.
 */

export const CURRENT_KA: readonly [number, number] = [5, 120];
const RESISTIVITY_OHM_M: readonly [number, number] = [10, 5000];
export const DISTANCE_M: readonly [number, number] = [3, 100];
export const SPAN_M: readonly [number, number] = [0.1, 2];
export const ANGLE_DEG: readonly [number, number] = [0, 90];
export const TOGETHER_M = 0.1;
export const STRIDE_M = 0.6;
export const COW_M = 1.5;

/** The engine's `Stance`: the stroke, the ground's resistivity, how far away, how far apart the feet, turned how. */
export interface Stance {
  current_ka: number;
  resistivity_ohm_m: number;
  distance_m: number;
  span_m: number;
  angle_deg: number;
}

/** The engine's `StepFigures`. */
export interface StepFigures {
  near_m: number;
  far_m: number;
  near_v: number;
  far_v: number;
  step_v: number;
  together_v: number;
}

/** The engine's `Stance.__post_init__`: the same bounds, the same refusals. */
function checkStance(stance: Stance): void {
  const bounds: [number, readonly [number, number], string][] = [
    [stance.current_ka, CURRENT_KA, "the current is from 5 to 120 kA"],
    [stance.resistivity_ohm_m, RESISTIVITY_OHM_M, "the ground has 10 to 5000 ohm metres"],
    [stance.distance_m, DISTANCE_M, "the strike is 3 to 100 m away"],
    [stance.span_m, SPAN_M, "the feet are 0.1 to 2 m apart"],
    [stance.angle_deg, ANGLE_DEG, "the angle is from 0 to 90 degrees"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(message);
  }
}

/** The potential of the ground at `r_m` from the strike against ground far away, V. */
export function potential(stance: Stance, r_m: number): number {
  checkStance(stance);
  if (!(Number.isFinite(r_m) && r_m > 0)) throw new Error("the potential is asked at a distance above naught");
  return (stance.resistivity_ohm_m * 1000 * stance.current_ka) / (2 * Math.PI * r_m);
}

/** The distances of the nearer and the farther foot from the strike, `span_m` apart. */
function feet(stance: Stance, span_m: number): [number, number] {
  const angle = (stance.angle_deg * Math.PI) / 180;
  const along = (span_m / 2) * Math.cos(angle);
  const across = (span_m / 2) * Math.sin(angle);
  return [Math.hypot(stance.distance_m - along, across), Math.hypot(stance.distance_m + along, across)];
}

function stepVolts(stance: Stance, span_m: number): number {
  const [near, far] = feet(stance, span_m);
  return potential(stance, near) - potential(stance, far);
}

/** What the page shows of a stance. */
export function figures(stance: Stance): StepFigures {
  checkStance(stance);
  const [near, far] = feet(stance, stance.span_m);
  return {
    near_m: near,
    far_m: far,
    near_v: potential(stance, near),
    far_v: potential(stance, far),
    step_v: stepVolts(stance, stance.span_m),
    together_v: stepVolts(stance, TOGETHER_M),
  };
}
