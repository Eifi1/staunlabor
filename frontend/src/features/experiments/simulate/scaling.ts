/**
 * Why the elephant has thick legs, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/body_scaling.py` — Kleiber's mouse of
 * 21 g made heavier in four builds, the load on a leg bone's section running
 * `r/(EMA·c²)` against the mouse's, the mass past which a build's bones break,
 * Kleiber's fire `70·M^(3/4)` kcal a day, his line through his own table, and
 * his pulse `186·M^(−1/4)` — held to it by `simulate.test.ts`.
 *
 * Why here: the page answers a slider over six decades of mass at once, and
 * draws the load and the fire along the whole range. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in
 * Python first.
 */

export const MOUSE_KG = 0.021;
export const MOST_KG = 10_000.0;
export const ELEPHANT_KG = 3672.0;
export const BUILDS = ["mouse", "needed", "bones", "upright"] as const;
export const LENGTH_POWER = 1 / 3;
export const NEEDED_POWER = 1 / 2;
export const BONE_SLOPE = 2.749;
export const POSTURE_POWER = 0.25;
export const UPRIGHT_KG = 300.0;
export const LEAST_SAFETY = 1.0;
export const MOST_SAFETY = 10.0;
export const KLEIBER_KCAL_DAY = 70.0;
export const KLEIBER_POWER = 3 / 4;
export const SURFACE_POWER = 2 / 3;
export const KCAL_J = 4184.0;
export const DAY_S = 86_400.0;
export const PULSE_PER_MIN = 186.0;
export const PULSE_POWER = -1 / 4;

/** Kleiber's (1947) table 2: the animal, kg, kcal a day, and whether his line was fitted to it. */
export const TABLE: readonly (readonly [string, number, number, boolean])[] = [
  ["mouse", 0.021, 3.6, true],
  ["rat", 0.282, 28.1, true],
  ["guinea_pig", 0.41, 35.1, true],
  ["rabbit", 2.98, 167.0, true],
  ["rabbit", 1.52, 83.0, true],
  ["rabbit", 2.46, 119.0, true],
  ["rabbit", 3.57, 164.0, true],
  ["rabbit", 4.33, 191.0, true],
  ["rabbit", 5.33, 233.0, true],
  ["cat", 3.0, 152.0, true],
  ["macaque", 4.2, 207.0, true],
  ["dog", 6.6, 288.0, true],
  ["dog", 14.1, 534.0, true],
  ["dog", 24.8, 875.0, true],
  ["dog", 23.6, 872.0, true],
  ["goat", 36.0, 800.0, true],
  ["chimpanzee", 38.0, 1090.0, true],
  ["sheep", 46.4, 1254.0, true],
  ["sheep", 46.8, 1330.0, true],
  ["woman", 57.2, 1368.0, true],
  ["woman", 54.8, 1224.0, true],
  ["woman", 57.9, 1320.0, true],
  ["cow", 300.0, 4221.0, true],
  ["cow", 435.0, 8166.0, true],
  ["heifer", 482.0, 7754.0, true],
  ["cow", 600.0, 7877.0, true],
  ["elephant", 3672.0, 49_000.0, false],
];

export type Build = (typeof BUILDS)[number];

/** The engine's `Animal`: its mass, how it is built, the mouse's safety factor. */
export interface Animal {
  mass_kg: number;
  build: Build;
  safety: number;
}

/** The engine's `ScalingFigures`. */
export interface ScalingFigures {
  ratio: number;
  length: number;
  bone: number;
  slender: number;
  posture: number;
  stress: number;
  safety: number;
  breaks: boolean;
  breaking_kg: number | null;
  needed: number;
  power_w: number;
  per_kg_w: number;
  per_kg_share: number;
  food_kcal_day: number;
  surface_w: number;
  pulse_per_min: number;
  beat_j_per_kg: number;
}

function checkMass(massKg: number): void {
  if (!(Number.isFinite(massKg) && MOUSE_KG <= massKg && massKg <= MOST_KG))
    throw new Error(`an animal here weighs from the mouse's ${MOUSE_KG} kg to ${MOST_KG} kg`);
}

function checkBuild(build: string): void {
  if (!(BUILDS as readonly string[]).includes(build)) throw new Error(`a build is one of ${BUILDS.join(", ")}`);
}

function checkSafety(safety: number): void {
  if (!(Number.isFinite(safety) && LEAST_SAFETY <= safety && safety <= MOST_SAFETY))
    throw new Error(`the mouse's safety factor is ${LEAST_SAFETY} to ${MOST_SAFETY}`);
}

function checkPositive(massKg: number): void {
  if (!(Number.isFinite(massKg) && massKg > 0)) throw new Error("a mass is finite and more than naught");
}

/** The engine's `Animal.__post_init__`. */
export function checkAnimal(a: Animal): void {
  checkMass(a.mass_kg);
  checkBuild(a.build);
  checkSafety(a.safety);
}

/** `r = M/m₀`: how many mice the animal weighs. */
export function ratio(massKg: number): number {
  checkMass(massKg);
  return massKg / MOUSE_KG;
}

