/**
 * How radioactive a banana is, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/banana_dose.py` — the decays a second of the potassium on the plate and in the
 * person, the dose of the body's own potassium and of the surplus until it is gone, the surplus so many hours after the
 * meal — held to it by `simulate.test.ts`. The moments of single decays, drawn from a seed, are this file's alone: they
 * only draw the engine's mean rate, and the same test holds them to chance.
 *
 * Why here: the sliders, the clock and the drawing follow at once. Closed forms, no time loop. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in Python first.
 */

const HALF_LIFE_A = 1.2522e9;
const SHARE = 0.00011668;
const K40_G_MOL = 39.9639982;
const K_G_MOL = 39.0983;
const AVOGADRO = 6.02214076e23;
const YEAR_S = 365.25 * 86400;
const IN_BANANA = 0.00358;
const IN_BODY = 0.0018;
const USV_A_PER_BQ_KG = 3.0;
const FASTEST_S = 1000.0;
const MASK = 0xffffffff;

const BQ_PER_G = ((Math.LN2 / (HALF_LIFE_A * YEAR_S)) * AVOGADRO * SHARE) / K_G_MOL;
export const DOSES_USV = {
  usual: 0.1,
  dental: 5.0,
  flight: 80.0,
  head_ct: 1400.0,
  swiss_year: 6000.0,
  blood: 100_000.0,
};
export const MASS_G: readonly [number, number] = [80.0, 200.0];
export const COUNT: readonly [number, number] = [1, 6];
export const PERSON_KG: readonly [number, number] = [40.0, 120.0];
export const HALF_H: readonly [number, number] = [1.0, 720.0];
export const MINUTE_S = 60.0;
export const SEED = 40;

/** The engine's `Meal`: a banana's flesh, g, how many, the person, kg, and when half of the surplus has gone, h. */
export interface Meal {
  mass_g: number;
  count: number;
  person_kg: number;
  half_h: number;
}

/** The engine's `BananaFigures`. */
export interface BananaFigures {
  plate_g: number;
  body_g: number;
  body_k40_mg: number;
  plate_bq: number;
  body_bq: number;
  own_day_usv: number;
  own_year_usv: number;
  extra_usv: number;
  like_own_s: number;
}

/** The engine's `Meal.__post_init__`: the same bounds, the same refusals. */
function checkMeal(meal: Meal): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["a banana's flesh in g", meal.mass_g, MASS_G],
    ["the person in kg", meal.person_kg, PERSON_KG],
    ["the surplus's half-time in h", meal.half_h, HALF_H],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
  if (!(Number.isInteger(meal.count) && meal.count >= COUNT[0] && meal.count <= COUNT[1])) {
    throw new Error(`a whole number of bananas, ${COUNT[0]} to ${COUNT[1]}`);
  }
}

const plateG = (meal: Meal) => meal.count * meal.mass_g * IN_BANANA;

export function excessBq(meal: Meal, hours: number): number {
  checkMeal(meal);
  if (!(Number.isFinite(hours) && hours >= 0)) throw new Error("the hours since the meal are naught or more");
  return plateG(meal) * BQ_PER_G * 2 ** (-hours / meal.half_h);
}

export function figures(meal: Meal): BananaFigures {
  checkMeal(meal);
  const plate = plateG(meal) * BQ_PER_G;
  const bodyG = meal.person_kg * 1000 * IN_BODY;
  const body = bodyG * BQ_PER_G;
  const ownYear = (USV_A_PER_BQ_KG * body) / meal.person_kg;
  const stay = (meal.half_h * 3600) / Math.LN2;
  const likeOwn = (plate / body) * stay;
  return {
    plate_g: plateG(meal),
    body_g: bodyG,
    body_k40_mg: ((bodyG * SHARE * K40_G_MOL) / K_G_MOL) * 1000,
    plate_bq: plate,
    body_bq: body,
    own_day_usv: ownYear / 365.25,
    own_year_usv: ownYear,
    extra_usv: (ownYear * likeOwn) / YEAR_S,
    like_own_s: likeOwn,
  };
}

/** Mulberry32 from `seed`: a draw in `[0, 1)` at every call, the engine's bit for bit. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function decays(rate: number, seed: number = SEED): number[] {
  if (!(Number.isFinite(rate) && rate > 0 && rate <= FASTEST_S)) {
    throw new Error(`the decays a second are above 0 and at most ${FASTEST_S}`);
  }
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MASK)) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  const next = draws(seed);
  const out: number[] = [];
  let now = -Math.log(1 - next()) / rate;
  while (now <= MINUTE_S) {
    out.push(now);
    now -= Math.log(1 - next()) / rate;
  }
  return out;
}
