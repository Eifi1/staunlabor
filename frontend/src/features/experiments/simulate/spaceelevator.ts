/**
 * The rope into space, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/space_elevator.py`
 * (the pull on what turns with the Earth, the lift against it, the tapered rope's cross-section and masses, the height an
 * even rope hangs from), held to it by `simulate.test.ts`. A change to the model is made in Python first.
 */

const GM = 3.986004418e14;
export const RADIUS_M = 6_378_137.0;
const OMEGA = (2 * Math.PI) / 86_164.0905;
export const G0 = 9.80665;
const EARTH_KG = 5.97e24;
const GEO_M = (GM / OMEGA ** 2) ** (1 / 3);
export const GEO_KM = (GEO_M - RADIUS_M) / 1000;
export const BALANCE_KM = ((RADIUS_M / 2) * (Math.sqrt(1 + 8 * (GEO_M / RADIUS_M) ** 3) - 1) - RADIUS_M) / 1000;
export const STRENGTH_GPA = [2.0, 150.0] as const;
export const DENSITY = [900.0, 8000.0] as const;
export const MARGIN = [1.0, 3.0] as const;
export const LOAD_T = [0.1, 20.0] as const;
export const TOP_KM = [40_000.0, 143_000.0] as const;
const PANELS = 2000;
const HALVINGS = 60;

/** The engine's `Rope`: the material's strength, GPa, and density, kg/m³, the safety factor, the load at the foot, t, and
 *  the heights of the upper end and of the cabin, km. */
export interface Rope {
  strength_gpa: number;
  density: number;
  margin: number;
  load_t: number;
  top_km: number;
  place_km: number;
}

/** The engine's `Figures`. */
export interface Figures {
  work_gpa: number;
  breaking_km: number;
  even_gpa: number;
  even_km: number | null;
  taper: number;
  foot_m: number;
  middle_m: number;
  rope_kg: number;
  earths: number;
  counter_kg: number;
  felt: number;
}

function check(rope: Rope): void {
  const bounds: [number, readonly [number, number], string][] = [
    [rope.strength_gpa, STRENGTH_GPA, "the strength is 2 to 150 GPa"],
    [rope.density, DENSITY, "the density is 900 to 8000 kg/m³"],
    [rope.margin, MARGIN, "the safety factor is 1 to 3"],
    [rope.load_t, LOAD_T, "the load is 0.1 to 20 t"],
    [rope.top_km, TOP_KM, "the rope ends 40 000 to 143 000 km up"],
  ];
  for (const [value, [low, high], words] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(words);
  }
  if (!(rope.place_km >= 0 && rope.place_km <= rope.top_km)) {
    throw new Error("the cabin is between the ground and the rope's upper end");
  }
}

function heightM(heightKm: number): number {
  if (!(heightKm >= 0 && heightKm <= BALANCE_KM)) throw new Error("the height is 0 to 143 780 km");
  return RADIUS_M + 1000 * heightKm;
}

function pullMS2(heightKm: number): number {
  const r = heightM(heightKm);
  return GM / r ** 2 - OMEGA ** 2 * r;
}

export function workJKg(heightKm: number): number {
  const r = heightM(heightKm);
  return GM * (1 / RADIUS_M - 1 / r) - (OMEGA ** 2 * (r ** 2 - RADIUS_M ** 2)) / 2;
}

export function areaRatio(rope: Rope, heightKm: number): number {
  return Math.exp((rope.density * workJKg(heightKm) * rope.margin) / (rope.strength_gpa * 1e9));
}

function evenKm(rope: Rope, workPa: number): number | null {
  if (rope.density * workJKg(GEO_KM) <= workPa) return null;
  let low = 0;
  let high = GEO_KM;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (rope.density * workJKg(middle) > workPa) high = middle;
    else low = middle;
  }
  return low;
}

export function figures(rope: Rope): Figures {
  check(rope);
  const workPa = (rope.strength_gpa * 1e9) / rope.margin;
  const foot = (1000 * rope.load_t * pullMS2(0)) / workPa;
  const taper = areaRatio(rope, GEO_KM);
  const step = rope.top_km / PANELS;
  let total = 0;
  for (let k = 0; k <= PANELS; k += 1) {
    const share = k === 0 || k === PANELS ? 1 : k % 2 ? 4 : 2;
    total += share * areaRatio(rope, (rope.top_km * k) / PANELS);
  }
  const mass = (rope.density * foot * total * step * 1000) / 3;
  return {
    work_gpa: workPa / 1e9,
    breaking_km: workPa / (rope.density * G0) / 1000,
    even_gpa: (rope.density * workJKg(GEO_KM)) / 1e9,
    even_km: evenKm(rope, workPa),
    taper,
    foot_m: Math.sqrt((4 * foot) / Math.PI),
    middle_m: Math.sqrt((4 * foot * taper) / Math.PI),
    rope_kg: mass,
    earths: mass / EARTH_KG,
    counter_kg: (workPa * foot * areaRatio(rope, rope.top_km)) / -pullMS2(rope.top_km),
    felt: pullMS2(rope.place_km) / pullMS2(0),
  };
}
