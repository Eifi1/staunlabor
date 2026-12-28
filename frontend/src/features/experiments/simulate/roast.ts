/**
 * The roast that goes on cooking, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/roast_core.py`, held to
 * it by `simulate.test.ts`: a ball of beef in shells, through the oven and on the table, and the figures of its course.
 *
 * Why here: every slider asks for a whole course again, some 1500 steps. The sources, the one number that is set and what the model
 * leaves out stand in the engine's docstring. A change to the model is made in Python first.
 */

const [WATER, PROTEIN, FAT, CARBOHYDRATE] = [0.75, 0.2, 0.03, 0.02];
const DENSITY_KG_M3 = 1 / (WATER / 1000 + PROTEIN / 1320 + FAT / 920 + CARBOHYDRATE / 1600);
const HEAT_J_KG_K = (1.6 * CARBOHYDRATE + 2 * PROTEIN + 2 * FAT + 4.2 * WATER) * 1e3;
const CONDUCTIVITY_W_M_K = 0.47;
const DIFFUSIVITY_M2_S = CONDUCTIVITY_W_M_K / (DENSITY_KG_M3 * HEAT_J_KG_K);
const OVEN_W_M2_K = 33.4;
const TABLE_W_M2_K = 10;
const WET_SHARE = 0.14;
const PSYCHROMETRIC_PA_K = (1.013e3 * 101325) / (0.622 * 2.45e6);
const [ANTOINE_A, ANTOINE_B, ANTOINE_C] = [8.07131, 1730.63, 233.426];
const MMHG_PA = 101325 / 760;
const FRIDGE_C = 5;
const ROOM_C = 20;
const ROOM_HUMIDITY = 0.5;
export const SHELLS = 30;
const STEP_SHARE = 0.2;
const HALVINGS = 38;
const REST_FACTOR = 2;

/** The engine's `Roast`: the joint's mass, the oven, and the middle's temperature at which it comes out. */
export interface Roast {
  mass_kg: number;
  oven_c: number;
  pull_c: number;
}

/** The engine's `Air`: what it gives per square metre and kelvin, its temperature and the wet share of the surface. */
interface Air {
  h_w_m2_k: number;
  air_c: number;
  wet: number;
}

/** The engine's `Run`: for each step the shells from the middle outwards and, last, the surface, °C; the steps of the oven's door and of
 *  the middle's peak. */
export interface Run {
  step_s: number;
  frames: number[][];
  out: number;
  peak: number;
}

/** The engine's `Figures`. */
export interface Figures {
  diameter_m: number;
  oven_s: number;
  climb_s: number;
  peak_c: number;
  rise_k: number;
  door_surface_c: number;
  door_mean_c: number;
}

/** The engine's refusals, `Roast.__post_init__`. */
function checked(roast: Roast): Roast {
  if (!(roast.mass_kg >= 0.2 && roast.mass_kg <= 5)) throw new Error("a joint of 0.2 to 5 kg");
  if (!(roast.oven_c >= 120 && roast.oven_c <= 240)) throw new Error("an oven at 120 to 240 °C");
  if (!(roast.pull_c >= 45 && roast.pull_c <= 65)) throw new Error("out of the oven with 45 to 65 °C in the middle");
  return roast;
}

const radiusM = (massKg: number) => Math.cbrt((3 * massKg) / (4 * Math.PI * DENSITY_KG_M3));

const vapourPa = (c: number) => MMHG_PA * 10 ** (ANTOINE_A - ANTOINE_B / (ANTOINE_C + c));

function surfaceC(outerC: number, halfM: number, air: Air): number {
  const roomPa = ROOM_HUMIDITY * vapourPa(ROOM_C);
  let low = Math.min(0, outerC);
  let high = Math.max(air.air_c, outerC);
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (low + high) / 2;
    const dryingK = (air.wet * (vapourPa(mid) - roomPa)) / PSYCHROMETRIC_PA_K;
    if (air.h_w_m2_k * (air.air_c - mid - dryingK) > (CONDUCTIVITY_W_M_K * (mid - outerC)) / halfM) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

function step(shells: readonly number[], surface: number): number[] {
  const n = shells.length;
  const flow = shells.map((c, i) => (i === 0 ? 0 : i ** 2 * (c - shells[i - 1])));
  flow.push(n ** 2 * 2 * (surface - shells[n - 1]));
  return shells.map((c, i) => c + (STEP_SHARE * 3 * (flow[i + 1] - flow[i])) / ((i + 1) ** 3 - i ** 3));
}

const stepS = (massKg: number) => (STEP_SHARE * (radiusM(massKg) / SHELLS) ** 2) / DIFFUSIVITY_M2_S;

const ovenOf = (roast: Roast): Air => ({ h_w_m2_k: OVEN_W_M2_K, air_c: roast.oven_c, wet: WET_SHARE });
const TABLE: Air = { h_w_m2_k: TABLE_W_M2_K, air_c: ROOM_C, wet: WET_SHARE };

/** The engine's `run`: from the fridge through the oven, and the rest until twice as long after as the middle climbs. */
export function run(roast: Roast): Run {
  checked(roast);
  const halfM = radiusM(roast.mass_kg) / SHELLS / 2;
  const oven = ovenOf(roast);
  let shells = Array.from({ length: SHELLS }, () => FRIDGE_C);
  const frames = [[...shells, surfaceC(FRIDGE_C, halfM, oven)]];
  const goOn = (air: Air) => {
    shells = step(shells, frames[frames.length - 1][SHELLS]);
    frames.push([...shells, surfaceC(shells[SHELLS - 1], halfM, air)]);
  };
  while (shells[0] < roast.pull_c) goOn(oven);
  const out = frames.length - 1;
  frames[out] = [...shells, surfaceC(shells[SHELLS - 1], halfM, TABLE)];
  while (frames.length < out + 2 || frames[frames.length - 1][0] > frames[frames.length - 2][0]) goOn(TABLE);
  const peak = frames.length - 2;
  while (frames.length - 1 < out + REST_FACTOR * (peak - out)) goOn(TABLE);
  return { step_s: stepS(roast.mass_kg), frames, out, peak };
}

/** The engine's `mean_c`: the ball's mean, its shells by their volumes. */
function meanC(frame: readonly number[]): number {
  const n = frame.length - 1;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += ((i + 1) ** 3 - i ** 3) * frame[i];
  return sum / n ** 3;
}

export function figures(roast: Roast, course: Run): Figures {
  checked(roast);
  const door = course.frames[course.out];
  const peak = course.frames[course.peak][0];
  return {
    diameter_m: 2 * radiusM(roast.mass_kg),
    oven_s: course.out * course.step_s,
    climb_s: (course.peak - course.out) * course.step_s,
    peak_c: peak,
    rise_k: peak - door[0],
    door_surface_c: surfaceC(door[SHELLS - 1], radiusM(roast.mass_kg) / SHELLS / 2, ovenOf(roast)),
    door_mean_c: meanC(door),
  };
}
