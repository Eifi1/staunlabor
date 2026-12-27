/**
 * Not too hot, not too cold, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/habitable_zone.py`, held to it by `simulate.test.ts`: how warm a planet's ground is,
 * the four edges of the zone round its star, and the greenhouse a temperature needs.
 *
 * Why here: the picture answers the sliders at once. Closed forms, no time loop. A change to the model is made in Python first.
 */

const SIGMA = 5.670374419e-8;
const SOLAR_W_M2 = 1361;
export const FREEZES_K = 273.15;
export const BOILS_K = 373.15;
export const STAR_K = [2600, 7200] as const;
export const LIGHT_SUNS = [0.0005, 10] as const;
export const DISTANCE_AU = [0.01, 10] as const;
export const GREENHOUSE = [1, 120] as const;
export const ALBEDO = [0, 0.8] as const;

const FROM_K = 5780;
/** Kopparapu and others' Table 1: the light at the edge round the Sun, a, b, c, d. */
const EDGES = {
  venus: [1.776, 2.136e-4, 2.533e-8, -1.332e-11, -3.097e-15],
  inner: [1.107, 1.332e-4, 1.58e-8, -8.308e-12, -1.931e-15],
  outer: [0.356, 6.171e-5, 1.698e-9, -3.198e-12, -5.575e-16],
  mars: [0.32, 5.547e-5, 1.526e-9, -2.874e-12, -5.011e-16],
} as const;

type Place = "hot" | "hot_edge" | "inside" | "cold_edge" | "cold";
type Water = "ice" | "liquid" | "steam";

/** The engine's `World`: the star's surface, K, and light, suns; the planet's distance, au, greenhouse and albedo. */
export interface World {
  star_k: number;
  light_suns: number;
  distance_au: number;
  greenhouse: number;
  albedo: number;
}

/** The engine's `WorldFigures`. */
export interface WorldFigures {
  light: number;
  balance_k: number;
  ground_k: number;
  thaw: number;
  venus_au: number;
  inner_au: number;
  outer_au: number;
  mars_au: number;
  place: Place;
  water: Water;
}

function within(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `World` checks as it is made. */
function checkWorld(world: World): void {
  within(world.star_k, STAR_K, "the star's surface has 2600 to 7200 K");
  within(world.light_suns, LIGHT_SUNS, "the star gives 0.0005 to 10 suns of light");
  within(world.distance_au, DISTANCE_AU, "the planet is 0.01 to 10 astronomical units away");
  within(world.greenhouse, GREENHOUSE, "the greenhouse is 1 to 120 times");
  within(world.albedo, ALBEDO, "the albedo is naught to 0.8");
}

/** `d = √(L/s)`, `s` the edge's light for a star of this surface temperature. */
function edgeAu(starK: number, lightSuns: number, edge: keyof typeof EDGES): number {
  const t = starK - FROM_K;
  const [sun, a, b, c, d] = EDGES[edge];
  return Math.sqrt(lightSuns / (sun + t * (a + t * (b + t * (c + t * d)))));
}

/** `T_eq = (s·S☉·(1 − α)/(4σ))^(1/4)`. */
function balanceK(light: number, albedo: number): number {
  return ((light * SOLAR_W_M2 * (1 - albedo)) / (4 * SIGMA)) ** 0.25;
}

/** `g = (T/T_eq)⁴`: the greenhouse that gives the ground `groundK` at `distanceAu`; below one, no air helps. */
export function needed(world: World, distanceAu: number, groundK: number): number {
  return (groundK / balanceK(world.light_suns / distanceAu ** 2, world.albedo)) ** 4;
}

function placeOf(distance: number, venus: number, inner: number, outer: number, mars: number): Place {
  if (distance < venus) return "hot";
  if (distance < inner) return "hot_edge";
  if (distance <= outer) return "inside";
  return distance <= mars ? "cold_edge" : "cold";
}

/** The page's numbers. */
export function figures(world: World): WorldFigures {
  checkWorld(world);
  const light = world.light_suns / world.distance_au ** 2;
  const bare = balanceK(light, world.albedo);
  const ground = bare * world.greenhouse ** 0.25;
  const edge = (name: keyof typeof EDGES) => edgeAu(world.star_k, world.light_suns, name);
  const [venus, inner, outer, mars] = [edge("venus"), edge("inner"), edge("outer"), edge("mars")];
  return {
    light,
    balance_k: bare,
    ground_k: ground,
    thaw: needed(world, world.distance_au, FREEZES_K),
    venus_au: venus,
    inner_au: inner,
    outer_au: outer,
    mars_au: mars,
    place: placeOf(world.distance_au, venus, inner, outer, mars),
    water: ground < FREEZES_K ? "ice" : ground < BOILS_K ? "liquid" : "steam",
  };
}
