/**
 * How snow keeps one warm, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/igloo_warmth.py` — the heat balance
 * of a snow house, and the wall that melts until it lets out as much as comes
 * in — held to it by `simulate.test.ts`.
 *
 * Why here: the page follows the sliders and plays the melting. A change to
 * the model is made in Python first.
 */

export const PERSON_W = 12.56e6 / 86_400;
export const FAT_J_KG = 39.56e6;
export const SQUARE: readonly [number, number, number] = [0.138, -1.01, 3.233];
export const INNER_M2K_W = 0.13;
export const OUTER_M2K_W = 0.04;
export const MELT_J_KG = 333_550;
export const DAY_S = 86_400;
export const DAYS = 12;
export const STEP_DAYS = 0.02;
export const THICKEST_CM = 1000;
export const OUTSIDE_C: readonly [number, number] = [-50, -5];
export const PEOPLE: readonly [number, number] = [0, 5];
export const LAMP_W: readonly [number, number] = [0, 1500];
export const WALL_CM: readonly [number, number] = [5, 60];
export const DENSITY: readonly [number, number] = [200, 917];
export const FLOOR_M: readonly [number, number] = [2.5, 5];

/** The engine's `Setup`: the air outside, °C, the people, the lamp, W, the wall when built, cm, its density, kg/m³, and
 *  the floor across, m. */
export interface Setup {
  outside_c: number;
  people: number;
  lamp_w: number;
  wall_cm: number;
  density: number;
  floor_m: number;
}

/** The engine's `IglooFigures`. */
export interface IglooFigures {
  heat_w: number;
  loss_w_k: number;
  conductivity: number;
  air_c: number;
  wall_c: number;
  outer_c: number;
  most_c: number;
  melts: boolean;
  melt_kg_day: number;
  holds_cm: number | null;
  fat_kg_day: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const outside = (value: number, [low, high]: readonly [number, number]) =>
    !(Number.isFinite(value) && value >= low && value <= high);
  if (outside(s.people, PEOPLE) || !Number.isInteger(s.people)) {
    throw new Error(`the house holds ${PEOPLE[0]} to ${PEOPLE[1]} people`);
  }
  if (outside(s.outside_c, OUTSIDE_C)) throw new Error(`the air outside is ${OUTSIDE_C[0]} to ${OUTSIDE_C[1]} °C`);
  if (outside(s.lamp_w, LAMP_W)) throw new Error(`the lamp gives ${LAMP_W[0]} to ${LAMP_W[1]} W`);
  if (outside(s.wall_cm, WALL_CM)) throw new Error(`the wall is ${WALL_CM[0]} to ${WALL_CM[1]} cm thick`);
  if (outside(s.density, DENSITY)) throw new Error(`the wall weighs ${DENSITY[0]} to ${DENSITY[1]} kg/m³`);
  if (outside(s.floor_m, FLOOR_M)) throw new Error(`the floor is ${FLOOR_M[0]} to ${FLOOR_M[1]} m across`);
}

function conductivity(density: number): number {
  const rho = density / 1000;
  return SQUARE[0] + SQUARE[1] * rho + SQUARE[2] * rho ** 2;
}

function innerM2(s: Setup): number {
  return (Math.PI * s.floor_m ** 2) / 2;
}

function outwardKW(s: Setup, wallCm: number): number {
  const inner = s.floor_m / 2;
  const outer = inner + wallCm / 100;
  const snow = (1 / inner - 1 / outer) / (2 * Math.PI * conductivity(s.density));
  return snow + OUTER_M2K_W / (2 * Math.PI * outer ** 2);
}

function heatW(s: Setup): number {
  return s.people * PERSON_W + s.lamp_w;
}

function holdsCm(s: Setup): number | null {
  const heat = heatW(s);
  if (heat * outwardKW(s, THICKEST_CM) <= -s.outside_c) return null;
  let [low, high] = [0, THICKEST_CM];
  for (let k = 0; k < 60; k++) {
    const middle = (low + high) / 2;
    if (heat * outwardKW(s, middle) <= -s.outside_c) low = middle;
    else high = middle;
  }
  return low;
}

/** The house's figures, its wall as built or, later, with `leftCm` of it left. */
export function figures(s: Setup, leftCm: number = s.wall_cm): IglooFigures {
  checkSetup(s);
  if (!(leftCm > 0 && leftCm <= s.wall_cm)) {
    throw new Error("what is left of the wall is more than nothing and at most all of it");
  }
  const [heat, outward] = [heatW(s), outwardKW(s, leftCm)];
  const inward = INNER_M2K_W / innerM2(s);
  const wall = Math.min(0, s.outside_c + heat * outward);
  const through = (wall - s.outside_c) / outward;
  const film = OUTER_M2K_W / (2 * Math.PI * (s.floor_m / 2 + leftCm / 100) ** 2);
  return {
    heat_w: heat,
    loss_w_k: 1 / (outward + inward),
    conductivity: conductivity(s.density),
    air_c: wall + heat * inward,
    wall_c: wall,
    outer_c: s.outside_c + through * film,
    most_c: heat * inward,
    melts: s.outside_c + heat * outward > 0,
    melt_kg_day: (Math.max(0, heat - through) * DAY_S) / MELT_J_KG,
    holds_cm: holdsCm(s),
    fat_kg_day: (s.lamp_w * DAY_S) / FAT_J_KG,
  };
}

/** What is left of the wall, cm, every `STEP_DAYS` for `DAYS` days, the start first. */
export function course(s: Setup): number[] {
  checkSetup(s);
  const steps = Math.round(DAYS / STEP_DAYS);
  const end = holdsCm(s);
  const left = [s.wall_cm];
  if (end === null || end >= s.wall_cm) return Array.from({ length: steps + 1 }, () => s.wall_cm);
  const heat = heatW(s);
  const centimetre = (s.density * MELT_J_KG * innerM2(s)) / 100;
  for (let k = 0; k < steps; k++) {
    const now = left[k];
    const over = now - end;
    if (over < 1e-6) {
      left.push(now);
      continue;
    }
    const gone = ((heat + s.outside_c / outwardKW(s, now)) * DAY_S) / centimetre;
    left.push(end + over * Math.exp((-STEP_DAYS * gone) / over));
  }
  return left;
}
