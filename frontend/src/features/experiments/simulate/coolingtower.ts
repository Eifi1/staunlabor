/**
 * Two thirds for the cooling tower, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/carnot_limit.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader makes the steam hotter and the flows change at once. No time loop: the station runs steadily.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const ZERO_C = 273.15;
const LATENT_J_KG = 2.442e6;
const WATER_J_M3_K = 4.18e6;
const EVAPORATED = 0.77;

export type Plant = "nuclear" | "coal" | "geothermal";
/** Each plant's steam and cooling water, °C, and the share of the heat it really turns into electricity. */
export const PLANTS: Readonly<Record<Plant, readonly [number, number, number]>> = {
  nuclear: [280.0, 22.0, 0.336],
  coal: [565.0, 25.0, 0.36],
  geothermal: [250.0, 80.0, 0.16],
};
/** Between these temperatures Beznau sends its heat to the houses, °C. */
export const SUPPLY_C: readonly [number, number] = [80.0, 125.0];

type Ends = readonly [number, number];
const HEAT_MW: Ends = [1.0, 10_000.0];
const HOT_C: Ends = [150.0, 1_500.0];
const COLD_C: Ends = [0.0, 120.0];
const SHARE: Ends = [0.01, 1.0];
const RIVER_M3_S: Ends = [10.0, 10_000.0];

export type Cooling = "tower" | "river";

/** The engine's `Setup`: heat, MW; steam and cooling water, °C; the share of Carnot's limit; where the rest goes; the river, m³/s. */
export interface Setup {
  heat_mw: number;
  hot_c: number;
  cold_c: number;
  share: number;
  cooling: Cooling;
  river_m3_s: number;
}

/** The engine's `CoolingtowerFigures`. */
export interface CoolingtowerFigures {
  limit: number;
  efficiency: number;
  electric_mw: number;
  waste_mw: number;
  least_waste_mw: number;
  evaporated_kg_s: number;
  evaporated_kg_kwh: number;
  warming_k: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  if (s.cooling !== "tower" && s.cooling !== "river") throw new Error("the heat goes to a tower or a river");
  const rows: [string, number, Ends][] = [
    ["the heat, MW,", s.heat_mw, HEAT_MW],
    ["the steam, °C,", s.hot_c, HOT_C],
    ["the cooling water, °C,", s.cold_c, COLD_C],
    ["the share of the limit", s.share, SHARE],
    ["the river, m³/s,", s.river_m3_s, RIVER_M3_S],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
}

/** Carnot's limit for heat from `hotC` to `coldC`. */
export function limit(hotC: number, coldC: number): number {
  if (!(coldC > -ZERO_C && coldC <= hotC)) throw new Error("the steam is no colder than the cooling water");
  return 1 - (coldC + ZERO_C) / (hotC + ZERO_C);
}

export function figures(s: Setup): CoolingtowerFigures {
  check(s);
  const most = limit(s.hot_c, s.cold_c);
  const electric = s.share * most * s.heat_mw;
  const waste = s.heat_mw - electric;
  const evaporated = (EVAPORATED * waste * 1e6) / LATENT_J_KG;
  return {
    limit: most,
    efficiency: s.share * most,
    electric_mw: electric,
    waste_mw: waste,
    least_waste_mw: (1 - most) * s.heat_mw,
    evaporated_kg_s: evaporated,
    evaporated_kg_kwh: (3.6 * evaporated) / electric,
    warming_k: (waste * 1e6) / (WATER_J_M3_K * s.river_m3_s),
  };
}

/** This setup with one plant's temperatures and its share of the limit, to a whole percent. */
export function plant(name: Plant, s: Setup): Setup {
  const [hot, cold, measured] = PLANTS[name];
  return { ...s, hot_c: hot, cold_c: cold, share: Math.round((100 * measured) / limit(hot, cold)) / 100 };
}

/** The electricity lost for each unit of heat led off at `supplyC` for houses. */
export function heatPrice(s: Setup, supplyC: number): number {
  return s.share * limit(supplyC, s.cold_c);
}
