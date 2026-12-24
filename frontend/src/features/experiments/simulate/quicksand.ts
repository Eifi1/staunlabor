/**
 * Quicksand, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/quicksand_buoyancy.py` — the mixture's density, the push of
 * water that carries all the grains, the body built up of its parts, how deep it sinks, the lift at any
 * depth and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader mixes the sand and loads the figure, and the drawing follows at once. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export const G0 = 9.80665;
export const WATER = 1000.0;
export const PARTS = ["feet", "shanks", "thighs", "lower_trunk", "middle_trunk", "chest", "head"] as const;
export const SOLIDS = [0.0, 0.65] as const;
export const GRAIN = [2000.0, 3500.0] as const;
export const GRADIENT = [0.0, 1.5] as const;
export const BODY = [950.0, 1100.0] as const;
export const LOAD_KG = [0.0, 120.0] as const;
export const LOOSEST = 0.4;

export type Part = (typeof PARTS)[number];

/** The engine's `Person`: de Leva's mean body, shares in per cent from the soles up, the lengths without the feet's. */
interface Person {
  mass_kg: number;
  height_m: number;
  shares: readonly number[];
  lengths_m: readonly number[];
}

export const PEOPLE: Record<"man" | "woman", Person> = {
  man: {
    mass_kg: 73.0,
    height_m: 1.741,
    shares: [2 * 1.37, 2 * 4.33, 2 * 14.16, 11.17, 16.33, 15.96 + 2 * (2.71 + 1.62 + 0.61), 6.94],
    lengths_m: [0.434, 0.4222, 0.1457, 0.2155, 0.2421, 0.2429],
  },
  woman: {
    mass_kg: 61.9,
    height_m: 1.735,
    shares: [2 * 1.29, 2 * 4.81, 2 * 14.78, 12.47, 14.65, 15.45 + 2 * (2.55 + 1.38 + 0.56), 6.68],
    lengths_m: [0.4323, 0.3685, 0.1815, 0.2053, 0.228, 0.2437],
  },
};

export type Who = keyof typeof PEOPLE;

/** The engine's `Setup`. */
export interface Setup {
  solids: number;
  grain_kg_m3: number;
  gradient: number;
  who: Who;
  body_kg_m3: number;
  load_kg: number;
}

/** The engine's `QuicksandFigures`. */
export interface QuicksandFigures {
  density: number;
  critical_gradient: number;
  quick: boolean;
  thin: boolean;
  contact: number;
  weight_n: number;
  volume_m3: number;
  share: number;
  depth_m: number;
  part: Part | null;
  under: boolean;
  most_load_kg: number;
}

const sum = (values: readonly number[]) => values.reduce((total, v) => total + v, 0);

function within(value: number, [low, high]: readonly [number, number], what: string): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) {
    throw new Error(`${what} is from ${low} to ${high}`);
  }
}

/** The engine's `check`: the same bounds, the same refusals. */
function check(s: Setup): void {
  within(s.solids, SOLIDS, "the grains' share");
  within(s.grain_kg_m3, GRAIN, "the grains' density");
  within(s.gradient, GRADIENT, "the push of the water");
  within(s.body_kg_m3, BODY, "the body's density");
  within(s.load_kg, LOAD_KG, "the load");
  if (!(s.who in PEOPLE)) throw new Error("the person is one of the table's");
}

function density(solids: number, grainKgM3: number): number {
  return WATER + solids * (grainKgM3 - WATER);
}

function criticalGradient(mixture: number): number {
  return (mixture - WATER) / WATER;
}

/** Each part of the body from the soles up: its length in metres and its share of the body. */
export function parts(who: Who): [number, number][] {
  const person = PEOPLE[who];
  const foot = person.height_m - sum(person.lengths_m);
  const whole = sum(person.shares);
  return [foot, ...person.lengths_m].map((length, k) => [length, person.shares[k] / whole]);
}

function depthAt(who: Who, share: number): [number, Part] {
  let depth = 0;
  let left = share;
  for (const [k, [length, part]] of parts(who).entries()) {
    if (left <= part) return [depth + (length * left) / part, PARTS[k]];
    depth += length;
    left -= part;
  }
  return [PEOPLE[who].height_m, "head"];
}

function shareAt(who: Who, depthM: number): number {
  let under = 0;
  let left = depthM;
  for (const [length, part] of parts(who)) {
    if (left <= length) return under + (part * left) / length;
    under += part;
    left -= length;
  }
  return 1;
}

/** The weight of the liquid displaced with the soles `depthM` deep, N. */
export function buoyancyN(who: Who, bodyKgM3: number, liquid: number, depthM: number): number {
  return ((liquid * G0 * PEOPLE[who].mass_kg) / bodyKgM3) * shareAt(who, depthM);
}

export function figures(s: Setup): QuicksandFigures {
  check(s);
  const mixture = density(s.solids, s.grain_kg_m3);
  const needed = criticalGradient(mixture);
  const quick = s.gradient >= needed;
  const mass = PEOPLE[s.who].mass_kg;
  const volume = mass / s.body_kg_m3;
  const wanted = (mass + s.load_kg) / (mixture * volume);
  const share = quick ? Math.min(1, wanted) : 0;
  const [depth, part] = depthAt(s.who, share);
  return {
    density: mixture,
    critical_gradient: needed,
    quick,
    thin: !quick && s.solids < LOOSEST,
    contact: quick ? 0 : 1 - s.gradient / needed,
    weight_n: (mass + s.load_kg) * G0,
    volume_m3: volume,
    share,
    depth_m: depth,
    part: quick ? part : null,
    under: quick && wanted >= 1,
    most_load_kg: Math.max(0, mixture * volume - mass),
  };
}
