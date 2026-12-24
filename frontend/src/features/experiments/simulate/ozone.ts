/**
 * The port of the thin shield (`ozone_cycle.py`): the ozone over the ground in sixty layers
 * of a kilometre, made and unmade by the sun's ultraviolet (Chapman's four reactions, with
 * nitrogen oxides, the rising air and chlorine), and the light it lets through. Held to the
 * engine by `simulate.test.ts`; the sources and what is left out stand there.
 */

export type Air = "oxygen" | "real";

/** What the page sets: the engine's `Sky`. */
export interface Sky {
  air: Air;
  chlorine_ppb: number;
  sun_deg: number;
}

/** The engine's `ShieldFigures`. */
export interface ShieldFigures {
  du: number;
  mm: number;
  grams_m2: number;
  peak_km: number;
  peak_cm3: number;
  cover: number;
  rays: number[];
  bare_times: number;
  per_percent: number;
  taken_40: number;
  taken: number;
  split_s: number;
  rejoin_s: number;
  made_du: number;
  clo_day: number;
  atom_year: number;
}

const K_B = 1.380649e-23;
const PLANCK = 6.62607015e-34;
const LIGHT_M_S = 299_792_458.0;
export const DOBSON = 2.68678e16;
const OZONE_G = 47.9982 / 6.02214076e23;

export const LAYERS = 60;
export const LAYER_CM = 1e5;
export const MARK_LAYER = 20;
const TROPOPAUSE_KM = 11.0;
const OXYGEN_SHARE = 0.20948;
const DAY_S = 86_400.0;
const LIT = 0.5;
const LIFT_DAYS = 91.3125;

type Rate = readonly [number, number];
const RATE_OZONE: Rate = [8.0e-12, 2060.0];
const RATE_CLO: Rate = [2.8e-11, -85.0];
const RATE_NO2: Rate = [5.1e-12, -210.0];
const RATE_JOIN: Rate = [6.0e-34, 2.4];

const STANDARD: readonly (readonly [number, number, number])[] = [
  [0, 288.15, -6.5],
  [11, 216.65, 0],
  [20, 216.65, 1],
  [32, 228.65, 2.8],
  [47, 270.65, 0],
  [51, 270.65, -2.8],
];
const SEA_PA = 101_325.0;
const G0 = 9.80665;
const AIR_KG_MOL = 0.0289644;
const GAS_R = 8.31432;
const AVOGADRO = 6.02214076e23;

const NO2: readonly Rate[] = [
  [10.0, 0.2],
  [35.0, 5.0],
];
const CLO_SHARE: readonly Rate[] = [
  [20, 0],
  [25, 0.02],
  [30, 0.05],
  [35, 0.1],
  [40, 0.19],
  [45, 0.15],
  [50, 0.075],
  [55, 0.04],
  [60, 0.03],
];
export const CHLORINE_2020 = 3.24;
export const CHLORINE_1993 = 3.66;

