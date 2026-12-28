/**
 * The green copper roof, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/copper_patina.py`: the copper a place's
 * air takes, the share the rain washes off, the brown and the green layer that stay, the age at which the green covers and the one from which
 * the layer no longer grows; held to it by `simulate.test.ts`.
 *
 * Why here: the roof, the cut through its layers and the chart follow the sliders and the run at once. A change to the model is made in Python
 * first.
 */

const COPPER_G_CM3 = 8.935;
const YEAR_DAYS = 365.25;
export type Place = "industry" | "town" | "country";
const FITS: Record<Place, readonly [number, number]> = {
  industry: [1.13, 0.76],
  town: [2.3, 0.673],
  country: [1.4, 0.631],
};
export const PLACES: readonly Place[] = ["industry", "town", "country"];
const COPPER_G_MOL = 63.546;
const BROWN_G_MOL = COPPER_G_MOL + 15.999 / 2;
const GREEN_G_MOL = COPPER_G_MOL + (32.06 + 10 * 15.999 + 6 * 1.008) / 4;
const BROWN_G_CM3 = 6.14;
const GREEN_G_CM3 = 3.97;
const BROWN_SWELL = BROWN_G_MOL / BROWN_G_CM3 / (COPPER_G_MOL / COPPER_G_CM3);
const GREEN_SWELL = GREEN_G_MOL / GREEN_G_CM3 / (COPPER_G_MOL / COPPER_G_CM3);
export const DARK_UM = 0.8;
export const COVER_UM = 12;
/** Which micrometres of copper the trick's bars time. */
export const NTH: readonly number[] = [1, 5, 10, 20, 30];

export const YEARS: readonly [number, number] = [0, 300];
export const RUNOFF: readonly [number, number] = [0, 3];
export const RATIO: readonly [number, number] = [1.1, 10.6];

/** The engine's `Setup`. */
export interface Setup {
  place: Place;
  years: number;
  runoff: number;
  ratio: number;
}

/** The engine's `Layers`. */
export interface Layers {
  loss_um: number;
  washed_um: number;
  brown_um: number;
  green_um: number;
}

/** The engine's `PatinaFigures`. */
export interface PatinaFigures {
  now: Layers;
  coming_um: number;
  washed_year_um: number;
  green_years: number | null;
  steady_years: number | null;
  nth_years: number[];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!PLACES.includes(s.place)) throw new Error(`the place is one of ${PLACES.join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the roof's age, years,", s.years, YEARS],
    ["the runoff, g/m² a year,", s.runoff, RUNOFF],
    ["green over brown", s.ratio, RATIO],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

function firstYearUm(place: Place): number {
  const [a, n] = FITS[place];
  return (0.1 * a * YEAR_DAYS ** n) / COPPER_G_CM3;
}

function steadyYears(s: Setup): number | null {
  if (s.runoff === 0) return null;
  const n = FITS[s.place][1];
  return ((n * firstYearUm(s.place) * COPPER_G_CM3) / s.runoff) ** (1 / (1 - n));
}

function lossUm(s: Setup, years: number): number {
  if (!(Number.isFinite(years) && years >= 0)) throw new Error("a roof's age is naught or more");
  const first = firstYearUm(s.place);
  const n = FITS[s.place][1];
  const steady = steadyYears(s);
  if (steady === null || years <= steady) return first * years ** n;
  return first * steady ** n + (s.runoff / COPPER_G_CM3) * (years - steady);
}

export function layers(s: Setup, years: number): Layers {
  const loss = lossUm(s, years);
  const washed = (s.runoff / COPPER_G_CM3) * years;
  const brown = Math.max(0, loss - washed) / (1 / BROWN_SWELL + s.ratio / GREEN_SWELL);
  return { loss_um: loss, washed_um: washed, brown_um: brown, green_um: s.ratio * brown };
}

function greenYears(s: Setup): number | null {
  const steady = steadyYears(s);
  let high: number = steady ?? 1;
  if (steady === null) {
    while (layers(s, high).green_um < COVER_UM) high *= 2;
  } else if (layers(s, high).green_um < COVER_UM) {
    return null;
  }
  let low = 0;
  for (let i = 0; i < 100; i += 1) {
    const middle: number = (low + high) / 2;
    if (layers(s, middle).green_um < COVER_UM) low = middle;
    else high = middle;
  }
  return high;
}

export function micrometreYears(place: Place, nth: number): number {
  if (!(Number.isInteger(nth) && nth >= 1 && nth <= 100)) throw new Error("a micrometre is the 1st to the 100th");
  const first = firstYearUm(place);
  const n = FITS[place][1];
  return (nth / first) ** (1 / n) - ((nth - 1) / first) ** (1 / n);
}

export function figures(s: Setup): PatinaFigures {
  checkSetup(s);
  const now = layers(s, s.years);
  return {
    now,
    coming_um: lossUm(s, s.years + 1) - now.loss_um,
    washed_year_um: s.runoff / COPPER_G_CM3,
    green_years: greenYears(s),
    steady_years: steadyYears(s),
    nth_years: NTH.map((nth) => micrometreYears(s.place, nth)),
  };
}
