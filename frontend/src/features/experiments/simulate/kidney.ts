/**
 * How a kidney cleans the blood, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/kidney_filter.py`: what
 * the kidneys filter, take back and leave in the urine, and the urea in the body's water over two weeks, with or without dialysis, in
 * closed form from half-hour to half-hour; held to it by `simulate.test.ts`.
 *
 * Why here: the curve answers the sliders at once and the clock runs at the reader's pace. A change to the model is made in Python first.
 */

/** What both kidneys of an adult man filter, mL/min. */
export const HEALTHY_ML_MIN = 125;
const L_DAY = 1.44;
const URINE_L = 1;
const UREA_FILTERED_G = 53;
const UREA_OUT_G = 25;
const PLASMA_L = 3;
const UREA_G_MOL = 60;
const DIALYSER_ML_MIN = 215;
const BEGINS_H = 8;
export const STEPS_A_DAY = 48;
export const DAYS = 14;

export const GFR_ML_MIN: readonly [number, number] = [0, 150];
export const SESSIONS: readonly [number, number] = [0, 7];
export const HOURS: readonly [number, number] = [2, 8];
export const MADE_G: readonly [number, number] = [10, 40];
export const WATER_L: readonly [number, number] = [25, 55];

/** The engine's `Setup`: what the kidneys filter, mL/min, the dialyses a week and their length, h, the urea made in a day, g, and the
 *  body's water, L. */
export interface Setup {
  gfr_ml_min: number;
  sessions: number;
  hours: number;
  made_g: number;
  water_l: number;
}

/** The engine's `Figures`. */
export interface KidneyFigures {
  filtered_l: number;
  back_l: number;
  urine_l: number;
  plasma_times: number;
  water_times: number;
  start_mmol_l: number;
  end_mmol_l: number;
  rise_mmol_l: number;
  high_mmol_l: number | null;
  low_mmol_l: number | null;
  fallen: number | null;
  half_h: number | null;
  kidneys_week_l: number;
  dialyser_week_l: number;
}

function checkSetup(setup: Setup): void {
  const bounds: [keyof Setup, readonly [number, number]][] = [
    ["gfr_ml_min", GFR_ML_MIN],
    ["sessions", SESSIONS],
    ["hours", HOURS],
    ["made_g", MADE_G],
    ["water_l", WATER_L],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(setup[name] >= low && setup[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
  if (!Number.isInteger(setup.sessions) || !Number.isInteger(2 * setup.hours)) {
    throw new Error("sessions must be whole, hours whole or half");
  }
}

const mmol = (gramL: number) => (gramL * 1000) / UREA_G_MOL;

/** The kidneys' clearance of urea, L/day: the filtrate times the share of its urea that is left in it. */
function kidneysL(gfrMlMin: number): number {
  return (gfrMlMin * L_DAY * UREA_OUT_G) / UREA_FILTERED_G;
}

/** The urea that leaves through the kidneys at a level of `mmolL`, g a day. */
export const ureaOutG = (gfrMlMin: number, mmolL: number) => (kidneysL(gfrMlMin) * mmolL * UREA_G_MOL) / 1000;

/** Whether a dialysis runs in the half-hour that begins at `step`; the days are spread over the week, the first a Monday. */
export function dialysing(setup: Setup, step: number): boolean {
  const day = Math.floor(step / STEPS_A_DAY) % 7;
  const into = (step % STEPS_A_DAY) - 2 * BEGINS_H;
  if (into < 0 || into >= 2 * setup.hours) return false;
  return Array.from({ length: setup.sessions }, (_, j) => Math.floor((7 * j) / setup.sessions)).includes(day);
}

/** The urea at every half-hour of `days` days, g/L, from `start`. */
function levelsFrom(setup: Setup, start: number, days: number): number[] {
  const levels = [start];
  let now = start;
  for (let step = 0; step < days * STEPS_A_DAY; step++) {
    const clearance = kidneysL(setup.gfr_ml_min) + (dialysing(setup, step) ? DIALYSER_ML_MIN * L_DAY : 0);
    if (clearance === 0) {
      now += setup.made_g / setup.water_l / STEPS_A_DAY;
    } else {
      const goal = setup.made_g / clearance;
      now = goal + (now - goal) * Math.exp(-clearance / setup.water_l / STEPS_A_DAY);
    }
    levels.push(now);
  }
  return levels;
}

/** The urea at every half-hour of two weeks, mmol/L, from the level of two healthy kidneys on. */
export function course(setup: Setup): number[] {
  checkSetup(setup);
  return levelsFrom(setup, setup.made_g / kidneysL(HEALTHY_ML_MIN), DAYS).map(mmol);
}

/** The week that ends as it began, g/L: a week makes `a·c + b` of a level `c`, so it begins at `b/(1 − a)`. */
function repeating(setup: Setup): number[] | null {
  if (setup.gfr_ml_min === 0 && setup.sessions === 0) return null;
  const last = (start: number) => levelsFrom(setup, start, 7)[7 * STEPS_A_DAY];
  const fromNaught = last(0);
  const kept = last(1) - fromNaught;
  return levelsFrom(setup, fromNaught / (1 - kept), 7);
}

/** The page's numbers; `levels` are those of `course`. */
export function figures(setup: Setup, levels: readonly number[]): KidneyFigures {
  const filtered = setup.gfr_ml_min * L_DAY;
  const urine = Math.min(URINE_L, filtered);
  const kidneys = kidneysL(setup.gfr_ml_min);
  const week = repeating(setup);
  const begin = 2 * BEGINS_H;
  const after = begin + Math.round(2 * setup.hours);
  return {
    filtered_l: filtered,
    back_l: filtered - urine,
    urine_l: urine,
    plasma_times: filtered / PLASMA_L,
    water_times: filtered / setup.water_l,
    start_mmol_l: levels[0],
    end_mmol_l: levels[levels.length - 1],
    rise_mmol_l: mmol(setup.made_g / setup.water_l),
    high_mmol_l: week && mmol(Math.max(...week)),
    low_mmol_l: week && mmol(Math.min(...week)),
    fallen: week === null || setup.sessions === 0 ? null : 1 - week[after] / week[begin],
    half_h: kidneys === 0 ? null : (24 * Math.log(2) * setup.water_l) / kidneys,
    kidneys_week_l: 7 * kidneys,
    dialyser_week_l: (setup.sessions * setup.hours * DIALYSER_ML_MIN * L_DAY) / 24,
  };
}

/** Where the level ends without dialysis, mmol/L: the trick's curve. */
export function settledMmolL(gfrMlMin: number, madeG: number): number {
  if (!(gfrMlMin > 0)) throw new Error("without any filtering the level never settles");
  return mmol(madeG / kidneysL(gfrMlMin));
}
