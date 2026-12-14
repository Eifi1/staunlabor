/**
 * The warm front, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/warm_front.py` — the lock exchange's
 * fronts at Benjamin's `½·√(g′H)`, `g′ = g·ΔT/T̄`, until the walls, and the
 * air from the ground lifted to the cold air's top, cooling at `g/c_p` while
 * its dew point falls 1.8 K/km, condensing at the cloud base — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page's clock runs frame by frame and the reader changes the
 * air while the fronts run; every place is a closed form, so a frame asks for
 * the time it shows. There is no route; a change to the physics is made in
 * Python first. Not ported: the engine's refusals of a front out of bounds
 * (the page's controls keep within them).
 */

/** Standard gravity, m/s². */
const G = 9.80665;
export const KELVIN = 273.15;

export const C_P_DRY_J_KG_K = 1003.5;
export const DEW_LAPSE_K_M = 0.0018;

export const FROUDE = 0.5;
export const LENGTH_DEPTHS = 4.0;

export const TANK_M = 0.5;
export const WEATHER_M = 2000.0;
/** The page's two depths. */
export type Scale = "tank" | "weather";
export const SCALES: readonly (readonly [Scale, number])[] = [
  ["tank", TANK_M],
  ["weather", WEATHER_M],
];

export const DEPTH_MIN_M = 0.1;
export const DEPTH_MAX_M = 5000.0;
export const WARM_MIN_C = 0.0;
export const WARM_MAX_C = 35.0;
export const CONTRAST_MIN_K = 0.5;
export const CONTRAST_MAX_K = 20.0;
export const SPREAD_MAX_K = 20.0;

/** The engine's `Front`: the channel's depth and its air. */
export interface Front {
  depth_m: number;
  warm_c: number;
  contrast_k: number;
  dew_c: number;
}

/** The cold air's temperature, °C. */
export function coldC(front: Front): number {
  return front.warm_c - front.contrast_k;
}

/** The two bodies of air's mean absolute temperature, K. */
export function meanK(front: Front): number {
  return (front.warm_c + coldC(front)) / 2 + KELVIN;
}

/** `g′ = g·ΔT/T̄`, m/s². */
export function reducedGravity(front: Front): number {
  return (G * front.contrast_k) / meanK(front);
}

/** Benjamin's current, `U = ½·√(g′H)`, m/s. */
export function frontSpeed(front: Front): number {
  return FROUDE * Math.sqrt(reducedGravity(front) * front.depth_m);
}

/** From the gate to an end wall, m. */
export function halfLength(front: Front): number {
  return (LENGTH_DEPTHS * front.depth_m) / 2;
}

/** When both fronts reach the end walls, s. */
export function wallS(front: Front): number {
  return halfLength(front) / frontSpeed(front);
}

/** How far each front is from the gate `tS` after it went up, m. */
export function frontM(front: Front, tS: number): number {
  if (!(tS >= 0)) throw new Error("a time from the gate's lifting on");
  return Math.min(frontSpeed(front) * tS, halfLength(front));
}

/** The dry adiabatic lapse rate `g/c_p`, K/m. */
export function dryLapse(): number {
  return G / C_P_DRY_J_KG_K;
}

/** Where air from the ground, lifted, reaches its dew point, m. */
export function cloudBaseM(warmC: number, dewC: number): number {
  if (dewC > warmC) throw new Error("a dew point at most the air's temperature");
  return (warmC - dewC) / (dryLapse() - DEW_LAPSE_K_M);
}

/** How high the cold air lifts the warm air from the ground, m. */
export function liftM(front: Front): number {
  return front.depth_m / 2;
}

/** The air from the ground lifted to `heightM`: its temperature and dew point, °C. */
export function parcelC(front: Front, heightM: number): [number, number] {
  if (!(heightM >= 0)) throw new Error("a height from the ground up");
  return [front.warm_c - dryLapse() * heightM, front.dew_c - DEW_LAPSE_K_M * heightM];
}

/** Whether a cloud forms: the cloud base below the cold air's top. */
export function clouds(front: Front): boolean {
  return cloudBaseM(front.warm_c, front.dew_c) < liftM(front);
}

/** The engine's `FrontFigures`. */
export interface FrontFigures {
  cold_c: number;
  reduced_gravity_m_s2: number;
  speed_m_s: number;
  half_length_m: number;
  wall_s: number;
  lift_m: number;
  cloud_base_m: number;
  clouds: boolean;
}

export function figures(front: Front): FrontFigures {
  return {
    cold_c: coldC(front),
    reduced_gravity_m_s2: reducedGravity(front),
    speed_m_s: frontSpeed(front),
    half_length_m: halfLength(front),
    wall_s: wallS(front),
    lift_m: liftM(front),
    cloud_base_m: cloudBaseM(front.warm_c, front.dew_c),
    clouds: clouds(front),
  };
}
