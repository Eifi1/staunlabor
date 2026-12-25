/**
 * Chocolate that snaps, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/chocolate_crystals.py` — the course
 * from the pot to four days after, stepped by Runge and Kutta's method, and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the temperatures and the times, and the chocolate,
 * the chart and the figures follow at once. A change to the model is made in
 * Python first.
 */

export const MELTS_C = [17.3, 23.3, 25.5, 27.5, 33.9, 36.3] as const;
export const QUICK_C = MELTS_C[3];
export const FIVE_C = MELTS_C[4];
export const START_C = 45;
export const SET_MIN = 180;
export const LOW_C = [20, 32] as const;
export const LOW_MIN = [0, 40] as const;
export const WORK_C = [27, 37] as const;
export const WORK_MIN = [0, 20] as const;
export const SEED = [0.0001, 0.05] as const;
export const SET_C = [5, 20] as const;

const GROWTH = 0.005;
const STIRRED = 10;
const START_QUICK = 0.005;
const START_FIVE = 1e-6;
const MELTING = 2;
const TURN_MIN = 1440;
const POT_TAU = 2;
const MOULD_TAU = 10;
const STORE_TAU = 30;
const SETTLE_MIN = 20;
const STORE_C = 20;
const STORE_MIN = 5760;
const STEP_POT = 0.1;
const STEP_MOULD = 0.5;
const STEP_STORE = 5;
const KEEP_POT = 5;
const KEEP_MOULD = 4;
const KEEP_STORE = 24;

export type Method = "none" | "temper" | "seed";
type StageName = "cold" | "warm" | "cooling" | "seeded" | "mould" | "kept";

/** The engine's `Recipe`: °C, minutes, the seeds as a share of the fat. */
export interface Recipe {
  method: Method;
  low_c: number;
  low_min: number;
  work_c: number;
  work_min: number;
  seed: number;
  set_c: number;
}

/** The engine's `Point`: minutes from the start, °C, shares of the fat. */
export interface Point {
  stage: StageName;
  minute: number;
  temp_c: number;
  quick: number;
  five: number;
  rebuilt: number;
}

/** The engine's `ChocolateFigures`. */
export interface ChocolateFigures {
  seeds: number;
  quick_in: number;
  half_min: number | null;
  five_set: number;
  quick_set: number;
  liquid_set: number;
  five_kept: number;
  rebuilt: number;
  lasting: number;
}

type Shares = readonly [quick: number, five: number, rebuilt: number];

/** The engine's `Recipe.__post_init__`: the same bounds, the same refusals. */
function checkRecipe(r: Recipe): void {
  if (!["none", "temper", "seed"].includes(r.method)) {
    throw new Error("the chocolate is left alone, tempered or seeded");
  }
  const bounds: [string, number, readonly [number, number], string][] = [
    ["the cold stage lies at", r.low_c, LOW_C, "°C"],
    ["the cold stage lasts", r.low_min, LOW_MIN, "min"],
    ["the working temperature is", r.work_c, WORK_C, "°C"],
    ["the warm stage lasts", r.work_min, WORK_MIN, "min"],
    ["the seeds' share is", r.seed, SEED, "of the fat"],
    ["the mould stands at", r.set_c, SET_C, "°C"],
  ];
  for (const [name, value, [lo, hi], unit] of bounds) {
    if (!(Number.isFinite(value) && lo <= value && value <= hi)) throw new Error(`${name} ${lo} to ${hi} ${unit}`);
  }
}

function rates(tempC: number, [quick, five, rebuilt]: Shares, stirred: boolean): Shares {
  const liquid = Math.max(0, 1 - quick - five);
  const pace = GROWTH * (stirred ? STIRRED : 1) * liquid;
  const turning = tempC < QUICK_C ? quick / TURN_MIN : 0;
  const melting = MELTING * Math.max(0, tempC - FIVE_C);
  return [
    pace * Math.max(0, QUICK_C - tempC) * (START_QUICK + quick) -
      MELTING * Math.max(0, tempC - QUICK_C) * quick -
      turning,
    pace * Math.max(0, FIVE_C - tempC) * (START_FIVE + five) - melting * five + turning,
    turning - melting * rebuilt,
  ];
}

