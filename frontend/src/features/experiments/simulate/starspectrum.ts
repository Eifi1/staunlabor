/**
 * A star's dark lines, in the browser: a port of `backend/staunlabor/domain/experiments/star_spectrum.py` — Boltzmann's and Saha's
 * shares, the lines and the mixture, and where hydrogen's lines are strongest — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the temperature, and the spectrum, the curve and the chart follow at once. Closed forms and one
 * halving, no time loop. A change to the model is made in Python first.
 */

import { BOLTZMANN_K, PLANCK_H, peakM } from "./thermal";

const ELECTRON_KG = 9.1093837139e-31;
const EV_J = 1.602176634e-19;
const K_EV = BOLTZMANN_K / EV_J;

export const TEMPERATURE_K = [3000, 40000] as const;
export const ELECTRON_PA = [0.1, 100] as const;

type ElementName = "hydrogen" | "helium" | "sodium" | "magnesium" | "calcium" | "iron";

/** The engine's `Element`: atoms for each of hydrogen, the energies that pull electrons off, eV, and the sums over the steps. */
interface Element {
  amount: number;
  lose_ev: readonly number[];
  steps: readonly number[];
}

export const ELEMENTS: Record<ElementName, Element> = {
  hydrogen: { amount: 1, lose_ev: [13.598435], steps: [2, 1] },
  helium: { amount: 7.9e-2, lose_ev: [24.587389, 54.417766], steps: [1, 2, 1] },
  sodium: { amount: 2e-6, lose_ev: [5.139077], steps: [2.15, 1] },
  magnesium: { amount: 2.5e-5, lose_ev: [7.646236, 15.035271], steps: [1.04, 2, 1] },
  calcium: { amount: 2e-6, lose_ev: [6.113155, 11.871719], steps: [1.36, 2.35, 1] },
  iron: { amount: 3.2e-5, lose_ev: [7.902468, 16.19921], steps: [30.89, 46.73, 23.06] },
};
export const NAMES: readonly ElementName[] = ["hydrogen", "helium", "sodium", "magnesium", "calcium", "iron"];

/** The engine's `Line`: whose it is, the electrons lost, nm in air, the step's energy, eV, and weight, the oscillator strength. */
interface Line {
  element: ElementName;
  lost: number;
  nm: number;
  step_ev: number;
  weight: number;
  strength: number;
}

type Row = readonly [ElementName, number, number, number, number, number];
const ROWS: readonly Row[] = [
  ["calcium", 1, 393.366, 0, 2, 0.682],
  ["calcium", 1, 396.847, 0, 2, 0.33],
  ["hydrogen", 0, 397.0075, 10.1988358, 8, 0.012711],
  ["iron", 0, 404.58122, 1.48486439, 9, 0.212],
  ["hydrogen", 0, 410.1734, 10.1988358, 8, 0.022105],
  ["calcium", 0, 422.673, 0, 1, 1.75],
  ["hydrogen", 0, 434.0472, 10.1988358, 8, 0.044694],
  ["iron", 0, 438.35447, 1.48486439, 9, 0.176],
  ["helium", 0, 447.14802, 20.964087, 9, 0.12285],
  ["helium", 1, 468.57, 48.3713, 18, 0.8421],
  ["hydrogen", 0, 486.135, 10.1988358, 8, 0.11938],
  ["helium", 0, 501.56783, 20.615775, 1, 0.15138],
  ["magnesium", 0, 516.73216, 2.7091049, 1, 0.135],
  ["magnesium", 0, 517.26843, 2.7115919, 3, 0.135],
  ["magnesium", 0, 518.36042, 2.7166398, 5, 0.136],
  ["iron", 0, 526.9537, 0.85899575, 11, 0.00434],
  ["helium", 0, 587.5621, 20.964087, 9, 0.61017],
  ["sodium", 0, 588.995095, 0, 2, 0.641],
  ["sodium", 0, 589.592424, 0, 2, 0.32],
  ["hydrogen", 0, 656.279, 10.1988358, 8, 0.64108],
  ["helium", 0, 667.8151, 21.218023, 3, 0.71028],
];
export const LINES: readonly Line[] = ROWS.map(([element, lost, nm, step_ev, weight, strength]) => ({
  element,
  lost,
  nm,
  step_ev,
  weight,
  strength,
}));
export const CALCIUM_K = 0;
export const HYDROGEN_RED = 19;
export const HELIUM_YELLOW = 16;

const DARKENING = 1e8;
const VISIBLE = 0.05;

