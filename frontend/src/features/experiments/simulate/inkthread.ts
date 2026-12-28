/**
 * The thread in the pipe tears, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/pipe_transition.py` — the
 * Reynolds number of the water in the pipe, whether the thread of ink stays straight, and what a metre of pipe costs in pressure — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the drawing and the charts follow at once. Closed forms, no time loop. The water's viscosity
 * is `brownian.ts`'s, as the engine takes `brownian.py`'s. A change to the model is made in Python first.
 */

import { viscosityMpaS } from "./brownian";

const DENSITY = 998.0;
/** Below this Reynolds number the water runs straight, with an ordinary inflow. */
export const STRAIGHT_BELOW = 2300.0;
/** From this one on it is in eddies throughout. */
export const TORN_FROM = 4000.0;
/** With an inflow as calm as Reynolds's it stays straight up to this one. */
export const CALM_BELOW = 13000.0;
const BLASIUS = 0.3164;

export type Inflow = "ordinary" | "calm";
/** How the water runs: straight, with patches of eddies passing, or in eddies throughout. */
type State = "straight" | "patches" | "torn";

/** The engine's `Flow`: the pipe's width, mm, the water's mean speed, m/s, its temperature, °C, and how it comes in. */
export interface Flow {
  width_mm: number;
  speed_m_s: number;
  water_c: number;
  inflow: Inflow;
}

/** The engine's `Outcome`. */
export interface Outcome {
  reynolds: number;
  state: State;
  straight_to_m_s: number;
  torn_from_m_s: number;
  viscosity_mpa_s: number;
  litres_min: number;
  straight_pa_m: number;
  torn_pa_m: number | null;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Flow.__post_init__`: the same bounds, the same refusals. */
function checkFlow(f: Flow): void {
  within("width_mm", f.width_mm, 5, 50);
  within("speed_m_s", f.speed_m_s, 0.02, 1);
  within("water_c", f.water_c, 10, 50);
  if (f.inflow !== "ordinary" && f.inflow !== "calm") throw new Error("inflow must be ordinary or calm");
}

/** The mean speed, m/s, at which the water in this pipe has that Reynolds number: `v = Re·η/(ρ·D)`. */
export function speedAt(reynolds: number, widthMm: number, waterC: number): number {
  return (reynolds * viscosityMpaS(waterC)) / (DENSITY * widthMm);
}

/** Pa for each metre of pipe while the water runs straight: `f·ρ·v²/(2·D)` with `f = 64/Re`. */
export function straightLoss(speedMS: number, widthMm: number, waterC: number): number {
  const reynolds = (DENSITY * speedMS * widthMm) / viscosityMpaS(waterC);
  return ((64 / reynolds) * DENSITY * speedMS ** 2) / (2 * widthMm * 1e-3);
}

/** Pa for each metre of smooth pipe with the water in eddies: `f·ρ·v²/(2·D)` with `f = 0.3164/Re^¼`. */
export function tornLoss(speedMS: number, widthMm: number, waterC: number): number {
  const reynolds = (DENSITY * speedMS * widthMm) / viscosityMpaS(waterC);
  return ((BLASIUS / reynolds ** 0.25) * DENSITY * speedMS ** 2) / (2 * widthMm * 1e-3);
}

/** The page's numbers for `f`. */
export function outcome(f: Flow): Outcome {
  checkFlow(f);
  const viscosity = viscosityMpaS(f.water_c);
  // mm over mPa·s: the thousandths cancel.
  const reynolds = (DENSITY * f.speed_m_s * f.width_mm) / viscosity;
  const [low, high] = f.inflow === "calm" ? [CALM_BELOW, CALM_BELOW] : [STRAIGHT_BELOW, TORN_FROM];
  return {
    reynolds,
    state: reynolds < low ? "straight" : reynolds < high ? "patches" : "torn",
    straight_to_m_s: speedAt(low, f.width_mm, f.water_c),
    torn_from_m_s: speedAt(high, f.width_mm, f.water_c),
    viscosity_mpa_s: viscosity,
    litres_min: ((Math.PI * (f.width_mm * 1e-3) ** 2) / 4) * f.speed_m_s * 60000,
    straight_pa_m: straightLoss(f.speed_m_s, f.width_mm, f.water_c),
    torn_pa_m: reynolds >= TORN_FROM ? tornLoss(f.speed_m_s, f.width_mm, f.water_c) : null,
  };
}
