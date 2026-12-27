/**
 * The flask of water with a riser tube, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/water_anomaly.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader cools the flask and the level follows at once. Closed forms, no time loop. The water's density is
 * the port of the page `lakefreeze`. A change to the model is made in Python first.
 */

import { DENSEST_C, densityKgM3 } from "./lakefreeze";

const TANAKA_A2 = 301.797;
const TANAKA_A3 = 522528.9;
const TANAKA_A4 = 69.34881;

/** What the flask can be made of. */
export const VESSELS = ["quartz", "lab", "glass"] as const;
export type Vessel = (typeof VESSELS)[number];

const GAMMA_PER_K: Readonly<Record<Vessel, number>> = { quartz: 1.77e-6, lab: 9.9e-6, glass: 25.5e-6 };
const FLASK_ML = 250;
const BORE_MM = 1.5;
export const TUBE_MM = 400;
const MM_PER_ML = 1000 / ((Math.PI / 4) * BORE_MM * BORE_MM);
const FILL_MM = 40;
export const ICE_KG_M3 = 916.7;
const MOLECULE_KG = 18.01528 * 1.660539e-27;
export const TEMP_C: readonly [number, number] = [0, 12];
const READINGS_FROM_C = 0.5;
const READINGS_STEP_K = 0.5;
const READINGS_MM = [
  32.5, 23.0, 16.5, 10.3, 7.3, 5.3, 3.7, 3.3, 4.3, 6.0, 7.5, 10.0, 12.6, 14.8, 19.3, 22.0, 27.3, 32.5, 36.0, 42.2, 47.3,
  54.0, 62.0, 67.2, 76.5, 86.5, 94.0, 104.5, 116.5, 125.3,
];

/** The engine's `Setup`: the flask, how warm it is, °C, and the share of the water's mass that is ice. */
export interface Setup {
  vessel: Vessel;
  temp_c: number;
  frozen: number;
}

/** The engine's `FourdegreesFigures`. */
export interface FourdegreesFigures {
  density_kg_m3: number;
  swollen_ml: number;
  level_mm: number;
  lowest_c: number;
  above_mm: number;
  spilled_ml: number;
  reading_mm: number | null;
}

/** What the engine's `Setup` refuses. */
function check({ vessel, temp_c, frozen }: Setup): void {
  if (!VESSELS.includes(vessel)) throw new Error("the vessel is one of quartz, lab, glass");
  if (!(temp_c >= TEMP_C[0] && temp_c <= TEMP_C[1])) throw new Error("water of 0 to 12 °C");
  if (!(frozen >= 0 && frozen <= 1)) throw new Error("a share of ice from 0 to 1");
  if (frozen > 0 && temp_c > 0) throw new Error("ice only at 0 °C");
}

/** How much more room the water takes than at its densest, as a share. */
function swelling(tempC: number, frozen: number): number {
  const room = frozen / ICE_KG_M3 + (1 - frozen) / densityKgM3(tempC);
  return densityKgM3(DENSEST_C) * room - 1;
}

/** The level over the tube's foot, mm: the water's growth less the vessel's. */
export function levelMm(vessel: Vessel, tempC: number, frozen = 0): number {
  const apparent = swelling(tempC, frozen) - GAMMA_PER_K[vessel] * (tempC - DENSEST_C);
  return FILL_MM + FLASK_ML * MM_PER_ML * apparent;
}

/** How fast the water grows, 1/K of its least volume. */
function growthPerK(tempC: number): number {
  const off = tempC - DENSEST_C;
  const pull = (off * (tempC + TANAKA_A2)) / (TANAKA_A3 * (tempC + TANAKA_A4));
  const slope = pull * (2 + off / (tempC + TANAKA_A2) - off / (tempC + TANAKA_A4));
  return slope / (1 - off * pull) ** 2;
}

/** Where the level is lowest, °C, by halving. */
function lowestC(vessel: Vessel): number {
  let [low, high] = [DENSEST_C, TEMP_C[1]];
  for (let k = 0; k < 60; k++) {
    const middle = (low + high) / 2;
    if (growthPerK(middle) < GAMMA_PER_K[vessel]) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The maker's readings at the setup's temperature, straight from one to the next; none below the first. */
function readingMm({ vessel, temp_c, frozen }: Setup): number | null {
  if (vessel !== "lab" || frozen > 0 || temp_c < READINGS_FROM_C) return null;
  const steps = (temp_c - READINGS_FROM_C) / READINGS_STEP_K;
  const k = Math.floor(steps);
  const table = readings();
  return table[k][1] + (steps - k) * (table[k + 1][1] - table[k][1]);
}

export function figures(setup: Setup): FourdegreesFigures {
  check(setup);
  const grown = swelling(setup.temp_c, setup.frozen);
  const level = levelMm(setup.vessel, setup.temp_c, setup.frozen);
  const lowest = lowestC(setup.vessel);
  return {
    density_kg_m3: densityKgM3(DENSEST_C) / (1 + grown),
    swollen_ml: FLASK_ML * grown,
    level_mm: level,
    lowest_c: lowest,
    above_mm: level - levelMm(setup.vessel, lowest),
    spilled_ml: Math.max(0, level - TUBE_MM) / MM_PER_ML,
    reading_mm: readingMm(setup),
  };
}

/** The maker's readings: °C and mm above the lowest of them. */
export function readings(): [number, number][] {
  const least = Math.min(...READINGS_MM);
  return READINGS_MM.map((mm, k) => [READINGS_FROM_C + READINGS_STEP_K * k, mm - least]);
}

/** The distance between neighbours in ice, Å, and how dense the same molecules would be packed as tightly as balls go. */
export function packing(): [number, number] {
  const unitM = Math.cbrt(MOLECULE_KG / (8 * ICE_KG_M3));
  const distanceM = Math.sqrt(3) * unitM;
  return [1e10 * distanceM, (MOLECULE_KG * Math.sqrt(2)) / distanceM ** 3];
}
