/**
 * Why mountains have roots, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/isostasy.py` — the root under a
 * floating block, how far the rest rises after a slice off its top, the dent an
 * ice sheet presses into the land, the mantle's time to flow back and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader cuts and piles slice by slice and moves the sliders, and
 * the drawing follows at once. Closed forms, no time loop. Not ported: the
 * page's start, which the page takes from the defaults. A change to the model
 * is made in Python first.
 */

export const ICE = 917.0;
export const NORMAL_CRUST_M = 30_000.0;
export const G = 9.81;
export const YEAR_S = 365.25 * 86_400;
export const ALPS_WIDTH_KM = 320.0;
export const ALPS_VISCOSITY = 2.2e20;
export const TODAY_YEARS = 10_000.0;
export const RESTED = 6.0;

/** The engine's `Block`: how far it stands above what it floats on, and the two densities. */
export interface Block {
  height_m: number;
  density: number;
  under: number;
}

/** The engine's `Sheet`: the ice's thickness, the mantle's density, the load's width, the mantle's viscosity. */
export interface Sheet {
  ice_m: number;
  under: number;
  width_km: number;
  viscosity: number;
}

/** The engine's `BlockFigures`. */
export interface BlockFigures {
  root_m: number;
  whole_m: number;
  below_percent: number;
  roots_per_height: number;
  crust_foot_km: number;
  crust_km: number;
}

/** The engine's `SheetFigures`. */
export interface SheetFigures {
  dent_m: number;
  relax_years: number;
  risen_m: number;
  left_m: number;
  rate_mm_a: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

function checkPair(density: number, under: number): void {
  if (!(within(density, 300, 5000) && within(under, 300, 5000) && density <= under - 50)) {
    throw new Error("the block has 300 kg/m³ or more, what it floats on 50 more and at most 5000");
  }
}

function checkBlock(b: Block): void {
  if (!within(b.height_m, 0, 10_000)) throw new Error("the block stands 0 to 10000 m high");
  checkPair(b.density, b.under);
}

function checkMantle(viscosity: number, widthKm: number): void {
  if (!within(viscosity, 1e19, 1e22)) throw new Error("the mantle's viscosity is 1e19 to 1e22 Pa·s");
  if (!within(widthKm, 100, 5000)) throw new Error("the load is 100 to 5000 km wide");
}

export function rootM(b: Block): number {
  checkBlock(b);
  return (b.height_m * b.density) / (b.under - b.density);
}

function wholeM(b: Block): number {
  return (b.height_m * b.under) / (b.under - b.density);
}

function checkSlice(sliceM: number): void {
  if (!within(sliceM, -100_000, 100_000)) throw new Error("a slice is at most 100000 m");
}

export function liftM(b: Block, sliceM: number): number {
  checkSlice(sliceM);
  return (sliceM * b.density) / b.under;
}

export function topLowerM(b: Block, sliceM: number): number {
  checkSlice(sliceM);
  return sliceM * (1 - b.density / b.under);
}

export function dentM(s: Sheet): number {
  if (!within(s.ice_m, 0, 5000)) throw new Error("the ice is 0 to 5000 m thick");
  checkPair(ICE, s.under);
  return (s.ice_m * ICE) / s.under;
}

export function relaxYears(viscosity: number, widthKm: number, under: number): number {
  checkMantle(viscosity, widthKm);
  return (4 * Math.PI * viscosity) / (under * G * widthKm * 1000) / YEAR_S;
}

export function onTheWay(start: number, end: number, times: number): number {
  if (!(Number.isFinite(times) && times >= 0)) throw new Error("the time is 0 or more");
  return end + (start - end) * Math.exp(-times);
}

export function blockFigures(b: Block): BlockFigures {
  const root = rootM(b);
  const whole = wholeM(b);
  return {
    root_m: root,
    whole_m: whole,
    below_percent: (100 * b.density) / b.under,
    roots_per_height: b.density / (b.under - b.density),
    crust_foot_km: (NORMAL_CRUST_M + root) / 1000,
    crust_km: (NORMAL_CRUST_M + whole) / 1000,
  };
}

export function sheetFigures(s: Sheet, years: number): SheetFigures {
  const dent = dentM(s);
  const relax = relaxYears(s.viscosity, s.width_km, s.under);
  const left = onTheWay(dent, 0, years / relax);
  return { dent_m: dent, relax_years: relax, risen_m: dent - left, left_m: left, rate_mm_a: (1000 * left) / relax };
}
