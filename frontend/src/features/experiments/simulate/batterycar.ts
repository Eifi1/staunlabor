/**
 * A kilo of petrol, 23 kilos of battery, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/energy_density.py` — the battery that carries itself, the fuel that is gone once it is burnt, for
 * a car and an aeroplane — held to it by `simulate.test.ts`.
 *
 * Why here: the page follows the sliders. A change to the model is made in Python first.
 */

const PETROL_WH_KG = 11_700.0;
const KEROSENE_WH_KG = 11_800.0;
const PETROL_KG_L = 0.755;
const CAR_KG = 1435.0;
const PLANE_KG = 11_600.0;
const DRAG_M2 = 0.65;
const PERSON_KG = 75.0;
const J_WH = 3600.0;
/** `driving_energy.py`'s air, kg/m³, gravity, m/s², and tyres. */
const AIR_KG_M3 = 1.2041;
const GRAVITY = 9.81;
const ROLLING = 0.01;

export const RANGE_KM = [50.0, 2000.0] as const;
export const BATTERY_WH_KG = [50.0, 1000.0] as const;
export const ELECTRIC = [0.5, 0.95] as const;
export const ENGINE = [0.1, 0.5] as const;
export const SPEED_KM_H = [30.0, 180.0] as const;
export const GLIDE = [8.0, 40.0] as const;

export type Vehicle = "car" | "plane";

/** The engine's `Setup`. */
export interface Setup {
  vehicle: Vehicle;
  range_km: number;
  battery_wh_kg: number;
  electric: number;
  engine: number;
  speed_km_h: number;
  glide: number;
}

/** The page's aeroplane. */
export const FLIGHT: Setup = {
  vehicle: "plane",
  range_km: 300.0,
  battery_wh_kg: 156.0,
  electric: 0.73,
  engine: 0.39,
  speed_km_h: 90.0,
  glide: 16.0,
};

/** The engine's `BatterycarFigures`; null where no battery is enough. */
export interface BatterycarFigures {
  rest_kg: number;
  battery_gives_wh: number;
  fuel_gives_wh: number;
  kilos_for_one: number;
  battery_kg: number | null;
  carries_itself_kg: number | null;
  battery_kwh: number | null;
  battery_kwh_100km: number | null;
  people: number | null;
  fuel_kg: number;
  petrol_l_100km: number;
  furthest_km: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (setup.vehicle !== "car" && setup.vehicle !== "plane") throw new Error("the vehicle is a car or a plane");
  const bounds: [string, number, readonly [number, number]][] = [
    ["the range in km", setup.range_km, RANGE_KM],
    ["the battery's Wh a kilogram", setup.battery_wh_kg, BATTERY_WH_KG],
    ["the electric drive's share", setup.electric, ELECTRIC],
    ["the engine's share", setup.engine, ENGINE],
    ["the speed in km/h", setup.speed_km_h, SPEED_KM_H],
    ["the glide ratio", setup.glide, GLIDE],
  ];
  for (const [name, value, [low, high]] of bounds)
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
}

const restKg = (setup: Setup) => (setup.vehicle === "car" ? CAR_KG : PLANE_KG);
const fuelWhKg = (setup: Setup) => (setup.vehicle === "car" ? PETROL_WH_KG : KEROSENE_WH_KG);
/** What each kilogram adds to the force that holds the vehicle back, N. */
const dragNKg = (setup: Setup) => (setup.vehicle === "car" ? GRAVITY * ROLLING : GRAVITY / setup.glide);

/** The car's air, N; an aeroplane's is in its glide ratio. */
function airN(setup: Setup): number {
  return setup.vehicle === "plane" ? 0 : 0.5 * AIR_KG_M3 * DRAG_M2 * (setup.speed_km_h / 3.6) ** 2;
}

/** The battery for the range, which carries itself all the way; null where none is enough. */
function batteryKg(setup: Setup): number | null {
  const way = 1000 * setup.range_km;
  const left = setup.battery_wh_kg * setup.electric * J_WH - way * dragNKg(setup);
  if (left <= 0) return null;
  return (way * (airN(setup) + dragNKg(setup) * restKg(setup))) / left;
}

/** The fuel that is needed for so much of the way, and so what is left in the tank with that much still to go. */
export function fuelKg(setup: Setup, wayKm: number): number {
  if (!(Number.isFinite(wayKm) && wayKm >= 0 && wayKm <= RANGE_KM[1]))
    throw new Error(`the way is naught to ${RANGE_KM[1]} km`);
  const each = dragNKg(setup);
  const gives = fuelWhKg(setup) * setup.engine * J_WH;
  return (restKg(setup) + airN(setup) / each) * Math.expm1((1000 * wayKm * each) / gives);
}

/** All the page shows of a setup. */
export function figures(setup: Setup): BatterycarFigures {
  checkSetup(setup);
  const battery = batteryKg(setup);
  const fuel = fuelKg(setup, setup.range_km);
  const batteryGives = setup.battery_wh_kg * setup.electric;
  const fuelGives = fuelWhKg(setup) * setup.engine;
  const furthest = (batteryGives * J_WH) / dragNKg(setup) / 1000;
  return {
    rest_kg: restKg(setup),
    battery_gives_wh: batteryGives,
    fuel_gives_wh: fuelGives,
    kilos_for_one: fuelGives / batteryGives,
    battery_kg: battery,
    carries_itself_kg: battery === null ? null : (battery * setup.range_km) / furthest,
    battery_kwh: battery === null ? null : (battery * setup.battery_wh_kg) / 1000,
    battery_kwh_100km: battery === null ? null : (battery * setup.battery_wh_kg) / 10 / setup.range_km,
    people: battery === null ? null : battery / PERSON_KG,
    fuel_kg: fuel,
    petrol_l_100km: (100 * fuel) / PETROL_KG_L / setup.range_km,
    furthest_km: furthest,
  };
}
