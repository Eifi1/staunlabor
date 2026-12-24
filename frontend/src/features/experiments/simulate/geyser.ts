/**
 * Why a geyser takes breaks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/geyser_boiling.py` — water's boiling
 * point under a column of water, a shaft of three parcels filling and heating
 * from one eruption to the next, the splash that sets the rest off, the steam,
 * the jet and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the depth, the heat and the inflow, and the shaft
 * fills at 60 frames a second. A cycle is computed once per setting and read
 * off as the clock runs. A change to the model is made in Python first.
 */

export const G = 9.81;
export const GAS = 8.314462618;
export const MOLAR_KG = 0.01801528;
export const LATENT_J_KG = 2.257e6;
export const HEAT_J_KG_K = 4190;
export const WATER_KG_M3 = 960;
export const ZERO_C = 273.15;
export const BOIL_C = 100;
export const ATMOSPHERE_PA = 101_325;
export const ALTITUDE_M = 2240;
export const SEA_K = 288.15;
export const LAPSE_K_M = 0.0065;
export const LAPSE_POWER = 5.2559;
export const AREA_M2 = 1.5;
export const INFLOW_C = 80;
export const EXCHANGE_W_M2_K = 12_000;
export const PARCELS = 3;
export const SPLASH_M = 2;
export const EMPTY_M3_S = 0.11;
export const USED = 0.32;
export const SHALLOWEST_M = 6;
export const DEEPEST_M = 20;
export const LEAST_W = 100_000;
export const MOST_W = 900_000;
export const SLOWEST_M3_S = 0.002;
export const FASTEST_M3_S = 0.015;
export const STEP_S = 2;
export const KEEP = 5;
export const LONGEST_S = 86_400;

export type Eruption = "long" | "short";

/** The engine's `Shaft`: how deep the water stands when full, the heat from
 *  below, the inflow, and whether an eruption empties the shaft or stops early. */
export interface Shaft {
  depth_m: number;
  power_w: number;
  inflow_m3_s: number;
  eruption: Eruption;
}

/** How deep the water stands and how hot each parcel is, from the bottom up. */
export interface State {
  level_m: number;
  temps_c: readonly number[];
}

/** From the end of one eruption to the start of the next; `null` where nothing boils or erupts within a day. */
export interface Cycle {
  states: readonly State[];
  full_s: number;
  boils_s: number | null;
  erupts_s: number | null;
  lasts_s: number;
}

export interface GeyserFigures {
  interval_s: number | null;
  lasts_s: number;
  thrown_m3: number;
  bottom_c: number;
  bottom_boils_c: number;
  top_boils_c: number;
  steam_share: number | null;
  steam_l: number | null;
  height_m: number | null;
  speed_ms: number | null;
}

const within = (v: number, lowest: number, highest: number) => Number.isFinite(v) && lowest <= v && v <= highest;

function shaftOk(shaft: Shaft): void {
  if (!within(shaft.depth_m, SHALLOWEST_M, DEEPEST_M))
    throw new Error(`the water stands ${SHALLOWEST_M} to ${DEEPEST_M} m deep`);
  if (!within(shaft.power_w, LEAST_W, MOST_W)) throw new Error(`the floor heats with ${LEAST_W} to ${MOST_W} W`);
  if (!within(shaft.inflow_m3_s, SLOWEST_M3_S, FASTEST_M3_S))
    throw new Error(`the inflow is ${SLOWEST_M3_S} to ${FASTEST_M3_S} m³/s`);
}

/** The air's pressure at the geyser, the standard atmosphere's. */
const AIR_PA = ATMOSPHERE_PA * (1 - (LAPSE_K_M * ALTITUDE_M) / SEA_K) ** LAPSE_POWER;

/** Where water boils with `depth` metres of water and the geyser's air on it, °C. */
export function boilingC(depth: number): number {
  const p = AIR_PA + WATER_KG_M3 * G * depth;
  const turned = 1 / (BOIL_C + ZERO_C) - (GAS / (MOLAR_KG * LATENT_J_KG)) * Math.log(p / ATMOSPHERE_PA);
  return 1 / turned - ZERO_C;
}

/** Where water boils under the air alone. */
export const SURFACE_C = boilingC(0);

/** The middle parcel's boiling point once the splash is out. */
export const readyC = (depth: number) => boilingC(Math.max(0, depth / PARCELS - SPLASH_M));

/** The least heat from below that lets the shaft erupt at all. */
export const thresholdW = (depth: number) => EXCHANGE_W_M2_K * AREA_M2 * (readyC(depth) - SURFACE_C);

/** The water an eruption throws out: the whole shaft's, or its upper two thirds. */
export const thrownM3 = (shaft: Shaft) =>
  ((shaft.eruption === "short" ? PARCELS - 1 : PARCELS) * AREA_M2 * shaft.depth_m) / PARCELS;

/** A step of heat from below, passed upwards, never past the point at which two neighbours are equal. */
function exchange(masses: readonly number[], temps: number[], power: number): void {
  const gained = [power * STEP_S, 0, 0];
  for (let j = 0; j < PARCELS - 1 && masses[j + 1] > 0; j++) {
    const lower = masses[j];
    const upper = masses[j + 1];
    const most = (HEAT_J_KG_K * lower * upper) / (lower + upper);
    const passed = (temps[j] - temps[j + 1]) * Math.min(EXCHANGE_W_M2_K * AREA_M2 * STEP_S, most);
    gained[j] -= passed;
    gained[j + 1] += passed;
  }
  for (let j = 0; j < PARCELS; j++) if (masses[j] > 0) temps[j] += gained[j] / (HEAT_J_KG_K * masses[j]);
}

