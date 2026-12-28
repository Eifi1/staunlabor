/**
 * How often a body from space strikes the earth, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/impact_rate.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the years run at 60 frames a second and the sliders are answered at once. The draws are the engine's, so both see the same hits.
 * Not ported: the wait of one given place, which only a check case works out. A change to the model is made in Python first.
 */

const DENSITY = 2600.0;
const SPEED_M_S = 17000.0;
const KT_J = 4.18e12;
const FLASHES = [3.7, -0.9] as const;
const COUNTS = [109.0, 0.78] as const;
const JOIN_KT = ((COUNTS[0] * FLASHES[0]) / 1000 ** COUNTS[1]) ** (1 / (-FLASHES[1] - COUNTS[1]));

export const SIZE_M = [2.0, 10_000.0] as const;
export const YEARS = [1.0, 1e8] as const;
export const MOST_SEED = 4_294_967_295;
const LARGEST_M = 50_000.0;

/** Wikipedia's two tables, "Impact event": diameter, m, and years between two such hits. */
export const TABLE: readonly (readonly [number, number])[] = [
  [4.0, 1.3],
  [7.0, 4.6],
  [10.0, 10.0],
  [15.0, 27.0],
  [20.0, 60.0],
  [30.0, 185.0],
  [50.0, 764.0],
  [70.0, 1900.0],
  [85.0, 3300.0],
  [100.0, 5200.0],
  [130.0, 11000.0],
  [150.0, 16000.0],
  [200.0, 36000.0],
  [250.0, 59000.0],
  [300.0, 73000.0],
  [400.0, 100000.0],
  [700.0, 190000.0],
  [1000.0, 440000.0],
];

/** The engine's `Watch`: the body one asks about, the years one waits, and which draw of the hits. */
export interface Watch {
  size_m: number;
  years: number;
  seed: number;
}

/** The engine's `Odds`. */
export interface Odds {
  energy_mt: number;
  mean_years: number;
  chance: number;
  of_hundred: number;
}

/** The engine's `Hit`: one larger than all before it. */
export interface Hit {
  year: number;
  size_m: number;
}

/** What the engine's `Watch` refuses. */
function check({ size_m, years, seed }: Watch): void {
  if (!(size_m >= SIZE_M[0] && size_m <= SIZE_M[1])) throw new Error("the body is 2 m to 10 km across");
  if (!(years >= YEARS[0] && years <= YEARS[1])) throw new Error("one waits 1 to 100 million years");
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MOST_SEED))
    throw new Error("the seed is a whole number from 0 to 4294967295");
}

/** The energy of motion of a ball of stone, kilotons of TNT. */
const energyKt = (sizeM: number) => (Math.PI * DENSITY * sizeM ** 3 * SPEED_M_S ** 2) / 12 / KT_J;

/** The mean wait by the satellites' flashes, and by the counted asteroids, for this size or more. */
export const flashesYears = (sizeM: number) => 1 / (FLASHES[0] * energyKt(sizeM) ** FLASHES[1]);
export const countsYears = (sizeM: number) => COUNTS[0] * (energyKt(sizeM) / 1000) ** COUNTS[1];

/** The size at which the two laws give the same wait, m. */
export const JOIN_M = Math.cbrt((12 * JOIN_KT * KT_J) / (Math.PI * DENSITY * SPEED_M_S ** 2));
const JOIN_YEARS = 1 / (FLASHES[0] * JOIN_KT ** FLASHES[1]);

/** The mean time between two hits of at least this size, anywhere on the earth. */
export function meanYears(sizeM: number): number {
  return energyKt(sizeM) < JOIN_KT ? flashesYears(sizeM) : countsYears(sizeM);
}

/** The size that comes once in `years` on average, m. */
export function sizeFor(years: number): number {
  const kt =
    years < JOIN_YEARS ? (years * FLASHES[0]) ** (-1 / FLASHES[1]) : 1000 * (years / COUNTS[0]) ** (1 / COUNTS[1]);
  return Math.min(LARGEST_M, Math.cbrt((12 * kt * KT_J) / (Math.PI * DENSITY * SPEED_M_S ** 2)));
}

export function figures(watch: Watch): Odds {
  check(watch);
  const mean = meanYears(watch.size_m);
  const chance = -Math.expm1(-watch.years / mean);
  return {
    energy_mt: energyKt(watch.size_m) / 1000,
    mean_years: mean,
    chance,
    of_hundred: Math.floor(100 * chance + 0.5),
  };
}

/** Mulberry32 from `seed`: the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The largest hit of the first year, and every later one that beats all before it, up to 100 million years. */
export function history(seed: number): Hit[] {
  const draw = mulberry(seed);
  const even = () => 1 - draw();
  let year: number = YEARS[0];
  let rare = year / Math.max(-Math.log(even()), 1e-12);
  const hits: Hit[] = [{ year, size_m: sizeFor(rare) }];
  while (hits[hits.length - 1].size_m < LARGEST_M) {
    year -= rare * Math.log(even());
    if (year > YEARS[1]) break;
    rare /= even();
    hits.push({ year, size_m: sizeFor(rare) });
  }
  return hits;
}
