/**
 * The sea under more carbon dioxide, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ocean_acidity.py` — sea water's six
 * equilibrium constants, the balance of its charges solved for the pH, the carbon's
 * three forms, aragonite's saturation and the air at which it is 1 — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader raises the carbon dioxide and the drawing follows at once.
 * A change to the model is made in Python first.
 */

const SALINITY = 34.87;
const ALKALINITY_UMOL = 2306.0;
const CALCIUM = 0.01028;
const BORON = 0.000416;
export const BEFORE_PPM = 278.0;
const LEAST_PPM = 100.0;
const MOST_PPM = 1500.0;
const LEAST_C = 0.0;
const MOST_C = 30.0;
const LOW_PH = 5.0;
const HIGH_PH = 10.0;
const HALVINGS = 52;

/** The engine's `Sea`: carbon dioxide in the air, ppm, and the water's temperature, °C. */
export interface Sea {
  co2_ppm: number;
  temp_c: number;
}

interface Constants {
  k0: number;
  k1: number;
  k2: number;
  kb: number;
  kw: number;
  ksp: number;
}

/** The engine's `Water`: hydrogen ions and the carbon's three forms, mol/kg. */
interface Water {
  h: number;
  co2: number;
  hco3: number;
  co3: number;
}

/** The engine's `SeaFigures`. */
export interface SeaFigures {
  ph: number;
  h_nmol: number;
  h_ratio: number;
  co2_umol: number;
  hco3_umol: number;
  co3_umol: number;
  carbon_umol: number;
  co3_ratio: number;
  carbon_ratio: number;
  omega: number;
  needed_umol: number;
  tip_ppm: number;
}

/** The engine's `Sea.__post_init__`: the same bounds, the same refusals. */
function checkSea(sea: Sea): void {
  if (!(sea.co2_ppm >= LEAST_PPM && sea.co2_ppm <= MOST_PPM)) {
    throw new Error("the air holds 100 to 1500 ppm of carbon dioxide");
  }
  if (!(sea.temp_c >= LEAST_C && sea.temp_c <= MOST_C)) throw new Error("the water has 0 to 30 °C");
}

function constants(tempC: number, salinity: number): Constants {
  const t = tempC + 273.15;
  const s = salinity;
  const root = Math.sqrt(salinity);
  const log = Math.log(t);
  let lnK0 = (93.4517 * 100) / t - 60.2409 + 23.3585 * Math.log(t / 100);
  lnK0 += s * (0.023517 - (0.023656 * t) / 100 + 0.0047036 * (t / 100) ** 2);
  const lgK1 = -3633.86 / t + 61.2172 - 9.6777 * log + 0.011555 * s - 0.0001152 * s * s;
  const lgK2 = -471.78 / t - 25.929 + 3.16967 * log + 0.01781 * s - 0.0001122 * s * s;
  let lnKb = (-8966.9 - 2890.53 * root - 77.942 * s + 1.728 * s * root - 0.0996 * s * s) / t;
  lnKb += 148.0248 + 137.1942 * root + 1.62142 * s;
  lnKb += (-24.4344 - 25.085 * root - 0.2474 * s) * log + 0.053105 * root * t;
  let lnKw = -13847.26 / t + 148.9652 - 23.6521 * log;
  lnKw += (118.67 / t - 5.977 + 1.0495 * log) * root - 0.01615 * s;
  let lgKsp = -171.945 - 0.077993 * t + 2903.293 / t + 71.595 * Math.log10(t);
  lgKsp += (-0.068393 + 0.0017276 * t + 88.135 / t) * root - 0.10018 * s + 0.0059415 * s * root;
  return {
    k0: Math.exp(lnK0),
    k1: 10 ** lgK1,
    k2: 10 ** lgK2,
    kb: Math.exp(lnKb),
    kw: Math.exp(lnKw),
    ksp: 10 ** lgKsp,
  };
}

function waterAt(k: Constants, ph: number): Water {
  const h = 10 ** -ph;
  const borate = (((BORON * SALINITY) / 35) * k.kb) / (k.kb + h);
  const charge = ALKALINITY_UMOL * 1e-6 - borate - k.kw / h + h;
  const hco3 = (charge * h) / (h + 2 * k.k2);
  return { h, co2: (hco3 * h) / k.k1, hco3, co3: (hco3 * k.k2) / h };
}

function solve(k: Constants, tooSour: (water: Water) => boolean): [number, Water] {
  let low = LOW_PH;
  let high = HIGH_PH;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (tooSour(waterAt(k, middle))) low = middle;
    else high = middle;
  }
  return [low, waterAt(k, low)];
}

function neededUmol(k: Constants): number {
  return (1e6 * k.ksp) / ((CALCIUM * SALINITY) / 35);
}

function underAir(k: Constants, co2Ppm: number): [number, Water] {
  const gas = k.k0 * co2Ppm * 1e-6;
  return solve(k, (water) => water.co2 > gas);
}

function tippingPpm(k: Constants): number {
  const enough = neededUmol(k) * 1e-6;
  return (1e6 * solve(k, (water) => water.co3 < enough)[1].co2) / k.k0;
}

const carbon = (water: Water) => water.co2 + water.hco3 + water.co3;

export function figures(sea: Sea): SeaFigures {
  checkSea(sea);
  const k = constants(sea.temp_c, SALINITY);
  const [ph, now] = underAir(k, sea.co2_ppm);
  const before = underAir(k, BEFORE_PPM)[1];
  const needed = neededUmol(k);
  return {
    ph,
    h_nmol: 1e9 * now.h,
    h_ratio: now.h / before.h,
    co2_umol: 1e6 * now.co2,
    hco3_umol: 1e6 * now.hco3,
    co3_umol: 1e6 * now.co3,
    carbon_umol: 1e6 * carbon(now),
    co3_ratio: now.co3 / before.co3,
    carbon_ratio: carbon(now) / carbon(before),
    omega: (1e6 * now.co3) / needed,
    needed_umol: needed,
    tip_ppm: tippingPpm(k),
  };
}
