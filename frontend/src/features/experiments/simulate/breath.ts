/**
 * Caesar's last breath, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/caesars_breath.py` — the molecules in a
 * portion of air or water and in the whole, the marked ones a portion holds on
 * average, the chances of 0, 1, 2 … of them, and a row of portions drawn from a
 * seed (Mulberry32) — held to it by `simulate.test.ts`.
 *
 * Why here: every breath is a press, and the drawing, the bars and the figures
 * follow the sliders at once. Closed forms and draws, no time loop, no route. A
 * change to the model is made in Python first.
 */

const AVOGADRO = 6.02214076e23;
const GAS_J_MOL_K = 8.31446261815324;
const PRESSURE_PA = 101_325.0;
const ROOM_K = 293.15;
const AIR_KG = 5.1352e18;
const AIR_KG_MOL = 0.0289644;
const NITROGEN = 0.7808;
const WATER_KG_L = 0.9982;
const WATER_KG_MOL = 0.0180153;
const WATERS_L: Record<Water, number> = { lake: 4.8e13, sea: 1.335e21 };
/** What the page pours and takes, in litres: a breath, a drop, a glass. */
export const BREATH_L = 0.5;
export const DROP_L = 0.00005;
export const GLASS_L = 0.2;
const LEAST_L = 0.00001;
const MOST_L = 2.0;
/** Up to so many molecules on average one bar for every number; above, the bell curve. */
export const FEW = 25.0;
export const STEP = 0.25;
export const ARM = 16;
export const MOST_TAKES = 3_000;
const SURE = 0.99;
const MASK = 0xffffffff;

type Water = "lake" | "sea";
/** What the portion is mixed into. */
export type Whole = "atmosphere" | Water;

/** The engine's `Mix`. */
export interface Mix {
  into: Whole;
  poured_l: number;
  taken_l: number;
}

/** The engine's `BreathFigures`. */
export interface BreathFigures {
  poured: number;
  taken: number;
  whole: number;
  portions: number;
  expected: number;
  spread: number;
  chance: number;
  sure: number;
  nitrogen: number | null;
}

/** The engine's `Tally`. */
export interface Tally {
  counts: number[];
  some: number;
  found: number;
  last: number;
}

/** The engine's `Mix.__post_init__`: the same bounds, the same refusals. */
function checkMix(mix: Mix): void {
  if (mix.into !== "atmosphere" && !(mix.into in WATERS_L)) {
    throw new Error("it is mixed into the atmosphere, the lake or the sea");
  }
  for (const litres of [mix.poured_l, mix.taken_l]) {
    if (!(Number.isFinite(litres) && litres >= LEAST_L && litres <= MOST_L)) {
      throw new Error(`a portion is ${LEAST_L} to ${MOST_L} litres`);
    }
  }
}

const airMolecules = (litres: number) => (AVOGADRO * PRESSURE_PA * litres) / 1000 / (GAS_J_MOL_K * ROOM_K);
const waterMolecules = (litres: number) => (AVOGADRO * WATER_KG_L * litres) / WATER_KG_MOL;
const atmosphereMolecules = () => (AVOGADRO * AIR_KG) / AIR_KG_MOL;
const molecules = (into: Whole, litres: number) =>
  into === "atmosphere" ? airMolecules(litres) : waterMolecules(litres);
const wholeL = (into: Whole) => (into === "atmosphere" ? atmosphereMolecules() / airMolecules(1) : WATERS_L[into]);

const expected = (mix: Mix) => molecules(mix.into, mix.poured_l) * (mix.taken_l / wholeL(mix.into));

/** The probabilities the chart draws: of 0, 1, 2 … marked molecules, the last bar for that number and
 *  more; above `FEW` on average the bell curve's, bar `j` round `mean + (j − ARM)·STEP·√mean`. */
export function bars(mean: number): number[] {
  if (mean > FEW) {
    const flat = STEP / Math.sqrt(2 * Math.PI);
    return Array.from({ length: 2 * ARM + 1 }, (_, j) => flat * Math.exp(-(((j - ARM) * STEP) ** 2) / 2));
  }
  const top = Math.max(4, Math.ceil(mean + 4 * Math.sqrt(mean)));
  const chances = [Math.exp(-mean)];
  for (let k = 1; k < top; k += 1) chances.push((chances[k - 1] * mean) / k);
  const sum = chances.reduce((a, b) => a + b, 0);
  return [...chances, Math.max(0, 1 - sum)];
}

/** The bar of `bars` a portion with `count` marked molecules falls on. */
function barOf(mean: number, count: number, size: number): number {
  if (mean <= FEW) return Math.min(size - 1, count);
  return Math.min(size - 1, Math.max(0, Math.floor((count - mean) / (STEP * Math.sqrt(mean)) + ARM + 0.5)));
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How many marked molecules one portion holds. */
function take(mean: number, draw: () => number): number {
  if (mean > FEW) {
    const far = Math.sqrt(-2 * Math.log(1 - draw()));
    return Math.max(0, Math.floor(mean + Math.sqrt(mean) * far * Math.cos(2 * Math.PI * draw()) + 0.5));
  }
  const wanted = draw();
  let k = 0;
  let chance = Math.exp(-mean);
  let total = chance;
  while (total <= wanted && chance > 0) {
    k += 1;
    chance *= mean / k;
    total += chance;
  }
  return k;
}

/** `takes` portions taken one after another, drawn from `seed`. */
export function tally(mix: Mix, seed: number, takes: number): Tally {
  checkMix(mix);
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MASK)) throw new Error("a seed is a whole number of 32 bits");
  if (!(Number.isInteger(takes) && takes >= 0 && takes <= MOST_TAKES)) {
    throw new Error(`naught to ${MOST_TAKES} portions are taken`);
  }
  const mean = expected(mix);
  const counts = bars(mean).map(() => 0);
  const draw = mulberry(seed);
  let [some, found, last] = [0, 0, 0];
  for (let n = 0; n < takes; n += 1) {
    last = take(mean, draw);
    found += last;
    some += last > 0 ? 1 : 0;
    counts[barOf(mean, last, counts.length)] += 1;
  }
  return { counts, some, found, last };
}

/** What the page prints for one mix. */
export function figures(mix: Mix): BreathFigures {
  checkMix(mix);
  const mean = expected(mix);
  const whole = wholeL(mix.into);
  return {
    poured: molecules(mix.into, mix.poured_l),
    taken: molecules(mix.into, mix.taken_l),
    whole: molecules(mix.into, whole),
    portions: whole / mix.taken_l,
    expected: mean,
    spread: Math.sqrt(mean),
    chance: -Math.expm1(-mean),
    sure: Math.ceil(-Math.log(1 - SURE) / mean),
    nitrogen: mix.into === "atmosphere" ? NITROGEN * mean : null,
  };
}
