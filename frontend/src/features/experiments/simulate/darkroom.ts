/**
 * Four atoms of silver, in the browser: a port of
 * `backend/staunlabor/domain/experiments/silver_photography.py` — the share of
 * grains with enough silver atoms, the film's density, the print's light, the
 * atoms in each single grain and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the picture is drawn grain by grain and follows the sliders at
 * once. The picture itself, how bright it is where, is the drawing's own
 * (`darkroom-views.tsx`). A change to the model is made in Python first.
 */

const BROMIDE_G_CM3 = 6.473;
const BROMIDE_G_MOL = 187.77;
const AVOGADRO = 6.02214076e23;
const LAYERS = 3;
export const WALL = 0.5;
const STRAY = 0.1;
const MOST_ATOMS = 12;
export const GRAIN_UM = [0.4, 2] as const;
export const THRESHOLD = [1, 10] as const;
export const LIGHT_UM2 = [0.1, 200] as const;
export const MOST_SEED = 1_000_000;
const HALVINGS = 60;

/** The engine's `Film`: a grain's edge, the atoms it needs, the light where the picture is brightest, the draw. */
export interface Film {
  grain_um: number;
  threshold: number;
  light_um2: number;
  seed: number;
}

/** The engine's `DarkroomFigures`. */
export interface DarkroomFigures {
  atoms: number;
  moon: number;
  wall: number;
  moon_density: number;
  wall_density: number;
  moon_print: number;
  wall_print: number;
  half_um2: number;
  contrast: number;
  ions: number;
  gain: number;
  stray: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && v >= low && v <= high;

/** The engine's `Film.__post_init__`: the same bounds, the same refusals. */
function checkFilm(film: Film): void {
  if (!within(film.grain_um, GRAIN_UM)) throw new Error("a grain is 0.4 to 2 µm across");
  if (!Number.isInteger(film.threshold) || !within(film.threshold, THRESHOLD)) {
    throw new Error("a grain needs 1 to 10 whole atoms");
  }
  if (!within(film.light_um2, LIGHT_UM2)) throw new Error("the light is 0.1 to 200 photons a square micrometre");
  if (!Number.isInteger(film.seed) || !within(film.seed, [1, MOST_SEED])) {
    throw new Error("the seed is a whole number from 1 to a million");
  }
}

export function developable(mean: number, threshold: number): number {
  if (!(Number.isFinite(mean) && mean >= 0)) throw new Error("a mean number of atoms is naught or more");
  let term = Math.exp(-mean);
  if (mean >= threshold) {
    let below = term;
    for (let k = 1; k < threshold; k++) {
      term *= mean / k;
      below += term;
    }
    return 1 - below;
  }
  for (let k = 1; k <= threshold; k++) term *= mean / k;
  let share = 0;
  let k = threshold;
  while (term > share * 1e-17) {
    share += term;
    k += 1;
    term *= mean / k;
  }
  return share;
}

export function density(share: number): number {
  return (LAYERS * share) / Math.log(10);
}

function halfAtoms(threshold: number): number {
  let low = 0;
  let high = threshold + 1;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (developable(middle, threshold) < 0.5) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function contrastOf(threshold: number): number {
  let factorial = 1;
  for (let k = 2; k < threshold; k++) factorial *= k;
  return (LAYERS * threshold ** threshold * Math.exp(-threshold)) / factorial;
}

function ionsIn(grainUm: number): number {
  return (BROMIDE_G_CM3 * (grainUm * 1e-4) ** 3 * AVOGADRO) / BROMIDE_G_MOL;
}

function printAtoms(film: Film, tone: number): number {
  const share = developable(film.light_um2 * tone * film.grain_um ** 2, film.threshold);
  return halfAtoms(film.threshold) * 10 ** (density(0.5) - density(share));
}

function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The Poisson number that `draw` stands for, counted to `MOST_ATOMS`: more light never takes an atom away. */
function atomsOf(mean: number, draw: number): number {
  let k = 0;
  let term = Math.exp(-mean);
  let reached = term;
  while (draw >= reached && k < MOST_ATOMS) {
    k += 1;
    term *= mean / k;
    reached += term;
  }
  return k;
}

/** The silver atoms in each grain, one grain for each of `tones`, on the film or on the print made of it. */
export function grains(film: Film, tones: readonly number[], printed = false): number[] {
  checkFilm(film);
  if (tones.some((tone) => !within(tone, [0, 1]))) throw new Error("a tone is naught to one");
  const draw = mulberry(printed ? film.seed + MOST_SEED : film.seed);
  const means = new Map<number, number>();
  for (const tone of tones) {
    if (!means.has(tone)) {
      means.set(tone, printed ? printAtoms(film, tone) : film.light_um2 * tone * film.grain_um ** 2);
    }
  }
  return tones.map((tone) => atomsOf(means.get(tone) ?? 0, draw()));
}

export function figures(film: Film): DarkroomFigures {
  checkFilm(film);
  const { grain_um, threshold, light_um2 } = film;
  const atoms = light_um2 * grain_um ** 2;
  const moon = developable(atoms, threshold);
  const wall = developable(atoms * WALL, threshold);
  const ions = ionsIn(grain_um);
  return {
    atoms,
    moon,
    wall,
    moon_density: density(moon),
    wall_density: density(wall),
    moon_print: developable(printAtoms(film, 1), threshold),
    wall_print: developable(printAtoms(film, WALL), threshold),
    half_um2: halfAtoms(threshold) / grain_um ** 2,
    contrast: contrastOf(threshold),
    ions,
    gain: ions / threshold,
    stray: developable(STRAY, threshold),
  };
}
