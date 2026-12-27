/**
 * The cart pulls back, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/horse_and_cart.py` (the forces on the
 * horse, the cart and the ground as they set off and at a walk), held to it by `simulate.test.ts`.
 *
 * Why here: the page follows the sliders. A change to the model is made in Python first.
 */

const G = 9.80665;

export const GROUND_KEYS = ["firm", "ice", "smooth"] as const;
export type Ground = (typeof GROUND_KEYS)[number];

/** How firmly the ground holds, and how much it still gives a hoof that slips. */
const GROUNDS: Record<Ground, readonly [number, number]> = {
  firm: [0.9, 0.7],
  ice: [0.1, 0.05],
  smooth: [0.0, 0.0],
};
const WALK_M_S = 7 / 3.6;
export const PUSH_N = [50.0, 4000.0] as const;
export const HORSE_KG = [50.0, 1000.0] as const;
export const CART_KG = [10.0, 3000.0] as const;
export const ROLLING = [0.0, 0.15] as const;

/** The engine's `Setup`. */
export interface Setup {
  push_n: number;
  ground: Ground;
  horse_kg: number;
  cart_kg: number;
  rolling: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ push_n, ground, horse_kg, cart_kg, rolling }: Setup): void {
  const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && low <= v && v <= high;
  if (!within(push_n, PUSH_N)) throw new Error(`the hooves push with ${PUSH_N[0]} to ${PUSH_N[1]} N`);
  if (!GROUND_KEYS.includes(ground)) throw new Error(`the ground is one of ${GROUND_KEYS.join(", ")}`);
  if (!within(horse_kg, HORSE_KG)) throw new Error(`the horse weighs ${HORSE_KG[0]} to ${HORSE_KG[1]} kg`);
  if (!within(cart_kg, CART_KG)) throw new Error(`the cart weighs ${CART_KG[0]} to ${CART_KG[1]} kg`);
  if (!within(rolling, ROLLING))
    throw new Error(`the wheels hold back ${ROLLING[0]} to ${ROLLING[1]} of the cart's weight`);
}

/** The engine's `Forces`: the three pairs, N. */
export interface Forces {
  ground_n: number;
  trace_n: number;
  wheels_n: number;
}

/** The engine's `HorsecartFigures`. */
export interface HorsecartFigures {
  grip_n: number;
  slips: boolean;
  rolling_n: number;
  accel_m_s2: number;
  walk_s: number | null;
  first: Forces;
  steady: Forces | null;
}

const alike = (force: number): Forces => ({ ground_n: force, trace_n: force, wheels_n: force });

export function figures(setup: Setup): HorsecartFigures {
  checkSetup(setup);
  const [holds, slides] = GROUNDS[setup.ground];
  const weight = setup.horse_kg * G;
  const grip = holds * weight;
  const slips = setup.push_n > grip;
  const ground = slips ? slides * weight : setup.push_n;
  const rolling = setup.rolling * setup.cart_kg * G;
  const same = { grip_n: grip, slips, rolling_n: rolling };
  // The wheels hold back just as hard as they are pulled: every force is the same, and nothing sets off.
  if (ground <= rolling) return { ...same, accel_m_s2: 0, walk_s: null, first: alike(ground), steady: null };
  const accel = (ground - rolling) / (setup.horse_kg + setup.cart_kg);
  return {
    ...same,
    accel_m_s2: accel,
    walk_s: WALK_M_S / accel,
    first: { ground_n: ground, trace_n: rolling + setup.cart_kg * accel, wheels_n: rolling },
    steady: alike(rolling),
  };
}

/** How fast both go after a time, m/s, and how far they have come, m: evenly faster up to a walk, then at a walk. */
export function travel(accel: number, seconds: number): [number, number] {
  if (accel <= 0) return [0, 0];
  const gathering = Math.min(seconds, WALK_M_S / accel);
  const speed = accel * gathering;
  return [speed, (speed * gathering) / 2 + speed * (seconds - gathering)];
}
