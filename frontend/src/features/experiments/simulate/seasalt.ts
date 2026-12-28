/**
 * Where the sea's salt comes from, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/ocean_salt.py`: the seven ions
 * that rivers bring, how long each stays in the sea, what a litre of the sea holds after a time, what comes and what leaves in a year, and the
 * age Joly's rule reads off the sodium; held to it by `simulate.test.ts`.
 *
 * Why here: the sea, the litre of its water and the chart follow the sliders and the run at once. A change to the model is made in Python first.
 */

const SEA_L = 1.4e21;

/** The engine's `Ion`. */
interface IonNumbers {
  sea_mol_l: number;
  river_mol_l: number;
  river_mol_a: number;
  g_mol: number;
}

export type Ion = "chloride" | "sodium" | "magnesium" | "sulfate" | "potassium" | "calcium" | "bicarbonate";
const IONS: Record<Ion, IonNumbers> = {
  chloride: { sea_mol_l: 0.55, river_mol_l: 2.2e-4, river_mol_a: 7.2e12, g_mol: 35.45 },
  sodium: { sea_mol_l: 0.46, river_mol_l: 2.7e-4, river_mol_a: 9.0e12, g_mol: 22.99 },
  magnesium: { sea_mol_l: 0.054, river_mol_l: 1.7e-4, river_mol_a: 5.5e12, g_mol: 24.305 },
  sulfate: { sea_mol_l: 0.028, river_mol_l: 1.2e-4, river_mol_a: 3.8e12, g_mol: 96.06 },
  potassium: { sea_mol_l: 0.01, river_mol_l: 0.59e-4, river_mol_a: 1.9e12, g_mol: 39.098 },
  calcium: { sea_mol_l: 0.01, river_mol_l: 3.8e-4, river_mol_a: 12.2e12, g_mol: 40.078 },
  bicarbonate: { sea_mol_l: 0.0023, river_mol_l: 9.5e-4, river_mol_a: 32.0e12, g_mol: 61.016 },
};
/** The ions in the engine's order: the most plentiful in the sea first. */
export const ION_NAMES: readonly Ion[] = [
  "chloride",
  "sodium",
  "magnesium",
  "sulfate",
  "potassium",
  "calcium",
  "bicarbonate",
];

export const SOLUBLE_G_L = 360;

export type Start = "fresh" | "today";
export type Loss = "share" | "none";
export const STARTS: readonly Start[] = ["fresh", "today"];
export const LOSSES: readonly Loss[] = ["share", "none"];
export const AGE_MYR: readonly [number, number] = [0, 500];
export const RIVERS: readonly [number, number] = [0, 2];

/** The engine's `Setup`. */
export interface Setup {
  start: Start;
  loss: Loss;
  age_myr: number;
  rivers: number;
}

/** The engine's `SeaFigures`. */
export interface SeaFigures {
  ions_g_l: readonly number[];
  salt_g_l: number;
  sodium_g_l: number;
  in_gt: number;
  out_gt: number;
  river_g_l: number;
  clock_years: number | null;
  water_years: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!STARTS.includes(s.start)) throw new Error(`the sea starts as one of ${STARTS.join(", ")}`);
  if (!LOSSES.includes(s.loss)) throw new Error(`the loss is one of ${LOSSES.join(", ")}`);
  const bounded: [string, number, readonly [number, number]][] = [
    ["the time, millions of years,", s.age_myr, AGE_MYR],
    ["the rivers' salt", s.rivers, RIVERS],
  ];
  for (const [name, value, [least, most]] of bounded) {
    if (!(Number.isFinite(value) && value >= least && value <= most)) {
      throw new Error(`${name} is from ${least} to ${most}`);
    }
  }
}

const total = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);

/** `τ = c·V/F`: how long an ion stays in the sea on average, years. */
export function residenceYears(ion: Ion): number {
  if (!ION_NAMES.includes(ion)) throw new Error(`the ion is one of ${ION_NAMES.join(", ")}`);
  return (IONS[ion].sea_mol_l * SEA_L) / IONS[ion].river_mol_a;
}

const riverGL = () => total(ION_NAMES.map((name) => IONS[name].river_mol_l * IONS[name].g_mol));
const riverGA = () => total(ION_NAMES.map((name) => IONS[name].river_mol_a * IONS[name].g_mol));

/** How long the rivers take to bring the sea's own volume of water, years. */
export function waterYears(): number {
  return (SEA_L * riverGL()) / riverGA();
}

/** What of `ion` is in a litre of the sea after `ageMyr` million years, g. */
export function stockGL(s: Setup, ion: Ion, ageMyr: number): number {
  if (!(Number.isFinite(ageMyr) && ageMyr >= 0)) throw new Error("the time is naught or more");
  const tau = residenceYears(ion);
  const today = IONS[ion].sea_mol_l * IONS[ion].g_mol;
  const first = s.start === "today" ? today : 0;
  const turns = (1e6 * ageMyr) / tau;
  if (s.loss === "none") return first + s.rivers * today * turns;
  return first * Math.exp(-turns) - s.rivers * today * Math.expm1(-turns);
}

/** The page's numbers for `s`. */
export function figures(s: Setup): SeaFigures {
  checkSetup(s);
  const stocks = ION_NAMES.map((name) => stockGL(s, name, s.age_myr));
  const leaves = s.loss === "share" ? total(ION_NAMES.map((name, i) => (stocks[i] * SEA_L) / residenceYears(name))) : 0;
  const sodium = stocks[ION_NAMES.indexOf("sodium")];
  const brings = s.rivers * IONS.sodium.river_mol_a * IONS.sodium.g_mol;
  return {
    ions_g_l: stocks,
    salt_g_l: total(stocks),
    sodium_g_l: sodium,
    in_gt: (s.rivers * riverGA()) / 1e15,
    out_gt: leaves / 1e15,
    river_g_l: s.rivers * riverGL(),
    clock_years: brings > 0 ? (sodium * SEA_L) / brings : null,
    water_years: waterYears(),
  };
}
