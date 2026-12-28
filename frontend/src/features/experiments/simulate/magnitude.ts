/**
 * One step, thirty-two times as much, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/earthquake_magnitude.py`: what a quake of a magnitude is, and how many times one quake is another; held
 * to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows the slider under the hand. A change to the model is made in Python first.
 */

export const MAGNITUDES: readonly [number, number] = [4, 9.5];
const MOMENT_LOG = 9.1;
const ENERGY_LOG = 4.8;
const STEP_LOG = 1.5;
const RIGIDITY_PA = 3e10;
const STRESS_DROP_PA = 3e6;
const SEVENS_A_YEAR = 16;
const B_VALUE = 1;
export const COUNTED: readonly (readonly [number, number])[] = [
  [5, 38843],
  [6, 3351],
  [7, 330],
  [8, 27],
];
export const COUNTED_YEARS = 22;

/** The engine's `Setup`. */
export interface Setup {
  first: number;
  second: number;
}

/** The engine's `Quake`. */
export interface Quake {
  moment_nm: number;
  energy_j: number;
  area_m2: number;
  slip_m: number;
  per_year: number;
}

/** The engine's `MagnitudeFigures`. */
interface MagnitudeFigures {
  first: Quake;
  second: Quake;
  energy_ratio: number;
  swing_ratio: number;
  area_ratio: number;
  slip_ratio: number;
}

/** The engine's `_check`: the same bounds, the same refusal. */
function check(magnitude: number): void {
  if (!(magnitude >= MAGNITUDES[0] && magnitude <= MAGNITUDES[1])) {
    throw new Error(`the magnitude must be ${MAGNITUDES[0]} to ${MAGNITUDES[1]}`);
  }
}

/** The engine's `quake`: what a quake of this magnitude is, on a round fault with the page's stress drop. */
export function quake(magnitude: number): Quake {
  check(magnitude);
  const moment = 10 ** (STEP_LOG * magnitude + MOMENT_LOG);
  const radius = ((7 * moment) / (16 * STRESS_DROP_PA)) ** (1 / 3);
  const area = Math.PI * radius ** 2;
  return {
    moment_nm: moment,
    energy_j: 10 ** (STEP_LOG * magnitude + ENERGY_LOG),
    area_m2: area,
    slip_m: moment / (RIGIDITY_PA * area),
    per_year: SEVENS_A_YEAR * 10 ** (B_VALUE * (7 - magnitude)),
  };
}

/** The engine's `figures`: the two quakes and how many times the one is the other. */
export function figures(setup: Setup): MagnitudeFigures {
  const [first, second] = [quake(setup.first), quake(setup.second)];
  const apart = Math.abs(setup.first - setup.second);
  const [strong, weak] = setup.first >= setup.second ? [first, second] : [second, first];
  return {
    first,
    second,
    energy_ratio: 10 ** (STEP_LOG * apart),
    swing_ratio: 10 ** apart,
    area_ratio: strong.area_m2 / weak.area_m2,
    slip_ratio: strong.slip_m / weak.slip_m,
  };
}
