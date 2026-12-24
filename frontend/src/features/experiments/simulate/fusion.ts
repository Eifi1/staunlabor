/**
 * Why the Sun does not go out, in the browser: the engine's core of a star (`solar_fusion.py`),
 * ported function for function and held to it by `engine-cases.json` (`simulate.test.ts`). The page
 * asks this file, not a route. What the model is and what it leaves out stands in the engine's
 * docstring. Only here, as only the drawing needs them: where a pair turns back (`turnFm`) and the
 * energies of the pairs it shows (`pairKev`).
 */

/** The fine-structure constant; the proton's rest energy, keV, and mass, kg; Boltzmann's constant, keV/K. */
const ALPHA = 7.2973525693e-3;
const PROTON_KEV = 938_272.08816;
const PROTON_KG = 1.67262192369e-27;
const BOLTZMANN_KEV = 8.617333262e-8;
const LIGHT_M_S = 299_792_458;
const KEV_J = 1.602176634e-16;
const YEAR_S = 365.25 * 86_400;
/** The repulsion of two protons, keV·fm, and where they touch, fm. */
export const HILL_KEV_FM = 1439.96448;
export const TOUCH_FM = 1;
/** `2μc²(πα)²` with half a proton's mass. */
export const GAMOW_KEV = PROTON_KEV * (Math.PI * ALPHA) ** 2;

/** The p + p reaction's S-factor, keV·b, and its slope, b; a barn, m²; what one start gives, keV. */
const S0_KEV_B = 4.01e-22;
const S1_B = 4.49e-24;
const BARN_M2 = 1e-28;
export const START_KEV = (26_732 - 590) / 2;

/** As much heat as resting people of the same volume give, W/m³ (Kleiber's rule for 70 kg). */
const PERSON_KG = 70;
const PERSON_W = (70 * PERSON_KG ** 0.75 * 4184) / 86_400;
export const PERSON_W_M3 = (PERSON_W / PERSON_KG) * 1000;

/** The bounds: millions of kelvins, g/cm³, hydrogen's share of the mass. */
export const TEMP_MK = [5, 20] as const;
export const DENSITY_G_CM3 = [10, 200] as const;
export const HYDROGEN = [0.3, 0.75] as const;

/** The average over the energies: this far past the peak, in kT, in so many steps. */
export const REACH_KT = 30;
export const STEPS = 400;

export interface Core {
  /** Millions of kelvins. */
  temp_mk: number;
  density_g_cm3: number;
  /** Hydrogen's share of the mass. */
  hydrogen: number;
}

export interface CoreFigures {
  power_w_m3: number;
  /** How many times as much heat people of the same volume give. */
  person_times: number;
  /** A proton's wait on average, thousands of millions of years. */
  wait_gy: number;
  mean_kev: number;
  peak_kev: number;
  /** One pair in how many gets through the hill at the peak's energy, by the Gamow factor. */
  one_in: number;
  /** The noughts behind the point of the share that would get over the top. */
  noughts: number;
}

const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** Throws what the engine's `Core` refuses. */
function check(core: Core): void {
  if (!within(core.temp_mk, ...TEMP_MK)) throw new RangeError("the core has 5 to 20 million kelvins");
  if (!within(core.density_g_cm3, ...DENSITY_G_CM3)) throw new RangeError("the core has 10 to 200 g/cm³");
  if (!within(core.hydrogen, ...HYDROGEN)) throw new RangeError("the core is 30 to 75 % hydrogen");
}

/** `kT`, keV. */
export function thermalKev(tempMk: number): number {
  if (!(Number.isFinite(tempMk) && tempMk > 0)) throw new RangeError("the gas is warmer than absolute zero");
  return BOLTZMANN_KEV * 1e6 * tempMk;
}

/** The energy it takes to bring two protons this near to each other. */
export function hillKev(distanceFm: number): number {
  if (!(Number.isFinite(distanceFm) && distanceFm > 0)) throw new RangeError("the protons are some way apart");
  return HILL_KEV_FM / distanceFm;
}

/** How near a pair with this energy gets before it turns back. */
export function turnFm(energyKev: number): number {
  if (!(Number.isFinite(energyKev) && energyKev > 0)) throw new RangeError("the pair has some energy");
  return HILL_KEV_FM / energyKev;
}

/** The Gamow factor `exp(−√(E_G/E))`. */
export function through(energyKev: number): number {
  return energyKev > 0 ? Math.exp(-Math.sqrt(GAMOW_KEV / energyKev)) : 0;
}

/** The share of the pairs with this energy, per keV. */
export function fast(energyKev: number, ktKev: number): number {
  const x = energyKev / ktKev;
  return ((2 / Math.sqrt(Math.PI)) * Math.sqrt(x) * Math.exp(-x)) / ktKev;
}

/** The Gamow peak: the energy most of the fusing pairs have. */
export function peakKev(ktKev: number): number {
  return Math.cbrt(GAMOW_KEV * (ktKev / 2) ** 2);
}

/** How often pairs of this energy fuse against those at the peak. */
export function window(energyKev: number, ktKev: number): number {
  const top = peakKev(ktKev);
  return (through(energyKev) / through(top)) * Math.exp((top - energyKev) / ktKev);
}

/** The power of ten of the share of pairs above the hill's top. */
function classicLog10(ktKev: number): number {
  const x = hillKev(TOUCH_FM) / ktKev;
  return (Math.log((2 / Math.sqrt(Math.PI)) * Math.sqrt(x)) - x) / Math.log(10);
}

/** `⟨σv⟩` of p + p, m³/s, by Simpson's rule. */
function sigmaV(ktKev: number): number {
  const h = (peakKev(ktKev) + REACH_KT * ktKev) / STEPS;
  let total = 0;
  for (let i = 1; i <= STEPS; i++) {
    const energy = i * h;
    const weight = i === STEPS ? 1 : i % 2 ? 4 : 2;
    total += weight * (S0_KEV_B + S1_B * energy) * through(energy) * Math.exp(-energy / ktKev);
  }
  const speed = LIGHT_M_S * Math.sqrt(16 / (Math.PI * PROTON_KEV));
  return ((speed * ktKev ** -1.5 * total * h) / 3) * BARN_M2;
}

/** The energy of the page's `k`-th pair: spread as in the gas, the same list every time. */
export function pairKev(ktKev: number, k: number): number {
  const part = (root: number) => {
    const x = (k + 1) * Math.sqrt(root);
    return x - Math.floor(x);
  };
  return ktKev * (-Math.log(part(2)) - Math.log(part(3)) * Math.cos(2 * Math.PI * part(5)) ** 2);
}

/** The page's numbers for one core. */
export function figures(core: Core): CoreFigures {
  check(core);
  const kt = thermalKev(core.temp_mk);
  const protons = (core.density_g_cm3 * 1000 * core.hydrogen) / PROTON_KG;
  const each = protons * sigmaV(kt);
  const power = ((protons * each) / 2) * START_KEV * KEV_J;
  return {
    power_w_m3: power,
    person_times: PERSON_W_M3 / power,
    wait_gy: 1 / each / YEAR_S / 1e9,
    mean_kev: 1.5 * kt,
    peak_kev: peakKev(kt),
    one_in: 1 / through(peakKev(kt)),
    noughts: Math.floor(-classicLog10(kt)),
  };
}