/** The band's lower edge in nm, ozone's cross section in 1e-20 cm², the sun's mW/m² in it. */
const BANDS: readonly (readonly [number, number, number])[] = [
  [204.082, 36.2, 20.84],
  [206.186, 43.2, 23.8],
  [208.333, 54.2, 41.46],
  [210.526, 69.6, 69.12],
  [212.766, 90.6, 78.11],
  [215.054, 119, 72.05],
  [217.391, 155, 94.11],
  [219.78, 201, 97.96],
  [222.222, 256, 132.7],
  [224.719, 323, 108.6],
  [227.273, 403, 113],
  [229.885, 492, 127.9],
  [232.558, 589, 101.7],
  [235.294, 692, 125.8],
  [238.095, 799, 105.4],
  [240.964, 905, 162.5],
  [243.902, 995, 147.8],
  [246.914, 1074, 150.6],
  [250, 1116, 143.4],
  [253.165, 1136, 198.8],
  [256.41, 1105, 373.1],
  [259.74, 1047, 294.1],
  [263.158, 952, 772.5],
  [266.667, 823, 835.4],
  [270.27, 681, 781.6],
  [273.973, 531, 727],
  [277.778, 391, 482.5],
  [281.69, 271, 972.9],
  [285.714, 175, 1439],
  [289.855, 105, 2295],
  [294.118, 59.4, 2228],
  [298.507, 40.7, 484.4],
  [299.5, 35.1, 395],
  [300.5, 30.5, 482.7],
  [301.5, 26.9, 422.5],
  [302.5, 22.9, 625.6],
  [303.5, 20.6, 597.6],
  [304.5, 17.3, 677.5],
  [305.5, 15.6, 553.2],
  [306.5, 13.3, 610.1],
  [307.5, 11.5, 612.1],
  [308.5, 10.4, 579.6],
  [309.5, 8.5, 548.7],
  [310.5, 7.76, 665.4],
  [311.5, 6.53, 659.5],
  [312.5, 5.62, 648.5],
  [313.5, 5.05, 659.1],
  [314.5, 4.08, 626.5],
  [315.5, 3.82, 597.3],
  [316.5, 3.11, 676.2],
  [317.5, 2.94, 681.4],
  [318.5, 2.11, 659.8],
  [319.5, 2.41, 722.7],
  [320.5, 1.43, 718.1],
  [321.5, 1.57, 1321],
  [323.5, 1.02, 1481],
  [325.5, 0.658, 1839],
  [327.5, 0.483, 4777],
  [332.5, 0.204, 4453],
  [337.5, 0.0797, 4704],
];
const BANDS_END_NM = 342.5;
const FAR_SPLIT = 3.519e-4;
const FAR_BURN = 0.02308;
const OXYGEN_FROM_NM = 205;
/** Oxygen's cross section in 1e-24 cm² from 205 nm on, one a nanometre. */
const OXYGEN_CROSS = [
  7.35, 7.13, 7.05, 6.86, 6.68, 6.51, 6.24, 6.05, 5.89, 5.72, 5.59, 5.35, 5.13, 4.88, 4.64, 4.46, 4.26, 4.09, 3.89,
  3.67, 3.45, 3.21, 2.98, 2.77, 2.63, 2.43, 2.25, 2.1, 1.94, 1.78, 1.63, 1.48, 1.34, 1.22, 1.1, 1.01, 0.88, 0.81, 0.39,
  0.13, 0.05,
];
export const RAYS_NM = [255.0, 300.0, 340.0];
const BURN_FROM_NM = 250.0;

export const CHLORINE_PPB: readonly [number, number] = [0.0, 20.0];
export const SUN_DEG: readonly [number, number] = [10.0, 90.0];
const MOST_DU = 2000.0;
const SETTLED = 1e-12;
const ROUNDS = 400;

interface Layer {
  km: number;
  air: number;
  oxygen: number;
  above: number;
  atom_s: number;
  k_ozone: number;
  k_clo: number;
  nitrogen: number;
  clo: number;
}

/** A band's photons per cm² and second, oxygen's and ozone's cross sections in cm², its reddening power in W/m². */
type Band = readonly [number, number, number, number];

function checkSky(sky: Sky): void {
  if (sky.air !== "oxygen" && sky.air !== "real") throw new Error("the air is oxygen alone or the real mixture");
  if (!(sky.chlorine_ppb >= CHLORINE_PPB[0] && sky.chlorine_ppb <= CHLORINE_PPB[1])) {
    throw new Error("the chlorine is naught to 20 parts per billion");
  }
  if (!(sky.sun_deg >= SUN_DEG[0] && sky.sun_deg <= SUN_DEG[1])) {
    throw new Error("the sun stands 10 to 90 degrees above the horizon");
  }
}

function checkOzone(ozone: readonly number[]): void {
  if (ozone.length !== LAYERS || !ozone.every((x) => x >= 0 && x < Infinity)) {
    throw new Error("the ozone is one number of naught or more for each of the 60 layers");
  }
}

function standardAir(km: number): [number, number] {
  let pressure = SEA_PA;
  const pull = ((G0 * AIR_KG_MOL) / GAS_R) * 1000;
  for (let k = 0; ; k += 1) {
    const [foot, kelvin, lapse] = STANDARD[k];
    const end = k + 1 < STANDARD.length ? STANDARD[k + 1][0] : LAYERS;
    const rise = Math.min(km, end) - foot;
    const there = kelvin + lapse * rise;
    pressure *= lapse === 0 ? Math.exp((-pull * rise) / kelvin) : (kelvin / there) ** (pull / lapse);
    if (km <= end) return [there, pressure];
  }
}

const arrhenius = ([a, e]: Rate, kelvin: number) => a * Math.exp(-e / kelvin);

