/**
 * The dune that walks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sand_dunes.py` — how fast a dune of a height goes, its shape, a grain's rounds
 * through it, the chase of two dunes and the cone cut into slices — held to it by `simulate.test.ts`.
 *
 * Why here: the dunes are drawn at 60 frames a second and follow the reader's sliders. A change to the model is made in
 * Python first.
 */

type Pair = readonly [number, number];
/** By whose measurements the dunes go: what the wind carries at most, m² a year, and the height taken off, m. */
export type Wind = "finkel" | "hastenrath";
const WINDS: Readonly<Record<Wind, Pair>> = { finkel: [85.0, 1.8], hastenrath: [425.0, 10.9] };
const LENGTH: Pair = [10.8, 5.5];
const WIDTH: Pair = [8.8, 8.6];
/** The horns' length, m for each metre of height. */
export const HORNS = 9.1;
const SLIP_DEG = 34.0;
export const HEIGHT_M: Pair = [1.5, 15.0];
/** From the rear dune's horns to the front one's back at the start, m. */
export const GAP_M = 60.0;
const MERGES = 0.07;
const SWAPS = 0.25;
const PILE_M = 6.0;
const SLICES = 21;

/** What the two curves are drawn through, read off a figure: height, m, and speed, m a year. */
export const FINKEL: readonly Pair[] = [
  [1.0, 30.0],
  [2.0, 22.6],
  [3.0, 18.1],
  [4.0, 15.0],
  [5.0, 13.0],
  [6.0, 11.3],
  [1.0, 32.3],
  [2.0, 22.0],
  [3.0, 16.9],
  [4.0, 14.5],
  [5.0, 12.2],
  [6.0, 11.5],
  [7.0, 9.2],
];
export const HASTENRATH: readonly Pair[] = [
  [1.6, 33.1],
  [2.0, 30.6],
  [2.55, 27.6],
  [3.0, 29.7],
  [3.55, 31.4],
  [4.0, 29.4],
  [4.55, 26.9],
  [5.0, 25.9],
  [5.5, 21.7],
];

/** Two dunes on one line: by whose wind, and the heights of the rear and the front one, m. */
export interface Chase {
  wind: Wind;
  rear_m: number;
  front_m: number;
}

/** Each dune's speed, m a year, the years to go its own length and the sand over its crest, m³ a year for each metre of
 *  width; when the rear one has caught up, years, or never; its volume over the front one's; what follows. */
export interface ChaseFigures {
  rear_speed: number;
  front_speed: number;
  rear_turnover: number;
  front_turnover: number;
  rear_sand: number;
  front_sand: number;
  meets: number | null;
  volumes: number;
  outcome: "never" | "merge" | "shed" | "swap";
}

function check(chase: Chase): void {
  if (!Object.hasOwn(WINDS, chase.wind)) throw new Error("the wind is Finkel's or Hastenrath's");
  const [low, high] = HEIGHT_M;
  for (const [value, name] of [
    [chase.rear_m, "the rear dune"],
    [chase.front_m, "the front dune"],
  ] as const) {
    if (!(value >= low && value <= high)) throw new Error(`the height of ${name} in metres: ${low} to ${high}`);
  }
}

/** How far a dune (or a slice of one) of this height goes, m a year. */
export function speed(wind: Wind, height: number): number {
  const [carried, cut] = WINDS[wind];
  return carried / (cut + height);
}

/** From the foot of the back to the foot of the slip face, m. */
export function length(height: number): number {
  return LENGTH[0] + LENGTH[1] * height;
}

/** Across the wind, m. */
export function width(height: number): number {
  return WIDTH[0] + WIDTH[1] * height;
}

/** How far the slip face reaches along the ground, m. */
export function slip(height: number): number {
  return height / Math.tan((SLIP_DEG * Math.PI) / 180);
}

/** Where the back is at `level`, a share of the height, m from its foot. */
export function crossing(height: number, level: number): number {
  return (length(height) - slip(height)) * (0.5 - Math.sin(Math.asin(1 - 2 * level) / 3));
}

/** A grain that began under the crest at `level`, after the dune has `travelled` m: where it lies, m from the foot of the
 *  back, and how far the dune has gone since the grain came to rest there, m. */
export function grain(height: number, level: number, travelled: number): Pair {
  const back = crossing(height, level);
  const front = length(height) - level * slip(height);
  const since = (front - (length(height) - slip(height)) + travelled) % (front - back);
  return [front - since, since];
}

/** The page's figures for `chase`. */
export function figures(chase: Chase): ChaseFigures {
  check(chase);
  const rear = speed(chase.wind, chase.rear_m);
  const front = speed(chase.wind, chase.front_m);
  const volumes = (width(chase.rear_m) / width(chase.front_m)) ** 3;
  const meets = chase.rear_m < chase.front_m ? GAP_M / (rear - front) : null;
  let outcome: ChaseFigures["outcome"] = "never";
  if (meets !== null) outcome = volumes < MERGES ? "merge" : volumes > SWAPS ? "swap" : "shed";
  return {
    rear_speed: rear,
    front_speed: front,
    rear_turnover: length(chase.rear_m) / rear,
    front_turnover: length(chase.front_m) / front,
    rear_sand: rear * chase.rear_m,
    front_sand: front * chase.front_m,
    meets,
    volumes,
    outcome,
  };
}

/** From the rear dune's horns to the front one's back after `years`, m; never less than naught. */
export function gap(chase: Chase, years: number): number {
  const closing = speed(chase.wind, chase.rear_m) - speed(chase.wind, chase.front_m);
  return Math.max(0, GAP_M - closing * years);
}

/** The cone's slices after `years`: each one's distance from the middle, its back and its front foot, m. */
export function slices(years: number): (readonly [number, number, number])[] {
  if (!(Number.isFinite(years) && years >= 0)) throw new Error("the years: naught or more");
  const radius = slip(PILE_M);
  return Array.from({ length: SLICES }, (_, k) => {
    const aside = radius * ((2 * k + 1) / SLICES - 1);
    const half = Math.sqrt(radius ** 2 - aside ** 2);
    const gone = years * speed("finkel", PILE_M * (1 - Math.abs(aside) / radius));
    return [aside, gone - half, gone + half] as const;
  });
}
