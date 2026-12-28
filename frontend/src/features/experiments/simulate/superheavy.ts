/**
 * Elements for the blink of an eye, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/superheavy_elements.py`, held to it by `simulate.test.ts`: how many ions one new atom
 * takes, on which days atoms are seen, and how long each nucleus of their way down lives.
 *
 * Why here: the days go by several a second and the sliders are answered at once. The draws are the engine's, so both see the
 * same atoms. A change to the model is made in Python first.
 */

const ELEMENTS: readonly string[] = ["moscovium", "oganesson", "nihonium", "unknown"];
export const BEAM = [1, 60] as const;
export const DAYS = [10, 600] as const;
export const MOST_SEED = 4_294_967_295;
const DAY_S = 86400;
const AVOGADRO = 6.02214076e23;
/** A square centimetre in picobarns. */
const CM2_PB = 1e36;

/** What is sought: elements 115, 118, 113, or 119, which no one has seen. */
export type Element = "moscovium" | "oganesson" | "nihonium" | "unknown";

/** The target's mass number and its thickness, mg/cm². */
export const TARGETS: Record<Element, readonly [number, number]> = {
  moscovium: [243, 0.38],
  oganesson: [249, 0.34],
  nihonium: [209, 0.45],
  unknown: [249, 0.37],
};
const SIGMA_PB: Record<Element, number> = { moscovium: 17.1, oganesson: 0.5, nihonium: 0.022, unknown: 0.065 };
const SHARE: Record<Element, number> = { moscovium: 0.6, oganesson: 0.35, nihonium: 0.78, unknown: 0.55 };

/** The way down: symbol, mass number, half-life, s, and the share that ends by splitting. */
export const CHAINS: Record<Element, readonly (readonly [string, number, number, number])[]> = {
  moscovium: [
    ["Mc", 288, 0.193, 0],
    ["Nh", 284, 0.9, 0],
    ["Rg", 280, 3.9, 0],
    ["Mt", 276, 0.62, 0],
    ["Bh", 272, 8.8, 0],
    ["Db", 268, 57600, 0.45],
    ["Lr", 264, 17640, 1],
  ],
  oganesson: [
    ["Og", 294, 0.0007, 0],
    ["Lv", 290, 0.0083, 0],
    ["Fl", 286, 0.105, 0.45],
    ["Cn", 282, 0.00083, 1],
  ],
  nihonium: [
    ["Nh", 278, 0.002, 0],
    ["Rg", 274, 0.012, 0],
    ["Mt", 270, 0.48, 0],
    ["Bh", 266, 10, 0],
    ["Db", 262, 33.8, 0.33],
    ["Lr", 258, 3.92, 0],
  ],
  unknown: [],
};

/** The confirmed isotopes from element 110 on: protons, neutrons, half-life, s. */
export const ISOTOPES: readonly (readonly [number, number, number])[] = [
  [110, 157, 2.8e-6],
  [110, 159, 1.7e-4],
  [110, 160, 2.05e-4],
  [110, 161, 0.144],
  [110, 163, 1.9e-4],
  [110, 165, 4.3e-4],
  [110, 166, 1.5e-4],
  [110, 167, 0.004],
  [110, 169, 0.186],
  [110, 170, 3.6e-4],
  [110, 171, 14],
  [111, 161, 0.0038],
  [111, 163, 0.012],
  [111, 167, 0.0046],
  [111, 168, 0.09],
  [111, 169, 3.9],
  [111, 170, 11],
  [111, 171, 100],
  [112, 165, 6.1e-4],
  [112, 168, 1e-5],
  [112, 169, 0.16],
  [112, 170, 8.3e-4],
  [112, 171, 3.81],
  [112, 172, 0.121],
  [112, 173, 28],
  [113, 165, 0.002],
  [113, 169, 0.061],
  [113, 170, 0.123],
  [113, 171, 0.9],
  [113, 172, 2.1],
  [113, 173, 9.5],
  [114, 170, 0.0025],
  [114, 171, 0.086],
  [114, 172, 0.105],
  [114, 173, 0.36],
  [114, 174, 0.653],
  [114, 175, 1.9],
  [115, 171, 0.02],
  [115, 172, 0.038],
  [115, 173, 0.193],
  [115, 174, 0.25],
  [115, 175, 0.65],
  [116, 172, 0.002],
  [116, 173, 0.0024],
  [116, 174, 0.0083],
  [116, 175, 0.019],
  [116, 176, 0.016],
  [116, 177, 0.057],
  [117, 176, 0.022],
  [117, 177, 0.051],
  [118, 176, 0.0007],
];
export const SHELL = 184;