/** No parcel above the boiling point at its top: the surplus rises into the next one up, or is lost. */
function boil(masses: readonly number[], temps: number[], parcel: number): void {
  const level = levelOf(masses);
  for (let j = 0; j < PARCELS && masses[j] > 0; j++) {
    const most = boilingC(Math.max(0, level - (j + 1) * parcel));
    if (temps[j] <= most) continue;
    if (j + 1 < PARCELS && masses[j + 1] > 0) temps[j + 1] += ((temps[j] - most) * masses[j]) / masses[j + 1];
    temps[j] = most;
  }
}

/** The inflow stirred into the parcel that is not yet full, the rest into the next. */
function fill(masses: number[], temps: number[], arriving: number, whole: number): void {
  let left = arriving;
  for (let j = 0; j < PARCELS && left > 0; j++) {
    const taken = Math.min(left, whole - masses[j]);
    if (taken > 0) {
      temps[j] = (temps[j] * masses[j] + INFLOW_C * taken) / (masses[j] + taken);
      masses[j] += taken;
      left -= taken;
    }
  }
}

const levelOf = (masses: readonly number[]) => masses.reduce((a, b) => a + b, 0) / (WATER_KG_M3 * AREA_M2);
const stateOf = (masses: readonly number[], temps: readonly number[]): State => ({
  level_m: levelOf(masses),
  temps_c: [...temps],
});

/** The shaft from the end of an eruption to the next, step by step. */
export function cycle(shaft: Shaft): Cycle {
  shaftOk(shaft);
  const parcel = shaft.depth_m / PARCELS;
  const whole = WATER_KG_M3 * AREA_M2 * parcel;
  const ready = readyC(shaft.depth_m);
  const short = shaft.eruption === "short";
  const masses = [short ? whole : 0, 0, 0];
  const temps = [short ? SURFACE_C : INFLOW_C, INFLOW_C, INFLOW_C];
  const states = [stateOf(masses, temps)];
  const thrown = thrownM3(shaft);
  const full_s = thrown / shaft.inflow_m3_s;
  let boils_s: number | null = null;
  let erupts_s: number | null = null;
  for (let step = 1; erupts_s === null && (step - 1) * STEP_S < LONGEST_S; step++) {
    fill(masses, temps, WATER_KG_M3 * shaft.inflow_m3_s * STEP_S, whole);
    exchange(masses, temps, shaft.power_w);
    boil(masses, temps, parcel);
    const t = step * STEP_S;
    if (t >= full_s && temps[PARCELS - 1] >= SURFACE_C) {
      boils_s ??= t;
      if (temps[1] >= ready) erupts_s = t;
    }
    if (erupts_s === null && step % KEEP === 0) states.push(stateOf(masses, temps));
  }
  states.push(stateOf(masses, temps));
  return { states, full_s, boils_s, erupts_s, lasts_s: thrown / EMPTY_M3_S };
}

/** The shaft `t` seconds after the last eruption's end, straight between two kept states. */
export function stateAt(way: Cycle, t: number): State {
  const every = KEEP * STEP_S;
  const i = Math.min(Math.floor(t / every), way.states.length - 2);
  const a = way.states[i];
  const b = way.states[i + 1];
  const begins = i * every;
  const long = Math.min(every, (way.erupts_s ?? LONGEST_S) - begins);
  const f = long > 0 ? Math.min(1, (t - begins) / long) : 1;
  return {
    level_m: a.level_m + f * (b.level_m - a.level_m),
    temps_c: a.temps_c.map((x, j) => x + f * (b.temps_c[j] - x)),
  };
}

/** The shaft once `share` of what the eruption throws is out: what is left is no hotter than it can be there. */
export function erupting(shaft: Shaft, way: Cycle, share: number): State {
  const level = Math.max(0, shaft.depth_m - (share * thrownM3(shaft)) / AREA_M2);
  const last = way.states[way.states.length - 1];
  return {
    level_m: level,
    temps_c: last.temps_c.map((c, j) =>
      Math.min(c, boilingC(Math.max(0, level - ((j + 1) * shaft.depth_m) / PARCELS))),
    ),
  };
}

/** How much of water at `hot` °C turns to steam when only the air still presses on it. */
const steamShare = (hot: number) => (HEAT_J_KG_K * Math.max(0, hot - SURFACE_C)) / LATENT_J_KG;

/** The steam's density at the geyser's mouth, as an ideal gas. */
const STEAM_KG_M3 = (AIR_PA * MOLAR_KG) / (GAS * (SURFACE_C + ZERO_C));

/** What a kilogram of water at `hot` °C could do on its way out, without friction. */
function workJKg(hot: number): number {
  const cold = SURFACE_C + ZERO_C;
  const kelvin = Math.max(cold, hot + ZERO_C);
  return HEAT_J_KG_K * (kelvin - cold - cold * Math.log(kelvin / cold));
}

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export function figures(shaft: Shaft, way: Cycle = cycle(shaft)): GeyserFigures {
  const { temps_c } = way.states[way.states.length - 1];
  const erupts = way.erupts_s !== null;
  const share = mean(temps_c.map(steamShare));
  const high = (USED * mean(temps_c.map(workJKg))) / G;
  return {
    interval_s: way.erupts_s === null ? null : way.erupts_s + way.lasts_s,
    lasts_s: way.lasts_s,
    thrown_m3: thrownM3(shaft),
    bottom_c: temps_c[0],
    bottom_boils_c: boilingC(shaft.depth_m),
    top_boils_c: SURFACE_C,
    steam_share: erupts ? share : null,
    steam_l: erupts ? (1000 * share) / STEAM_KG_M3 : null,
    height_m: erupts ? high : null,
    speed_ms: erupts ? Math.sqrt(2 * G * high) : null,
  };
}
