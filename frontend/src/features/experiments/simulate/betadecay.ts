/**
 * The energy that was missing, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/beta_spectrum.py` — Fermi's function, the spectrum of a beta decay's electrons,
 * the draws of single decays, the Kurie plot at the spectrum's end and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader lets nuclei decay one by one and changes them at a touch, and the drawings follow at once. A
 * change to the model is made in Python first.
 */

import { draw } from "./stroop";

export type Nucleus = "tritium" | "carbon" | "phosphorus" | "radium";
export type Partner = "alone" | "shared";

const ELECTRON_KEV = 510.99895;
const ALPHA = 7.2973525693e-3;
export const HEAT_KEV = 344.0;
export const HEAT_ERROR_KEV = 40.0;
export const STEPS = 500;
export const MOST_DECAYS = 2000;
const MOST_SEED = 1_000_000;
export const MASS_EV: readonly number[] = [0, 2];

/** The engine's `Beta`: the daughter's charge and mass number, the highest energy, and the measured shape. */
interface Beta {
  z: number;
  a: number;
  end_kev: number;
  c1: number;
  c2: number;
}

export const NUCLEI: Record<Nucleus, Beta> = {
  tritium: { z: 2, a: 3, end_kev: 18.587, c1: 0, c2: 0 },
  carbon: { z: 7, a: 14, end_kev: 156.469, c1: 0, c2: 0 },
  phosphorus: { z: 16, a: 32, end_kev: 1710.63, c1: 0, c2: 0 },
  radium: { z: 84, a: 210, end_kev: 1161.5, c1: -0.4523, c2: 0.056 },
};

/** The engine's `Decay`: the nucleus, whether the electron shares the energy, the neutrino's mass in eV, the draw. */
export interface Decay {
  nucleus: Nucleus;
  partner: Partner;
  mass_ev: number;
  seed: number;
}

/** The engine's `BetaFigures`. */
export interface BetaFigures {
  end_kev: number;
  mean_kev: number;
  missing_kev: number;
  missing: number;
  last_ev: number;
}

/** The engine's `Decay.__post_init__`: the same bounds, the same refusals. */
function checkDecay(d: Decay): void {
  if (!Object.hasOwn(NUCLEI, d.nucleus)) throw new Error("the nucleus is tritium, carbon, phosphorus or radium");
  if (d.partner !== "alone" && d.partner !== "shared") throw new Error("the electron flies alone or shared");
  if (!(Number.isFinite(d.mass_ev) && d.mass_ev >= MASS_EV[0] && d.mass_ev <= MASS_EV[1])) {
    throw new Error("the neutrino's mass is 0 to 2 eV");
  }
  if (!Number.isInteger(d.seed) || d.seed < 1 || d.seed > MOST_SEED) {
    throw new Error(`the seed is a whole number from 1 to ${MOST_SEED}`);
  }
}

function logGamma(real: number, y: number): number {
  let x = real;
  let lifted = 0;
  while (x < 12) {
    lifted += 0.5 * Math.log(x * x + y * y);
    x += 1;
  }
  const r = Math.hypot(x, y);
  const angle = Math.atan2(y, x);
  const series =
    Math.cos(angle) / (12 * r) - Math.cos(3 * angle) / (360 * r ** 3) + Math.cos(5 * angle) / (1260 * r ** 5);
  return (x - 0.5) * Math.log(r) - y * angle - x + 0.5 * Math.log(2 * Math.PI) + series - lifted;
}

function fermi(nucleus: Nucleus, kev: number): number {
  const beta = NUCLEI[nucleus];
  const w = 1 + kev / ELECTRON_KEV;
  const p = Math.sqrt(w * w - 1);
  const gamma = Math.sqrt(1 - (ALPHA * beta.z) ** 2);
  const eta = (ALPHA * beta.z * w) / p;
  const radius = 0.0029 * beta.a ** (1 / 3) + 0.0063 * beta.a ** (-1 / 3) - 0.017 / beta.a;
  const log = (2 * gamma - 2) * Math.log(2 * p * radius) + Math.PI * eta;
  return 4 * Math.exp(log + 2 * logGamma(gamma, eta) - 2 * logGamma(2 * gamma + 1, 0));
}

function room(nucleus: Nucleus, kev: number): number {
  const beta = NUCLEI[nucleus];
  const w = 1 + kev / ELECTRON_KEV;
  return (1 + beta.c1 * w + beta.c2 * w * w) * fermi(nucleus, kev) * Math.sqrt(w * w - 1) * w;
}

const weights = (nucleus: Nucleus): number[] => {
  const end = NUCLEI[nucleus].end_kev;
  return Array.from({ length: STEPS }, (_, k) => {
    const kev = ((k + 0.5) * end) / STEPS;
    return room(nucleus, kev) * (end - kev) ** 2;
  });
};

const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);

export function spectrum(nucleus: Nucleus): number[] {
  const all = weights(nucleus);
  const total = sum(all);
  return all.map((weight) => weight / total);
}

export function energies(decay: Decay, count: number): number[] {
  checkDecay(decay);
  if (!Number.isInteger(count) || count < 0 || count > MOST_DECAYS) {
    throw new Error(`naught to ${MOST_DECAYS} whole decays are counted`);
  }
  const end = NUCLEI[decay.nucleus].end_kev;
  if (decay.partner === "alone") return Array.from({ length: count }, () => end);
  const shares = spectrum(decay.nucleus);
  let upToHere = 0;
  const summed = shares.map((share) => (upToHere += share));
  return Array.from({ length: count }, (_, index) => {
    const chance = draw(decay.seed, index);
    const found = summed.findIndex((upTo) => upTo >= chance);
    const k = found < 0 ? STEPS - 1 : found;
    const within = (chance - (summed[k] - shares[k])) / shares[k];
    return (end / STEPS) * (k + Math.min(1, Math.max(0, within)));
  });
}

export function kurie(massEv: number, belowEv: number): number {
  if (!(Number.isFinite(belowEv) && belowEv >= 0)) throw new Error("the end is looked at from below");
  return belowEv <= massEv ? 0 : Math.sqrt(belowEv * Math.sqrt(belowEv ** 2 - massEv ** 2));
}

export function figures(decay: Decay): BetaFigures {
  checkDecay(decay);
  const end = NUCLEI[decay.nucleus].end_kev;
  if (decay.partner === "alone") {
    return { end_kev: end, mean_kev: end, missing_kev: 0, missing: 0, last_ev: 1 };
  }
  const step = end / STEPS;
  const mean = sum(spectrum(decay.nucleus).map((share, k) => share * (k + 0.5) * step));
  const whole = sum(weights(decay.nucleus)) * step;
  const tip = (Math.max(0, 1 - decay.mass_ev ** 2) ** 1.5 / 3) * 1e-9;
  return {
    end_kev: end,
    mean_kev: mean,
    missing_kev: end - mean,
    missing: 1 - mean / end,
    last_ev: (room(decay.nucleus, end) * tip) / whole,
  };
}