function between(points: readonly Rate[], at: number): number {
  if (at <= points[0][0]) return points[0][1];
  for (let k = 1; k < points.length; k += 1) {
    const [x0, y0] = points[k - 1];
    const [x1, y1] = points[k];
    if (at <= x1) return y0 + ((y1 - y0) * (at - x0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}

/** Every layer at its middle, from the top down, with all that no setting changes. */
const COLUMN: readonly Layer[] = Array.from({ length: LAYERS }, (_, k) => {
  const km = LAYERS - k - 0.5;
  const [kelvin, pascal] = standardAir(km);
  const air = pascal / (K_B * kelvin) / 1e6;
  const no2 = km > TROPOPAUSE_KM ? between(NO2, km) * 1e-9 * air : 0;
  return {
    km,
    air,
    oxygen: OXYGEN_SHARE * air,
    above: (OXYGEN_SHARE * pascal) / ((G0 * AIR_KG_MOL) / AVOGADRO) / 1e4,
    atom_s: 1 / (RATE_JOIN[0] * (kelvin / 300) ** -RATE_JOIN[1] * OXYGEN_SHARE * air * air),
    k_ozone: arrhenius(RATE_OZONE, kelvin),
    k_clo: arrhenius(RATE_CLO, kelvin),
    nitrogen: 2 * arrhenius(RATE_NO2, kelvin) * no2,
    clo: between(CLO_SHARE, km) * 1e-9 * air,
  };
});

function oxygenCross(nm: number): number {
  const at = Math.max(nm - OXYGEN_FROM_NM, 0);
  const k = Math.floor(at);
  if (k >= OXYGEN_CROSS.length - 1) return 0;
  return (OXYGEN_CROSS[k] + (OXYGEN_CROSS[k + 1] - OXYGEN_CROSS[k]) * (at - k)) * 1e-24;
}

function reddening(nm: number): number {
  if (nm <= 298) return 1;
  return nm <= 328 ? 10 ** (0.094 * (298 - nm)) : 10 ** (0.015 * (140 - nm));
}

const LIGHT: readonly Band[] = BANDS.map(([low, cross, milliwatt], k) => {
  const nm = (low + (k + 1 < BANDS.length ? BANDS[k + 1][0] : BANDS_END_NM)) / 2;
  const photons = ((milliwatt / 1000) * nm * 1e-9) / (PLANCK * LIGHT_M_S) / 1e4;
  return [photons, oxygenCross(nm), cross * 1e-20, low >= BURN_FROM_NM ? (milliwatt / 1000) * reddening(nm) : 0];
});

/** `J1` and `J3`: the oxygen and the ozone molecules split a second, of one. */
function splitting(oxygenAbove: number, ozoneAbove: number): [number, number] {
  let jOxygen = 0;
  let jOzone = FAR_SPLIT;
  for (const [photons, oxygen, ozone] of LIGHT) {
    const light = photons * Math.exp(-oxygen * oxygenAbove - ozone * ozoneAbove);
    jOxygen += light * oxygen;
    jOzone += light * ozone;
  }
  return [jOxygen, jOzone];
}

/** A layer's `dx/dt = made - loss x - meet x^2`, per second. */
function terms(layer: Layer, sky: Sky, ozoneAbove: number): [number, number, number] {
  const [jOxygen, jOzone] = splitting(layer.above, ozoneAbove);
  const atoms = jOzone * layer.atom_s * LIT;
  const real = sky.air === "real";
  const catalysts = 2 * layer.k_clo * layer.clo * sky.chlorine_ppb + (real ? layer.nitrogen : 0);
  const lifted = real ? 1 / (LIFT_DAYS * DAY_S) : 0;
  return [2 * jOxygen * layer.oxygen * LIT, catalysts * atoms + lifted, 2 * layer.k_ozone * atoms];
}

/** The ozone of every layer, molecules per cm3 from the top down, once made and lost agree. */
export function balance(sky: Sky): number[] {
  checkSky(sky);
  let above = 0;
  let x = 1e9;
  return COLUMN.map((layer) => {
    for (let round = 0; round < ROUNDS; round += 1) {
      const [made, loss, meet] = terms(layer, sky, above + (x * LAYER_CM) / 2);
      const found = (2 * made) / (loss + Math.sqrt(loss * loss + 4 * made * meet));
      const settled = Math.abs(found - x) <= SETTLED * x;
      x = Math.sqrt(x * found);
      if (settled) break;
    }
    above += x * LAYER_CM;
    return x;
  });
}

/** The column `days` later, each layer by its equation's exact solution under the light it has now. */
export function step(sky: Sky, ozone: readonly number[], days: number): number[] {
  checkSky(sky);
  checkOzone(ozone);
  if (!(days > 0 && days <= 100)) throw new Error("a step is more than naught and at most 100 days");
  let above = 0;
  return COLUMN.map((layer, k) => {
    const x = ozone[k];
    const [made, loss, meet] = terms(layer, sky, above + (x * LAYER_CM) / 2);
    const root = Math.sqrt(loss * loss + 4 * made * meet);
    const grown = Math.tanh((root * days * DAY_S) / 2);
    const after = (x * root + (2 * made - loss * x) * grown) / (root + (2 * meet * x + loss) * grown);
    above += after * LAYER_CM;
    return after;
  });
}

function dobson(ozone: readonly number[]): number {
  return (ozone.reduce((sum, x) => sum + x, 0) * LAYER_CM) / DOBSON;
}

function crossSection(nm: number): number {
  let cross = 0;
  for (const [low, value] of BANDS) if (low <= nm) cross = value;
  return cross * 1e-20;
}

const sine = (deg: number) => Math.sin((deg * Math.PI) / 180);

/** The share of a ray of `nm` that comes through `du` with the sun at `sunDeg`. */
export function passed(nm: number, du: number, sunDeg: number): number {
  return Math.exp((-crossSection(nm) * du * DOBSON) / sine(sunDeg));
}

/** The reddening power of the direct sunlight under `du`, in W per m2 of level ground. */
function burn(du: number, sunDeg: number): number {
  if (!(du >= 0 && du <= MOST_DU)) throw new Error("a shield is naught to 2000 Dobson units");
  const slant = (du * DOBSON) / sine(sunDeg);
  return sine(sunDeg) * LIGHT.reduce((sum, [, , ozone, power]) => sum + power * Math.exp(-ozone * slant), FAR_BURN);
}

/** What the sun makes in a day (Dobson units); each layer's share split a second and a ClO's cost a day. */
function course(ozone: readonly number[]): { made: number; split: number[]; cost: number[] } {
  let made = 0;
  let above = 0;
  const split: number[] = [];
  const cost: number[] = [];
  COLUMN.forEach((layer, k) => {
    const [jOxygen, jOzone] = splitting(layer.above, above + (ozone[k] * LAYER_CM) / 2);
    made += 2 * jOxygen * layer.oxygen * LIT * DAY_S;
    split.push(jOzone);
    cost.push(2 * layer.k_clo * jOzone * layer.atom_s * ozone[k] * LIT * DAY_S);
    above += ozone[k] * LAYER_CM;
  });
  return { made: (made * LAYER_CM) / DOBSON, split, cost };
}

/** What an atom of the stratosphere's chlorine costs in a year, whatever it is bound in. */
function atomYear(cost: readonly number[]): number {
  let lost = 0;
  let chlorine = 0;
  COLUMN.forEach((layer, k) => {
    if (layer.km <= TROPOPAUSE_KM) return;
    lost += cost[k] * layer.clo;
    chlorine += layer.air * 1e-9;
  });
  return (365.25 * lost) / chlorine;
}

/** The page's figures for the column `ozone`; `settled` and `clean` are the balances with and without the chlorine. */
export function figures(
  sky: Sky,
  settled: readonly number[] = balance(sky),
  clean: readonly number[] = balance({ ...sky, chlorine_ppb: 0 }),
  ozone: readonly number[] = settled,
): ShieldFigures {
  checkSky(sky);
  checkOzone(ozone);
  const du = dobson(ozone);
  const most = Math.max(...ozone);
  const burning = burn(du, sky.sun_deg);
  const { made, split, cost } = course(ozone);
  return {
    du,
    mm: du / 100,
    grams_m2: du * DOBSON * 1e4 * OZONE_G,
    peak_km: COLUMN[ozone.indexOf(most)].km,
    peak_cm3: most,
    cover: crossSection(RAYS_NM[0]) * du * DOBSON,
    rays: RAYS_NM.map((nm) => passed(nm, du, sky.sun_deg)),
    bare_times: burn(0, sky.sun_deg) / burning,
    per_percent: 100 * (burn(0.99 * du, sky.sun_deg) / burning - 1),
    taken_40: 100 * (1 - settled[MARK_LAYER] / clean[MARK_LAYER]),
    taken: 100 * (1 - dobson(settled) / dobson(clean)),
    split_s: 1 / split[MARK_LAYER],
    rejoin_s: COLUMN[MARK_LAYER].atom_s,
    made_du: made,
    clo_day: cost[MARK_LAYER],
    atom_year: atomYear(cost),
  };
}
