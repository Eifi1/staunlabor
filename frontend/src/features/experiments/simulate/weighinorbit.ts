/**
 * Weighing by swinging, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/inertial_scale.py`, held
 * to it by `simulate.test.ts`: the chair's swing with a person on it, what it reads, what a scale shows, and every moment.
 *
 * Why here: the chair is drawn at every frame and the sliders answer at once. A cosine, no time loop. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in Python first.
 */

export const PERSON_KG = [30, 110] as const;
export const LOOSE_KG = [0, 20] as const;
export const LOOSE_HZ = [1.5, 6] as const;
export const SWINGS = [1, 7] as const;
export const POUND_KG = 0.45359237;
/** Rigid weight, lb, and the time of three swings, s: NASA CR-66174, Table 6, model -501, back up. */
export const CALIBRATION = [
  [0, 1.88928],
  [30, 2.89293],
  [50, 3.40352],
  [75, 3.94495],
  [100, 4.4222],
  [125, 4.84933],
  [150, 5.23812],
  [175, 5.60637],
  [200, 5.94323],
  [225, 6.26513],
  [250, 6.5635],
] as const;
export const TIMED = 3;
export const AMPLITUDE_M = (8.75 * 0.0254) / 2;
const EARTH_G = 9.80665;
const GRAVITY = { orbit: 0, moon: 1.625, earth: EARTH_G } as const;
const HAND_S = 0.1;

/** The springs' stiffness, N/m, and the empty chair's mass, kg, from the first and the last line of the calibration. */
function setByTwoWeights(): [number, number] {
  const empty = CALIBRATION[0][1] / TIMED;
  const [pounds, slowest] = CALIBRATION[10];
  const stiffness = (4 * Math.PI ** 2 * pounds * POUND_KG) / ((slowest / TIMED) ** 2 - empty ** 2);
  return [stiffness, stiffness * (empty / (2 * Math.PI)) ** 2];
}

export const [STIFFNESS_N_M, CHAIR_KG] = setByTwoWeights();

/** The engine's `Setup`: the person, how much is loose and its own swings a second, the swings timed, and where. */
export interface Setup {
  person_kg: number;
  loose_kg: number;
  loose_hz: number;
  swings: number;
  where: "orbit" | "moon" | "earth";
}

/** The engine's `WeighFigures`. */
export interface WeighFigures {
  swing_s: number;
  timed_s: number;
  run_s: number;
  chair_kg: number;
  extra_kg: number;
  late_kg: number;
  scale_kg: number;
  sag_cm: number;
  sway: number;
}

/** The engine's `Moment`: chair and loose part from their middles, the clock, the whole swings counted. */
export interface Moment {
  chair_m: number;
  loose_m: number;
  clock_s: number;
  counted: number;
}

function between(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup(setup: Setup): void {
  between(setup.person_kg, PERSON_KG, "the person has 30 to 110 kg");
  between(setup.loose_kg, LOOSE_KG, "0 to 20 kg are loose");
  between(setup.loose_hz, LOOSE_HZ, "the loose part swings at 1.5 to 6 Hz");
  between(setup.swings, SWINGS, "1 to 7 swings are timed");
  if (!Number.isInteger(setup.swings)) throw new Error("the number of swings is whole");
}

/** One swing of a mass between springs, s: `2π·√(m/K)`. */
export function periodS(mass: number, stiffness: number): number {
  return 2 * Math.PI * Math.sqrt(mass / stiffness);
}

/** What the chair reads from the time of one swing: `K·T²/4π² − M₀`. */
function weighKg(swing: number): number {
  return STIFFNESS_N_M * (swing / (2 * Math.PI)) ** 2 - CHAIR_KG;
}

/** The slower common swing of the chair and a person of whom a part hangs on a spring of its own. */
function swingS(person: number, loose: number, looseHz: number): number {
  const firm = CHAIR_KG + person - loose;
  const own = (2 * Math.PI * looseHz) ** 2;
  const b = STIFFNESS_N_M + (firm + loose) * own;
  const c = STIFFNESS_N_M * own;
  return 2 * Math.PI * Math.sqrt((b + Math.sqrt(b * b - 4 * firm * c)) / (2 * c));
}

/** The page's numbers for one setup. */
export function figures(setup: Setup): WeighFigures {
  checkSetup(setup);
  const one = swingS(setup.person_kg, setup.loose_kg, setup.loose_hz);
  const reads = weighKg(one);
  const g = GRAVITY[setup.where];
  return {
    swing_s: one,
    timed_s: setup.swings * one,
    run_s: (setup.swings + 0.25) * one,
    chair_kg: reads,
    extra_kg: reads - setup.person_kg,
    late_kg: weighKg(one + HAND_S / setup.swings) - reads,
    scale_kg: (setup.person_kg * g) / EARTH_G,
    sag_cm: (100 * (CHAIR_KG + setup.person_kg) * g) / STIFFNESS_N_M,
    sway: 1 / (1 - (1 / (one * setup.loose_hz)) ** 2),
  };
}

/** The chair `seconds` after it is let go; the clock runs from its first pass through the middle. */
export function moment(shown: WeighFigures, seconds: number): Moment {
  if (!(Number.isFinite(seconds) && seconds >= 0)) {
    throw new Error("the time is a number, and not before the chair is let go");
  }
  const chair = AMPLITUDE_M * Math.cos((2 * Math.PI * seconds) / shown.swing_s);
  const clock = Math.min(Math.max(0, seconds - shown.swing_s / 4), shown.timed_s);
  return {
    chair_m: chair,
    loose_m: chair * shown.sway,
    clock_s: clock,
    counted: Math.floor(clock / shown.swing_s + 1e-9),
  };
}
