/**
 * One litre becomes seven hundred, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/liquid_nitrogen.py`: flowers
 * dipped in liquid nitrogen, how fast petals and stem freeze behind the film of vapour, the nitrogen that boils away for it, and the gas of the
 * whole litre in a room; held to it by `simulate.test.ts`.
 *
 * Why here: the flower and the chart follow the sliders and the run at once. A change to the model is made in Python first.
 */

const G = 9.80665;
const KELVIN = 273.15;
export const ROOM_C = 20;

const BOILS_K = 77.355;
const LIQUID_KG_M3 = 806.08;
const BOILING_J_KG = 199178;
const COLD_GAS_KG_M3 = 4.6121;
const ROOM_GAS_KG_M3 = 1.1648;
const WARMING_J_KG = 226902;
const SURFACE_N_M = 0.0088796;

type Row = readonly [number, number, number, number, number];
const VAPOUR: readonly Row[] = [
  [77.355, 4.6121, 1123.9, 5.444e-6, 0.0071876],
  [100, 3.4831, 1071.8, 6.9588e-6, 0.009382],
  [125, 2.7594, 1055.2, 8.5585e-6, 0.011738],
  [150, 2.2893, 1048.6, 1.008e-5, 0.014005],
  [175, 1.9577, 1045.3, 1.1529e-5, 0.016184],
  [200, 1.7107, 1043.5, 1.2911e-5, 0.01828],
];

const SHEET = 0.425;
const CYLINDER = 0.62;
const WARMED = 0.4;

const WATER_KG_M3 = 1000;
const WATER_J_KG_K = 4184;
const FREEZING_J_KG = 333550;
const ICE_J_KG_K = [
  [100, 866.33],
  [273.15, 2096.7],
] as const;

const PETALS_G = 8;
const DIPPED_M = 0.1;
const OXYGEN_PCT = 20.95;
const HAZARD_PCT = 19.5;

const WATER_STEPS = 20;
const ICE_STEPS = 60;

export const LITRES: readonly [number, number] = [0.3, 10];
export const FLOWERS: readonly [number, number] = [1, 5];
export const PETAL_MM: readonly [number, number] = [0.1, 1];
export const STEM_MM: readonly [number, number] = [2, 6];
export const ROOM_M3: readonly [number, number] = [5, 100];
export const SECONDS: readonly [number, number] = [0, 90];

/** The engine's `Setup`. */
export interface Setup {
  litres: number;
  flowers: number;
  petal_mm: number;
  stem_mm: number;
  room_m3: number;
  seconds: number;
}

/** The engine's `Course`. */
export interface Course {
  temperature_c: number[];
  heat_j_kg: number[];
  petals_s: number[];
  stem_s: number[];
}

