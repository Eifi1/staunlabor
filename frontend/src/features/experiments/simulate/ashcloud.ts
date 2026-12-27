/**
 * The column that stays up, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/eruption_column.py`: the standard atmosphere, the books of mass, momentum and heat stepped up
 * the height, where the column becomes lighter than the air, how high it gets, the slowest jet that still rises and the average of 130
 * eruptions, held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the figures follow the sliders at once. A change to the model is made in Python first.
 */

/** The standard atmosphere's layers: the foot, m, the pressure, Pa, the temperature, K, and its slope, K/m. */
const LAYERS: readonly (readonly [number, number, number, number])[] = [
  [0, 101_325, 288.15, -0.0065],
  [11_000, 22_632.1, 216.65, 0],
  [20_000, 5474.89, 216.65, 0.001],
  [32_000, 868.019, 228.65, 0.0028],
  [47_000, 110.906, 270.65, 0],
  [51_000, 66.9389, 270.65, -0.0028],
];
const G_M_S2 = 9.80665;
/** The gas constants of dry air and of steam, J/(kg K). */
const AIR_J_KG_K = 8314.32 / 28.9644;
const STEAM_J_KG_K = 461.5;
/** The specific heats of air, steam and ash, J/(kg K). */
const AIR_HEAT = 1000;
const STEAM_HEAT = 1900;
const ASH_HEAT = 1600;
const ASH_KG_M3 = 2400;
const ZERO_C_K = 273.15;
const ENTRAINMENT = 0.1;
const LONGEST_STEP_M = 50;
const SHORTEST_STEP_M = 0.5;
const HALVINGS = 12;
const FIT_KM = 0.345;
const FIT_POWER = 0.226;

/** What can be asked: lowest and highest. */
export const RATE_KG_S = [1e4, 1e9] as const;
export const SPEED_M_S = [50, 400] as const;
export const GAS_PCT = [1, 6] as const;
export const HEAT_C = [700, 1200] as const;

/** The engine's `Vent`: ash and steam, kg a second, how fast they come out, m/s, the steam's share, %, and the heat, °C. */
export interface Vent {
  rate_kg_s: number;
  speed_m_s: number;
  gas_pct: number;
  heat_c: number;
}

/** The engine's `Moment`: the column at one height, its density over the air's, the air drawn in over what came out. */
export interface Moment {
  height_m: number;
  speed_m_s: number;
  ratio: number;
  radius_m: number;
  t_s: number;
  air: number;
}

/** The engine's `Figures`. */
export interface AshcloudFigures {
  rises: boolean;
  top_m: number;
  top_s: number;
  lift_m: number | null;
  lift_air: number | null;
  level_m: number | null;
  air: number;
  throw_m: number;
  needed_m_s: number | null;
  vent_m: number;
  vent_ratio: number;
  usual_m: number;
}

/** The mass, the momentum and the energy that pass a height in a second. */
type Flow = readonly [number, number, number];

