/**
 * One gram of antimatter, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/annihilation_energy.py`: what comes out when
 * antimatter meets as much matter, what it comes out as, how long the electricity would run a lamp and a city, and what making it takes; held to it
 * by `simulate.test.ts`.
 *
 * Why here: the bars and the times follow the sliders at once. A change to the model is made in Python first.
 */

const LIGHT_M_S = 299792458;
const MEV_J = 1.602176634e-13;
const ELECTRON_KG = 9.1093837015e-31;
export const PROTON_KG = 1.67262192369e-27;
const HYDROGEN_KG = 1.6735328e-27;

const CHARGED = 3.05;
const NEUTRAL = 1.93;
const INTO_NEUTRINOS = 0.22 + (2 / 3) * 0.78;

const LAMP_W = 100;
const CITY_W = 2700e9 / (366 * 24);

const MAKING = 1e9;
export const FACTORY_PER_H = 4e8;
export const HOURS_A_YEAR = 365.25 * 24;

export const POWER: readonly [number, number] = [-12, 0];
export const TURNED_PCT: readonly [number, number] = [10, 100];

export type Kind = "positrons" | "antihydrogen";
const PARTICLE_KG: Record<Kind, number> = { positrons: ELECTRON_KG, antihydrogen: HYDROGEN_KG };

/** The engine's `Setup`. */
export interface Setup {
  power: number;
  kind: Kind;
  turned_pct: number;
}

/** The engine's `AntimatterFigures`. */
export interface AntimatterFigures {
  mass_g: number;
  meeting_mev: number;
  energy_j: number;
  gamma_j: number;
  electrons_j: number;
  neutrinos_j: number;
  electric_j: number;
  lamp_s: number;
  city_s: number;
  making_j: number;
  factory_years: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.keys(PARTICLE_KG).includes(s.kind)) throw new Error("the antimatter is positrons or antihydrogen");
  const bounds: [string, number, readonly [number, number]][] = [
    ["the mass, as a power of ten of a gram,", s.power, POWER],
    ["the share turned into electricity, %,", s.turned_pct, TURNED_PCT],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

/** The page's numbers for `s`. */
export function figures(s: Setup): AntimatterFigures {
  checkSetup(s);
  const mass = 10 ** s.power;
  const own = (mass / 1000) * LIGHT_M_S ** 2;
  const energy = 2 * own;
  const charged = s.kind === "antihydrogen" ? CHARGED / (CHARGED + NEUTRAL) : 0;
  const neutrinos = energy * charged * INTO_NEUTRINOS;
  const electric = ((energy - neutrinos) * s.turned_pct) / 100;
  return {
    mass_g: mass,
    meeting_mev: (2 * PARTICLE_KG[s.kind] * LIGHT_M_S ** 2) / MEV_J,
    energy_j: energy,
    gamma_j: energy * (1 - charged),
    electrons_j: energy * charged * (1 - INTO_NEUTRINOS),
    neutrinos_j: neutrinos,
    electric_j: electric,
    lamp_s: electric / LAMP_W,
    city_s: electric / CITY_W,
    making_j: MAKING * own,
    factory_years: mass / (1000 * PROTON_KG * FACTORY_PER_H * HOURS_A_YEAR),
  };
}
