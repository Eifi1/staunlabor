/**
 * The pair on one circle, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/pair_spin.py`,
 * held to it by `simulate.test.ts`: where the two are, what the arms hold, what the ice supplies, and what pulling in does.
 *
 * Why here: the page answers the sliders at once and turns the pair at every frame. Closed forms, no time loop. Not ported:
 * the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

const G0 = 9.80665;

export const HE_KG = [50, 100] as const;
export const SHE_KG = [40, 80] as const;
export const APART_M = [1.1, 1.8] as const;
export const OFFSET_M = [0, 0.8] as const;
export const TURN_RAD_S = [1, 5] as const;
export const CLOSER = [0.7, 1] as const;

/** The engine's `Setup`: the two masses, how far apart, the axis to the common centre, the turning, the share left. */
export interface Setup {
  he_kg: number;
  she_kg: number;
  apart_m: number;
  offset_m: number;
  turn_rad_s: number;
  closer: number;
}

/** The engine's `SpiralFigures`. */
export interface SpiralFigures {
  turn_rad_s: number;
  turn_s: number;
  she_m: number;
  he_m: number;
  centre_m: number;
  arm_n: number;
  arm_kg: number;
  he_n: number;
  ice_n: number;
  ice_share: number;
  speed_m_s: number;
  load: number;
  lean_deg: number;
  work_j: number;
}

function between(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(says);
}

function checkSetup(setup: Setup): void {
  between(setup.he_kg, HE_KG, "he has 50 to 100 kg");
  between(setup.she_kg, SHE_KG, "she has 40 to 80 kg");
  between(setup.apart_m, APART_M, "the two are 1.1 to 1.8 m apart");
  between(setup.offset_m, OFFSET_M, "the common centre is 0 to 0.8 m from the axis");
  between(setup.turn_rad_s, TURN_RAD_S, "they turn at 1 to 5 rad/s");
  between(setup.closer, CLOSER, "0.7 to 1 of the distance is left");
}

/** The pair turning steadily, after pulling in to `closer` of every distance. */
export function figures(setup: Setup): SpiralFigures {
  checkSetup(setup);
  const { he_kg: he, she_kg: she, closer: share } = setup;
  const both = he + she;
  const centre = setup.offset_m * share;
  const apart = setup.apart_m * share;
  const sheM = (apart * he) / both + centre;
  const heM = (apart * she) / both - centre;
  const turn = setup.turn_rad_s / share ** 2;
  const pull = turn ** 2 * sheM;
  const inertia = both * setup.offset_m ** 2 + ((he * she) / both) * setup.apart_m ** 2;
  const ice = both * turn ** 2 * centre;
  return {
    turn_rad_s: turn,
    turn_s: (2 * Math.PI) / turn,
    she_m: sheM,
    he_m: heM,
    centre_m: centre,
    arm_n: she * pull,
    arm_kg: (she * pull) / G0,
    he_n: he * turn ** 2 * heM,
    ice_n: ice,
    ice_share: ice / (he * G0),
    speed_m_s: turn * sheM,
    load: Math.hypot(1, pull / G0),
    lean_deg: (Math.atan2(pull, G0) * 180) / Math.PI,
    work_j: ((inertia * setup.turn_rad_s ** 2) / 2) * (1 / share ** 2 - 1),
  };
}
