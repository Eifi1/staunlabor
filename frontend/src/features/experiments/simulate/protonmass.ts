/**
 * Mass that is not in the parts, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/quark_masses.py`,
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader takes a thing apart and sets its mass, and the scales answer at once. No time loop: masses are added.
 * Not ported: the page's start, which the page takes from the defaults, and the energy of a particle shut in a ball, which only a check
 * case works out. A change to the model is made in Python first.
 */

const U_KG = 1.66053906892e-27;
const U_MEV = 931.49410372;
const PROTON_U = 1.0072764665789;
const NEUTRON_U = 1.00866491606;
const ELECTRON_U = 5.485799090441e-4;

const UP_MEV = 2.16;
const DOWN_MEV = 4.7;
const QUARK_ERROR_MEV = 0.07;

/** Each element's most common isotope: protons, nucleons, the atom's mass, u. */
const ATOMS: Record<string, readonly [number, number, number]> = {
  H: [1, 1, 1.007825031898],
  C: [6, 12, 12.0],
  N: [7, 14, 14.00307400425],
  O: [8, 16, 15.99491461926],
  P: [15, 31, 30.97376199768],
  Ca: [20, 40, 39.96259085],
  Fe: [26, 56, 55.934935537],
  Au: [79, 197, 196.966570103],
};

export type Thing = "body" | "water" | "iron" | "gold";
export type Stage = "whole" | "atoms" | "nucleons" | "quarks";

/** What each thing is made of, parts by mass. */
export const THINGS: Record<Thing, Record<string, number>> = {
  body: { O: 65.0, C: 18.5, H: 9.5, N: 2.6, Ca: 1.3, P: 0.6 },
  water: { O: ATOMS.O[2], H: 2 * ATOMS.H[2] },
  iron: { Fe: 1.0 },
  gold: { Au: 1.0 },
};
export const STAGES: readonly Stage[] = ["whole", "atoms", "nucleons", "quarks"];
export const MASS_KG: readonly [number, number] = [0.5, 150.0];

/** The proton's mass by its parts, per cent, and what each may be off by. */
export const PARTS_PCT: readonly number[] = [9.0, 32.0, 36.0, 23.0];
const PARTS_ERROR_PCT: readonly number[] = [2.2, 5.7, 6.4, 1.4];

/** The engine's `Setup`: the thing, its mass, kg, and how far it is taken apart. */
export interface Setup {
  thing: Thing;
  mass_kg: number;
  stage: Stage;
}

/** The engine's `ProtonmassFigures`. */
export interface ProtonmassFigures {
  atoms: number;
  protons: number;
  neutrons: number;
  shown_kg: number;
  gained_kg: number;
  quark_kg: number;
  quark_error_kg: number;
  electron_kg: number;
  missing_kg: number;
  missing_share: number;
  parts_kg: number[];
  parts_error_kg: number[];
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  if (!Object.hasOwn(THINGS, s.thing)) throw new Error(`the thing is one of ${Object.keys(THINGS).join(", ")}`);
  if (!STAGES.includes(s.stage)) throw new Error(`the stage is one of ${STAGES.join(", ")}`);
  if (!(s.mass_kg >= MASS_KG[0] && s.mass_kg <= MASS_KG[1]))
    throw new Error(`the mass, kg, is ${MASS_KG[0]} to ${MASS_KG[1]}`);
}

/** The masses of so many up and down quarks added up, MeV/c². */
const quarksMev = (up: number, down: number) => up * UP_MEV + down * DOWN_MEV;

export function figures(s: Setup): ProtonmassFigures {
  check(s);
  const recipe = Object.entries(THINGS[s.thing]);
  const whole = recipe.reduce((sum, [, part]) => sum + part, 0);
  let atoms = 0;
  let protons = 0;
  let neutrons = 0;
  for (const [element, part] of recipe) {
    const [z, a, massU] = ATOMS[element];
    const count = (s.mass_kg * part) / whole / (massU * U_KG);
    atoms += count;
    protons += count * z;
    neutrons += count * (a - z);
  }
  const electronKg = protons * ELECTRON_U * U_KG;
  const nucleonsKg = (protons * PROTON_U + neutrons * NEUTRON_U) * U_KG + electronKg;
  const quarkKg = ((protons * quarksMev(2, 1) + neutrons * quarksMev(1, 2)) / U_MEV) * U_KG;
  const looseKg = quarkKg + electronKg;
  const shown: Record<Stage, number> = { whole: s.mass_kg, atoms: s.mass_kg, nucleons: nucleonsKg, quarks: looseKg };
  return {
    atoms,
    protons,
    neutrons,
    shown_kg: shown[s.stage],
    gained_kg: nucleonsKg - s.mass_kg,
    quark_kg: quarkKg,
    // Both quarks off the same way, the worst there is.
    quark_error_kg: (((protons + neutrons) * 3 * QUARK_ERROR_MEV) / U_MEV) * U_KG,
    electron_kg: electronKg,
    missing_kg: s.mass_kg - looseKg,
    missing_share: 1 - looseKg / s.mass_kg,
    parts_kg: PARTS_PCT.map((pct) => (s.mass_kg * pct) / 100),
    parts_error_kg: PARTS_ERROR_PCT.map((pct) => (s.mass_kg * pct) / 100),
  };
}