function step(temp: (t: number) => number, t: number, h: number, y: Shares, stirred: boolean): Shares {
  const moved = (k: Shares, by: number): Shares => [y[0] + by * k[0], y[1] + by * k[1], y[2] + by * k[2]];
  const k1 = rates(temp(t), y, stirred);
  const k2 = rates(temp(t + h / 2), moved(k1, h / 2), stirred);
  const k3 = rates(temp(t + h / 2), moved(k2, h / 2), stirred);
  const k4 = rates(temp(t + h), moved(k3, h), stirred);
  const next = (i: 0 | 1 | 2) => y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return [next(0), next(1), next(2)];
}

interface Stage {
  name: StageName;
  bath_c: number;
  tau: number;
  minutes: number;
  step: number;
  keep: number;
  stirred: boolean;
}

function stages(recipe: Recipe): Stage[] {
  const pot = (name: StageName, bath_c: number, minutes: number): Stage => ({
    name,
    bath_c,
    tau: POT_TAU,
    minutes,
    step: STEP_POT,
    keep: KEEP_POT,
    stirred: true,
  });
  const before: Record<Method, Stage[]> = {
    none: [],
    temper: [pot("cold", recipe.low_c, recipe.low_min), pot("warm", recipe.work_c, recipe.work_min)],
    seed: [pot("cooling", recipe.work_c, SETTLE_MIN), pot("seeded", recipe.work_c, recipe.work_min)],
  };
  const rest = { stirred: false };
  return [
    ...before[recipe.method],
    {
      ...rest,
      name: "mould",
      bath_c: recipe.set_c,
      tau: MOULD_TAU,
      minutes: SET_MIN,
      step: STEP_MOULD,
      keep: KEEP_MOULD,
    },
    {
      ...rest,
      name: "kept",
      bath_c: STORE_C,
      tau: STORE_TAU,
      minutes: STORE_MIN,
      step: STEP_STORE,
      keep: KEEP_STORE,
    },
  ];
}

export function course(recipe: Recipe): Point[] {
  checkRecipe(recipe);
  let clock = 0;
  let tempC = START_C;
  let y: Shares = [0, 0, 0];
  const points: Point[] = [];
  const keep = (stage: StageName, minute: number, temp_c: number) =>
    points.push({ stage, minute, temp_c, quick: y[0], five: y[1], rebuilt: y[2] });
  for (const stage of stages(recipe)) {
    if (stage.name === "seeded") y = [y[0], y[1] + recipe.seed * (1 - y[0] - y[1]), y[2]];
    keep(stage.name, clock, tempC);
    const steps = Math.round(stage.minutes / stage.step);
    if (steps === 0) continue;
    const h = stage.minutes / steps;
    const startC = tempC;
    const temp = (t: number) => stage.bath_c + (startC - stage.bath_c) * Math.exp(-t / stage.tau);
    for (let i = 1; i <= steps; i += 1) {
      y = step(temp, (i - 1) * h, h, y, stage.stirred);
      if (i % stage.keep === 0 || i === steps) keep(stage.name, clock + i * h, temp(i * h));
    }
    clock += stage.minutes;
    tempC = temp(stage.minutes);
  }
  return points;
}

/** The recipe's outcome, from its course. */
export function figures(recipe: Recipe, points: Point[] = course(recipe)): ChocolateFigures {
  const mould = points.filter((p) => p.stage === "mould");
  const half = mould.find((p) => p.quick + p.five >= 0.5);
  const [first, set, kept] = [mould[0], mould[mould.length - 1], points[points.length - 1]];
  return {
    seeds: first.five,
    quick_in: first.quick,
    half_min: half ? half.minute - first.minute : null,
    five_set: set.five,
    quick_set: set.quick,
    liquid_set: 1 - set.quick - set.five,
    five_kept: kept.five,
    rebuilt: kept.rebuilt,
    lasting: MELTS_C.filter((melts) => melts > recipe.work_c).length,
  };
}

/** How much of the bar is rebuilt later, over the share of form V it goes into the mould with. */
export function rebuiltBySeeds(shares: readonly number[], setC: number): [share: number, rebuilt: number][] {
  return shares.map((seed) => [
    seed,
    figures({ method: "seed", low_c: 27, low_min: 0, work_c: FIVE_C, work_min: 0, seed, set_c: setC }).rebuilt,
  ]);
}
