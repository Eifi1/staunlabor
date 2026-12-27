/**
 * Power from ebb and flood, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tidal_barrage.py` — the basin behind its dam, filled through the gates, held, and emptied
 * through the turbines while the sea is lower — held to it by `simulate.test.ts`.
 *
 * Why here: the page runs the tide at the screen's pace. A change to the model is made in Python first.
 */

const G0 = 9.81;
const DENSITY = 1025.0;
export const TIDE_H = 12.4206;
const EFFICIENCY = 0.9;
const TURBINE_W = 10e6;
const TURBINE_M3_S = 6600 / 24;
const GATES_M3_S = 9600 / Math.sqrt(5);
export const TIDE_STEPS = 720;
export const STEP_S = (3600 * TIDE_H) / TIDE_STEPS;
const RATED_M = TURBINE_W / (EFFICIENCY * DENSITY * G0 * TURBINE_M3_S);
const YEAR_H = 8766.0;
const SETTLED_M = 1e-6;
const SETTLING_TIDES = 60;
export const RANGE_M = [2.0, 14.0] as const;
export const WAIT_H = [0.0, 6.0] as const;
export const AREA_KM2 = [5.0, 40.0] as const;
export const TURBINES = [6, 48] as const;
const WAITS = 61;

/** What the dam does: the gates let the flood in, all is shut, the turbines run. */
export type Phase = "fill" | "hold" | "run";

/** The engine's `Plant`: the tide's range, m, the wait after high water, h, the basin, km², the turbines. */
export interface Plant {
  range_m: number;
  wait_h: number;
  area_km2: number;
  turbines: number;
}

/** The engine's `Moment`. */
export interface Moment {
  step: number;
  basin_m: number;
  phase: Phase;
  power_mw: number;
  tide_mwh: number;
}

/** The engine's `TidalpowerFigures`. */
interface TidalpowerFigures {
  tide_mwh: number;
  year_gwh: number;
  mean_mw: number;
  ideal_mwh: number;
  share: number;
  shut_h: number;
  opened_h: number;
  opened_m: number;
  ran_h: number;
  top_m: number;
  low_m: number;
  most_mw: number;
}

