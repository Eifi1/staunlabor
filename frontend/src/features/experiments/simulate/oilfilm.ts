/**
 * How thin is thin, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/oil_monolayer.py` — the patch of an oil
 * one molecule high, the height a reader works out from its diameter, and the
 * molecules in a mole that follow — held to it by `simulate.test.ts`.
 *
 * Why here: the figures answer a ruler under the hand, and the patch grows frame
 * by frame. A change to the model is made in Python first.
 */

/** The engine's `Place`. */
export interface Place {
  water_m: number;
  film_nm: number;
  molar_m3: number;
  least_nl: number;
  most_nl: number;
}

export type PlaceName = "dish" | "tub" | "pond";

const OLEIC_M3 = (282.468 / 0.895) * 1e-6;
const TRIOLEIN_M3 = (885.432 / 0.9078) * 1e-6;

export const PLACES: Record<PlaceName, Place> = {
  dish: { water_m: 0.3, film_nm: 1.12, molar_m3: OLEIC_M3, least_nl: 5, most_nl: 60 },
  tub: { water_m: 0.84, film_nm: 1.3, molar_m3: TRIOLEIN_M3, least_nl: 100, most_nl: 1000 },
  pond: { water_m: 90, film_nm: 1.3, molar_m3: TRIOLEIN_M3, least_nl: 5e5, most_nl: 5e6 },
};

const POND_M = Math.sqrt((4 * (4046.8564224 / 2)) / Math.PI);

/** Oil, nL, and the diameter of its patch, m, as others give them. */
export const MEASURED: readonly (readonly ["school" | "rayleigh" | "franklin", number, number])[] = [
  ["school", 18, 0.15],
  ["school", 13, 0.104],
  ["school", 26, 0.132],
  ["school", 10, 0.13],
  ["rayleigh", 900, 0.84],
  ["franklin", 2e6, POND_M],
  ["franklin", 5e6, POND_M],
];

export const FIRST_COLOUR_NM = 150;

const ERROR = [0, 0.2] as const;
const SLENDER = [1, 6] as const;

/** The engine's `Reading`: the place, the oil in nL, the diameter as read in m, the part it may be
 *  wrong by, a molecule's height over its width. */
export interface Reading {
  place: PlaceName;
  oil_nl: number;
  read_m: number;
  error: number;
  slender: number;
}

/** The engine's `OilFigures`. */
export interface OilFigures {
  patch_m: number;
  free_m: number;
  full: boolean;
  area_m2: number;
  film_nm: number;
  low_nm: number;
  high_nm: number;
  mole: number;
  mole_low: number;
  mole_high: number;
}

/** The engine's `Reading.__post_init__`: the same bounds, the same refusals. */
function checkReading(reading: Reading): void {
  if (!(reading.place in PLACES)) throw new Error("the place is the dish, the tub or the pond");
  const place = PLACES[reading.place];
  const within = (value: number, low: number, high: number) => value >= low && value <= high;
  if (!within(reading.oil_nl, place.least_nl, place.most_nl)) {
    throw new Error("so much oil does not belong in this place");
  }
  if (!within(reading.read_m, 0.01 * place.water_m, place.water_m)) {
    throw new Error("the diameter read is a hundredth of the water to all of it");
  }
  if (!within(reading.error, ...ERROR)) throw new Error("the reading is wrong by at most a fifth");
  if (!within(reading.slender, ...SLENDER)) throw new Error("a molecule is 1 to 6 times as high as wide");
}

/** The width of a round film of so much oil, so high: `√(4V/(πh))`. */
function widthM(oilNl: number, filmNm: number): number {
  return Math.sqrt((4 * oilNl * 1e-12) / (Math.PI * filmNm * 1e-9));
}

/** The height of the film from the oil and the patch's diameter: `V/A`, `A = πD²/4`. */
export function heightNm(oilNl: number, readM: number): number {
  return ((oilNl * 1e-12) / ((Math.PI * readM * readM) / 4)) * 1e9;
}

/** The patch's true width: one molecule high, or the whole water. */
export function patchM(place: PlaceName, oilNl: number): number {
  return Math.min(widthM(oilNl, PLACES[place].film_nm), PLACES[place].water_m);
}

/** `k²·V_m/h³`: how many blocks `h` high and `h/k` wide fill a mole's volume. */
function moleculesInAMole(place: PlaceName, filmNm: number, slender: number): number {
  return (slender * slender * PLACES[place].molar_m3) / (filmNm * 1e-9) ** 3;
}

/** Everything the page shows of a reading. */
export function figures(reading: Reading): OilFigures {
  checkReading(reading);
  const { place, oil_nl, read_m, error, slender } = reading;
  const free = widthM(oil_nl, PLACES[place].film_nm);
  const film = heightNm(oil_nl, read_m);
  const low = film / (1 + error) ** 2;
  const high = film / (1 - error) ** 2;
  return {
    patch_m: patchM(place, oil_nl),
    free_m: free,
    full: free >= PLACES[place].water_m,
    area_m2: (Math.PI * read_m * read_m) / 4,
    film_nm: film,
    low_nm: low,
    high_nm: high,
    mole: moleculesInAMole(place, film, slender),
    mole_low: moleculesInAMole(place, high, slender),
    mole_high: moleculesInAMole(place, low, slender),
  };
}
