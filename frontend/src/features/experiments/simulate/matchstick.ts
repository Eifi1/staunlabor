/**
 * One stroke and it burns, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/match_ignition.py` — the hottest
 * place under a match head being struck, what it has to reach on the strip and
 * elsewhere, and the stroke's work — held to it by `simulate.test.ts`.
 *
 * Why here: the chart asks for the temperature at many speeds whenever a slider
 * moves. Closed forms, no time loop. A change to the model is made in Python
 * first.
 */

/** The engine's `Pair`: which match on which surface. */
export type Pair = "strip" | "sandpaper" | "anywhere";
export const PAIRS: readonly Pair[] = ["strip", "sandpaper", "anywhere"];

export const HEAD_C = 180;
export const ANYWHERE_C = 120;
const ROOM_C = 20;
const HARDNESS_PA = 25e6;
const CONDUCTIVITY = 0.5;
const DENSITY = 1800;
const HEAT_CAPACITY = 1000;
const FRICTION = 0.5;
const HEAD_KG = 15e-6;
const HEAD_J = 58;
const STROKE_M = 0.03;
export const FORCES_N: readonly [number, number] = [0.2, 5];
export const SPEEDS_M_S: readonly [number, number] = [0.05, 5];
export const SPOTS: readonly [number, number] = [1, 30];
export const STRIPS_C: readonly [number, number] = [34, 180];

/** The engine's `Stroke`: the pair, the force and the speed, how many spots touch, the strip's assumed temperature. */
export interface Stroke {
  pair: Pair;
  force_n: number;
  speed_m_s: number;
  spots: number;
  strip_c: number;
}

/** The engine's `StrokeFigures`. */
export interface StrokeFigures {
  radius_um: number;
  contact_us: number;
  heat_w_mm2: number;
  rise_k: number;
  hottest_c: number;
  needed_c: number;
  needed_m_s: number;
  lights: boolean;
  work_mj: number;
  warm_k: number;
  more: number;
}

function check(stroke: Stroke): void {
  if (!PAIRS.includes(stroke.pair)) throw new RangeError(`the pair is one of ${PAIRS.join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the force, N,", stroke.force_n, FORCES_N],
    ["the speed, m/s,", stroke.speed_m_s, SPEEDS_M_S],
    ["the number of spots", stroke.spots, SPOTS],
    ["the strip's temperature, °C,", stroke.strip_c, STRIPS_C],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
  if (!Number.isInteger(stroke.spots)) throw new RangeError("the number of spots is whole");
}

const slopeOf = (radius: number) => (FRICTION * HARDNESS_PA * radius) / CONDUCTIVITY;

const bendOf = (radius: number) => (Math.PI * radius * DENSITY * HEAT_CAPACITY) / (8 * CONDUCTIVITY);

/** The engine's `_speed_for`: how fast a spot has to move for its hottest place to reach `target`, °C. */
function speedFor(radius: number, target: number): number {
  const rise = target - ROOM_C;
  const slope = slopeOf(radius);
  const half = (rise ** 2 * bendOf(radius)) / 2;
  return (half + Math.sqrt(half ** 2 + (slope * rise) ** 2)) / slope ** 2;
}

/** The engine's `figures`: everything the page shows of one stroke. */
export function figures(stroke: Stroke): StrokeFigures {
  check(stroke);
  const v = stroke.speed_m_s;
  const radius = Math.sqrt(stroke.force_n / (Math.PI * stroke.spots * HARDNESS_PA));
  const rise = (slopeOf(radius) * v) / Math.sqrt(1 + bendOf(radius) * v);
  const needed = { strip: stroke.strip_c, sandpaper: HEAD_C, anywhere: ANYWHERE_C }[stroke.pair];
  const work = FRICTION * stroke.force_n * STROKE_M;
  return {
    radius_um: 1e6 * radius,
    contact_us: (1e6 * 2 * radius) / v,
    heat_w_mm2: 1e-6 * FRICTION * HARDNESS_PA * v,
    rise_k: rise,
    hottest_c: ROOM_C + rise,
    needed_c: needed,
    needed_m_s: speedFor(radius, needed),
    lights: ROOM_C + rise >= needed,
    work_mj: 1000 * work,
    warm_k: work / (HEAD_KG * HEAT_CAPACITY),
    more: HEAD_J / work,
  };
}
