/**
 * Why the night is black, in the browser: the engine's free line of sight among trunks and stars
 * (`olbers_paradox.py`), ported function for function and held to it by `engine-cases.json`
 * (`simulate.test.ts`). The page asks this file, not a route. What the model is, where its numbers come
 * from and what is left out stands in the engine's docstring.
 */

export type Place = "forest" | "sky";
export type Stars = "mean" | "near" | "kelvin";
export const PLACES: readonly Place[] = ["forest", "sky"];
export const STARS: readonly Stars[] = ["mean", "near", "kelvin"];

const SUN_M = 6.957e8;
const AU_M = 1.495978707e11;
const PARSEC_M = 3.0856775814913673e16;
const LIGHT_YEAR_M = 9.4607304725808e15;
const MEAN_PER_MPC3 = 2.97e8;
const NEAR_PER_PC3 = 0.14;
const KELVIN_SUNS = 1e9;
const KELVIN_KM = 3.09e16;
/** The age of the universe, years. */
export const AGE_YR = 13.787e9;

/** The sliders' ends: trees per hectare, trunks in cm, the forest's depth in m, the light's time in years. */
export const TREES_HA = [100, 1500] as const;
export const TRUNK_CM = [10, 80] as const;
export const DEPTH_M = [5, 300] as const;
export const YEARS = [1e9, 1e26] as const;
/** The largest seed. */
export const MOST_SEED = 2 ** 32 - 1;

/** The forest's picture: how wide one looks, rad. */
export const VIEW_RAD = Math.PI / 3;
/** The patch of sky, in units of the drawing, and a star's radius there at one free line of sight. */
export const PATCH = [400, 230] as const;
export const STAR_AT_ONE = 24;
/** How many free lines of sight the patch is drawn to; farther out it is drawn full. */
export const PATCH_REACH = 5;
const GRID = 5;

export interface Setup {
  place: Place;
  trees_ha: number;
  trunk_cm: number;
  depth_m: number;
  stars: Stars;
  /** How long light has been under way, years. */
  years: number;
  seed: number;
}

/** The engine's `Figures`: lengths in metres in the forest, in light years in the sky. */
export interface NightFigures {
  free: number;
  reach: number;
  lengths: number;
  covered: number;
  drawn: number;
  closed: number;
  ages: number;
  suns: number;
}

/** What is seen of a trunk: from, to (rad across the picture), and how far off, m. */
export type Trunk = readonly [from: number, to: number, far: number];
/** A star of the patch: how far off, in free lines of sight, and where. */
export type Star = readonly [far: number, x: number, y: number];

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!PLACES.includes(s.place)) throw new Error("one looks into the forest or into the sky");
  if (!STARS.includes(s.stars)) {
    throw new Error("the stars stand as on average, as round the sun or as Kelvin had them");
  }
  if (!within(s.trees_ha, TREES_HA)) throw new Error("a forest has 100 to 1500 trees per hectare");
  if (!within(s.trunk_cm, TRUNK_CM)) throw new Error("a trunk is 10 to 80 cm across");
  if (!within(s.depth_m, DEPTH_M)) throw new Error("the forest is 5 to 300 m deep");
  if (!within(s.years, YEARS)) throw new Error("light is under way for 10⁹ to 10²⁶ years");
  if (!(Number.isInteger(s.seed) && within(s.seed, [0, MOST_SEED]))) {
    throw new Error("a seed is a whole number below 2³²");
  }
}

/** Mulberry32, as the engine's `_draws`. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** How many suns there are to a cubic metre. */
function sunsPerM3(stars: Stars): number {
  if (stars === "mean") return MEAN_PER_MPC3 / (1e6 * PARSEC_M) ** 3;
  if (stars === "near") return NEAR_PER_PC3 / PARSEC_M ** 3;
  return KELVIN_SUNS / ((4 / 3) * Math.PI * (KELVIN_KM * 1000) ** 3);
}

/** The mean way of a line of sight to the first trunk, m, or to the first star, light years. */
export function freeView(s: Setup): number {
  checkSetup(s);
  if (s.place === "forest") return 1e6 / (s.trees_ha * s.trunk_cm);
  return 1 / (sunsPerM3(s.stars) * Math.PI * SUN_M ** 2) / LIGHT_YEAR_M;
}

/** The share of all lines of sight that have ended after `lengths` free lines of sight. */
export function covered(lengths: number): number {
  return -Math.expm1(-lengths);
}

