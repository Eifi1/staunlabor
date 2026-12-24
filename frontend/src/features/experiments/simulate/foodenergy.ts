/**
 * The energy in food, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/food_energy.py` — a portion's energy by the general factors, a dried
 * gram burnt under two litres of water, the height the energy lifts a car or carries a person, and the same
 * energy as hours at rest, a bath's degrees, petrol and battery — held to it by `simulate.test.ts`.
 *
 * Why here: the figures follow the sliders at once. Closed forms, no time loop; the page's lift only draws
 * the way to the height. A change to the model is made in Python first.
 */

import { G } from "./constants";

export const PROTEIN_KJ_G = 17;
export const FAT_KJ_G = 37;
export const CARBOHYDRATE_KJ_G = 17;
export const KCAL_KJ = 4.184;
export const BURNT_PROTEIN_KJ_G = 23;
export const BURNT_FAT_KJ_G = 38.5;
export const BURNT_SUGAR_KJ_G = 16.53;
export const BURNT_STARCH_KJ_G = 17.36;
export const BOMB_WATER_KG = 2;
export const WATER_KJ_KG_K = 4.184;
export const REST_W = 80;
export const WORK_W = 75;
export const PETROL_KJ_G = 46.4;
export const BATTERY_KJ_G = 0.875;
export const BATH_L = 150;

export type FoodName = "chocolate" | "butter" | "banana" | "cucumber";
export type Way = "lift" | "climb";
export const WAYS: readonly Way[] = ["lift", "climb"];
export const GRAMS: readonly [number, number] = [10, 250];
export const CAR_KG: readonly [number, number] = [600, 2000];
export const PERSON_KG: readonly [number, number] = [40, 120];
export const EFFICIENCY: readonly [number, number] = [0.18, 0.26];

/** The engine's `Food`: what 100 g hold, g, and the energy the table gives for them, kJ. */
interface Food {
  water: number;
  protein: number;
  fat: number;
  carbohydrate: number;
  sugars: number;
  table_kj: number;
}

export const FOODS: Readonly<Record<FoodName, Food>> = {
  chocolate: { water: 1.5, protein: 7.6, fat: 29.7, carbohydrate: 59.4, sugars: 51.5, table_kj: 2240 },
  butter: { water: 16, protein: 0.85, fat: 81.1, carbohydrate: 0.06, sugars: 0.06, table_kj: 717 * KCAL_KJ },
  banana: { water: 74.91, protein: 1.09, fat: 0.33, carbohydrate: 22.84, sugars: 12.23, table_kj: 371 },
  cucumber: { water: 95.23, protein: 0.65, fat: 0.11, carbohydrate: 3.63, sugars: 1.67, table_kj: 65 },
};

/** The engine's `Setup`. */
export interface Setup {
  food: FoodName;
  grams: number;
  way: Way;
  car_kg: number;
  person_kg: number;
  efficiency: number;
}

/** The engine's `EnergyFigures`. */
export interface EnergyFigures {
  energy_kj: number;
  energy_kcal: number;
  table_kj: number;
  fat_share: number;
  sample_kj: number;
  rise_k: number;
  lifted_kj: number;
  heat_kj: number;
  height_m: number;
  climb_h: number | null;
  climb_with_rest_m: number | null;
  rest_h: number;
  bath_k: number;
  petrol_g: number;
  battery_kg: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(FOODS, s.food)) throw new Error(`the food is one of ${Object.keys(FOODS).join(", ")}`);
  if (!WAYS.includes(s.way)) throw new Error(`the way is one of ${WAYS.join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the portion, g,", s.grams, GRAMS],
    ["the car, kg,", s.car_kg, CAR_KG],
    ["the person, kg,", s.person_kg, PERSON_KG],
    ["the muscles' share", s.efficiency, EFFICIENCY],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  }
}

/** A gram of the food without its water, burnt whole, kJ. */
function sampleKj(food: Food): number {
  const burnt =
    BURNT_PROTEIN_KJ_G * food.protein +
    BURNT_FAT_KJ_G * food.fat +
    BURNT_SUGAR_KJ_G * food.sugars +
    BURNT_STARCH_KJ_G * (food.carbohydrate - food.sugars);
  return burnt / (100 - food.water);
}

/** Everything the page says of a portion and what is done with it. */
export function figures(setup: Setup): EnergyFigures {
  checkSetup(setup);
  const food = FOODS[setup.food];
  const portion = setup.grams / 100;
  const fat = FAT_KJ_G * food.fat * portion;
  const energy = fat + (PROTEIN_KJ_G * food.protein + CARBOHYDRATE_KJ_G * food.carbohydrate) * portion;
  const climbs = setup.way === "climb";
  const lifted = climbs ? energy * setup.efficiency : energy;
  const weightKn = ((climbs ? setup.person_kg : setup.car_kg) * G) / 1000;
  const height = lifted / weightKn;
  // The muscles draw WORK_W/η for the work, the rest of the body REST_W beside it.
  const musclesW = WORK_W / setup.efficiency;
  const sample = sampleKj(food);
  return {
    energy_kj: energy,
    energy_kcal: energy / KCAL_KJ,
    table_kj: food.table_kj * portion,
    fat_share: fat / energy,
    sample_kj: sample,
    rise_k: sample / (BOMB_WATER_KG * WATER_KJ_KG_K),
    lifted_kj: lifted,
    heat_kj: energy - lifted,
    height_m: height,
    climb_h: climbs ? lifted / WORK_W / 3.6 : null,
    climb_with_rest_m: climbs ? (height * musclesW) / (musclesW + REST_W) : null,
    rest_h: energy / REST_W / 3.6,
    bath_k: energy / (BATH_L * WATER_KJ_KG_K),
    petrol_g: energy / PETROL_KJ_G,
    battery_kg: energy / BATTERY_KJ_G / 1000,
  };
}
