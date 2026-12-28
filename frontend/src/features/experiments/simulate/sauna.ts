/**
 * Ninety degrees, and no burn, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/sauna_air.py`: bare skin in a
 * sauna's air, in hot water, on wood and on steel over nine minutes, the three ways the air heats it, and a ladle of water on the stones; held
 * to it by `simulate.test.ts`.
 *
 * Why here: the four patches of skin and the chart follow the sliders and the run at once. A change to the model is made in Python first.
 */

import { contactC, depthM, effusivity, heatJM2, type Material } from "./contact";

const SKIN: Material = { conductivity: 0.4, density: 1000, heat_capacity: 2500 };
const WOOD: Material = { conductivity: 0.151, density: 550, heat_capacity: 2301 };
const STEEL: Material = { conductivity: 14.644, density: 7920, heat_capacity: 502 };
const B_PER_KPA = 1.631;
const C_MAGNUS = 17.67;
const ALPHA_C = 243.5;

const KELVIN = 273.15;
export const START_C = 35;
export const HARM_C = 44;

const AIR_H = 1.36;
const AIR_POWER = 0.3;
const LEWIS_K_KPA = 16.5;
const SWEAT_W_M2 = 200;
const SIGMA = 5.670374419e-8;
const EMISSIVITY = 0.98;
const FACING = 0.71;

const WATER: Material = { conductivity: 0.644, density: 988.1, heat_capacity: 4181 };
const WATER_PA_S = 0.547e-3;
const WATER_PER_K = 0.451e-3;
const WATER_PRANDTL = 3.55;
const G_M_S2 = 9.81;
const HAND_M = 0.18;

const ROOM_M3 = 10;
const LADLE_KG = 0.2;
export const POUR_S = 240;
const VAPOUR_J_KG_K = 461.5;

export const END_S = 540;
export const STEPS = 120;
const HALVINGS = 50;

export const AIR_C: readonly [number, number] = [40, 100];
export const HUMIDITY_PCT: readonly [number, number] = [2, 30];
export const LADLES: readonly [number, number] = [0, 3];
export const WATER_C: readonly [number, number] = [36, 70];
export const SECONDS: readonly [number, number] = [0, END_S];

/** The engine's `Setup`. */
export interface Setup {
  air_c: number;
  humidity_pct: number;
  ladles: number;
  water_c: number;
  seconds: number;
}

/** The engine's `Flow`. */
export interface Flow {
  air: number;
  walls: number;
  water: number;
}

/** The engine's `Course`. */
export interface Course {
  air_c: number[];
  air_kj: number[];
  water_c: number[];
  water_kj: number[];
}

