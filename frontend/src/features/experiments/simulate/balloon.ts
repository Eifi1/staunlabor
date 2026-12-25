/**
 * The hot-air balloon, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hot_air_balloon.py` (the air by the ideal gas law, the lift, the load, the
 * temperature it takes, the height it stops at, the push at the crown, the helium), held to it by `simulate.test.ts`.
 *
 * Why here: the bag warms while the reader watches, and the drawing, the figures and the chart follow at once. Not
 * ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const SEA_PA = 101_325.0;
export const LAPSE_K_M = 0.0065;
export const TOP_M = 11_000.0;
export const G0 = 9.80665;
export const GAS_J_KMOL_K = 8314.32;
export const AIR_KG_KMOL = 28.9644;
export const HELIUM_KG_KMOL = 4.0026;
export const ZERO_C = 273.15;
export const WEIGHED_M3 = 100_000 * 0.3048 ** 3;
export const ENVELOPE_KG = 113.4;
export const BASKET_KG = 63.5;
export const BURNER_KG = 22.7;
export const TANKS_KG = 183.7;
export const PERSON_KG = 340.2 / 5;
export const VOLUME_M3 = [1000.0, 6000.0] as const;
export const HOTTEST_C = 120.0;
export const OUTSIDE_C = [-20.0, 40.0] as const;
export const PEOPLE = [1, 5] as const;
export const HIGHER_M = 1000.0;
const HALVINGS = 60;

/** The engine's `Balloon`: the bag, m³, the air inside and outside, °C, the people in the basket. */
export interface Balloon {
  volume_m3: number;
  inside_c: number;
  outside_c: number;
  people: number;
}

/** The engine's `Air`: the air about the balloon at one height. */
export interface Air {
  outside_c: number;
  outside_kg_m3: number;
  inside_kg_m3: number;
}

/** The engine's `BalloonFigures`. */
export interface BalloonFigures {
  outside_kg_m3: number;
  inside_kg_m3: number;
  outside_kg: number;
  inside_kg: number;
  lift_kg: number;
  load_kg: number;
  needed_c: number | null;
  ceiling_m: number | null;
  higher_kg: number;
  crown_pa: number;
  helium_m3: number;
}

/** The engine's `Balloon.__post_init__`: the same bounds, the same refusals. */
function checkBalloon(b: Balloon): void {
  if (!(b.volume_m3 >= VOLUME_M3[0] && b.volume_m3 <= VOLUME_M3[1])) {
    throw new Error(`the bag holds ${VOLUME_M3[0]} to ${VOLUME_M3[1]} cubic metres`);
  }
  if (!(b.outside_c >= OUTSIDE_C[0] && b.outside_c <= OUTSIDE_C[1])) {
    throw new Error(`the air outside has ${OUTSIDE_C[0]} to ${OUTSIDE_C[1]} degrees`);
  }
  if (!(b.inside_c >= b.outside_c && b.inside_c <= HOTTEST_C)) {
    throw new Error(`the air inside is as warm as outside or warmer, to ${HOTTEST_C} degrees`);
  }
  if (!(Number.isInteger(b.people) && b.people >= PEOPLE[0] && b.people <= PEOPLE[1])) {
    throw new Error(`the basket takes ${PEOPLE[0]} to ${PEOPLE[1]} people`);
  }
}

function densityKgM3(pascal: number, kelvin: number, kgKmol = AIR_KG_KMOL): number {
  return (pascal * kgKmol) / (GAS_J_KMOL_K * kelvin);
}

function outsidePa(outsideC: number, heightM: number): number {
  const power = (G0 * AIR_KG_KMOL) / (GAS_J_KMOL_K * LAPSE_K_M);
  return SEA_PA * (1 - (LAPSE_K_M * heightM) / (outsideC + ZERO_C)) ** power;
}

export function airAt(b: Balloon, heightM: number): Air {
  if (!(heightM >= 0 && heightM <= TOP_M)) throw new Error(`the air is reckoned from the sea to ${TOP_M} m`);
  const pascal = outsidePa(b.outside_c, heightM);
  const outsideC = b.outside_c - LAPSE_K_M * heightM;
  return {
    outside_c: outsideC,
    outside_kg_m3: densityKgM3(pascal, outsideC + ZERO_C),
    inside_kg_m3: densityKgM3(pascal, b.inside_c + ZERO_C),
  };
}

export function liftKg(b: Balloon, heightM: number): number {
  const air = airAt(b, heightM);
  return b.volume_m3 * (air.outside_kg_m3 - air.inside_kg_m3);
}

function loadKg(b: Balloon): number {
  const envelope = ENVELOPE_KG * (b.volume_m3 / WEIGHED_M3) ** (2 / 3);
  return envelope + BASKET_KG + BURNER_KG + TANKS_KG + b.people * PERSON_KG;
}

function neededC(b: Balloon): number | null {
  const kelvin = b.outside_c + ZERO_C;
  const left = 1 - loadKg(b) / (densityKgM3(SEA_PA, kelvin) * b.volume_m3);
  const warm = left > 0 ? kelvin / left - ZERO_C : Infinity;
  return warm <= HOTTEST_C ? warm : null;
}

function ceilingM(b: Balloon): number | null {
  const load = loadKg(b);
  if (liftKg(b, 0) < load) return null;
  if (liftKg(b, TOP_M) >= load) return TOP_M;
  let low = 0;
  let high = TOP_M;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (liftKg(b, middle) >= load) low = middle;
    else high = middle;
  }
  return low;
}

function crownPa(b: Balloon): number {
  const across = ((6 * b.volume_m3) / Math.PI) ** (1 / 3);
  return (liftKg(b, 0) / b.volume_m3) * G0 * across;
}

export function figures(b: Balloon): BalloonFigures {
  checkBalloon(b);
  const air = airAt(b, 0);
  const load = loadKg(b);
  return {
    outside_kg_m3: air.outside_kg_m3,
    inside_kg_m3: air.inside_kg_m3,
    outside_kg: air.outside_kg_m3 * b.volume_m3,
    inside_kg: air.inside_kg_m3 * b.volume_m3,
    lift_kg: liftKg(b, 0),
    load_kg: load,
    needed_c: neededC(b),
    ceiling_m: ceilingM(b),
    higher_kg: liftKg(b, HIGHER_M),
    crown_pa: crownPa(b),
    helium_m3: load / (air.outside_kg_m3 - densityKgM3(SEA_PA, b.outside_c + ZERO_C, HELIUM_KG_KMOL)),
  };
}
