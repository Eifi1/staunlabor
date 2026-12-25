/**
 * The ketchup in the tube, in the browser: a port of `backend/staunlabor/domain/experiments/yield_stress.py` — the push
 * at the wall, what it takes to set the ketchup going, the flow curve and the mean speed it gives, the page's figures
 * and the doubled push — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns, jolts and widens the tube, and the drawing and the figures follow at once. Closed forms,
 * no time loop. Not ported: the page's start, which comes with the defaults. A change to the model is made in Python
 * first.
 */

const G = 9.81;
const DENSITY = 1150.0;
/** What flowing ketchup resists with at the least, Pa. */
export const FLOW_PA = 8.544;
const CONSISTENCY = 22.5047;
const FLOW_INDEX = 0.2131;
const RETURN_MIN = 1.0;
/** The ketchup's length in the tube, m. */
export const LENGTH_M = 0.12;
const MOST_MM = 30.0;
const MOST_MIN = 60.0;
const MOST_JOLT = 10.0;

/** The engine's `Tube`. */
export interface Tube {
  diameter_mm: number;
  tilt_deg: number;
  rest_pa: number;
  wait_min: number;
  jolt_g: number;
}

/** The engine's `KetchupFigures`. */
export interface KetchupFigures {
  weight_pa: number;
  jolted_pa: number;
  start_pa: number;
  comes: boolean;
  freed: boolean;
  runs: boolean;
  speed_m_s: number;
  empty_s: number | null;
  wall_per_s: number;
  core: number;
  widest_mm: number | null;
  steepest_deg: number | null;
  least_jolt_g: number;
  comes_for_min: number | null;
}

const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Tube.__post_init__`: the same bounds, the same refusals. */
function checkTube(tube: Tube): void {
  if (!within(tube.diameter_mm, 2, MOST_MM)) throw new Error(`the tube is 2 to ${MOST_MM} mm across`);
  if (!within(tube.tilt_deg, 0, 90)) throw new Error("the tube is tilted 0 to 90 degrees");
  if (!within(tube.rest_pa, FLOW_PA, 200)) throw new Error(`rested ketchup holds ${FLOW_PA} to 200 Pa`);
  if (!within(tube.wait_min, 0, MOST_MIN)) throw new Error(`the ketchup stands naught to ${MOST_MIN} minutes`);
  if (!within(tube.jolt_g, 0, MOST_JOLT)) throw new Error(`the jolt is naught to ${MOST_JOLT} g`);
}

export function wallPa(diameterMm: number, pullG: number): number {
  return (DENSITY * G * pullG * diameterMm) / 1000 / 4;
}

function startPa(restPa: number, waitMin: number): number {
  return FLOW_PA + (restPa - FLOW_PA) * (1 - Math.exp(-waitMin / RETURN_MIN));
}

function shearPerS(stressPa: number): number {
  return stressPa > FLOW_PA ? ((stressPa - FLOW_PA) / CONSISTENCY) ** (1 / FLOW_INDEX) : 0;
}

export function speedMS(diameterMm: number, stressPa: number): number {
  if (stressPa <= FLOW_PA) return 0;
  const n = FLOW_INDEX;
  const core = FLOW_PA / stressPa;
  const ring = 1 - core;
  const section = ring ** 2 / (3 * n + 1) + (2 * core * ring) / (2 * n + 1) + core ** 2 / (n + 1);
  return ((n * diameterMm) / 2000) * ring * shearPerS(stressPa) * section;
}

function comesForMin(restPa: number, weightPa: number): number | null {
  if (weightPa >= restPa) return null;
  if (weightPa <= FLOW_PA) return 0;
  return RETURN_MIN * Math.log((restPa - FLOW_PA) / (restPa - weightPa));
}

export function figures(tube: Tube): KetchupFigures {
  checkTube(tube);
  const along = Math.sin((tube.tilt_deg * Math.PI) / 180);
  const weight = wallPa(tube.diameter_mm, along);
  const jolted = wallPa(tube.diameter_mm, along + tube.jolt_g);
  const upright = wallPa(tube.diameter_mm, 1);
  const start = startPa(tube.rest_pa, tube.wait_min);
  const speed = speedMS(tube.diameter_mm, weight);
  return {
    weight_pa: weight,
    jolted_pa: jolted,
    start_pa: start,
    comes: weight >= start && weight > FLOW_PA,
    freed: jolted >= start,
    runs: weight > FLOW_PA,
    speed_m_s: speed,
    empty_s: speed > 0 ? LENGTH_M / speed : null,
    wall_per_s: shearPerS(weight),
    core: weight > 0 ? Math.min(1, FLOW_PA / weight) : 1,
    widest_mm: along > 0 ? start / wallPa(1, along) : null,
    steepest_deg: start < upright ? (Math.asin(start / upright) * 180) / Math.PI : null,
    least_jolt_g: Math.max(0, start / upright - along),
    comes_for_min: comesForMin(tube.rest_pa, weight),
  };
}

/** The engine's `Doubled`: the push doubled, on ketchup and on a syrup as fast as it under the single push. */
export interface Doubled {
  single_m_s: number;
  double_m_s: number;
  times: number;
}

export function doubled(diameterMm: number): Doubled {
  const single = speedMS(diameterMm, wallPa(diameterMm, 1));
  const double = speedMS(diameterMm, wallPa(diameterMm, 2));
  if (single === 0) throw new Error("under its weight alone the ketchup does not flow in so narrow a tube");
  return { single_m_s: single, double_m_s: double, times: double / single };
}