/** The engine's `Waited`. */
export interface Waited {
  wait_h: number;
  tide_mwh: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && low <= v && v <= high;

/** The engine's `Plant.__post_init__`: the same bounds, the same refusals. */
function checkPlant(plant: Plant): void {
  if (!within(plant.range_m, RANGE_M)) throw new Error("the tide's range is 2 to 14 m");
  if (!within(plant.wait_h, WAIT_H)) throw new Error("the wait is naught to 6 h");
  if (!within(plant.area_km2, AREA_KM2)) throw new Error("the basin is 5 to 40 km²");
  if (!Number.isInteger(plant.turbines) || !within(plant.turbines, TURBINES))
    throw new Error("there are 6 to 48 turbines, whole ones");
}

/** The sea's level over the middle of the tide, m. */
export function seaM(plant: Plant, step: number): number {
  return (plant.range_m / 2) * Math.cos((2 * Math.PI * step) / TIDE_STEPS);
}

function turbinesM3S(turbines: number, headM: number): number {
  const share = headM < RATED_M ? Math.sqrt(headM / RATED_M) : RATED_M / headM;
  return turbines * TURBINE_M3_S * share;
}

function fillingM3S(turbines: number, headM: number): number {
  return (GATES_M3_S + (turbines * TURBINE_M3_S) / Math.sqrt(RATED_M)) * Math.sqrt(headM);
}

function phaseOf(plant: Plant, now: Moment, headM: number): Phase {
  const ebb = now.step < TIDE_STEPS / 2;
  const phase = now.phase === "fill" && ebb && headM >= 0 ? "hold" : now.phase;
  if (phase === "hold" && now.step * STEP_S >= 3600 * plant.wait_h) return "run";
  if (phase === "run" && !ebb && headM <= 0) return "fill";
  return phase;
}

function step(plant: Plant, now: Moment): Moment {
  const head = now.basin_m - seaM(plant, now.step);
  const phase = phaseOf(plant, now, head);
  const area = 1e6 * plant.area_km2;
  let basin = now.basin_m;
  let power = 0;
  if (phase === "run" && head > 0) {
    const fall = Math.min((turbinesM3S(plant.turbines, head) * STEP_S) / area, head);
    basin -= fall;
    power = (EFFICIENCY * DENSITY * G0 * (head - fall / 2) * fall * area) / STEP_S / 1e6;
  } else if (phase === "fill" && head < 0) {
    basin += Math.min((fillingM3S(plant.turbines, -head) * STEP_S) / area, -head);
  }
  const given = (now.step === 0 ? 0 : now.tide_mwh) + (power * STEP_S) / 3600;
  return { step: (now.step + 1) % TIDE_STEPS, basin_m: basin, phase, power_mw: power, tide_mwh: given };
}

/** The moment `steps` steps on. */
export function advance(plant: Plant, now: Moment, steps: number): Moment {
  if (!Number.isInteger(steps) || steps < 0) throw new Error("a run is naught or more whole steps");
  let moment = now;
  for (let k = 0; k < steps; k += 1) moment = step(plant, moment);
  return moment;
}

/** High water, in a run that has gone on so long that every tide is like the last. */
export function begin(plant: Plant): Moment {
  checkPlant(plant);
  let now: Moment = { step: 0, basin_m: plant.range_m / 2, phase: "fill", power_mw: 0, tide_mwh: 0 };
  for (let k = 0; k < SETTLING_TIDES; k += 1) {
    const before = now.basin_m;
    now = advance(plant, now, TIDE_STEPS);
    if (Math.abs(now.basin_m - before) < SETTLED_M) break;
  }
  return now;
}

function idealMwh(plant: Plant): number {
  return (DENSITY * G0 * 1e6 * plant.area_km2 * plant.range_m ** 2) / 2 / 3.6e9;
}

/** One tide of a run long settled, from high water to high water, a moment for every step. */
export function course(plant: Plant): Moment[] {
  const moments = [begin(plant)];
  for (let k = 0; k < TIDE_STEPS; k += 1) moments.push(step(plant, moments[k]));
  return moments;
}

/** What one such tide comes to. */
export function figures(plant: Plant): TidalpowerFigures {
  // The first moment is the last tide's end: what the dam does in a step stands in the moment after it.
  const moments = course(plant).slice(1);
  const opened = moments.findIndex(({ phase }) => phase === "run");
  const shut = moments.findIndex(({ phase }) => phase !== "fill");
  const top = Math.max(...moments.map(({ basin_m }) => basin_m));
  const hours = STEP_S / 3600;
  const ideal = idealMwh(plant);
  const given = moments[moments.length - 1].tide_mwh;
  return {
    tide_mwh: given,
    year_gwh: (given * YEAR_H) / TIDE_H / 1000,
    mean_mw: given / TIDE_H,
    ideal_mwh: ideal,
    share: given / ideal,
    shut_h: shut * hours,
    opened_h: opened * hours,
    opened_m: top - seaM(plant, opened),
    ran_h: moments.filter(({ phase }) => phase === "run").length * hours,
    top_m: top,
    low_m: Math.min(...moments.map(({ basin_m }) => basin_m)),
    most_mw: Math.max(...moments.map(({ power_mw }) => power_mw)),
  };
}

/** One tide's electricity for every wait from naught to six hours, all else as set. */
export function compare(plant: Plant): Waited[] {
  return Array.from({ length: WAITS }, (_, k) => {
    const wait_h = (WAIT_H[1] * k) / (WAITS - 1);
    return { wait_h, tide_mwh: begin({ ...plant, wait_h }).tide_mwh };
  });
}
