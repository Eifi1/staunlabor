/**
 * The chimney that draws, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/chimney_draught.py` — the two columns of air and what they weigh, the pull between
 * them, the speed and the mass of the air through the flue, the best heat and the speed no height passes — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawing, the two charts and the preview ask anew at every slider's step and every frame. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

const G0 = 9.80665;
const SEA_PA = 101_325;
const MOLAR_KG_MOL = 0.0289644;
const GAS_J_MOL_K = 8.31432;
const ZERO_C_K = 273.15;

export const HEIGHTS_M: readonly [number, number] = [2, 200];
export const DIAMETERS_M: readonly [number, number] = [0.1, 12];
export const INSIDE_C: readonly [number, number] = [0, 800];
export const OUTSIDE_C: readonly [number, number] = [-30, 45];
export const LOSSES: readonly [number, number] = [1, 30];

/** The flue's wall: sooty masonry or smooth sheet metal. */
export type Wall = "soot" | "sheet";
const FRICTION: Readonly<Record<Wall, number>> = { soot: 0.048, sheet: 0.019 };

/** The engine's `Chimney`: height and width, m, the temperatures inside and outside, °C, what is in the way, the wall. */
export interface Chimney {
  height_m: number;
  diameter_m: number;
  inside_c: number;
  outside_c: number;
  losses: number;
  wall: Wall;
}

/** The engine's `ChimneyFigures`. */
export interface ChimneyFigures {
  outside_kg_m2: number;
  inside_kg_m2: number;
  pull_pa: number;
  speed_m_s: number;
  flow_kg_min: number;
  best_c: number;
  best_share: number;
  limit_m_s: number;
  wall_share: number;
}

/** The engine's `Chimney.__post_init__`: the same bounds, the same refusals. */
function checkChimney(chimney: Chimney): void {
  const bounded: [string, number, readonly [number, number]][] = [
    ["height, m,", chimney.height_m, HEIGHTS_M],
    ["width, m,", chimney.diameter_m, DIAMETERS_M],
    ["inside, °C,", chimney.inside_c, INSIDE_C],
    ["outside, °C,", chimney.outside_c, OUTSIDE_C],
    ["resistance", chimney.losses, LOSSES],
  ];
  for (const [name, value, [low, high]] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`the ${name} is ${low} to ${high}`);
  }
  if (!(chimney.wall in FRICTION)) throw new Error("the wall is soot or sheet");
}

export function densityKgM3(celsius: number): number {
  return (SEA_PA * MOLAR_KG_MOL) / (GAS_J_MOL_K * (celsius + ZERO_C_K));
}

function pullPa(chimney: Chimney): number {
  return G0 * chimney.height_m * (densityKgM3(chimney.outside_c) - densityKgM3(chimney.inside_c));
}

function speedMS(chimney: Chimney): number {
  const pull = pullPa(chimney);
  const resistance = chimney.losses + (FRICTION[chimney.wall] * chimney.height_m) / chimney.diameter_m;
  return Math.sign(pull) * Math.sqrt((2 * Math.abs(pull)) / (densityKgM3(chimney.inside_c) * resistance));
}

function flowKgMin(chimney: Chimney): number {
  return (60 * densityKgM3(chimney.inside_c) * speedMS(chimney) * Math.PI * chimney.diameter_m ** 2) / 4;
}

export function figures(chimney: Chimney): ChimneyFigures {
  checkChimney(chimney);
  const height = chimney.height_m;
  const friction = FRICTION[chimney.wall];
  const outside = densityKgM3(chimney.outside_c);
  const inside = densityKgM3(chimney.inside_c);
  const wall = (friction * height) / chimney.diameter_m;
  const flow = flowKgMin(chimney);
  const best = 2 * (chimney.outside_c + ZERO_C_K) - ZERO_C_K;
  return {
    outside_kg_m2: outside * height,
    inside_kg_m2: inside * height,
    pull_pa: pullPa(chimney),
    speed_m_s: speedMS(chimney),
    flow_kg_min: flow,
    best_c: best,
    best_share: Math.abs(flow) / flowKgMin({ ...chimney, inside_c: best }),
    limit_m_s: Math.sqrt(((2 * G0 * chimney.diameter_m) / friction) * Math.abs(outside / inside - 1)),
    wall_share: wall / (chimney.losses + wall),
  };
}
