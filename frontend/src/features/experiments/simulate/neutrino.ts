/**
 * The particle that goes through the earth, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/neutrino_detector.py` — the sun's crowd, the strike on an electron, boron's
 * spectrum, a tank's hits in a day and in each hour, and the wall of lead — held to it by `simulate.test.ts`.
 *
 * Why here: the tank answers the sliders at once and an hour goes by in a second. The draws are the site's Mulberry32
 * (`./stroop`), so a seed gives the same hits here as in the engine. There is no route; a change to the model is made in
 * Python first.
 */

import { draw } from "./stroop";

export type Change = "measured" | "none";
export const CHANGES: Change[] = ["measured", "none"];
type Kind = "electron" | "other";
type Sort = "common" | "line" | "fast";
/** Elements: share of the mass, protons, mean neutrons, molar mass. */
type Matter = [number, number, number, number][];

export const FERMI_MEV2 = 1.1663787e-11;
export const HBARC_MEV_CM = 1.973269804e-11;
export const ELECTRON_MEV = 0.51099895;
export const MEV_J = 1.602176634e-13;
export const AVOGADRO = 6.02214076e23;
export const VECTOR = -0.0397;
export const AXIAL = -0.5064;
export const WEINBERG = 0.2312;
export const SUNLIGHT_W_M2 = 1361.0;
export const HELIUM_MEV = 26.732;
export const NEUTRINO_MEV = 0.59;
export const FLUX: { [sort in Sort]: number } = { common: 6.1e10, line: 4.99e9, fast: 5.25e6 };
export const PP_MOST_MEV = 0.42;
export const LINE_MEV = 0.862;
export const SURVIVE = 0.34;
export const BORON = [
  0.0, 0.003775, 0.01302, 0.02584, 0.040733, 0.056509, 0.072206, 0.087038, 0.100374, 0.111742, 0.120793, 0.127287,
  0.131085, 0.132155, 0.130555, 0.126423, 0.119968, 0.111468, 0.101261, 0.089731, 0.077308, 0.06446, 0.05167, 0.039435,
  0.02824, 0.018544, 0.010741, 0.005138, 0.001843, 0.000478, 9.6e-5, 1.4e-5, 1e-6,
];
export const BORON_STEP_MEV = 0.5;
const PARTS = 5;
const PP_PARTS = 200;
export const WATER_ELECTRONS = 10;
export const WATER_G_MOL = 18.015;
export const LEAD: Matter = [[1.0, 82, 125.2, 207.2]];
export const LEAD_G_CM3 = 11.34;
export const EARTH: Matter = [
  [0.321, 26, 30, 55.845],
  [0.301, 8, 8, 15.999],
  [0.151, 14, 14, 28.085],
  [0.139, 12, 12, 24.305],
  [0.029, 16, 16, 32.06],
  [0.018, 28, 30, 58.693],
  [0.015, 20, 20, 40.078],
  [0.014, 13, 14, 26.982],
];
export const EARTH_G = 5.97e27;
export const EARTH_CM = 6.371e8;
export const LIGHT_YEAR_CM = 9.4607304725808e17;
export const WATER_T = [100.0, 200_000.0];
export const LEAST_MEV = [0.0, 14.0];
export const MOST_HOURS = 720;
export const EXHIBIT_SEED = 1987;
const MOST_SEED = 0xffffffff;
const DAY_S = 86_400;

/** The engine's `Setup`: the water that counts, t, the least energy of an electron that is seen, MeV, and whether the
 *  neutrinos change their kind on the way. */
export interface Setup {
  water_t: number;
  least_mev: number;
  change: Change;
}

/** The engine's `NeutrinoFigures`. */
export interface NeutrinoFigures {
  per_day: number;
  per_day_unchanged: number;
  kept: number;
  alike_flux: number;
  wait_h: number;
  through_per_hit: number;
  widest_deg: number;
}

/** The engine's `Wall`. */
export interface Wall {
  common_half_ly: number;
  fast_half_ly: number;
  earth_strikes: number;
}

const within = (x: number, [low, high]: number[]) => x >= low && x <= high;

function check(setup: Setup): void {
  if (!within(setup.water_t, WATER_T)) throw new Error("the tank holds 100 to 200,000 tonnes of water");
  if (!within(setup.least_mev, LEAST_MEV)) throw new Error("the least energy seen is naught to 14 MeV");
  if (!CHANGES.includes(setup.change)) throw new Error("the neutrinos change as measured, or none does");
}

export function sunFlux(): number {
  return (2 * SUNLIGHT_W_M2) / ((HELIUM_MEV - NEUTRINO_MEV) * MEV_J) / 1e4;
}

/** The PDG's `dσ/dy`, `y = T/E`, integrated from `least/E` to `1/(1 + m/2E)`: the engine's `electron_cm2`. */
function electronCm2(energy: number, kind: Kind, least = 0): number {
  if (energy <= 0) return 0;
  const more = kind === "electron" ? 1 : 0;
  const vector = VECTOR + more;
  const axial = AXIAL + more;
  const low = least / energy;
  const high = 1 / (1 + ELECTRON_MEV / (2 * energy));
  if (low >= high) return 0;
  const left = (vector + axial) ** 2;
  const right = (vector - axial) ** 2;
  const mixed = vector ** 2 - axial ** 2;
  const whole = (y: number) => left * y - (right * (1 - y) ** 3) / 3 - (((mixed * ELECTRON_MEV) / energy) * y * y) / 2;
  const strength = ((FERMI_MEV2 ** 2 * ELECTRON_MEV * energy) / (2 * Math.PI)) * HBARC_MEV_CM ** 2;
  return strength * (whole(high) - whole(low));
}

