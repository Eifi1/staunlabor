/**
 * Matter out of light, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/pair_production.py`: what a photon's energy
 * pays for, how the two new particles bend in a magnetic field, what the nucleus takes, and how many photons make a pair in a centimetre of metal;
 * held to it by `simulate.test.ts`.
 *
 * Why here: the tracks, the account and the count follow the sliders at once. A change to the model is made in Python first.
 */

export const REST_MEV = 0.51099895069;
const HC_MEV_PM = 1.23984198;
const BEND = 299.792458;
const UNIT_MEV = 931.494;
const AVOGADRO_BARN = 0.602214076;

export const PHOTON_MEV: readonly [number, number] = [0.5, 20];
export const SHARE_PCT: readonly [number, number] = [0, 100];
export const FIELD_T: readonly [number, number] = [0.02, 0.3];

/** The energies of NIST's table, MeV; pairs from the fifth on. */
const ENERGIES: readonly number[] = [0.5, 0.6, 0.8, 1, 1.1, 1.25, 1.5, 2, 2.614, 3, 4, 5, 6, 8, 10, 15, 20];
const FIRST_PAIR = 4;

export type MetalName = "aluminium" | "copper" | "lead";

interface Metal {
  mass: number;
  density: number;
  pairs: readonly number[];
  other: readonly number[];
}

const METALS: Record<MetalName, Metal> = {
  aluminium: {
    mass: 26.9815385,
    density: 2.699,
    pairs: [
      1.845e-6, 3.134e-5, 0.0001708, 0.0006747, 0.0014395, 0.00193, 0.00315, 0.004249, 0.005244, 0.006941, 0.008338,
      0.01096, 0.01286,
    ],
    other: [
      0.08388, 0.07762, 0.06818, 0.06132, 0.0585, 0.05483, 0.04983, 0.04253, 0.0364, 0.03346, 0.0279, 0.02411, 0.02131,
      0.01743, 0.01484, 0.01099, 0.008818,
    ],
  },
  copper: {
    mass: 63.546,
    density: 8.96,
    pairs: [
      5.137e-6, 8.02e-5, 0.0004024, 0.001511, 0.0031413, 0.004169, 0.006663, 0.008877, 0.01086, 0.0142, 0.01695,
      0.02205, 0.02572,
    ],
    other: [
      0.08156, 0.07481, 0.06524, 0.05848, 0.05572, 0.0522, 0.0474, 0.0404, 0.03454, 0.03176, 0.02649, 0.02287, 0.0202,
      0.01653, 0.01407, 0.01042, 0.008359,
    ],
  },
  lead: {
    mass: 207.2,
    density: 11.35,
    pairs: [
      2.393e-5, 0.0003781, 0.001806, 0.00545, 0.009618, 0.01193, 0.01716, 0.02156, 0.02535, 0.03171, 0.03698, 0.04722,
      0.05457,
    ],
    other: [
      0.1499, 0.1167, 0.08408, 0.06803, 0.0627, 0.05644, 0.04907, 0.03985, 0.03311, 0.03007, 0.02462, 0.02104, 0.01847,
      0.01499, 0.01271, 0.009345, 0.007478,
    ],
  },
};

/** The engine's `Setup`. */
export interface Setup {
  photon_mev: number;
  share_pct: number;
  field_t: number;
  metal: MetalName;
}

/** The engine's `Flyer`. */
export interface Flyer {
  kinetic_mev: number;
  momentum: number;
  radius_cm: number;
}

/** The engine's `Pair`. */
interface Pair {
  positron: Flyer;
  electron: Flyer;
  carried: number;
  nucleus_momentum: number;
  nucleus_ev: number;
}

/** The engine's `PairFigures`. */
export interface PairFigures {
  wavelength_pm: number;
  motion_mev: number;
  pair: Pair | null;
  pairs_in_1000: number;
  other_in_1000: number;
  barn: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.keys(METALS).includes(s.metal)) throw new Error("the metal is aluminium, copper or lead");
  const bounds: [string, number, readonly [number, number]][] = [
    ["the photon's energy, MeV,", s.photon_mev, PHOTON_MEV],
    ["the positron's share, %,", s.share_pct, SHARE_PCT],
    ["the field, T,", s.field_t, FIELD_T],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

/** `values` at `energy`, straight between the table's energies in both logarithms; below the first the first. */
function between(energy: number, energies: readonly number[], values: readonly number[]): number {
  if (energy <= energies[0]) return values[0];
  const k = energies.findIndex((end) => energy <= end) - 1;
  const along = Math.log(energy / energies[k]) / Math.log(energies[k + 1] / energies[k]);
  return values[k] * (values[k + 1] / values[k]) ** along;
}

/** `(1 − 2mc²/E)³`, naught up to the threshold. */
const onset = (energy: number) => Math.max(0, 1 - (2 * REST_MEV) / energy) ** 3;

function flyer(kinetic: number, field: number): Flyer {
  const momentum = Math.sqrt(kinetic * (kinetic + 2 * REST_MEV));
  return { kinetic_mev: kinetic, momentum, radius_cm: (100 * momentum) / (BEND * field) };
}

function pairOf(s: Setup, motion: number): Pair {
  const positron = flyer((motion * s.share_pct) / 100, s.field_t);
  const electron = flyer(motion * (1 - s.share_pct / 100), s.field_t);
  const together = positron.momentum + electron.momentum;
  const left = s.photon_mev - together;
  return {
    positron,
    electron,
    carried: together / s.photon_mev,
    nucleus_momentum: left,
    nucleus_ev: (1e6 * left ** 2) / (2 * METALS[s.metal].mass * UNIT_MEV),
  };
}

/** The page's numbers for `s`. */
export function figures(s: Setup): PairFigures {
  checkSetup(s);
  const energy = s.photon_mev;
  const metal = METALS[s.metal];
  const motion = energy - 2 * REST_MEV;
  const grid = ENERGIES.slice(FIRST_PAIR);
  const even = grid.map((at, k) => metal.pairs[k] / onset(at));
  const intoPairs = between(energy, grid, even) * onset(energy);
  const other = between(energy, ENERGIES, metal.other);
  const met = 1000 * -Math.expm1(-(intoPairs + other) * metal.density);
  return {
    wavelength_pm: HC_MEV_PM / energy,
    motion_mev: motion,
    pair: motion > 0 ? pairOf(s, motion) : null,
    pairs_in_1000: (met * intoPairs) / (intoPairs + other),
    other_in_1000: (met * other) / (intoPairs + other),
    barn: (intoPairs * metal.mass) / AVOGADRO_BARN,
  };
}
