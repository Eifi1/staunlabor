/**
 * The river that sorts its stones, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/river_sorting.py` —
 * the largest stone a flood still rolls, from where a grain no longer floats, where a stone rounds and comes to lie, and what is left of
 * it on the way — held to it by `simulate.test.ts`.
 *
 * Why here: every slider and every frame of the way answers at once. There is no route; a change is made in Python first.
 */

import type { RiverstonesRequest } from "@/shared/types/experiments";

/** The river: its slope at the source, the way in which that falls to 1/e, km, and its length, km. */
const SLOPE = 0.03;
const FALL_KM = 35;
export const LENGTH_KM = 200;
/** Shields's number at which a bed begins to move, and quartz under water against water's own weight. */
const SHIELDS = 0.047;
const HEAVIER = 1.65;
const DENSITY = 2650;
const GRAVITY = 9.81;
/** Water at 20 °C, m²/s, and Ferguson and Church's two numbers for natural grains. */
const VISCOSITY = 1.0e-6;
const C1 = 18;
const C2 = 1;
/** Kármán's constant and the Rouse number under which a grain is carried in the water. */
const KARMAN = 0.4;
const ROUSE = 2.5;
/** Grains smaller than this, mm, are taken not to wear. */
export const SAND_MM = 2;
/** The ball in the cube: the share of the volume that is left when the last corner is gone. */
const BALL = Math.PI / 6;
/** The bounds: the stone, mm; the wear of its width for each km; the depth of the flood, m. */
export const STONE_MM: readonly [number, number] = [0.01, 1000];
export const WEAR_PER_KM: readonly [number, number] = [0.0003, 0.03];
export const DEPTH_M: readonly [number, number] = [0.5, 5];
const SHARPEST = 100;
const HALVINGS = 50;

/** Where along the river, km: from where the stone rolls, where its last corner is gone (null for sand and for a stone that does not get
 *  so far), and where it ends; and whether that is the sea. */
export interface Journey {
  rolls_km: number;
  round_km: number | null;
  end_km: number;
  sea: boolean;
}

/** The stone at one place: its width, mm, the share of its volume left, the exponent of its shape, and whether it floats. */
export interface Stone {
  width_mm: number;
  left: number;
  exponent: number;
  floats: boolean;
}

function check({ stone_mm, wear_per_km, depth_m }: RiverstonesRequest): void {
  const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;
  if (!(within(stone_mm, STONE_MM) && within(wear_per_km, WEAR_PER_KM) && within(depth_m, DEPTH_M)))
    throw new RangeError("a stone of 0.01 to 1000 mm, a wear of 0.0003 to 0.03 per km, a flood 0.5 to 5 m deep");
}

/** How high the river's bed lies above the sea, m. */
export function height(km: number): number {
  return 1000 * SLOPE * FALL_KM * (Math.exp(-km / FALL_KM) - Math.exp(-LENGTH_KM / FALL_KM));
}

/** The largest stone the flood still rolls here, mm: `h·S/(R·τ*c)`. */
export function carried(km: number, depth: number): number {
  return (1000 * depth * SLOPE * Math.exp(-km / FALL_KM)) / (HEAVIER * SHIELDS);
}

/** How fast a natural grain sinks in still water, m/s (Ferguson and Church). */
export function fall(width: number): number {
  const d = width / 1000;
  return (HEAVIER * GRAVITY * d ** 2) / (C1 * VISCOSITY + Math.sqrt(0.75 * C2 * HEAVIER * GRAVITY * d ** 3));
}

/** From where a grain no longer floats, km; naught or less for one too heavy even for the source: where `w = 2.5·κ·u*`. */
export function settles(width: number, depth: number): number {
  const pull = (fall(width) / (ROUSE * KARMAN)) ** 2;
  return FALL_KM * Math.log((GRAVITY * depth * SLOPE) / pull);
}

/** Where a stone that keeps its width would come to lie, km. */
const liesAt = (width: number, depth: number) => FALL_KM * Math.log(carried(0, depth) / width);

/** Where the stone rolls, rounds and ends. */
export function journey(setup: RiverstonesRequest): Journey {
  check(setup);
  const { stone_mm: width, wear_per_km: wear, depth_m: depth } = setup;
  const rolls = Math.min(LENGTH_KM, Math.max(0, settles(width, depth)));
  let lies = liesAt(width, depth);
  let rounded: number | null = null;
  if (width >= SAND_MM) {
    const ball = rolls - Math.log(BALL) / (3 * wear);
    if (lies > ball) {
      rounded = ball < LENGTH_KM ? ball : null;
      // From here the stone and what the river can roll both shrink: the river faster, or the stone wears down to sand first.
      const sand = ball + Math.log(width / SAND_MM) / wear;
      const gain = 1 / FALL_KM - wear;
      const meets = gain > 0 ? (lies / FALL_KM - wear * ball) / gain : Infinity;
      lies = meets <= sand ? meets : liesAt(SAND_MM, depth);
    }
  }
  return {
    rolls_km: rolls,
    round_km: rounded,
    end_km: Math.min(LENGTH_KM, Math.max(0, lies)),
    sea: lies >= LENGTH_KM,
  };
}

/** The stone after so many km, or where it lies if it has not come so far. */
export function at(setup: RiverstonesRequest, km: number): Stone {
  if (!(km >= 0 && km <= LENGTH_KM)) throw new RangeError("a place from the source to the sea, 0 to 200 km");
  const way = journey(setup);
  const { stone_mm: start, wear_per_km: wear } = setup;
  const here = Math.min(km, way.end_km);
  const rolled = start >= SAND_MM ? Math.max(0, here - way.rolls_km) : 0;
  let left = Math.exp(-3 * wear * rolled);
  let smaller = Math.min(1, (left / BALL) ** (1 / 3));
  if (start * smaller < SAND_MM && start >= SAND_MM) {
    smaller = SAND_MM / start;
    left = BALL * smaller ** 3;
  }
  return { width_mm: start * smaller, left, exponent: exponent(left), floats: here < way.rolls_km };
}

/** Lanczos's numbers (g = 7) for the gamma function, which JavaScript lacks. */
const LANCZOS = [
  676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905,
  -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
];

/** `ln Γ(1 + x)` for `x` from 0 to 2. */
function lnGammaPlusOne(x: number): number {
  const t = x + 7.5;
  const sum = LANCZOS.reduce((total, number, i) => total + number / (x + i + 1), 0.9999999999998099);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(sum);
}

/** The `n` of the body `|x|ⁿ + |y|ⁿ + |z|ⁿ = 1` that fills this share of its cube: 2 for the ball, more the sharper it is. */
function exponent(left: number): number {
  if (left <= BALL) return 2;
  let [low, high] = [2, SHARPEST];
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    const fills = Math.exp(3 * lnGammaPlusOne(1 / middle) - lnGammaPlusOne(3 / middle));
    if (fills < left) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** What the stone weighs, kg: a cube of quartz at the source. */
export function weight(setup: RiverstonesRequest, stone: Stone): number {
  return DENSITY * (setup.stone_mm / 1000) ** 3 * stone.left;
}
