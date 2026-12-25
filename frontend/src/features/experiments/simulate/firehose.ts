/**
 * The hose that takes three people, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hose_recoil.py` — the water a nozzle lets out, its push on the hands, the pull in
 * the hose's wall, the same water through another opening, and how far each person leans — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawing, the chart and the preview ask anew at every slider's step and every frame. Closed forms, no time
 * loop. A change to the model is made in Python first.
 */

const WATER_KG_M3 = 1000;
const G0 = 9.80665;
const BAR_PA = 1e5;

export const PRESSURES_BAR: readonly [number, number] = [1, 10];
export const JETS_MM: readonly [number, number] = [8, 30];
export const HOSES_MM: readonly [number, number] = [42, 75];
export const MOST_PEOPLE = 3;

export const ALONE_N = 334;
const PERSON_KG = 80;
const GRIP_M = 1;

/** The engine's `Nozzle`: the pressure, the jet's and the hose's width, how many hold it, whether it is open. */
export interface Nozzle {
  pressure_bar: number;
  jet_mm: number;
  hose_mm: number;
  people: number;
  open: boolean;
}

/** The engine's `NozzleFigures`. */
export interface NozzleFigures {
  flow_l_min: number;
  flow_kg_s: number;
  speed_m_s: number;
  push_n: number;
  push_kg: number;
  plug_n: number;
  tension_n: number;
  each_n: number;
  within: boolean;
  needed: number;
  lean_m: number;
}

/** The engine's `SameWater`. */
export interface SameWater {
  push_n: number;
  speed_m_s: number;
  pressure_bar: number;
}

/** The engine's `Nozzle.__post_init__`: the same bounds, the same refusals. */
function checkNozzle(nozzle: Nozzle): void {
  const bounded: [string, number, readonly [number, number]][] = [
    ["pressure, bar,", nozzle.pressure_bar, PRESSURES_BAR],
    ["jet, mm,", nozzle.jet_mm, JETS_MM],
    ["hose, mm,", nozzle.hose_mm, HOSES_MM],
  ];
  for (const [name, value, [low, high]] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`the ${name} is ${low} to ${high}`);
  }
  if (!(Number.isInteger(nozzle.people) && nozzle.people >= 1 && nozzle.people <= MOST_PEOPLE)) {
    throw new Error(`one to ${MOST_PEOPLE} people hold the nozzle`);
  }
}

function areaM2(widthMm: number): number {
  return (Math.PI * (widthMm / 1000) ** 2) / 4;
}

function openFlowM3S(nozzle: Nozzle): number {
  const jet = areaM2(nozzle.jet_mm);
  const ratio = jet / areaM2(nozzle.hose_mm);
  return jet * Math.sqrt((2 * nozzle.pressure_bar * BAR_PA) / (WATER_KG_M3 * (1 - ratio ** 2)));
}

export function sameWater(nozzle: Nozzle, jetMm: number): SameWater {
  const other = { ...nozzle, jet_mm: jetMm };
  checkNozzle(nozzle);
  checkNozzle(other);
  const flow = openFlowM3S(nozzle);
  const speed = flow / areaM2(other.jet_mm);
  const pressure = (WATER_KG_M3 * (speed ** 2 - (flow / areaM2(other.hose_mm)) ** 2)) / 2;
  return { push_n: WATER_KG_M3 * flow * speed, speed_m_s: speed, pressure_bar: pressure / BAR_PA };
}

export function figures(nozzle: Nozzle): NozzleFigures {
  checkNozzle(nozzle);
  const flow = nozzle.open ? openFlowM3S(nozzle) : 0;
  const jet = areaM2(nozzle.jet_mm);
  const hose = areaM2(nozzle.hose_mm);
  const pressure = nozzle.pressure_bar * BAR_PA;
  const push = (WATER_KG_M3 * flow ** 2) / jet;
  const each = push / nozzle.people;
  return {
    flow_l_min: flow * 60_000,
    flow_kg_s: flow * WATER_KG_M3,
    speed_m_s: flow / jet,
    push_n: push,
    push_kg: push / G0,
    plug_n: pressure * jet,
    tension_n: pressure * hose + (WATER_KG_M3 * flow ** 2) / hose,
    each_n: each,
    within: each <= ALONE_N,
    needed: Math.ceil(push / ALONE_N),
    lean_m: (each * GRIP_M) / (PERSON_KG * G0),
  };
}