function check(vent: Vent): void {
  const bounds = [
    ["rate_kg_s", RATE_KG_S],
    ["speed_m_s", SPEED_M_S],
    ["gas_pct", GAS_PCT],
    ["heat_c", HEAT_C],
  ] as const;
  for (const [name, [low, high]] of bounds) {
    if (!(vent[name] >= low && vent[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The air's pressure, Pa, and temperature, K, so high above the sea. */
function air(heightM: number): [number, number] {
  let layer = LAYERS[0];
  for (const next of LAYERS) if (next[0] <= heightM) layer = next;
  const [foot, p, t, slope] = layer;
  const warm = t + slope * (heightM - foot);
  if (slope === 0) return [p * Math.exp((-G_M_S2 * (heightM - foot)) / (AIR_J_KG_K * t)), warm];
  return [p * (t / warm) ** (G_M_S2 / (AIR_J_KG_K * slope)), warm];
}

/** How high eruptions of this rate rose on average, m. */
export function usualHeightM(rateKgS: number): number {
  return 1000 * FIT_KM * rateKgS ** FIT_POWER;
}

/** The column's speed, m/s, its density and the air's, kg/m³, and the air's temperature, K. */
function stateOf(vent: Vent, z: number, [mass, push, energy]: Flow): [number, number, number, number] {
  const steam = (vent.rate_kg_s * vent.gas_pct) / 100;
  const ash = vent.rate_kg_s - steam;
  const drawn = mass - vent.rate_kg_s;
  const [p, cold] = air(z);
  const u = push / mass;
  const heat = drawn * AIR_HEAT + steam * STEAM_HEAT + ash * ASH_HEAT;
  const warm = (energy - mass * ((u * u) / 2 + G_M_S2 * z)) / heat;
  const room = ((drawn * AIR_J_KG_K + steam * STEAM_J_KG_K) * warm) / p + ash / ASH_KG_M3;
  return [u, mass / room, p / (AIR_J_KG_K * cold), cold];
}

/** What a metre of height adds to the mass, the momentum and the energy. */
function changeOf(vent: Vent, z: number, flow: Flow): Flow {
  const [u, rho, outside, cold] = stateOf(vent, z, flow);
  const area = flow[0] / (rho * u);
  const drawn = 2 * Math.sqrt(Math.PI * area) * ENTRAINMENT * Math.sqrt(rho / outside) * u * outside;
  return [drawn, (outside - rho) * G_M_S2 * area, drawn * (AIR_HEAT * cold + G_M_S2 * z)];
}

/** The column `h` higher; none if its speed is spent on the way. */
function stepped(vent: Vent, z: number, flow: Flow, h: number): Flow | null {
  const on = (slope: Flow, by: number): Flow => [
    flow[0] + by * slope[0],
    flow[1] + by * slope[1],
    flow[2] + by * slope[2],
  ];
  const a = changeOf(vent, z, flow);
  let at = on(a, h / 2);
  if (at[1] <= 0) return null;
  const b = changeOf(vent, z + h / 2, at);
  at = on(b, h / 2);
  if (at[1] <= 0) return null;
  const c = changeOf(vent, z + h / 2, at);
  at = on(c, h);
  if (at[1] <= 0) return null;
  const d = changeOf(vent, z + h, at);
  const sum = (k: 0 | 1 | 2) => a[k] + 2 * b[k] + 2 * c[k] + d[k];
  const end = on([sum(0), sum(1), sum(2)], h / 6);
  return end[1] > 0 ? end : null;
}

/** The column from the vent to where its speed is spent, a moment a step. */
export function climb(vent: Vent): Moment[] {
  check(vent);
  const n = vent.gas_pct / 100;
  const u0 = vent.speed_m_s;
  const heat = (n * STEAM_HEAT + (1 - n) * ASH_HEAT) * (vent.heat_c + ZERO_C_K);
  let flow: Flow = [vent.rate_kg_s, vent.rate_kg_s * u0, vent.rate_kg_s * (heat + (u0 * u0) / 2)];
  let z = 0;
  let t = 0;
  let longest = LONGEST_STEP_M;
  const moments: Moment[] = [];
  for (;;) {
    const [u, rho, outside] = stateOf(vent, z, flow);
    const radius = Math.sqrt(flow[0] / (Math.PI * rho * u));
    moments.push({
      height_m: z,
      speed_m_s: u,
      ratio: rho / outside,
      radius_m: radius,
      t_s: t,
      air: flow[0] / vent.rate_kg_s - 1,
    });
    let h = Math.min(longest, radius / 4);
    let after = stepped(vent, z, flow, h);
    while (after === null) {
      h /= 2;
      if (h < SHORTEST_STEP_M) return moments;
      after = stepped(vent, z, flow, h);
    }
    longest = Math.min(LONGEST_STEP_M, 2 * h);
    z += h;
    t += (2 * h) / (u + after[1] / after[0]);
    flow = after;
  }
}

/** Where between two moments the column weighs as much as the air, and the air drawn in by then. */
function crossing(before: Moment, after: Moment): [number, number] {
  const share = (before.ratio - 1) / (before.ratio - after.ratio);
  return [before.height_m + share * (after.height_m - before.height_m), before.air + share * (after.air - before.air)];
}

/** The slowest jet of this rate, gas and heat that still becomes lighter than air; none if the slowest one tried does. */
function neededMs(vent: Vent): number | null {
  const rises = (speed: number) => climb({ ...vent, speed_m_s: speed }).some((moment) => moment.ratio < 1);
  let [low, high]: readonly [number, number] = SPEED_M_S;
  if (rises(low)) return null;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (rises(middle)) high = middle;
    else low = middle;
  }
  return high;
}

/** What the page says about this column, whose climb is `moments`. */
export function figures(vent: Vent, moments: readonly Moment[]): AshcloudFigures {
  const up = moments.findIndex((moment) => moment.ratio < 1);
  const level = up < 0 ? -1 : moments.findIndex((moment, k) => k >= up && moment.ratio >= 1);
  const lift = up < 0 ? null : crossing(moments[up - 1], moments[up]);
  const top = moments[moments.length - 1];
  return {
    rises: up >= 0,
    top_m: top.height_m,
    top_s: top.t_s,
    lift_m: lift && lift[0],
    lift_air: lift && lift[1],
    level_m: level < 0 ? null : crossing(moments[level - 1], moments[level])[0],
    air: top.air,
    throw_m: vent.speed_m_s ** 2 / (2 * G_M_S2),
    needed_m_s: neededMs(vent),
    vent_m: 2 * moments[0].radius_m,
    vent_ratio: moments[0].ratio,
    usual_m: usualHeightM(vent.rate_kg_s),
  };
}
