/**
 * The glacier flows, in the browser: a port of
 * `backend/staunlabor/domain/experiments/glacier_flow.py`: how soft the ice is
 * at its temperature, the shear stress in it, how fast it creeps and slides at
 * every distance from the middle of its surface, how long the page watches it
 * and the page's figures, held to it by `simulate.test.ts`.
 *
 * Why here: the stakes bend as the reader moves the sliders. Closed forms, no
 * time loop. The page's start comes with the defaults. A change to the model is
 * made in Python first.
 */

export const GLEN = 3;
export const HONEY = 1;
const ICE_KG_M3 = 917.0;
const G = 9.81;
const A_COLD = 3.5e-25;
const Q_COLD = 60_000.0;
const Q_WARM = 115_000.0;
const TURN_K = 263.15;
const MELT_K = 273.15;
const GAS = 8.314;
const YEAR_S = 365.25 * 86_400.0;
const VALLEY_SHARE = 0.5;
export const OUT_OF_SIGHT = 1.5;
export const MOST_KPA = 300.0;

/** The engine's `Glacier`: the thickness, m, the slope and the temperature in degrees,
 *  the sliding's share of the speed and whether the ice lies in a valley. */
export interface Glacier {
  thickness_m: number;
  slope_deg: number;
  temperature_c: number;
  slide_share: number;
  valley: boolean;
}

/** The engine's `GlacierFigures`. */
export interface GlacierFigures {
  surface_m_a: number;
  slide_m_a: number;
  creep_m_a: number;
  day_cm: number;
  half_m_a: number;
  km_years: number;
  bed_kpa: number;
  bed_pa_s: number;
}

const within = (v: number, low: number, high: number) => Number.isFinite(v) && v >= low && v <= high;

/** The engine's `Glacier.__post_init__`: the same bounds, the same refusals. */
function checkGlacier(g: Glacier): void {
  if (!within(g.thickness_m, 20, 1000)) throw new Error("the ice is 20 to 1000 m thick");
  if (!within(g.slope_deg, 0.5, 15)) throw new Error("the glacier slopes by 0.5 to 15 degrees");
  if (!within(g.temperature_c, -30, 0)) throw new Error("the ice is at -30 to 0 °C");
  if (!within(g.slide_share, 0, 0.9)) throw new Error("the sliding is naught to nine tenths of the speed");
}

/** `A`, 1/(s·Pa³): how soft the ice is at this temperature. */
export function rateFactor(temperatureC: number): number {
  if (!within(temperatureC, -30, 0)) throw new Error("the ice is at -30 to 0 °C");
  const kelvin = MELT_K + temperatureC;
  const energy = kelvin > TURN_K ? Q_WARM : Q_COLD;
  return A_COLD * Math.exp((-energy / GAS) * (1 / kelvin - 1 / TURN_K));
}

function checkInside(g: Glacier, awayM: number): void {
  if (!within(awayM, 0, g.thickness_m)) throw new Error("the place is in the ice");
}

/** `f·ρ·g·sin α`: by how much the shear stress grows with every metre. */
function pullPaM(g: Glacier): number {
  const share = g.valley ? VALLEY_SHARE : 1;
  return share * ICE_KG_M3 * G * Math.sin((g.slope_deg * Math.PI) / 180);
}

/** `τ`: the shear stress so far from the middle of the surface, Pa. */
function stressPa(g: Glacier, awayM: number): number {
  checkInside(g, awayM);
  return pullPaM(g) * awayM;
}

/** How fast the ice moves by its own shearing, m a year. */
function creepMA(g: Glacier, awayM: number): number {
  checkInside(g, awayM);
  const power = GLEN + 1;
  const span = g.thickness_m ** power - awayM ** power;
  return ((2 * rateFactor(g.temperature_c)) / power) * pullPaM(g) ** GLEN * span * YEAR_S;
}

/** `u_b`: how fast the glacier slides on its bed, m a year; frozen to it, not at all. */
function slideMA(g: Glacier): number {
  if (g.temperature_c < 0) return 0;
  return (g.slide_share / (1 - g.slide_share)) * creepMA(g, 0);
}

/** The creep and the sliding together, m a year, so far from the middle of the
 *  surface: straight down, and in a valley to the side as well. */
export function speedMA(g: Glacier, awayM: number): number {
  return creepMA(g, awayM) + slideMA(g);
}

/** `1 − xⁿ⁺¹`: the creep's share of its most at the share `x` of the way to the bed. */
export function shape(exponent: number, share: number): number {
  if (!(exponent >= 1) || !within(share, 0, 1)) throw new Error("a share of the way is 0 to 1");
  return 1 - share ** (exponent + 1);
}

/** How long the page watches: the years asked for, or fewer where the ice at the
 *  surface is out of the drawing before. */
export function filmYears(g: Glacier, watchYears: number): number {
  if (!(Number.isFinite(watchYears) && watchYears > 0)) throw new Error("one watches for some years");
  return Math.min(watchYears, (OUT_OF_SIGHT * g.thickness_m) / speedMA(g, 0));
}

/** The page's numbers for `g`. */
export function figures(g: Glacier): GlacierFigures {
  checkGlacier(g);
  const surface = speedMA(g, 0);
  const bed = stressPa(g, g.thickness_m);
  return {
    surface_m_a: surface,
    slide_m_a: slideMA(g),
    creep_m_a: creepMA(g, 0),
    day_cm: (100 * surface) / 365.25,
    half_m_a: speedMA(g, g.thickness_m / 2),
    km_years: 1000 / surface,
    bed_kpa: bed / 1000,
    bed_pa_s: 1 / (2 * rateFactor(g.temperature_c) * bed ** 2),
  };
}
