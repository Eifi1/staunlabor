/**
 * Why the shrew is always eating, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/body_warmth.py` — Kleiber's fire at rest, the warmth the air takes, the
 * waking day's fire, the food and the fat's hours, and the cold sleep stepped by Runge–Kutta — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the food follows every slider at once, and the preview's animal shrinks before the reader's eyes. A
 * change to the model is made in Python first.
 */

export const KLEIBER_W = 3.4;
export const KLEIBER_POWER = 0.75;
export const CONDUCTANCE_LOG = 0.691;
export const CONDUCTANCE_POWER = -0.505;
export const CAL_J = 4.184;
export const BODY_C = 37.0;
export const COLD_BODY_C = 12.0;
export const ACTIVITY = 3.0;
export const PREY_KCAL = 5.0;
export const PREY_WATER = 0.75;
export const PREY_USED = 0.894;
export const FOOD_J_G = PREY_KCAL * 1000 * CAL_J * (1 - PREY_WATER) * PREY_USED;
export const FAT_J_G = 37_000.0;
export const TISSUE_J_KG_K = 3500.0;
export const Q10 = 2.5;
export const NIGHT_STEPS = 480;
export const DAY_S = 86_400.0;
type Pair = readonly [number, number];
export const MEASURED: readonly Pair[] = [
  [5.0, 1.1],
  [10.0, 1.3],
  [3.5, 1.86],
  [20.1, 0.5],
  [21.0, 0.96],
  [28.0, 0.42],
  [15.8, 1.16],
  [14.1, 0.58],
  [13.8, 0.58],
  [17.6, 0.72],
  [11.1, 0.89],
  [10.9, 0.77],
  [8.0, 0.93],
  [5.1, 1.33],
  [3.6, 3.3],
  [3.6, 1.61],
  [5.4, 1.52],
  [3.6, 1.5],
  [4.8, 1.85],
  [3.0, 2.03],
  [3.66, 1.27],
  [3.35, 3.84],
  [6.5, 1.0],
  [8.0, 1.24],
  [11.8, 1.29],
  [7.8, 1.14],
  [9.2, 1.05],
  [11.0, 0.62],
  [8.33, 1.42],
  [10.0, 1.03],
];
export const ELEPHANT_KG = 6000.0;
export const ELEPHANT_SHARE = 0.025;
export const MASS_KG: Pair = [0.0018, ELEPHANT_KG];
export const AIR_C: Pair = [-20.0, 30.0];
export const FUR: Pair = [0.5, 3.0];
export const FAT: Pair = [0.02, 0.3];
export const COLD_H: Pair = [0.0, 12.0];

/** The engine's `Setup`. */
export interface Setup {
  mass_kg: number;
  air_c: number;
  fur: number;
  fat: number;
  cold_h: number;
}

/** The engine's `Night`. */
export interface Night {
  end_c: number;
  heat_j: number;
  wake_j: number;
}

/** The engine's `Figures`. */
export interface ShrewFigures {
  rest_w: number;
  loss_w: number;
  awake_w: number;
  day_j: number;
  food_g: number;
  food_share: number;
  fast_h: number;
  critical_c: number;
  cooling_s: number;
  warm_from_kg: number;
  night: Night | null;
  saved: number;
}

function check(setup: Setup): void {
  const bounds: readonly (readonly [number, Pair, string])[] = [
    [setup.mass_kg, MASS_KG, "a mass in kilograms"],
    [setup.air_c, AIR_C, "the air in °C"],
    [setup.fur, FUR, "a coat against the average"],
    [setup.fat, FAT, "the share of fat"],
    [setup.cold_h, COLD_H, "the cold sleep in hours"],
  ];
  for (const [value, [lowest, highest], what] of bounds) {
    if (!(value >= lowest && value <= highest)) throw new Error(`${what} is ${lowest} to ${highest}`);
  }
}

/** The fire at rest, W: Kleiber's law. */
export function restW(mass_kg: number): number {
  return KLEIBER_W * mass_kg ** KLEIBER_POWER;
}

/** The warmth the whole body loses for each degree of difference, W/K. */
function conductanceWK(mass_kg: number, fur: number): number {
  const perGram = (10 ** CONDUCTANCE_LOG * CAL_J) / 3600;
  return (perGram * (1000 * mass_kg) ** (1 + CONDUCTANCE_POWER)) / fur;
}

/** What the air takes from the warm body, W. */
export function lossW(setup: Setup): number {
  return conductanceWK(setup.mass_kg, setup.fur) * (BODY_C - setup.air_c);
}

function awakeW(setup: Setup): number {
  return Math.max(ACTIVITY * restW(setup.mass_kg), lossW(setup));
}

/** The cold sleep: the body cools by its time constant, stops at 12 °C and is warmed up at the end. */
function night(setup: Setup): Night {
  const rest = restW(setup.mass_kg);
  const leak = conductanceWK(setup.mass_kg, setup.fur);
  const store = TISSUE_J_KG_K * setup.mass_kg;
  const dt = (setup.cold_h * 3600) / NIGHT_STEPS;
  const fire = (body: number) => rest * Q10 ** ((body - BODY_C) / 10);
  const slope = (body: number) => (fire(body) - leak * (body - setup.air_c)) / store;
  // At the lowest it heats what the air takes; anywhere above it only idles.
  const made = (body: number) => (body <= COLD_BODY_C ? Math.max(fire(body), leak * (body - setup.air_c)) : fire(body));
  let body = BODY_C;
  let heat = 0;
  for (let i = 0; i < NIGHT_STEPS; i++) {
    const k1 = slope(body);
    const k2 = slope(body + (dt / 2) * k1);
    const k3 = slope(body + (dt / 2) * k2);
    const k4 = slope(body + dt * k3);
    // Never over 37 °C: a body that makes more than it loses sheds the rest.
    const after = Math.min(BODY_C, Math.max(COLD_BODY_C, body + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4)));
    heat += (dt * (made(body) + made(after))) / 2;
    body = after;
  }
  return { end_c: body, heat_j: heat, wake_j: store * (BODY_C - body) };
}

/** Everything the page shows for one animal in one air. */
export function figures(setup: Setup): ShrewFigures {
  check(setup);
  const grams = 1000 * setup.mass_kg;
  const rest = restW(setup.mass_kg);
  const loss = lossW(setup);
  const awake = awakeW(setup);
  const leak = conductanceWK(setup.mass_kg, setup.fur);
  const cold = setup.cold_h > 0 ? night(setup) : null;
  const up = awake * (DAY_S - 3600 * setup.cold_h);
  const day = up + (cold ? cold.heat_j + cold.wake_j : 0);
  const food = day / FOOD_J_G;
  // The same hours asleep but warm: the fire at rest, or more if the air takes more.
  const warm = up + Math.max(rest, loss) * 3600 * setup.cold_h;
  // Where the two powers cross: 3.4·M^0.75 = C(1 kg)·M^0.495·ΔT.
  const atOneKg = (conductanceWK(1, setup.fur) * (BODY_C - setup.air_c)) / KLEIBER_W;
  return {
    rest_w: rest,
    loss_w: loss,
    awake_w: awake,
    day_j: day,
    food_g: food,
    food_share: food / grams,
    fast_h: ((setup.fat * grams * FAT_J_G) / day) * 24,
    critical_c: BODY_C - rest / leak,
    cooling_s: (TISSUE_J_KG_K * setup.mass_kg) / leak,
    warm_from_kg: atOneKg ** (1 / (KLEIBER_POWER - 1 - CONDUCTANCE_POWER)),
    night: cold,
    saved: Math.max(0, 1 - day / warm),
  };
}
