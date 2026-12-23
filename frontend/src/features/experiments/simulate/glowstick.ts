/**
 * Two glow sticks at two temperatures, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/arrhenius_rate.py` — the share of molecules
 * with enough energy, the pace against a stick at 22 °C, the light as it fades and
 * the light given so far — held to it by `simulate.test.ts`.
 *
 * Why here: the picture dims the sticks at sixty frames a second, and every slider
 * redraws the curves. Not ported: the activation energy from two readings, which
 * only a check uses. `MEASURED` is Task's figure, as the engine has it, for the
 * drawing. A change to the model is made in Python first.
 */

const GAS = 8.314462618;
const ICE_K = 273.15;

export const GLOW_KJ = 56.4;
export const MILK_KJ = 66.7;

export const ROOM_C = 22.0;
const ROOM_HALF_MIN = 100.0;
export const FAINT = 0.01;

/** Minutes after the snap and the light of 14 sticks on average, foot-lamberts. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [3, 24.9],
  [10, 18.9],
  [20, 16.1],
  [30, 14.6],
  [60, 11.6],
  [90, 9.2],
  [120, 7.5],
  [150, 5.9],
  [180, 4.7],
  [210, 4.5],
];

export const LEAST_C = 0.0;
export const MOST_C = 70.0;
export const LEAST_KJ = 20.0;
export const MOST_KJ = 120.0;

/** Two sticks snapped at the same moment: their temperatures, °C, and the energy their reaction needs, kJ/mol. */
export interface Sticks {
  left_c: number;
  right_c: number;
  energy_kj: number;
}

export interface StickFigures {
  /** The share of molecules with enough energy. */
  share: number;
  /** The light at the snap and now; 1 is a fresh stick at 22 °C. */
  pace: number;
  brightness: number;
  /** The share of all its light given so far. */
  given: number;
  /** The time in which the light halves, and that until it is faint, minutes. */
  half_min: number;
  faint_min: number;
}

export interface GlowstickFigures {
  left: StickFigures;
  right: StickFigures;
  /** The minute in which both are equally bright, if their temperatures differ. */
  level_min: number | null;
}

function check(celsius: number, energyKj: number): void {
  if (!(celsius >= LEAST_C && celsius <= MOST_C)) throw new Error(`the water is ${LEAST_C} to ${MOST_C} °C`);
  if (!(energyKj >= LEAST_KJ && energyKj <= MOST_KJ)) {
    throw new Error(`the energy is ${LEAST_KJ} to ${MOST_KJ} kJ/mol`);
  }
}

/** The share of molecules with the energy or more: `e^(−E/(R·T))`. */
export function share(celsius: number, energyKj: number): number {
  check(celsius, energyKj);
  return Math.exp((-1000 * energyKj) / (GAS * (celsius + ICE_K)));
}

/** How fast the reaction runs, against the same stick at 22 °C. */
function pace(celsius: number, energyKj: number): number {
  return share(celsius, energyKj) / share(ROOM_C, energyKj);
}

function halfMin(celsius: number, energyKj: number): number {
  return ROOM_HALF_MIN / pace(celsius, energyKj);
}

function left(celsius: number, energyKj: number, minutes: number): number {
  if (!(minutes >= 0)) throw new Error("the time counts from the snap on");
  return Math.exp((-Math.LN2 * minutes) / halfMin(celsius, energyKj));
}

/** The light after `minutes`; 1 is a fresh stick at 22 °C. */
export function brightness(celsius: number, energyKj: number, minutes: number): number {
  return pace(celsius, energyKj) * left(celsius, energyKj, minutes);
}

function faintMin(celsius: number, energyKj: number): number {
  return Math.max(0, Math.log2(pace(celsius, energyKj) / FAINT)) * halfMin(celsius, energyKj);
}

function levelMin(sticks: Sticks): number | null {
  const paces = [sticks.left_c, sticks.right_c].map((celsius) => pace(celsius, sticks.energy_kj));
  const slow = Math.min(...paces);
  const fast = Math.max(...paces);
  if (slow === fast) return null;
  return (ROOM_HALF_MIN * Math.log2(fast / slow)) / (fast - slow);
}

/** The page's numbers for `sticks`, `minutes` after the snap. */
export function figures(sticks: Sticks, minutes: number): GlowstickFigures {
  const one = (celsius: number): StickFigures => {
    const at = [celsius, sticks.energy_kj] as const;
    return {
      share: share(...at),
      pace: pace(...at),
      brightness: brightness(...at, minutes),
      given: 1 - left(...at, minutes),
      half_min: halfMin(...at),
      faint_min: faintMin(...at),
    };
  };
  return { left: one(sticks.left_c), right: one(sticks.right_c), level_min: levelMin(sticks) };
}
