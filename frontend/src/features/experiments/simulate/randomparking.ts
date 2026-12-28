/**
 * Full with a quarter still free, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/car_parking_problem.py`, held to it by `simulate.test.ts`: the cars in the order they
 * come, the street's figures, Rényi's average for a long kerb.
 *
 * Why here: the cars come several a second and the sliders are answered at once. The draws are the engine's, so both park the
 * same cars. A change to the model is made in Python first.
 */

export const STREET = [3, 80] as const;
export const BAY = [1, 1.6] as const;
const WAYS: readonly string[] = ["random", "close", "bays"];
export const MOST_SEED = 4_294_967_295;
/** A gap that leaves less than this to spare counts as full. */
const SLIVER = 1e-6;
export const DISCS_COVERED = 0.547;
export const LONDON_GAPS = 500;
export const LONDON_MEAN_CM = 154.2;
/** Steps of the integration. */
const STEPS = 200;
/** Mulberry32's step. */
const STEP = 0x6d2b79f5;

/** How the cars park: anywhere by lot, each up to the last one, or in painted bays. */
export type Way = "random" | "close" | "bays";

/** The engine's `Setup`: the kerb's length, how the cars park, a bay's length, the draw. */
export interface Setup {
  street: number;
  way: Way;
  bay: number;
  seed: number;
}

/** The engine's `Car`: where its rear stands, in car lengths, and how many drove on just before it came. */
export interface Car {
  at: number;
  away: number;
}

/** The engine's `StreetFigures`: the street once so many cars stand there. */
export interface StreetFigures {
  cars: number;
  covered: number;
  away: number;
  open: number;
  gaps: number[];
  average: number;
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup({ street, way, bay, seed }: Setup): void {
  if (!Number.isInteger(street) || street < STREET[0] || street > STREET[1]) {
    throw new Error("the street is 3 to 80 car lengths long, a whole number");
  }
  if (!WAYS.includes(way)) throw new Error("the cars park at random, close up or in bays");
  if (!(bay >= BAY[0] && bay <= BAY[1])) throw new Error("a bay is 1 to 1.6 car lengths long");
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error("the seed is a whole number from 0 to 4294967295");
  }
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const total = (numbers: readonly number[]) => numbers.reduce((sum, n) => sum + n, 0);

/** Car after car at a spot drawn among those left, until no gap takes another. */
function atRandom({ street, seed }: Setup): Car[] {
  const cars: Car[] = [];
  const gaps: [number, number][] = [[0, street]];
  const spots = street - 1;
  for (;;) {
    const spare = gaps.map(([, length]) => (length >= 1 + SLIVER ? length - 1 : 0));
    const free = total(spare);
    if (free <= 0) return cars;
    const k = 2 * cars.length;
    // The free spots' share is each try's chance; the first car's is one.
    const away = free >= spots ? 0 : Math.floor(Math.log1p(-draw(seed, k)) / Math.log1p(-free / spots));
    let left = draw(seed, k + 1) * free;
    let i = 0;
    while (left >= spare[i] && i < gaps.length - 1) {
      left -= spare[i];
      i += 1;
    }
    // Rounding may carry the draw past the last spare gap: back to the last one that takes a car.
    while (spare[i] <= 0) {
      i -= 1;
      left = spare[i];
    }
    const [start, length] = gaps[i];
    left = Math.min(left, spare[i]);
    cars.push({ at: start + left, away });
    gaps.splice(i, 1, [start, left], [start + left + 1, length - 1 - left]);
  }
}

/** How many whole bays the kerb has room for. */
const bays = ({ street, bay }: Setup) => Math.floor(street / bay + 1e-9);

/** The painted bays filled in an order by lot, each car in the middle of its own. */
function inBays(setup: Setup): Car[] {
  const left = Array.from({ length: bays(setup) }, (_, i) => i);
  const cars: Car[] = [];
  while (left.length > 0) {
    const [bay] = left.splice(Math.floor(draw(setup.seed, cars.length) * left.length), 1);
    cars.push({ at: (bay + 0.5) * setup.bay - 0.5, away: 0 });
  }
  return cars;
}

/** The cars in the order they come, until the street is full. */
export function park(setup: Setup): Car[] {
  checkSetup(setup);
  if (setup.way === "random") return atRandom(setup);
  if (setup.way === "bays") return inBays(setup);
  return Array.from({ length: setup.street }, (_, i) => ({ at: i, away: 0 }));
}

/** How the inner integral, less `ln(1+u)`, grows with `s = u/(1+u)`. */
function slope(s: number): number {
  if (s <= 0) return 0;
  if (s >= 1) return 1;
  const u = s / (1 - s);
  return (1 + u) * (-Math.expm1(-u) / u - Math.exp(-u));
}

/** The covered share of a long kerb after so many arrivals per car length; for `Infinity` Rényi's constant. */
export function covered(arrivals: number): number {
  if (!(arrivals >= 0)) throw new Error("the arrivals per car length must be naught or more");
  const h = (arrivals === Infinity ? 1 : arrivals / (1 + arrivals)) / STEPS;
  let g = 0;
  let sum = 0;
  for (let i = 0; i < STEPS; i += 1) {
    const [first, quarter, middle, late, last] = [0, 1, 2, 3, 4].map((part) => slope((i + part / 4) * h));
    const half = g + (h / 12) * (first + 4 * quarter + middle);
    const whole = half + (h / 12) * (middle + 4 * late + last);
    sum += (h / 6) * (Math.exp(-2 * g) + 4 * Math.exp(-2 * half) + Math.exp(-2 * whole));
    g = whole;
  }
  return sum;
}

/** The page's numbers once `parked` of the `cars` (`park`'s) stand. */
export function figures(setup: Setup, cars: readonly Car[], parked: number): StreetFigures {
  checkSetup(setup);
  if (!Number.isInteger(parked) || parked < 0 || parked > cars.length) {
    throw new Error("no more cars can stand there than the street takes");
  }
  const here = cars.slice(0, parked);
  const rears = here.map((car) => car.at).sort((a, b) => a - b);
  // Every gap: from the end of the one before (or the kerb's start) to the next rear (or the kerb's end).
  const gaps = [...rears, setup.street]
    .map((next, i) => Math.max(0, next - (i === 0 ? 0 : rears[i - 1] + 1)))
    .sort((a, b) => b - a);
  return {
    cars: parked,
    covered: parked / setup.street,
    away: total(here.map((car) => car.away)),
    open: setup.way === "bays" ? bays(setup) - parked : gaps.filter((gap) => gap >= 1 + SLIVER).length,
    gaps,
    average: covered(Infinity) * (setup.street + 1) - 1,
  };
}
