/**
 * The breakfast egg, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/boiled_egg.py` — the egg a sphere of
 * egg white, Williams's series for the heat running in from the water, the
 * time to a temperature found by halving, his egg formula as the first term
 * alone, and the water's boiling point from the standard atmosphere and
 * Antoine's equation — held to it by `simulate.test.ts`.
 *
 * Why here: the page's clock runs the minutes frame by frame and the reader
 * changes the egg and the pot while it runs; every temperature is a closed
 * form, so a frame asks for the time it shows. There is no route; a change to
 * the physics is made in Python first. Not ported: the engine's refusals of an
 * egg out of bounds (the page's controls keep within them).
 */

/** Egg white's specific heat J/(g·K), conductivity W/(cm·K), density g/cm³. */
const HEAT_J_G_K = 3.7;
const CONDUCTIVITY_W_CM_K = 5.4e-3;
export const DENSITY_G_CM3 = 1.038;
export const DIFFUSIVITY_M2_S = CONDUCTIVITY_W_CM_K / (DENSITY_G_CM3 * HEAT_J_G_K) / 1e4;

export const YOLK_SHARE = 0.33;
export const YOLK_EDGE = YOLK_SHARE ** (1 / 3);

export const SOFT_C = 63.0;
export const YOLK_THICK_C = 65.0;
export const YOLK_SET_C = 70.0;
export const WHITE_BEGINS_C = 60.0;
export const WHITE_FIRM_C = 85.0;

/** What the reader wishes for. */
export type Wish = "soft" | "medium" | "hard";
/** Each wish: where in the egg (a share of the radius) and how warm, °C. */
export const WISHES: readonly (readonly [Wish, number, number])[] = [
  ["soft", YOLK_EDGE, SOFT_C],
  ["medium", YOLK_EDGE, YOLK_SET_C],
  ["hard", 0.0, YOLK_SET_C],
];

/** The EU's size classes, each by a mass in it, g. */
export type Size = "S" | "M" | "L" | "XL";
export const SIZES: readonly (readonly [Size, number])[] = [
  ["S", 48.0],
  ["M", 58.0],
  ["L", 68.0],
  ["XL", 78.0],
];
/** Where the pot stands, m above sea level. */
export type Place = "zurich" | "st_moritz" | "jungfraujoch";
export const PLACES: readonly (readonly [Place, number])[] = [
  ["zurich", 408.0],
  ["st_moritz", 1822.0],
  ["jungfraujoch", 3454.0],
];
export const FRIDGE_C = 4.0;
export const ROOM_C = 20.0;

const SEA_PA = 101325.0;
const SEA_K = 288.15;
const LAPSE_K_M = -0.0065;
const GRAVITY_M_S2 = 9.80665;
const AIR_KG_KMOL = 28.9644;
const GAS_J_KMOL_K = 8.31432e3;
const LAYER_TOP_M = 11000.0;
const ANTOINE_A = 8.07131;
const ANTOINE_B = 1730.63;
const ANTOINE_C = 233.426;
const MMHG_PA = SEA_PA / 760.0;

const TERM_FLOOR = 1e-18;
const FOURIER_MIN = 1e-6;
const HALVINGS = 64;

/** The engine's `Egg`: its mass, how warm it goes in, how high the pot stands. */
export interface Egg {
  mass_g: number;
  start_c: number;
  altitude_m: number;
}

/** The engine's `Cooking`: an egg in water of a given temperature. */
export interface Cooking {
  mass_g: number;
  start_c: number;
  water_c: number;
}

/** The air's pressure at `altitudeM`, Pa: the barometric formula's first layer. */
export function pressurePa(altitudeM: number): number {
  if (!(altitudeM >= 0 && altitudeM <= LAYER_TOP_M)) throw new Error("a height from sea level to 11 km");
  const exponent = (GRAVITY_M_S2 * AIR_KG_KMOL) / (GAS_J_KMOL_K * LAPSE_K_M);
  return SEA_PA * (SEA_K / (SEA_K + LAPSE_K_M * altitudeM)) ** exponent;
}

/** Where water boils at `altitudeM`, °C: Antoine's equation at the air's pressure. */
export function boilingC(altitudeM: number): number {
  const mmhg = pressurePa(altitudeM) / MMHG_PA;
  return ANTOINE_B / (ANTOINE_A - Math.log10(mmhg)) - ANTOINE_C;
}

/** The sphere of the egg's mass and density, m. */
export function radiusM(massG: number): number {
  if (!(massG > 0)) throw new Error("an egg of some mass");
  return ((3 * massG) / (4 * Math.PI * DENSITY_G_CM3)) ** (1 / 3) / 100;
}

