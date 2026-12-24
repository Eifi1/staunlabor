/**
 * Big stars live short lives (the page `starlife`), in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/star_lifetime.py` — how bright, how hot and how wide a
 * star of a given mass is, how long its fuel lasts by the rule and by Ekström and others'
 * calculation, and the heaviest star still burning in a cluster of a given age — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the cluster ages at 60 frames a second and both sliders move the drawings at once.
 * Closed forms and two tables, no time loop. Not ported: the page's start, which comes with the
 * defaults. A change to the model is made in Python first.
 */

/** Up to which mass, the factor, the power. */
export const PIECES = [
  [0.43, 0.23, 2.3],
  [2.0, 1.0, 4.0],
  [55.0, 1.4, 3.5],
] as const;
export const SUN_MYR = 10_000.0;
export const UNIVERSE_MYR = 13_800.0;
export const SUN_K = 5780.0;
type Rows = readonly (readonly [number, number])[];
/** The mass in suns, the surface temperature, K. */
export const TYPICAL: Rows = [
  [0.08, 2650.0],
  [0.15, 3120.0],
  [0.6, 3800.0],
  [0.69, 4410.0],
  [0.78, 5240.0],
  [0.93, 5610.0],
  [1.0, SUN_K],
  [1.1, 5920.0],
  [1.3, 6540.0],
  [1.7, 7240.0],
  [2.1, 8620.0],
  [3.2, 10_800.0],
  [6.5, 16_400.0],
  [18.0, 30_000.0],
  [35.0, 38_000.0],
  [100.0, 50_000.0],
];
/** The mass in suns, the hydrogen's burning, 10⁶ years. */
export const COMPUTED: Rows = [
  [0.8, 21_552.716],
  [0.9, 13_461.1],
  [1.0, 8540.32],
  [1.1, 5464.714],
  [1.25, 4352.893],
  [1.35, 3221.584],
  [1.5, 2241.796],
  [1.7, 1633.828],
  [2.0, 1008.831],
  [2.5, 537.935],
  [3.0, 320.585],
  [4.0, 152.082],
  [5.0, 88.193],
  [7.0, 41.721],
  [9.0, 26.261],
  [12.0, 15.33],
  [15.0, 11.015],
  [20.0, 7.74],
  [25.0, 6.31],
  [32.0, 5.207],
  [40.0, 4.439],
  [60.0, 3.53],
  [85.0, 3.024],
  [120.0, 2.672],
];
export const CLUSTERS_MYR = { pleiades: 124.53, hyades: 625.0, m67: 3750.0 } as const;
export const LEAST_SUN = 0.08;
export const MOST_SUN = 55.0;
export const YOUNGEST_MYR = 1.0;

/** The engine's `Setup`: the star picked, in the Sun's masses, and the cluster's age, 10⁶ years. */
export interface Setup {
  mass_sun: number;
  age_myr: number;
}

/** The engine's `StarlifeFigures`. */
export interface StarlifeFigures {
  luminosity_sun: number;
  temperature_k: number;
  radius_sun: number;
  lifetime_myr: number;
  computed_myr: number | null;
  burning: boolean;
  turnoff_sun: number;
}

function massOk(massSun: number): void {
  if (!(massSun >= LEAST_SUN && massSun <= MOST_SUN)) {
    throw new Error(`a star has ${LEAST_SUN} to ${MOST_SUN} times the Sun's mass`);
  }
}

function ageOk(ageMyr: number): void {
  if (!(ageMyr >= YOUNGEST_MYR && ageMyr <= UNIVERSE_MYR)) {
    throw new Error(`a cluster is ${YOUNGEST_MYR} to ${UNIVERSE_MYR} million years old`);
  }
}

/** `rows` read at `x`, straight between two of them on logarithmic scales. */
function between(rows: Rows, x: number): number {
  let k = 1;
  while (k < rows.length - 1 && rows[k][0] < x) k += 1;
  const [xa, ya] = rows[k - 1];
  const [xb, yb] = rows[k];
  const share = Math.log(x / xa) / Math.log(xb / xa);
  return ya * (yb / ya) ** share;
}

export function luminositySun(massSun: number): number {
  massOk(massSun);
  const [, factor, power] = PIECES.find(([top]) => massSun < top) ?? PIECES[2];
  return factor * massSun ** power;
}

export function lifetimeMyr(massSun: number): number {
  return (SUN_MYR * massSun) / luminositySun(massSun);
}

export function temperatureK(massSun: number): number {
  massOk(massSun);
  return between(TYPICAL, massSun);
}

export function radiusSun(massSun: number): number {
  return Math.sqrt(luminositySun(massSun)) * (SUN_K / temperatureK(massSun)) ** 2;
}

/** The heaviest star still burning in a cluster of this age. */
function turnoffSun(ageMyr: number): number {
  ageOk(ageMyr);
  const left = SUN_MYR / ageMyr;
  const [border, , low] = PIECES[1];
  const [, factor, high] = PIECES[2];
  const heavy = (left / factor) ** (1 / (high - 1));
  return heavy >= border ? heavy : Math.min(border, left ** (1 / (low - 1)));
}

function computedMyr(massSun: number): number | null {
  massOk(massSun);
  return massSun >= COMPUTED[0][0] ? between(COMPUTED, massSun) : null;
}

export function figures(s: Setup): StarlifeFigures {
  massOk(s.mass_sun);
  ageOk(s.age_myr);
  const lasts = lifetimeMyr(s.mass_sun);
  return {
    luminosity_sun: luminositySun(s.mass_sun),
    temperature_k: temperatureK(s.mass_sun),
    radius_sun: radiusSun(s.mass_sun),
    lifetime_myr: lasts,
    computed_myr: computedMyr(s.mass_sun),
    burning: s.age_myr < lasts,
    turnoff_sun: turnoffSun(s.age_myr),
  };
}