export const CLASS_FROM_K: readonly (readonly [string, number])[] = [
  ["O", 33000],
  ["B", 10000],
  ["A", 7300],
  ["F", 6000],
  ["G", 5300],
  ["K", 3900],
  ["M", 2300],
];
const HALVINGS = 60;

/** The engine's `Star`: the surface temperature, K, and the pressure of the loose electrons, Pa. */
export interface Star {
  temperature_k: number;
  electron_pa: number;
}

/** The engine's `StarFigures`. */
export interface StarFigures {
  letter: string;
  peak_nm: number;
  depths: readonly number[];
  darkest: number;
  shown: readonly ElementName[];
  hydrogen_ready: number;
  calcium_ready: number;
  helium_ready: number;
  hydrogen_bare: number;
  calcium_per_hydrogen: number;
  hydrogen_best_k: number;
}

function within(value: number, [lowest, highest]: readonly [number, number], what: string): void {
  if (!(lowest <= value && value <= highest)) throw new RangeError(`the ${what} is from ${lowest} to ${highest}`);
}

function checkStar(star: Star): void {
  within(star.temperature_k, TEMPERATURE_K, "temperature");
  within(star.electron_pa, ELECTRON_PA, "electrons' pressure");
}

/** Saha: the shares of an element's atoms that have lost no electron, one, two. */
function stages(name: ElementName, star: Star): number[] {
  const e = ELEMENTS[name];
  const t = star.temperature_k;
  const free =
    ((2 * BOLTZMANN_K * t) / star.electron_pa) * ((2 * Math.PI * ELECTRON_KG * BOLTZMANN_K * t) / PLANCK_H ** 2) ** 1.5;
  const parts = [1];
  e.lose_ev.forEach((lose, k) => {
    parts.push(((parts[k] * free * e.steps[k + 1]) / e.steps[k]) * Math.exp(-lose / (K_EV * t)));
  });
  const whole = parts.reduce((sum, part) => sum + part, 0);
  return parts.map((part) => part / whole);
}

/** Boltzmann times Saha: the share of an element's atoms that can swallow the line's light. */
export function ready(line: Line, star: Star): number {
  const onStep =
    (line.weight * Math.exp(-line.step_ev / (K_EV * star.temperature_k))) / ELEMENTS[line.element].steps[line.lost];
  return stages(line.element, star)[line.lost] * onStep;
}

/** `τ = K·A·f·n`: the light left in the line's middle is `e^(−τ)`. */
function depth(line: Line, star: Star): number {
  return DARKENING * ELEMENTS[line.element].amount * line.strength * ready(line, star);
}

/** Where the share ready for hydrogen's visible lines is largest, K, by halving. */
function hydrogenBestK(electronPa: number): number {
  const stepEv = LINES[HYDROGEN_RED].step_ev;
  const loseEv = ELEMENTS.hydrogen.lose_ev[0];
  let [low, high]: [number, number] = [TEMPERATURE_K[0], TEMPERATURE_K[1]];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    const bare = stages("hydrogen", { temperature_k: middle, electron_pa: electronPa })[1];
    if (bare * (loseEv + 2.5 * K_EV * middle) < stepEv) low = middle;
    else high = middle;
  }
  return low;
}

/** The page's figures for a star. */
export function figures(star: Star): StarFigures {
  checkStar(star);
  const depths = LINES.map((line) => depth(line, star));
  const most = (name: ElementName) => Math.max(...depths.filter((_, k) => LINES[k].element === name));
  const hydrogen = ready(LINES[HYDROGEN_RED], star);
  const calcium = ready(LINES[CALCIUM_K], star);
  return {
    letter: CLASS_FROM_K.find(([, fromK]) => star.temperature_k >= fromK)?.[0] ?? "M",
    peak_nm: peakM(star.temperature_k) * 1e9,
    depths,
    darkest: depths.indexOf(Math.max(...depths)),
    shown: NAMES.filter((name) => 1 - Math.exp(-most(name)) >= VISIBLE).sort((a, b) => most(b) - most(a)),
    hydrogen_ready: hydrogen,
    calcium_ready: calcium,
    helium_ready: ready(LINES[HELIUM_YELLOW], star),
    hydrogen_bare: stages("hydrogen", star)[1],
    calcium_per_hydrogen: (ELEMENTS.calcium.amount * calcium) / hydrogen,
    hydrogen_best_k: hydrogenBestK(star.electron_pa),
  };
}
