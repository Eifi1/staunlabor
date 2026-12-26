/**
 * Stairs on chocolate, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/stair_climb.py`: the work of a climb,
 * the muscles' heat and the resting body's share beside it, the chocolate that covers them, and the power at a pace; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the figures follow the sliders at once. Closed forms, no time loop; the page's climber only draws the way up. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";

export type Goal = "storey" | "stairwell" | "eiffel" | "everest";
export const GOALS: Readonly<Record<Goal, number>> = { storey: 3, stairwell: 27, eiffel: 276, everest: 8849 };
const KCAL_KJ = 4.184;
const REST_KCAL_KG_H = 1;
const CHOCOLATE_KJ_G = 22.4;
export const SQUARES = 24;
const SQUARE_G = 100 / SQUARES;

export const PERSON_KG: readonly [number, number] = [40, 120];
export const PACE_MIN: readonly [number, number] = [20, 210];
export const STEP_CM: readonly [number, number] = [15, 20];
export const EFFICIENCY: readonly [number, number] = [0.18, 0.26];

/** The engine's `Setup`. */
export interface Setup {
  goal: Goal;
  person_kg: number;
  pace_min: number;
  step_cm: number;
  efficiency: number;
}

/** The engine's `ClimbFigures`. */
export interface ClimbFigures {
  height_m: number;
  steps: number;
  minutes: number;
  work_kj: number;
  heat_kj: number;
  rest_kj: number;
  food_kj: number;
  food_kcal: number;
  chocolate_g: number;
  squares: number;
  work_w: number;
  food_w: number;
  square_storeys: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(GOALS, s.goal)) throw new Error(`the goal is one of ${Object.keys(GOALS).join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the person, kg,", s.person_kg, PERSON_KG],
    ["the pace, steps a minute,", s.pace_min, PACE_MIN],
    ["a step, cm,", s.step_cm, STEP_CM],
    ["the muscles' share", s.efficiency, EFFICIENCY],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  }
}

/** Everything the page says of a climb. */
export function figures(setup: Setup): ClimbFigures {
  checkSetup(setup);
  const height = GOALS[setup.goal];
  const steps = (100 * height) / setup.step_cm;
  const seconds = (60 * steps) / setup.pace_min;
  const work = (setup.person_kg * G * height) / 1000;
  const muscles = work / setup.efficiency;
  const rest = (setup.person_kg * REST_KCAL_KG_H * KCAL_KJ * seconds) / 3600;
  const food = muscles + rest;
  const grams = food / CHOCOLATE_KJ_G;
  const squares = grams / SQUARE_G;
  return {
    height_m: height,
    steps,
    minutes: seconds / 60,
    work_kj: work,
    heat_kj: muscles - work,
    rest_kj: rest,
    food_kj: food,
    food_kcal: food / KCAL_KJ,
    chocolate_g: grams,
    squares,
    work_w: (1000 * work) / seconds,
    food_w: (1000 * food) / seconds,
    square_storeys: height / GOALS.storey / squares,
  };
}