/** The series' slowest term's time, `R²/(π²α)`, s. */
export function timeConstantS(massG: number): number {
  return radiusM(massG) ** 2 / (Math.PI ** 2 * DIFFUSIVITY_M2_S);
}

/** The Fourier number `αt/R²`. */
export function fourier(massG: number, tS: number): number {
  if (!(tS >= 0)) throw new Error("a time from naught on");
  return (DIFFUSIVITY_M2_S * tS) / radiusM(massG) ** 2;
}

/** `sin(nπx)/(nπx)`, 1 at the centre. */
function shape(n: number, x: number): number {
  if (x === 0) return 1.0;
  return Math.sin(n * Math.PI * x) / (n * Math.PI * x);
}

/** What is left of the start's difference from the water at the share `x`
 *  of the radius, at Fourier number `fo`: Williams's series. */
export function excessShare(x: number, fo: number): number {
  if (!(x >= 0 && x <= 1)) throw new Error("a place from the centre (0) to the shell (1)");
  if (!(fo >= 0)) throw new Error("a time from naught on");
  if (fo === 0) return x < 1 ? 1.0 : 0.0;
  if (fo < FOURIER_MIN) throw new Error("a time of naught, or long enough for the series (Fo of 1e-6 or more)");
  if (x === 1) return 0.0;
  const terms = Math.max(1, Math.floor(Math.sqrt(-Math.log(TERM_FLOOR) / (Math.PI ** 2 * fo))));
  let total = 0.0;
  for (let n = 1; n <= terms; n++) {
    const sign = n % 2 === 1 ? 1.0 : -1.0;
    total += 2 * sign * shape(n, x) * Math.exp(-(n ** 2) * Math.PI ** 2 * fo);
  }
  return total;
}

/** The egg in its water as it boils where the pot stands. */
export function cooking(egg: Egg): Cooking {
  return { mass_g: egg.mass_g, start_c: egg.start_c, water_c: boilingC(egg.altitude_m) };
}

/** The egg at the share `x` of its radius, `tS` after it went in, °C. */
export function temperatureC(cook: Cooking, x: number, tS: number): number {
  const share = excessShare(x, fourier(cook.mass_g, tS));
  return cook.water_c + (cook.start_c - cook.water_c) * share;
}

function wanted(cook: Cooking, targetC: number): number {
  if (!(cook.start_c < targetC && targetC < cook.water_c))
    throw new Error("a temperature warmer than the egg went in and cooler than the water");
  return (targetC - cook.water_c) / (cook.start_c - cook.water_c);
}

/** When the point at the share `x` of the radius reaches `targetC`, s. */
export function reachS(cook: Cooking, x: number, targetC: number): number {
  const want = wanted(cook, targetC);
  const tau = timeConstantS(cook.mass_g);
  let high = Math.max(tau * Math.log((2 * shape(1, x)) / want), tau / 10);
  while (excessShare(x, fourier(cook.mass_g, high)) > want) high *= 2;
  let low = 0.0;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    if (excessShare(x, fourier(cook.mass_g, mid)) > want) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** The first term alone, s: Williams's egg formula. */
export function formulaS(cook: Cooking, x: number, targetC: number): number {
  const want = wanted(cook, targetC);
  return timeConstantS(cook.mass_g) * Math.log((2 * shape(1, x)) / want);
}

/** Where in the egg and how warm, for the reader's wish. */
export function wishOf(wish: Wish): readonly [number, number] {
  const found = WISHES.find(([name]) => name === wish);
  if (!found) throw new Error(`an egg soft, medium or hard, not ${String(wish)}`);
  return [found[1], found[2]];
}

/** How long until the egg is as the reader wishes, s. */
export function wishS(egg: Egg, wish: Wish): number {
  const [x, target] = wishOf(wish);
  return reachS(cooking(egg), x, target);
}

/** The engine's `EggFigures`. */
export interface EggFigures {
  diameter_m: number;
  pressure_pa: number;
  water_c: number;
  time_constant_s: number;
  soft_s: number;
  medium_s: number;
  hard_s: number;
  formula_s: number;
}

export function figures(egg: Egg): EggFigures {
  const cook = cooking(egg);
  return {
    diameter_m: 2 * radiusM(egg.mass_g),
    pressure_pa: pressurePa(egg.altitude_m),
    water_c: cook.water_c,
    time_constant_s: timeConstantS(egg.mass_g),
    soft_s: wishS(egg, "soft"),
    medium_s: wishS(egg, "medium"),
    hard_s: wishS(egg, "hard"),
    formula_s: formulaS(cook, YOLK_EDGE, SOFT_C),
  };
}
