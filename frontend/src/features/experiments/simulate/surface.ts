/**
 * Flour that goes up in a flash, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dust_surface.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader makes the grains finer and the drawing, the clock and the figures follow at once.
 * Closed forms, no time loop. Not ported: the page's start, which the page takes from the defaults. A
 * change to the model is made in Python first.
 */

export const FLOUR_KG_M3 = 1510.0;
export const GRAIN_S_MM2 = 1.0;
export const COAL_KG_M3 = 240.0;
export const COAL_LEAST_MM = 1.0;
export const OXYGEN_SHARE = 0.23;
export const OXYGEN_PER_CARBON = 4 / 3;
export const FILM_K = 1000.0;
export const PRESSURE_PA = 101_325.0;
export const AIR_KG_MOL = 0.0289644;
export const GAS_J_MOL_K = 8.314462618;
export const DIFFUSION: readonly [number, number] = [1.13e-5, 1.724];
export const GRAIN_MM: readonly [number, number] = [0.01, 50];
export const MASS_KG: readonly [number, number] = [0.1, 50];

/** Measured burning times: the diameter, mm (the straw's that of flour of the same mass), and seconds. */
type Measured = ReadonlyArray<readonly [number, number]>;
export const CELLULOSE: Measured = [
  [0.031, 0.00163],
  [0.031, 0.00098],
  [0.031, 0.00088],
  [0.031, 0.00085],
];
export const STRAW: Measured = [
  [0.456, 0.19],
  [0.439, 0.19],
  [0.536, 0.235],
];
export const COAL: Measured = [[8.0, 240.0]];

/** The engine's `Setup`: a grain's diameter, mm, and the flour, kg. */
export interface Setup {
  grain_mm: number;
  mass_kg: number;
}

/** The engine's `SurfaceFigures`. */
export interface SurfaceFigures {
  grains: number;
  area_m2: number;
  burn_s: number;
  lump_mm: number;
  lump_area_m2: number;
  lump_s: number;
  more: number;
  faster: number;
  lump_left: number;
  coal_s: number | null;
}

function ballMm(massKg: number): number {
  return 1000 * ((6 * massKg) / (Math.PI * FLOUR_KG_M3)) ** (1 / 3);
}

function surfaceM2(massKg: number, diameterMm: number): number {
  return (6 * massKg) / ((FLOUR_KG_M3 * diameterMm) / 1000);
}

export function burnS(diameterMm: number): number {
  return GRAIN_S_MM2 * diameterMm ** 2;
}

export function massLeft(diameterMm: number, seconds: number): number {
  return Math.max(0, 1 - seconds / burnS(diameterMm)) ** 1.5;
}

export function coalS(diameterMm: number): number {
  const gasKgM3 = (PRESSURE_PA * AIR_KG_MOL) / (GAS_J_MOL_K * FILM_K);
  const diffusionM2S = (DIFFUSION[0] * FILM_K ** DIFFUSION[1]) / 1e4;
  const supply = 8 * gasKgM3 * diffusionM2S * Math.log(1 + OXYGEN_SHARE / OXYGEN_PER_CARBON);
  return (COAL_KG_M3 * (diameterMm / 1000) ** 2) / supply;
}

export function figures(s: Setup): SurfaceFigures {
  if (!(s.grain_mm >= GRAIN_MM[0] && s.grain_mm <= GRAIN_MM[1])) throw new Error("a grain is 0.01 to 50 mm across");
  if (!(s.mass_kg >= MASS_KG[0] && s.mass_kg <= MASS_KG[1])) throw new Error("there are 0.1 to 50 kg of flour");
  const lump = ballMm(s.mass_kg);
  const seconds = burnS(s.grain_mm);
  return {
    grains: (lump / s.grain_mm) ** 3,
    area_m2: surfaceM2(s.mass_kg, s.grain_mm),
    burn_s: seconds,
    lump_mm: lump,
    lump_area_m2: surfaceM2(s.mass_kg, lump),
    lump_s: burnS(lump),
    more: lump / s.grain_mm,
    faster: burnS(lump) / seconds,
    lump_left: massLeft(lump, seconds),
    coal_s: s.grain_mm >= COAL_LEAST_MM ? coalS(s.grain_mm) : null,
  };
}
