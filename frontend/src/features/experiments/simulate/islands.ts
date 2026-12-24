/**
 * How many kinds live on an island, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/island_biogeography.py`: the two straight curves of MacArthur and
 * Wilson's balance, what an island settles at, how fast and how much it goes on changing; an island's story,
 * one throw a year for every kind of the mainland; the plants of thirty Galápagos islands and the straight line
 * through their logarithms; held to it by `simulate.test.ts`.
 *
 * Why here: the years run before the reader's eyes and the island changes under his hand. The generator is
 * 32-bit integer steps, so the port lands on the engine's kinds one by one. The page's start comes with the
 * defaults. A change to the model is made in Python first.
 */

export const POOL = 100;
export const ARRIVE_PER_YEAR = 0.05;
export const VANISH_PER_YEAR = 0.18;
export const REACH_KM = 50;
export const AREA_POWER = 0.5;
export const SMALLEST_KM2 = 0.1;
export const LARGEST_KM2 = 10_000;
export const FARTHEST_KM = 300;
export const MOST_YEARS = 2_000;
/** Area, km², and kinds of plants of thirty Galápagos islands. */
export const GALAPAGOS: readonly (readonly [number, number])[] = [
  [25.09, 58],
  [1.24, 31],
  [0.21, 3],
  [0.1, 25],
  [0.05, 2],
  [0.34, 18],
  [0.08, 24],
  [2.33, 10],
  [0.03, 8],
  [0.18, 2],
  [58.27, 97],
  [634.49, 93],
  [0.57, 58],
  [0.78, 5],
  [17.35, 40],
  [4669.32, 347],
  [129.49, 51],
  [0.01, 2],
  [59.56, 104],
  [17.95, 108],
  [0.23, 12],
  [4.89, 70],
  [551.62, 280],
  [572.33, 237],
  [903.82, 444],
  [24.08, 62],
  [170.92, 285],
  [1.84, 44],
  [1.24, 16],
  [2.85, 21],
];

const STEP = 0x6d2b79f5;

/** The engine's `Island`: its area, km², and its distance from the mainland's coast, km. */
export interface Island {
  area_km2: number;
  distance_km: number;
}

/** The engine's `IslandFigures`. */
export interface IslandFigures {
  arrive: number;
  vanish: number;
  balance: number;
  turnover: number;
  scatter: number;
  ninety_years: number;
  tenfold: number;
}

/** The engine's `Run`: an island's story, year by year from 0. */
export interface Run {
  seed: number;
  living: readonly number[];
  arrived: readonly number[];
  vanished: readonly number[];
  counts: readonly number[];
  means: readonly number[];
}

/** The engine's `Fit`: `S = c·A^z`. */
export interface Fit {
  c: number;
  z: number;
}

/** The engine's `Island.__post_init__`: the same bounds, the same refusals. */
function check(island: Island): void {
  if (!(island.area_km2 >= SMALLEST_KM2 && island.area_km2 <= LARGEST_KM2))
    throw new Error(`an island has ${SMALLEST_KM2} to ${LARGEST_KM2} km²`);
  if (!(island.distance_km >= 0 && island.distance_km <= FARTHEST_KM))
    throw new Error(`an island lies 0 to ${FARTHEST_KM} km off`);
}

/** `i` and `e`, a year. */
const rates = (areaKm2: number, distanceKm: number): [number, number] => [
  ARRIVE_PER_YEAR * Math.exp(-distanceKm / REACH_KM),
  VANISH_PER_YEAR / areaKm2 ** AREA_POWER,
];

/** What the island settles at, how fast, and how much it goes on changing. */
export function figures(island: Island): IslandFigures {
  check(island);
  const [arrive, vanish] = rates(island.area_km2, island.distance_km);
  const share = arrive / (arrive + vanish);
  const [more, fewer] = rates(10 * island.area_km2, island.distance_km);
  return {
    arrive,
    vanish,
    balance: POOL * share,
    turnover: POOL * share * vanish,
    scatter: Math.sqrt(POOL * share * (1 - share)),
    ninety_years: Math.log(10) / (arrive + vanish),
    tenfold: more / (more + fewer) / share,
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Year 0: nobody lives there. */
export function begin(seed: number): Run {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("a seed is a whole number of 32 bits");
  return { seed, living: [], arrived: [], vanished: [], counts: [0], means: [0] };
}

/** The run gone on by `years` on `island`, up to `MOST_YEARS`: one throw a year for every kind. */
export function live(island: Island, run: Run, years: number): Run {
  check(island);
  if (!(years >= 0)) throw new Error("years go forward");
  const [arrive, vanish] = rates(island.area_km2, island.distance_km);
  const both = arrive + vanish;
  const gone = 1 - Math.exp(-both);
  const comes = (arrive / both) * gone;
  const goes = (vanish / both) * gone;
  const there = new Array<boolean>(POOL).fill(false);
  for (const kind of run.living) there[kind] = true;
  let { arrived, vanished } = run;
  const counts = [...run.counts];
  const means = [...run.means];
  const steps = Math.min(years, MOST_YEARS + 1 - counts.length);
  for (let step = 0; step < steps; step++) {
    const first = (counts.length - 1) * POOL;
    const came: number[] = [];
    const went: number[] = [];
    for (let kind = 0; kind < POOL; kind++) {
      const thrown = draw(run.seed, first + kind);
      if (there[kind] ? thrown < goes : thrown < comes) (there[kind] ? went : came).push(kind);
    }
    for (const kind of came) there[kind] = true;
    for (const kind of went) there[kind] = false;
    [arrived, vanished] = [came, went];
    const mean = means[means.length - 1];
    counts.push(counts[counts.length - 1] + came.length - went.length);
    means.push(mean + ((POOL * arrive) / both - mean) * gone);
  }
  const living = there.flatMap((here, kind) => (here ? [kind] : []));
  return { seed: run.seed, living, arrived, vanished, counts, means };
}

/** The straight line through `(log A, log S)` with the least squares. */
export function fit(points: readonly (readonly [number, number])[]): Fit {
  if (points.length < 2) throw new Error("a line needs two islands");
  const x = points.map(([area]) => Math.log(area));
  const y = points.map(([, kinds]) => Math.log(kinds));
  const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
  const [midX, midY] = [mean(x), mean(y)];
  const spread = x.reduce((sum, a) => sum + (a - midX) ** 2, 0);
  const z = x.reduce((sum, a, k) => sum + (a - midX) * (y[k] - midY), 0) / spread;
  return { c: Math.exp(midY - z * midX), z };
}