/** `k = r^(1/3)`: how many times as long as the mouse. */
export function lengthFactor(massKg: number): number {
  return ratio(massKg) ** LENGTH_POWER;
}

/** The power of `r` a leg bone's thickness grows with in `build`. */
export function bonePower(build: Build): number {
  checkBuild(build);
  if (build === "mouse") return LENGTH_POWER;
  if (build === "needed") return NEEDED_POWER;
  return 1 / BONE_SLOPE;
}

/** `c`: a leg bone's thickness against the mouse's. */
export function boneFactor(massKg: number, build: Build): number {
  return ratio(massKg) ** bonePower(build);
}

/** The limbs' mechanical advantage against the mouse's: Biewener's `r^0.25` up to 300 kg upright, else 1. */
export function postureFactor(massKg: number, build: Build): number {
  checkMass(massKg);
  checkBuild(build);
  if (build !== "upright") return 1.0;
  return (Math.min(massKg, UPRIGHT_KG) / MOUSE_KG) ** POSTURE_POWER;
}

/** `s = r/(EMA·c²)`: the peak load on a leg bone's section, running, against the mouse's. */
export function stressFactor(massKg: number, build: Build): number {
  if (build === "needed") {
    checkMass(massKg);
    return 1.0;
  }
  return ratio(massKg) / (postureFactor(massKg, build) * boneFactor(massKg, build) ** 2);
}

/** The mass above which a bone of `build` breaks; `null` where none up to the heaviest does. */
export function breakingKg(build: Build, safety: number): number | null {
  checkBuild(build);
  checkSafety(safety);
  if (build === "needed") return null;
  const crouched = 1 - 2 * bonePower(build);
  let mass: number;
  if (build !== "upright") {
    mass = MOUSE_KG * safety ** (1 / crouched);
  } else {
    const atTop = stressFactor(UPRIGHT_KG, build);
    mass =
      safety <= atTop
        ? MOUSE_KG * safety ** (1 / (crouched - POSTURE_POWER))
        : UPRIGHT_KG * (safety / atTop) ** (1 / crouched);
  }
  return mass <= MOST_KG ? mass : null;
}

/** `B = 70·M^(3/4)` kcal a day, in watts: Kleiber's fire at rest. */
export function powerW(massKg: number): number {
  checkPositive(massKg);
  return ((KLEIBER_KCAL_DAY * KCAL_J) / DAY_S) * massKg ** KLEIBER_POWER;
}

/** `B = 70·M^(3/4)` in kilocalories a day. */
export function foodKcalDay(massKg: number): number {
  checkPositive(massKg);
  return KLEIBER_KCAL_DAY * massKg ** KLEIBER_POWER;
}

/** The mouse's fire carried to `massKg` by `power`: the chart's lines. */
export function lineW(massKg: number, power: number): number {
  checkPositive(massKg);
  if (!(Number.isFinite(power) && power > 0 && power <= 1))
    throw new Error("a power is more than naught and at most 1");
  return powerW(MOUSE_KG) * (massKg / MOUSE_KG) ** power;
}

/** `f = 186·M^(−1/4)`: the heart's beats a minute. */
export function pulsePerMin(massKg: number): number {
  checkPositive(massKg);
  return PULSE_PER_MIN * massKg ** PULSE_POWER;
}

/** Kleiber's line through his 26 groups: the least squares of `log₁₀ B` on `log₁₀ M`, slope and intercept. */
export function fit(): [number, number] {
  const points = TABLE.filter(([, , , used]) => used).map(([, kg, kcal]) => [Math.log10(kg), Math.log10(kcal)]);
  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  for (const [x, y] of points) {
    sumX += x;
    sumY += y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let sxx = 0;
  let sxy = 0;
  for (const [x] of points) sxx += (x - meanX) ** 2;
  for (const [x, y] of points) sxy += (x - meanX) * (y - meanY);
  const slope = sxy / sxx;
  return [slope, meanY - slope * meanX];
}

/** The page's numbers for `a`. */
export function figures(a: Animal): ScalingFigures {
  checkAnimal(a);
  const m = a.mass_kg;
  const r = ratio(m);
  const k = lengthFactor(m);
  const c = boneFactor(m, a.build);
  const ema = postureFactor(m, a.build);
  const s = stressFactor(m, a.build);
  const power = powerW(m);
  const pulse = pulsePerMin(m);
  return {
    ratio: r,
    length: k,
    bone: c,
    slender: c / k,
    posture: ema,
    stress: s,
    safety: a.safety / s,
    breaks: s > a.safety,
    breaking_kg: breakingKg(a.build, a.safety),
    needed: Math.sqrt(r / ema),
    power_w: power,
    per_kg_w: power / m,
    per_kg_share: power / m / (powerW(MOUSE_KG) / MOUSE_KG),
    food_kcal_day: foodKcalDay(m),
    surface_w: lineW(m, SURFACE_POWER),
    pulse_per_min: pulse,
    beat_j_per_kg: power / m / (pulse / 60),
  };
}
