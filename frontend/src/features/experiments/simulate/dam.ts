/**
 * The wall that feels only the depth, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dam_pressure.py` — the lake's push, the
 * wall's weight and the water under it, how the wall gives way and at what depth,
 * and the foot it needs — held to it by `simulate.test.ts`.
 *
 * Why here: every slider and every moment of the filling lake asks anew. A change
 * to the model is made in Python first.
 */

export const G0 = 9.80665;
const WATER_KG_M3 = 1000;
const CONCRETE_KG_M3 = 2400;
const HEAVIER = CONCRETE_KG_M3 / WATER_KG_M3;

export const LEAST_HEIGHT_M = 10;
export const MOST_HEIGHT_M = 300;
export const LEAST_BASE_M = 5;
export const MOST_BASE_M = 400;
export const MOST_CREST_M = 30;
export const LEAST_FRICTION = 0.55;
export const MOST_FRICTION = 1;
export const LEAST_LAKE_M = 10;
export const MOST_LAKE_M = 10_000;

const HALVINGS = 60;

/** The engine's `Dam`. */
export interface Dam {
  height_m: number;
  depth_m: number;
  base_m: number;
  crest_m: number;
  uplift: number;
  friction: number;
  lake_m: number;
}

export type DamState = "stands" | "opens" | "slides" | "tips";

/** The engine's `DamFigures`. */
export interface DamFigures {
  state: DamState;
  bottom_kpa: number;
  push_n: number;
  weight_n: number;
  uplift_n: number;
  meets: number;
  grip: number;
  needed_m: number;
  gives_way_m: number | null;
  lake_t: number;
}

/** The engine's `Dam.__post_init__`: the same bounds, the same refusals. */
function checkDam(d: Dam): void {
  const bounds: readonly (readonly [string, number, number, number, string])[] = [
    ["the wall's height", d.height_m, LEAST_HEIGHT_M, MOST_HEIGHT_M, " m"],
    ["the wall's foot", d.base_m, LEAST_BASE_M, MOST_BASE_M, " m"],
    ["the wall's crest", d.crest_m, 0, MOST_CREST_M, " m"],
    ["the share of the pressure under the wall", d.uplift, 0, 1, ""],
    ["the friction", d.friction, LEAST_FRICTION, MOST_FRICTION, ""],
    ["the lake's length", d.lake_m, LEAST_LAKE_M, MOST_LAKE_M, " m"],
  ];
  for (const [name, value, low, high, unit] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) {
      throw new Error(`${name} is ${low} to ${high}${unit}`);
    }
  }
  if (!(Number.isFinite(d.depth_m) && d.depth_m >= 0 && d.depth_m <= d.height_m)) {
    throw new Error("the water reaches from the ground to the crest at most");
  }
  if (d.crest_m > d.base_m) throw new Error("the wall is no wider at its crest than at its foot");
}

/** The narrowest foot with which the wall neither slides nor opens at its heel. */
export function neededM(d: Dam): number {
  const wall = HEAVIER * d.height_m;
  const kept = wall - d.uplift * d.depth_m;
  const half = (wall * d.crest_m) / 2;
  const shut = (Math.sqrt(half ** 2 + kept * (wall * d.crest_m ** 2 + d.depth_m ** 3)) - half) / kept;
  const held = (d.depth_m ** 2 / d.friction - wall * d.crest_m) / kept;
  return Math.max(shut, held, d.crest_m);
}

function slidesAt(d: Dam): number {
  const half = (d.friction * d.uplift * d.base_m) / 2;
  return Math.sqrt(half ** 2 + d.friction * HEAVIER * d.height_m * (d.base_m + d.crest_m)) - half;
}

function tipsAt(d: Dam): number {
  const [b, c] = [d.base_m, d.crest_m];
  const slope = 2 * d.uplift * b ** 2;
  const goal = HEAVIER * d.height_m * (2 * b ** 2 + 2 * b * c - c ** 2);
  let [low, high] = [0, goal ** (1 / 3)];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (middle ** 3 + slope * middle < goal) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export function figures(d: Dam): DamFigures {
  checkDam(d);
  const [b, c, h] = [d.base_m, d.crest_m, d.depth_m];
  const bottom = WATER_KG_M3 * G0 * h;
  const push = (bottom * h) / 2;
  const weight = (CONCRETE_KG_M3 * G0 * d.height_m * (b + c)) / 2;
  const uplift = (d.uplift * bottom * b) / 2;
  const centre = (b ** 2 + b * c + c ** 2) / (3 * (b + c));
  const meets = (weight * centre + (push * h) / 3 - (uplift * b) / 3) / ((weight - uplift) * b);
  const [slides, tips] = [slidesAt(d), tipsAt(d)];
  const first = Math.min(slides, tips);
  const givenWay = slides <= tips ? "slides" : "tips";
  const upright = meets > 2 / 3 ? "opens" : "stands";
  return {
    state: h > first ? givenWay : upright,
    bottom_kpa: bottom / 1000,
    push_n: push,
    weight_n: weight,
    uplift_n: uplift,
    meets,
    grip: push / (weight - uplift),
    needed_m: neededM(d),
    gives_way_m: first < d.height_m ? first : null,
    lake_t: (WATER_KG_M3 * h * d.lake_m) / 1000,
  };
}