/** The engine's `NitrogenFigures`. */
export interface NitrogenFigures {
  petals_c: number;
  stem_c: number;
  petals_ice: number;
  stem_ice: number;
  petals_through_s: number;
  stem_through_s: number;
  petals_done_s: number;
  stem_done_s: number;
  boiled_ml: number;
  gas_l: number;
  cold_gas_l: number;
  room_gas_l: number;
  oxygen_pct: number;
  hazardous: boolean;
  warming_share: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the nitrogen, L,", s.litres, LITRES],
    ["the flowers", s.flowers, FLOWERS],
    ["a petal, mm,", s.petal_mm, PETAL_MM],
    ["a stem, mm,", s.stem_mm, STEM_MM],
    ["the room, m³,", s.room_m3, ROOM_M3],
    ["the time, s,", s.seconds, SECONDS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (!Number.isInteger(s.flowers)) throw new Error("a whole number of flowers");
}

function film(kelvin: number): number {
  const warmer = kelvin - BOILS_K;
  const filmK = BOILS_K + warmer / 2;
  const at = VAPOUR.findIndex((row, i) => i > 0 && filmK <= row[0]);
  const lo = VAPOUR[at - 1];
  const hi = VAPOUR[at];
  const f = (filmK - lo[0]) / (hi[0] - lo[0]);
  const row = (i: 1 | 2 | 3 | 4) => lo[i] + f * (hi[i] - lo[i]);
  const density = row(1);
  const heat = BOILING_J_KG + WARMED * row(2) * warmer;
  return ((row(4) ** 3 * density * G * (LIQUID_KG_M3 - density) * heat) / row(3)) ** 0.25;
}

function bubbleM(): number {
  return Math.sqrt(SURFACE_N_M / (G * (LIQUID_KG_M3 - COLD_GAS_KG_M3)));
}

function iceJKgK(kelvin: number): number {
  const [[lowK, low], [highK, high]] = ICE_J_KG_K;
  return low + ((kelvin - lowK) / (highK - lowK)) * (high - low);
}

function pace(constant: number, acrossM: number, lengthM: number): number {
  return (WATER_KG_M3 * acrossM * lengthM ** 0.25) / constant;
}

function table(): [number[], number[], number[]] {
  const temps = [ROOM_C + KELVIN];
  const heats = [0];
  const times = [0];
  const push = (kelvin: number, heat: number, time: number) => {
    const last = temps.length - 1;
    temps.push(kelvin);
    heats.push(heats[last] + heat);
    times.push(times[last] + time);
  };
  const water = (k: number) => WATER_J_KG_K / (film(k) * (k - BOILS_K) ** 0.75);
  for (let step = 1; step <= WATER_STEPS; step += 1) {
    const before = temps[step - 1];
    const now = KELVIN + ROOM_C * (1 - step / WATER_STEPS);
    const sum = water(before) + 4 * water((before + now) / 2) + water(now);
    push(now, WATER_J_KG_K * (before - now), ((before - now) / 6) * sum);
  }
  push(KELVIN, FREEZING_J_KG, FREEZING_J_KG / (film(KELVIN) * (KELVIN - BOILS_K) ** 0.75));
  const top = (KELVIN - BOILS_K) ** 0.25;
  const share = (u: number) => (4 * iceJKgK(BOILS_K + u ** 4)) / film(BOILS_K + u ** 4);
  const width = top / ICE_STEPS;
  for (let step = 1; step <= ICE_STEPS; step += 1) {
    const u = top * (1 - step / ICE_STEPS);
    const now = BOILS_K + u ** 4;
    const before = temps[temps.length - 1];
    const sum = share(u + width) + 4 * share(u + width / 2) + share(u);
    push(now, iceJKgK((before + now) / 2) * (before - now), (width / 6) * sum);
  }
  return [temps, heats, times];
}

export function course(s: Setup): Course {
  checkSetup(s);
  const [temps, heats, times] = table();
  const petals = pace(SHEET, s.petal_mm / 2000, bubbleM());
  const stem = pace(CYLINDER, s.stem_mm / 4000, s.stem_mm / 1000);
  return {
    temperature_c: temps.map((k) => k - KELVIN),
    heat_j_kg: heats,
    petals_s: times.map((t) => petals * t),
    stem_s: times.map((t) => stem * t),
  };
}

function between(times: readonly number[], values: readonly number[], seconds: number): number {
  for (let k = 1; k < times.length; k += 1) {
    if (seconds < times[k]) {
      const f = (seconds - times[k - 1]) / (times[k] - times[k - 1]);
      return values[k - 1] + f * (values[k] - values[k - 1]);
    }
  }
  return values[values.length - 1];
}

function ice(heat: number): number {
  return Math.min(1, Math.max(0, (heat - WATER_J_KG_K * ROOM_C) / FREEZING_J_KG));
}

export function figures(s: Setup, run: Course): NitrogenFigures {
  checkSetup(s);
  const through = WATER_STEPS + 1;
  const last = run.temperature_c.length - 1;
  const petalsHeat = between(run.petals_s, run.heat_j_kg, s.seconds);
  const stemHeat = between(run.stem_s, run.heat_j_kg, s.seconds);
  const petalsKg = (s.flowers * PETALS_G) / 1000;
  const stemKg = ((s.flowers * WATER_KG_M3 * Math.PI) / 4) * (s.stem_mm / 1000) ** 2 * DIPPED_M;
  const heat = petalsKg * petalsHeat + stemKg * stemHeat;
  const boiledKg = heat / BOILING_J_KG;
  const kg = (s.litres * LIQUID_KG_M3) / 1000;
  const roomGasM3 = kg / ROOM_GAS_KG_M3;
  const oxygen = OXYGEN_PCT * Math.exp(-roomGasM3 / s.room_m3);
  return {
    petals_c: between(run.petals_s, run.temperature_c, s.seconds),
    stem_c: between(run.stem_s, run.temperature_c, s.seconds),
    petals_ice: ice(petalsHeat),
    stem_ice: ice(stemHeat),
    petals_through_s: run.petals_s[through],
    stem_through_s: run.stem_s[through],
    petals_done_s: run.petals_s[last],
    stem_done_s: run.stem_s[last],
    boiled_ml: (1e6 * boiledKg) / LIQUID_KG_M3,
    gas_l: (1000 * boiledKg) / ROOM_GAS_KG_M3,
    cold_gas_l: (1000 * kg) / COLD_GAS_KG_M3,
    room_gas_l: 1000 * roomGasM3,
    oxygen_pct: oxygen,
    hazardous: oxygen < HAZARD_PCT,
    warming_share: WARMING_J_KG / (BOILING_J_KG + WARMING_J_KG),
  };
}