/** The engine's `SaunaFigures`: air, water, wood and steel, in this order. */
export interface SaunaFigures {
  skin_c: [number, number, number, number];
  heat_kj: [number, number, number, number];
  flow: Flow;
  vapour_kpa: number;
  dew_c: number;
  depth_mm: number;
  harm_s: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the sauna, °C,", s.air_c, AIR_C],
    ["the humidity, %,", s.humidity_pct, HUMIDITY_PCT],
    ["the ladles", s.ladles, LADLES],
    ["the water, °C,", s.water_c, WATER_C],
    ["the time, s,", s.seconds, SECONDS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (!Number.isInteger(s.ladles)) throw new Error("a whole number of ladles");
}

function timeS(step: number): number {
  return END_S * (step / STEPS) ** 2;
}

function saturationKpa(c: number): number {
  return Math.exp((C_MAGNUS * c) / (c + ALPHA_C)) / B_PER_KPA;
}

export function vapourKpa(s: Setup, seconds: number): number {
  const most = saturationKpa(s.air_c);
  const poured = seconds >= POUR_S ? (s.ladles * LADLE_KG * VAPOUR_J_KG_K * (s.air_c + KELVIN)) / ROOM_M3 / 1000 : 0;
  return Math.min(most, (s.humidity_pct / 100) * most + poured);
}

function dewC(kpa: number): number {
  const g = Math.log(B_PER_KPA * kpa);
  return (ALPHA_C * g) / (C_MAGNUS - g);
}

export function airFlow(airC: number, kpa: number, skinC: number): Flow {
  const h = AIR_H * Math.abs(airC - skinC) ** AIR_POWER;
  return {
    air: h * (airC - skinC),
    walls: FACING * EMISSIVITY * SIGMA * ((airC + KELVIN) ** 4 - (skinC + KELVIN) ** 4),
    water: Math.max(-SWEAT_W_M2, LEWIS_K_KPA * h * (kpa - saturationKpa(skinC))),
  };
}

function streamWM2K(difference: number): number {
  const nu = WATER_PA_S / WATER.density;
  const rayleigh = ((G_M_S2 * WATER_PER_K * Math.abs(difference) * HAND_M ** 3) / nu ** 2) * WATER_PRANDTL;
  const falls = (1 + (0.492 / WATER_PRANDTL) ** (9 / 16)) ** (8 / 27);
  return (WATER.conductivity / HAND_M) * (0.825 + (0.387 * rayleigh ** (1 / 6)) / falls) ** 2;
}

function stillWM2K(step: number): number {
  const mean = (2 * effusivity(WATER)) / Math.sqrt(Math.PI) / (Math.sqrt(timeS(step)) + Math.sqrt(timeS(step - 1)));
  return step === 1 ? (mean * Math.PI) / 4 : mean;
}

type Medium = "air" | "water";

function flowWM2(s: Setup, medium: Medium, step: number, skinC: number): number {
  if (medium === "water") {
    const difference = s.water_c - skinC;
    return Math.max(streamWM2K(difference), stillWM2K(step)) * difference;
  }
  const flow = airFlow(s.air_c, vapourKpa(s, timeS(step - 0.5)), skinC);
  return flow.air + flow.walls + flow.water;
}

function skin(s: Setup, medium: Medium): [number[], number[]] {
  const ends = Array.from({ length: STEPS + 1 }, (_, step) => timeS(step));
  const perFlow = 2 / (effusivity(SKIN) * Math.sqrt(Math.PI));
  const temps = [START_C];
  const heats = [0];
  const flows = [0];
  for (let step = 1; step <= STEPS; step += 1) {
    const now = ends[step];
    let sum = 0;
    for (let j = 1; j < step; j += 1) sum += flows[j] * (Math.sqrt(now - ends[j - 1]) - Math.sqrt(now - ends[j]));
    const before = START_C + perFlow * sum;
    const last = perFlow * Math.sqrt(now - ends[step - 1]);
    let low = 0;
    let high = 130;
    for (let i = 0; i < HALVINGS; i += 1) {
      const middle = (low + high) / 2;
      if (before + last * flowWM2(s, medium, step, middle) > middle) low = middle;
      else high = middle;
    }
    temps.push(low);
    flows.push(flowWM2(s, medium, step, low));
    heats.push(heats[step - 1] + (flows[step] * (now - ends[step - 1])) / 1000);
  }
  return [temps, heats];
}

export function course(s: Setup): Course {
  checkSetup(s);
  const [airTemps, airHeats] = skin(s, "air");
  const [waterTemps, waterHeats] = skin(s, "water");
  return { air_c: airTemps, air_kj: airHeats, water_c: waterTemps, water_kj: waterHeats };
}

function between(values: readonly number[], seconds: number): number {
  const at = STEPS * Math.sqrt(seconds / END_S);
  const k = Math.min(STEPS - 1, Math.trunc(at));
  return values[k] + (at - k) * (values[k + 1] - values[k]);
}

function reachesS(temps: readonly number[]): number | null {
  for (let k = 0; k < STEPS; k += 1) {
    if (temps[k + 1] >= HARM_C) return timeS(k + (HARM_C - temps[k]) / (temps[k + 1] - temps[k]));
  }
  return null;
}

export function figures(s: Setup, run: Course): SaunaFigures {
  checkSetup(s);
  const t = s.seconds;
  const wood = contactC(SKIN, START_C, WOOD, s.air_c);
  const steel = contactC(SKIN, START_C, STEEL, s.air_c);
  const inAir = between(run.air_c, t);
  const kpa = vapourKpa(s, t);
  return {
    skin_c: [inAir, between(run.water_c, t), t > 0 ? wood : START_C, t > 0 ? steel : START_C],
    heat_kj: [
      between(run.air_kj, t),
      between(run.water_kj, t),
      heatJM2(SKIN, wood, START_C, t) / 1000,
      heatJM2(SKIN, steel, START_C, t) / 1000,
    ],
    flow: airFlow(s.air_c, kpa, inAir),
    vapour_kpa: kpa,
    dew_c: dewC(kpa),
    depth_mm: 1000 * depthM(SKIN, t),
    harm_s: reachesS(run.air_c),
  };
}