/** Mulberry32's step. */
const STEP = 0x6d2b79f5;
/** Where the draws of the lives begin, and how many each atom has. */
const LIVES_FROM = 1_000_000;
const LIVES_EACH = 16;

/** The engine's `Setup`: what is sought, the beam, 10^12 ions a second, the days of beam, the draw. */
export interface Setup {
  element: Element;
  beam: number;
  days: number;
  seed: number;
}

/** The engine's `SearchFigures`. */
export interface SearchFigures {
  ions_per_atom: number;
  wait_days: number;
  expected: number;
  none_share: number;
}

/** The engine's `Decay`: a nucleus of the way down, how long it lived, its half-life, s, and whether it split. */
export interface Decay {
  symbol: string;
  mass: number;
  life_s: number;
  half_life_s: number;
  split: boolean;
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup({ element, beam, days, seed }: Setup): void {
  if (!ELEMENTS.includes(element)) {
    throw new Error("the search is for moscovium, oganesson, nihonium or the unknown element 119");
  }
  if (!(beam >= BEAM[0] && beam <= BEAM[1])) throw new Error("the beam has 1 to 60 million million ions a second");
  if (!Number.isInteger(days) || days < DAYS[0] || days > DAYS[1]) {
    throw new Error("the beam runs for 10 to 600 days, a whole number");
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error("the seed is a whole number from 0 to 4294967295");
  }
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The target's nuclei on a square centimetre. */
function nucleiPerCm2(element: Element): number {
  const [mass, thicknessMg] = TARGETS[element];
  return (thicknessMg / 1000 / mass) * AVOGADRO;
}

/** The page's numbers after `passed` days of beam; for the unknown element a limit. */
export function figures(setup: Setup, passed: number): SearchFigures {
  checkSetup(setup);
  if (!(passed >= 0 && passed <= setup.days)) {
    throw new Error("the days gone by lie between naught and the search's");
  }
  const ions = CM2_PB / (nucleiPerCm2(setup.element) * SIGMA_PB[setup.element] * SHARE[setup.element]);
  const wait = ions / (setup.beam * 1e12 * DAY_S);
  const expected = passed / wait;
  return { ions_per_atom: ions, wait_days: wait, expected, none_share: Math.exp(-expected) };
}

/** The days at which atoms are seen; none for the unknown element. */
export function arrivals(setup: Setup): number[] {
  checkSetup(setup);
  if (setup.element === "unknown") return [];
  const wait = figures(setup, 0).wait_days;
  const days: number[] = [];
  let at = -wait * Math.log(1 - draw(setup.seed, 0));
  while (at <= setup.days) {
    days.push(at);
    at -= wait * Math.log(1 - draw(setup.seed, days.length));
  }
  return days;
}

/** The way down of atom number `atom` (from 0), until it splits or the known chain ends. */
export function chain(setup: Setup, atom: number): Decay[] {
  checkSetup(setup);
  if (!Number.isInteger(atom) || atom < 0) throw new Error("the atoms are counted from naught");
  const steps: Decay[] = [];
  const first = LIVES_FROM + LIVES_EACH * atom;
  for (const [i, [symbol, mass, halfLife, splits]] of CHAINS[setup.element].entries()) {
    const life = (-halfLife / Math.log(2)) * Math.log(1 - draw(setup.seed, first + 2 * i));
    const split = draw(setup.seed, first + 2 * i + 1) < splits;
    steps.push({ symbol, mass, life_s: life, half_life_s: halfLife, split });
    if (split) break;
  }
  return steps;
}