/** For each shell: what its stars would cover if none hid another, and what they newly cover. */
export function shells(count: number, thickness: number): [number, number][] {
  return Array.from({ length: count }, (_, k) => [thickness, covered((k + 1) * thickness) - covered(k * thickness)]);
}

/** What one sees of the trunks, the nearest first. */
export function trunks(s: Setup): Trunk[] {
  checkSetup(s);
  const next = draws(s.seed);
  let gaps: [number, number][] = [[0, VIEW_RAD]];
  const seen: Trunk[] = [];
  let total = 0;
  while (gaps.length) {
    total -= Math.log(1 - next());
    const r = Math.sqrt((2e4 * total) / (s.trees_ha * VIEW_RAD));
    const middle = next() * VIEW_RAD;
    if (r > s.depth_m) break;
    const half = Math.min(s.trunk_cm / 100 / r, VIEW_RAD) / 2;
    for (const shift of [-VIEW_RAD, 0, VIEW_RAD]) {
      const [low, high] = [middle - half + shift, middle + half + shift];
      if (high <= 0 || low >= VIEW_RAD) continue;
      const left: [number, number][] = [];
      for (const [a, b] of gaps) {
        if (high <= a || low >= b) {
          left.push([a, b]);
          continue;
        }
        seen.push([Math.max(a, low), Math.min(b, high), r]);
        if (a < low) left.push([a, low]);
        if (high < b) left.push([high, b]);
      }
      gaps = left;
    }
  }
  return seen;
}

/** The last patch worked out, so that a run over the years does it once. */
let kept: { seed: number; stars: Star[]; ends: number[] } | null = null;

/** The patch's stars, the nearest first. */
export function starField(seed: number): Star[] {
  if (kept?.seed === seed) return kept.stars;
  const next = draws(seed);
  const perCube = (PATCH[0] * PATCH[1]) / (3 * Math.PI * STAR_AT_ONE ** 2);
  const stars: Star[] = [];
  let total = 0;
  for (;;) {
    total -= Math.log(1 - next());
    const far = Math.cbrt(total / perCube);
    if (far > PATCH_REACH) break;
    stars.push([far, next() * PATCH[0], next() * PATCH[1]]);
  }
  kept = { seed, stars, ends: firstStars(stars) };
  return stars;
}

const wrapped = (n: number, size: number) => ((n % size) + size) % size;

/** For each point of a net over the patch how far off the first star in its way is. */
function firstStars(stars: Star[]): number[] {
  const [columns, rows] = [PATCH[0] / GRID, PATCH[1] / GRID];
  const ends = new Array<number>(columns * rows).fill(Infinity);
  for (const [far, x, y] of stars) {
    const radius = STAR_AT_ONE / far;
    const reach = Math.ceil(radius / GRID);
    const [across, up] = [Math.min(reach, columns / 2), Math.min(reach, rows / 2)];
    for (let i = -across; i <= across; i++) {
      for (let j = -up; j <= up; j++) {
        const [column, row] = [Math.floor(x / GRID) + i, Math.floor(y / GRID) + j];
        if (((column + 0.5) * GRID - x) ** 2 + ((row + 0.5) * GRID - y) ** 2 > radius ** 2) continue;
        const at = wrapped(row, rows) * columns + wrapped(column, columns);
        if (far < ends[at]) ends[at] = far;
      }
    }
  }
  return ends;
}

function drawnShare(s: Setup, lengths: number): number {
  if (s.place === "forest") return trunks(s).reduce((sum, [a, b]) => sum + (b - a), 0) / VIEW_RAD;
  if (lengths >= PATCH_REACH) return 1;
  starField(s.seed);
  const ends = kept?.ends ?? [];
  return ends.filter((far) => far <= lengths).length / ends.length;
}

/** The page's numbers. */
export function figures(s: Setup): NightFigures {
  const sky = s.place === "sky";
  const free = freeView(s);
  const reach = sky ? s.years : s.depth_m;
  const lengths = reach / free;
  const share = covered(lengths);
  return {
    free,
    reach,
    lengths,
    covered: share,
    drawn: drawnShare(s, lengths),
    closed: free * Math.log(100),
    ages: sky ? free / AGE_YR : 0,
    suns: sky ? share * 4 * (AU_M / SUN_M) ** 2 : 0,
  };
}