/** Weights that add up to one. */
function normed(points: [number, number][]): [number, number][] {
  const total = points.reduce((sum, [, w]) => sum + w, 0);
  return points.map(([e, w]) => [e, w / total]);
}

function boron(): [number, number][] {
  const steps = PARTS * (BORON.length - 1);
  return normed(
    Array.from({ length: steps + 1 }, (_, i) => {
      const at = Math.min(BORON.length - 2, Math.floor(i / PARTS));
      const part = i / PARTS - at;
      const weight = BORON[at] * (1 - part) + BORON[at + 1] * part;
      return [(i * BORON_STEP_MEV) / PARTS, i === steps ? weight / 2 : weight];
    }),
  );
}

function common(): [number, number][] {
  return normed(
    Array.from({ length: PP_PARTS - 1 }, (_, k) => {
      const energy = (PP_MOST_MEV * (k + 1)) / PP_PARTS;
      const positron = PP_MOST_MEV - energy + ELECTRON_MEV;
      return [energy, energy ** 2 * positron * Math.sqrt(positron ** 2 - ELECTRON_MEV ** 2)];
    }),
  );
}

function spectrum(sort: Sort): [number, number][] {
  if (sort === "line") return [[LINE_MEV, 1]];
  return sort === "common" ? common() : boron();
}

const meanElectronCm2 = (kind: Kind, least: number) =>
  boron().reduce((sum, [e, w]) => sum + w * electronCm2(e, kind, least), 0);

function widestDeg(least: number): number {
  const most = BORON_STEP_MEV * (BORON.length - 1);
  const cosine = (1 + ELECTRON_MEV / most) * Math.sqrt(least / (least + 2 * ELECTRON_MEV));
  return (Math.acos(Math.min(1, cosine)) * 180) / Math.PI;
}

export function figures(setup: Setup): NeutrinoFigures {
  check(setup);
  const electrons = ((setup.water_t * 1e6) / WATER_G_MOL) * AVOGADRO * WATER_ELECTRONS;
  const own = meanElectronCm2("electron", setup.least_mev);
  const kept = SURVIVE + ((1 - SURVIVE) * meanElectronCm2("other", setup.least_mev)) / own;
  const unchanged = FLUX.fast * electrons * own * DAY_S;
  const per_day = unchanged * (setup.change === "measured" ? kept : 1);
  const side_cm = ((4 * setup.water_t * 1e6) / Math.PI) ** (1 / 3);
  return {
    per_day,
    per_day_unchanged: unchanged,
    kept,
    alike_flux: FLUX.fast * kept,
    wait_h: 24 / per_day,
    through_per_hit: (sunFlux() * side_cm ** 2 * DAY_S) / per_day,
    widest_deg: widestDeg(setup.least_mev),
  };
}

export function hits(perHour: number, seed: number, hour: number): number {
  if (!within(perHour, [0, 100])) throw new Error("naught to 100 hits are due in an hour");
  if (!(Number.isInteger(seed) && within(seed, [0, MOST_SEED]))) {
    throw new Error("a seed is a whole number of 32 bits");
  }
  if (!(Number.isInteger(hour) && within(hour, [0, MOST_HOURS - 1]))) {
    throw new Error(`a run has ${MOST_HOURS} hours`);
  }
  const chance = draw(seed, hour);
  let count = 0;
  let term = Math.exp(-perHour);
  let below = term;
  while (chance >= below && count < 400) {
    count += 1;
    term *= perHour / count;
    below += term;
  }
  return count;
}

/** The cross-section of a gram of matter, cm²/g, nuclei and electrons, for one sort of neutrinos. */
function strikesPerG(sort: Sort, matter: Matter): number {
  const energies = spectrum(sort);
  const square = energies.reduce((sum, [e, w]) => sum + w * e * e, 0);
  const electron = energies.reduce((sum, [e, w]) => sum + w * electronCm2(e, "electron"), 0);
  const strength = (FERMI_MEV2 ** 2 / (4 * Math.PI)) * HBARC_MEV_CM ** 2 * square;
  const grams = matter.reduce((sum, [share]) => sum + share, 0);
  return matter.reduce((sum, [share, protons, neutrons, molar]) => {
    const charge = neutrons - protons * (1 - 4 * WEINBERG);
    return sum + (share / grams / molar) * AVOGADRO * (strength * charge ** 2 + protons * electron);
  }, 0);
}

const halfLy = (sort: Sort) => Math.log(2) / (strikesPerG(sort, LEAD) * LEAD_G_CM3) / LIGHT_YEAR_CM;

export function wall(): Wall {
  const grams = (EARTH_G / ((4 / 3) * Math.PI * EARTH_CM ** 3)) * 2 * EARTH_CM;
  const sorts: Sort[] = ["common", "line", "fast"];
  return {
    common_half_ly: halfLy("common"),
    fast_half_ly: halfLy("fast"),
    earth_strikes: sorts.reduce((sum, sort) => sum + FLUX[sort] * strikesPerG(sort, EARTH) * grams, 0),
  };
}
