/**
 * How much light a leaf needs, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/photosynthesis_light.py` — a leaf's breathing,
 * its making at a light, the light for a rate, the day's sum, the light at which the two
 * leaves change places, what more photons of a colour bring, and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the arrows, the areas and the curves follow the sliders at once. Closed forms
 * and one halving, no time loop. A change to the model is made in Python first.
 */

export const UMOL_PER_LUX = 4.56 / 265;
export const SUGAR_G_MOL = 180.156 / 6;
export const DAY_H = 24;
export const HOUR_S = 3600;
export const MOST_LIGHT = 2000;
export const HALVINGS = 60;

export type Kind = "sun" | "shade";
export type Colour = "red" | "green" | "blue";

/** The engine's `Leaf`: the yield in weak light, the net rate in strong, the break-even light, the bend. */
interface Leaf {
  slope: number;
  plateau: number;
  even: number;
  bend: number;
}

export const LEAVES: Readonly<Record<Kind, Leaf>> = {
  sun: { slope: 0.0685, plateau: 23.8, even: 32, bend: 0.6 },
  shade: { slope: 0.046, plateau: 13.6, even: 20, bend: 0.8 },
};

/** The yield in weak light, the most taken up, and the share of the light absorbed. */
export const COLOURS: Readonly<Record<Colour, readonly [number, number, number]>> = {
  red: [0.0743, 18.9, 0.916],
  green: [0.0608, 20.0, 0.811],
  blue: [0.0584, 17.0, 0.932],
};

/** The engine's `Setup`: where the leaf grew, the light, µmol/(m²·s), and its hours a day. */
export interface Setup {
  kind: Kind;
  light_umol: number;
  hours: number;
}

/** The engine's `LeafFigures`. */
export interface LeafFigures {
  lux: number;
  photons_mol: number;
  gross: number;
  breath: number;
  net: number;
  worth: number | null;
  made_g: number;
  burnt_g: number;
  left_g: number;
  other_g: number;
  need_umol: number | null;
  level_umol: number | null;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.kind in LEAVES)) throw new Error("the leaf grew in the sun or in the shade");
  if (!within(s.light_umol, 0, MOST_LIGHT)) throw new Error("the light is 0 to 2000 µmol/(m²·s)");
  if (!within(s.hours, 0, DAY_H)) throw new Error("a day has 0 to 24 hours of light");
}

function breath(leaf: Leaf): number {
  const square = 1 - leaf.bend;
  const income = leaf.slope * leaf.even * leaf.plateau;
  return (Math.sqrt(leaf.plateau ** 2 + 4 * square * income) - leaf.plateau) / (2 * square);
}

function gross(leaf: Leaf, light: number): number {
  const most = leaf.plateau + breath(leaf);
  const both = leaf.slope * light + most;
  return (both - Math.sqrt(both ** 2 - 4 * leaf.bend * leaf.slope * light * most)) / (2 * leaf.bend);
}

function lightFor(leaf: Leaf, rate: number): number | null {
  const most = leaf.plateau + breath(leaf);
  if (rate >= most) return null;
  const light = (rate * (most - leaf.bend * rate)) / (leaf.slope * (most - rate));
  return light <= MOST_LIGHT ? light : null;
}

function dayMmol(leaf: Leaf, light: number, hours: number): number {
  return ((gross(leaf, light) * hours - breath(leaf) * DAY_H) * HOUR_S) / 1000;
}

function levelUmol(hours: number): number | null {
  const ahead = (light: number) => dayMmol(LEAVES.sun, light, hours) - dayMmol(LEAVES.shade, light, hours);
  let low = 0;
  let high = MOST_LIGHT;
  if (ahead(high) <= 0) return null;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    if (ahead(mid) < 0) low = mid;
    else high = mid;
  }
  return high;
}

export function extra(colour: Colour, light: number): number {
  const [slope, most] = COLOURS[colour];
  return 1000 * slope * Math.exp((-slope * light) / most);
}

export function figures(s: Setup): LeafFigures {
  checkSetup(s);
  const leaf = LEAVES[s.kind];
  const other = LEAVES[s.kind === "sun" ? "shade" : "sun"];
  const taken = gross(leaf, s.light_umol);
  const burnt = breath(leaf);
  const grams = (SUGAR_G_MOL * HOUR_S) / 1e6;
  return {
    lux: s.light_umol / UMOL_PER_LUX,
    photons_mol: (s.light_umol * s.hours * HOUR_S) / 1e6,
    gross: taken,
    breath: burnt,
    net: taken - burnt,
    worth: s.light_umol > 0 ? taken / (leaf.slope * s.light_umol) : null,
    made_g: taken * s.hours * grams,
    burnt_g: burnt * DAY_H * grams,
    left_g: (dayMmol(leaf, s.light_umol, s.hours) * SUGAR_G_MOL) / 1000,
    other_g: (dayMmol(other, s.light_umol, s.hours) * SUGAR_G_MOL) / 1000,
    need_umol: s.hours > 0 ? lightFor(leaf, (burnt * DAY_H) / s.hours) : null,
    level_umol: levelUmol(s.hours),
  };
}
