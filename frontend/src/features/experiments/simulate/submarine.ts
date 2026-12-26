/**
 * Hovering between up and down, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/submarine_ballast.py` (what the boat is too heavy by at a depth, the pump, the motion by
 * Runge and Kutta's rule, and the figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader pumps while the boat sinks. Not ported: the page's start, which comes with the defaults. A change to the
 * model is made in Python first.
 */

/** The engine's `Setup`: the hull's loss a metre, the layer, how much too deep the boat starts and the water in the tank by then. */
export interface Setup {
  squeeze_kg_m: number;
  layer_kg_m3: number;
  offset_m: number;
  ballast_kg: number;
}

/** The engine's `State`: depth, speed downward, water in the tank over what was there in balance. */
export interface State {
  depth_m: number;
  speed_m_s: number;
  ballast_kg: number;
}

/** The engine's `SubmarineFigures`. */
export interface SubmarineFigures {
  slope_kg_m: number;
  doubling_s: number | null;
  swing_s: number | null;
  needed_kg_m3: number;
  deep_kg: number;
  pump_min: number;
  settled_cm_s: number;
  reach_s: number | null;
  reach_m: number | null;
  reach_cm_s: number | null;
}

type Ends = readonly [number, number];

const G = 9.80665;
const POUND_KG = 0.45359237;
const FOOT_M = 0.3048;
const MASS_KG = 5.4e6 * POUND_KG;
const INERTIA_KG = 2 * MASS_KG;
const WATER_KG_M = (14.2e-7 * 3.6e6 * POUND_KG) / FOOT_M;
const GAIN_KG = MASS_KG / 1000;
const DRAG = (3100 * POUND_KG * G) / ((30 * FOOT_M) / 60) ** 2;
const PUMP_KG_S = (1000 * POUND_KG) / 60;

/** Where the boat is in balance, where a run ends and where the layer lies, m. */
export const TRIM_M = 50.0;
export const TOP_M = 10.0;
export const BOTTOM_M = 90.0;
export const LAYER_M: Ends = [40.0, 60.0];
/** The step and the longest run, s. */
export const STEP_S = 0.5;
export const END_S = 7200.0;

/** The sliders' ends, which the engine keeps to as well. */
export const SQUEEZE_KG_M: Ends = [0.0, 110.0];
export const LAYER_KG_M3: Ends = [0.0, 3.0];
export const OFFSET_M: Ends = [-5.0, 5.0];
export const BALLAST_KG: Ends = [-6000.0, 6000.0];

const within = (value: number, [low, high]: Ends) => Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!within(setup.squeeze_kg_m, SQUEEZE_KG_M)) throw new Error("the hull loses 0 to 110 kg of lift a metre");
  if (!within(setup.layer_kg_m3, LAYER_KG_M3)) throw new Error("the water below is denser by 0 to 3 kg/m³");
  if (!within(setup.offset_m, OFFSET_M)) throw new Error("the boat starts at most 5 m off its depth");
  if (!within(setup.ballast_kg, BALLAST_KG)) throw new Error("the tank takes or gives at most 6000 kg");
}

/** How much too heavy the boat is at a depth; below zero it is too light. */
export function excessKg(setup: Setup, depth_m: number, ballast_kg: number): number {
  const [top, base] = LAYER_M;
  const into = Math.min(base, Math.max(top, depth_m)) - TRIM_M;
  const gained = (GAIN_KG * setup.layer_kg_m3 * into) / (base - top);
  return ballast_kg + (setup.squeeze_kg_m - WATER_KG_M) * (depth_m - TRIM_M) - gained;
}

export function start(setup: Setup): State {
  checkSetup(setup);
  return { depth_m: TRIM_M + setup.offset_m, speed_m_s: 0, ballast_kg: setup.ballast_kg };
}

/** Half a second on: the pump brings the tank towards `target_kg`, and the boat moves. */
export function step(setup: Setup, state: State, target_kg: number): State {
  if (!within(target_kg, BALLAST_KG)) throw new Error("the tank takes or gives at most 6000 kg");
  const most = PUMP_KG_S * STEP_S;
  const ballast = state.ballast_kg + Math.min(most, Math.max(-most, target_kg - state.ballast_kg));
  const gain = (depth: number, speed: number) =>
    (excessKg(setup, depth, ballast) * G - DRAG * speed * Math.abs(speed)) / INERTIA_KG;
  const h = STEP_S;
  const { depth_m: z, speed_m_s: v } = state;
  const a1 = gain(z, v);
  const v2 = v + (h / 2) * a1;
  const a2 = gain(z + (h / 2) * v, v2);
  const v3 = v + (h / 2) * a2;
  const a3 = gain(z + (h / 2) * v2, v3);
  const v4 = v + h * a3;
  const a4 = gain(z + h * v3, v4);
  return {
    depth_m: z + (h / 6) * (v + 2 * v2 + 2 * v3 + v4),
    speed_m_s: v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4),
    ballast_kg: ballast,
  };
}

/** When, where and how fast (cm/s) the boat reaches 10 or 90 m with nobody at the pump. */
function leftAlone(setup: Setup): { s: number; m: number; cm_s: number } | null {
  let here = start(setup);
  for (let k = 0; k < Math.round(END_S / STEP_S); k += 1) {
    const there = step(setup, here, setup.ballast_kg);
    if (there.depth_m <= TOP_M || there.depth_m >= BOTTOM_M) {
      const limit = there.depth_m <= TOP_M ? TOP_M : BOTTOM_M;
      const part = (limit - here.depth_m) / (there.depth_m - here.depth_m);
      const speed = here.speed_m_s + part * (there.speed_m_s - here.speed_m_s);
      return { s: (k + part) * STEP_S, m: limit, cm_s: 100 * Math.abs(speed) };
    }
    here = there;
  }
  return null;
}

export function figures(setup: Setup): SubmarineFigures {
  const [top, base] = LAYER_M;
  const reach = leftAlone(setup);
  const net = setup.squeeze_kg_m - WATER_KG_M;
  const slope = net - (GAIN_KG * setup.layer_kg_m3) / (base - top);
  const rate = Math.sqrt((Math.abs(slope) * G) / INERTIA_KG);
  const deep = excessKg(setup, BOTTOM_M, 0);
  const off = excessKg(setup, TRIM_M + setup.offset_m, setup.ballast_kg);
  return {
    slope_kg_m: slope,
    doubling_s: slope > 0 ? Math.log(2) / rate : null,
    swing_s: slope < 0 ? (2 * Math.PI) / rate : null,
    needed_kg_m3: (Math.max(0, net) * (base - top)) / GAIN_KG,
    deep_kg: deep,
    pump_min: Math.abs(deep) / PUMP_KG_S / 60,
    settled_cm_s: 100 * Math.sqrt((Math.abs(off) * G) / DRAG),
    reach_s: reach?.s ?? null,
    reach_m: reach?.m ?? null,
    reach_cm_s: reach?.cm_s ?? null,
  };
}
