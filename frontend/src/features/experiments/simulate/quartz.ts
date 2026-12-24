/**
 * The tuning fork in the watch (the page `quartz`), in the browser: a line-for-line
 * port of `backend/staunlabor/domain/experiments/quartz_watch.py`, held to it by
 * `simulate.test.ts`.
 *
 * Why here: the fork, the switches and the hand run at 60 frames a second and the
 * sliders move the drawings at once. Closed forms and a count, no time loop. Not ported:
 * the page's start, which comes with the defaults. A change to the model is made in
 * Python first.
 */

export const ROOT = 1.875104;
export const YOUNGS_PA = 7.87e10;
export const DENSITY_KG_M3 = 2659.0;
export const PACE_M_S = (ROOT ** 2 / (2 * Math.PI * Math.sqrt(12))) * Math.sqrt(YOUNGS_PA / DENSITY_KG_M3);
export const WATCH_HZ = 32768.0;
export const STAGES = 15;
export const BETA_PPM_K2 = -0.034;
export const TURNOVER_C = 25.0;
export const STEEL_PPM_K = -86.0;
export const DAY_S = 86_400.0;
export const MONTH_DAYS = 30.0;
export const YEAR_DAYS = 365.0;
export const LENGTH_LEAST_M = 0.002;
export const LENGTH_MOST_M = 0.006;
export const THICKNESS_LEAST_M = 0.0002;
export const THICKNESS_MOST_M = 0.0006;
export const TEMPERATURE_LEAST_C = -40.0;
export const TEMPERATURE_MOST_C = 85.0;
export const STAGES_LEAST = 1;
export const STAGES_MOST = 20;

/** The engine's `_WHOLE`: a hair under a whole swing counts as whole. */
const WHOLE = 1e-6;
/** The engine's `_SAME`: two rates closer than this are the same. */
const SAME = 1e-12;

/** The engine's `Watch`: a tine's length and thickness, the temperature, the halvings. */
export interface Watch {
  length_m: number;
  thickness_m: number;
  temperature_c: number;
  stages: number;
}

/** The engine's `Figures`. */
export interface QuartzFigures {
  room_hz: number;
  hz: number;
  shift_ppm: number;
  steps_hz: number;
  gain_day_s: number;
  gain_month_s: number;
  gain_year_s: number;
  trimmed_m: number;
  ppm_m: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

function checkThickness(thicknessM: number): void {
  if (!within(thicknessM, THICKNESS_LEAST_M, THICKNESS_MOST_M)) throw new Error("a tine is 0.2 to 0.6 mm thick");
}

function checkStages(stages: number): void {
  if (!Number.isInteger(stages) || !within(stages, STAGES_LEAST, STAGES_MOST)) {
    throw new Error("the beat is halved 1 to 20 times");
  }
}

/** The engine's `Watch.__post_init__`: the same bounds, the same refusals. */
function checkWatch(w: Watch): void {
  if (!within(w.length_m, LENGTH_LEAST_M, LENGTH_MOST_M)) throw new Error("a tine is 2 to 6 mm long");
  checkThickness(w.thickness_m);
  if (!within(w.temperature_c, TEMPERATURE_LEAST_C, TEMPERATURE_MOST_C)) {
    throw new Error("the crystal works from -40 to 85 degrees");
  }
  checkStages(w.stages);
}

/** The length at which a fork this thick swings at 32,768 Hz. */
export function trimmedLengthM(thicknessM: number): number {
  checkThickness(thicknessM);
  return Math.sqrt((PACE_M_S * thicknessM) / WATCH_HZ);
}

/** What the temperature takes from the quartz's frequency, ppm: never above naught. */
export function shiftPpm(temperatureC: number): number {
  return 0 + BETA_PPM_K2 * (temperatureC - TURNOVER_C) ** 2;
}

/** The same for a steel fork in tune at 25 °C. */
export function steelPpm(temperatureC: number): number {
  return 0 + STEEL_PPM_K * (temperatureC - TURNOVER_C);
}

const roomHz = (w: Watch) => (PACE_M_S * w.thickness_m) / w.length_m ** 2;
const frequencyHz = (w: Watch) => roomHz(w) * (1 + shiftPpm(w.temperature_c) * 1e-6);

/** The whole swings after `timeS`. */
export function swings(w: Watch, timeS: number): number {
  checkWatch(w);
  if (!within(timeS, 0, Number.MAX_VALUE)) throw new Error("time runs on from naught");
  return Math.floor(frequencyHz(w) * timeS + WHOLE);
}

/** How switch `stage` stands after `count` swings, 0 or 1. */
export function level(count: number, stage: number): number {
  checkStages(stage);
  return Math.floor(count / 2 ** (stage - 1)) % 2;
}

/** The hand's steps after `timeS`. */
export function steps(w: Watch, timeS: number): number {
  return Math.floor(swings(w, timeS) / 2 ** w.stages);
}

export function figures(w: Watch): QuartzFigures {
  checkWatch(w);
  const hz = frequencyHz(w);
  const stepsHz = hz / 2 ** w.stages;
  // A step that misses the second by the last bits is rounding, not a gain.
  const gain = Math.abs(stepsHz - 1) < SAME ? 0 : (stepsHz - 1) * DAY_S;
  return {
    room_hz: roomHz(w),
    hz,
    shift_ppm: shiftPpm(w.temperature_c),
    steps_hz: stepsHz,
    gain_day_s: gain,
    gain_month_s: gain * MONTH_DAYS,
    gain_year_s: gain * YEAR_DAYS,
    trimmed_m: trimmedLengthM(w.thickness_m),
    ppm_m: (w.length_m / 2) * 1e-6,
  };
}
