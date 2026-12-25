/**
 * The reactor in the ore, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/natural_reactor.py` (uranium-235's share by the two decays, how many
 * neutrons follow on one, the best and the least water, the last possible time, the water through a pulse and its
 * pause), held to it by `simulate.test.ts`.
 *
 * Why here: the sliders, the ticking and the curve answer at once. A change to the model is made in Python first.
 */

import { RATE_235, RATE_238, TODAY } from "./zircon";

export const NEW_NEUTRONS = 2.47;
export const SPLIT_235_B = 580.0;
export const CAUGHT_235_B = 690.0;
export const CAUGHT_238_B = 2.7;
export const CAUGHT_H_B = 0.33;
export const ESCAPE_FACTOR = 0.7031;
export const ESCAPE_POWER = 0.58;
export const ON_MIN = 30.0;
export const OFF_MIN = 150.0;
export const OXYGEN_MYR = 2200.0;
export const AGES_MYR = [0.0, 3000.0] as const;
export const WATER = [0.0, 10.0] as const;
export const POISON_B = [0.0, 20.0] as const;
const MOST_H = 1000.0;
const HALVINGS = 100;

/** The engine's `Seam`: how long ago, 10⁶ years; water molecules to one uranium atom; the foreign matter, barns. */
export interface Seam {
  age_myr: number;
  water: number;
  poison_b: number;
}

/** The engine's `OkloFigures`. */
export interface OkloFigures {
  share: number;
  stage: "ticks" | "dry" | "drowned" | "never";
  best_k: number;
  best_water: number;
  least_water: number | null;
  latest_myr: number;
  water_now: number;
  runs: boolean;
  k: number;
  in_238: number;
  in_water: number;
  in_poison: number;
  in_235: number;
  splits: number;
}

function check({ age_myr, water, poison_b }: Seam): void {
  if (!(age_myr >= AGES_MYR[0] && age_myr <= AGES_MYR[1])) {
    throw new Error(`the seam is looked at ${AGES_MYR[0]} to ${AGES_MYR[1]} million years ago`);
  }
  if (!(water >= WATER[0] && water <= WATER[1])) {
    throw new Error(`${WATER[0]} to ${WATER[1]} water molecules come to one uranium atom`);
  }
  if (!(poison_b >= POISON_B[0] && poison_b <= POISON_B[1])) {
    throw new Error(`the foreign matter swallows ${POISON_B[0]} to ${POISON_B[1]} barns`);
  }
}

export function share(ageMyr: number): number {
  const ratio = TODAY * Math.exp(-(RATE_235 - RATE_238) * ageMyr);
  return 1 / (1 + ratio);
}

const escape = (water: number) => (water === 0 ? 0 : Math.exp(-ESCAPE_FACTOR * (2 * water) ** -ESCAPE_POWER));

const swallowed = (x: number, water: number, poison: number) =>
  CAUGHT_235_B * x + CAUGHT_238_B * (1 - x) + CAUGHT_H_B * 2 * water + poison;

export function follow(x: number, water: number, poison: number): number {
  return (NEW_NEUTRONS * escape(water) * SPLIT_235_B * x) / swallowed(x, water, poison);
}

function bestWater(x: number, poison: number): number {
  const rest = swallowed(x, 0, poison);
  let [low, high] = [0, MOST_H];
  for (let i = 0; i < HALVINGS; i++) {
    const f = (low + high) / 2;
    if (ESCAPE_FACTOR * ESCAPE_POWER * (rest + CAUGHT_H_B * f) > CAUGHT_H_B * f ** (1 + ESCAPE_POWER)) low = f;
    else high = f;
  }
  return (low + high) / 4;
}

function leastWater(x: number, poison: number): number | null {
  let [low, high] = [0, bestWater(x, poison)];
  if (follow(x, high, poison) < 1) return null;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (follow(x, middle, poison) < 1) low = middle;
    else high = middle;
  }
  return high;
}

function latestMyr(poison: number): number {
  let [low, high] = [0, 1];
  for (let i = 0; i < HALVINGS; i++) {
    const x = (low + high) / 2;
    if (follow(x, bestWater(x, poison), poison) < 1) low = x;
    else high = x;
  }
  return Math.log((TODAY * high) / (1 - high)) / (RATE_235 - RATE_238);
}

function waterAt(minute: number, full: number, least: number): number {
  const at = minute % (ON_MIN + OFF_MIN);
  if (at <= ON_MIN) return least + (full - least) * Math.sin((Math.PI * at) / ON_MIN);
  return least * (1 - Math.sin((Math.PI * (at - ON_MIN)) / OFF_MIN));
}

function stageOf(x: number, water: number, poison: number, best: number, least: number | null): OkloFigures["stage"] {
  if (least === null) return "never";
  if (follow(x, water, poison) >= 1) return "ticks";
  return water < best ? "dry" : "drowned";
}

export function figures(seam: Seam, minute: number): OkloFigures {
  check(seam);
  if (!(Number.isFinite(minute) && minute >= 0)) throw new Error("the clock runs forward from naught");
  const [x, poison] = [share(seam.age_myr), seam.poison_b];
  const [best, least] = [bestWater(x, poison), leastWater(x, poison)];
  const stage = stageOf(x, seam.water, poison, best, least);
  const ticks = stage === "ticks";
  const water = ticks && least !== null ? waterAt(minute, seam.water, least) : seam.water;
  const slowed = escape(water);
  const all = swallowed(x, water, poison);
  return {
    share: x,
    stage,
    best_k: follow(x, best, poison),
    best_water: best,
    least_water: least,
    latest_myr: latestMyr(poison),
    water_now: water,
    runs: ticks && minute % (ON_MIN + OFF_MIN) <= ON_MIN,
    k: follow(x, water, poison),
    in_238: 1 - slowed + (slowed * CAUGHT_238_B * (1 - x)) / all,
    in_water: (slowed * CAUGHT_H_B * 2 * water) / all,
    in_poison: (slowed * poison) / all,
    in_235: (slowed * (CAUGHT_235_B - SPLIT_235_B) * x) / all,
    splits: (slowed * SPLIT_235_B * x) / all,
  };
}
