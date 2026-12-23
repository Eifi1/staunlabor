/**
 * The differential, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/car_differential.py` — the wheels'
 * ways and angles in a bend, the gears' speeds, and what a rear axle can push
 * with when a wheel stands on ice, open and locked — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader steers and puts ice under a wheel, and the car, the
 * gears and the arrows follow at once. Closed forms, no time loop: the page
 * turns the gears at the speeds that stand here. Not ported: the page's start,
 * which comes with the defaults. A change to the model is made in Python first.
 */

export const G0 = 9.80665;
export const WHEELBASE_M = 2.7;
export const TYRE_RADIUS_M = 0.3;
export const TYRE_WIDTH_M = 0.2;
export const MASS_KG = 1400;
export const DRIVEN_SHARE = 0.5;
export const MU_DRY = 0.9;
export const SIDE_TEETH = 16;
export const SMALL_TEETH = 10;
export const PACE_M_S = 1;
export const MOST_STEER_DEG = 32;
export const MOST_SLOPE = 0.6;

export type Axle = "open" | "locked";
export type Ice = "none" | "left" | "right" | "both";
export const AXLES: readonly Axle[] = ["open", "locked"];
export const ICES: readonly Ice[] = ["none", "left", "right", "both"];

/** The engine's `Drive`. */
export interface Drive {
  steer_deg: number;
  track_m: number;
  axle: Axle;
  ice: Ice;
  mu_ice: number;
  slope: number;
}

/** The turning speeds both answers carry, rad/s. */
export interface Turning {
  cage_rad_s: number;
  left_rad_s: number;
  right_rad_s: number;
  small_rad_s: number;
}

/** The engine's `Bend`. */
export interface Bend extends Turning {
  curvature: number;
  radius_m: number | null;
  left_way: number;
  right_way: number;
  front_left_deg: number;
  front_right_deg: number;
  circle_m: number | null;
  quarter_m: number;
  full_m: number;
  scrub: number;
}

/** The engine's `Start`. */
export interface Start extends Turning {
  mu_left: number;
  mu_right: number;
  load_n: number;
  need_n: number;
  most_n: number;
  left_n: number;
  right_n: number;
  left_nm: number;
  right_nm: number;
  climbs: boolean;
  steepest_open: number;
  steepest_locked: number;
}

/** The engine's `Drive.__post_init__`: the same bounds, the same refusals. */
function checkDrive(d: Drive): void {
  if (!(Math.abs(d.steer_deg) <= MOST_STEER_DEG)) {
    throw new Error(`the wheels steer up to ${MOST_STEER_DEG} degrees to either side`);
  }
  if (!(d.track_m >= 1 && d.track_m <= 2)) throw new Error("the wheels are 1 to 2 m apart");
  if (!AXLES.includes(d.axle)) throw new Error("the axle is open or locked");
  if (!ICES.includes(d.ice)) throw new Error("the ice is under none, left, right or both");
  if (!(d.mu_ice >= 0.01 && d.mu_ice <= MU_DRY)) throw new Error(`the grip on ice is 0.01 to ${MU_DRY}`);
  if (!(d.slope >= 0 && d.slope <= MOST_SLOPE)) {
    throw new Error(`the slope is naught to ${100 * MOST_SLOPE} per cent`);
  }
}

const smallGearRadS = (left: number, right: number) => (((left - right) / 2) * SIDE_TEETH) / SMALL_TEETH;
const degrees = (rad: number) => (rad * 180) / Math.PI;

export function bend(d: Drive): Bend {
  checkDrive(d);
  const kappa = Math.tan((d.steer_deg * Math.PI) / 180) / WHEELBASE_M;
  const half = (kappa * d.track_m) / 2;
  const left = 1 + half;
  const right = 1 - half;
  const cage = PACE_M_S / TYRE_RADIUS_M;
  const locked = d.axle === "locked";
  const omegaL = locked ? cage : cage * left;
  const omegaR = locked ? cage : cage * right;
  const radius = kappa === 0 ? null : 1 / Math.abs(kappa);
  return {
    curvature: kappa,
    radius_m: radius,
    left_way: left,
    right_way: right,
    front_left_deg: degrees(Math.atan((WHEELBASE_M * kappa) / left)),
    front_right_deg: degrees(Math.atan((WHEELBASE_M * kappa) / right)),
    circle_m: radius === null ? null : 2 * (Math.hypot(radius + d.track_m / 2, WHEELBASE_M) + TYRE_WIDTH_M / 2),
    quarter_m: (Math.PI / 2) * d.track_m,
    full_m: 2 * Math.PI * d.track_m,
    scrub: locked ? Math.abs(half) : 0,
    cage_rad_s: cage,
    left_rad_s: omegaL,
    right_rad_s: omegaR,
    small_rad_s: smallGearRadS(omegaL, omegaR),
  };
}

/** What the left and the right wheel push with. */
function pushes(need: number, gripL: number, gripR: number, locked: boolean, climbs: boolean): [number, number] {
  const weaker = Math.min(gripL, gripR);
  if (!locked) return climbs ? [need / 2, need / 2] : [weaker, weaker];
  if (!climbs) return [gripL, gripR];
  const less = Math.min(need / 2, weaker);
  return gripL <= gripR ? [less, need - less] : [need - less, less];
}

/** The wheels' speeds: alike, unless an open differential stands on two grips. */
function turns(cage: number, muL: number, muR: number, standing: boolean): [number, number] {
  if (!standing || muL === muR) return [cage, cage];
  return muL < muR ? [2 * cage, 0] : [0, 2 * cage];
}

export function start(d: Drive): Start {
  checkDrive(d);
  const muL = d.ice === "left" || d.ice === "both" ? d.mu_ice : MU_DRY;
  const muR = d.ice === "right" || d.ice === "both" ? d.mu_ice : MU_DRY;
  const theta = Math.atan(d.slope);
  const load = (MASS_KG * G0 * Math.cos(theta) * DRIVEN_SHARE) / 2;
  const need = MASS_KG * G0 * Math.sin(theta);
  const gripL = muL * load;
  const gripR = muR * load;
  const steepestOpen = DRIVEN_SHARE * Math.min(muL, muR);
  const steepestLocked = (DRIVEN_SHARE * (muL + muR)) / 2;
  const locked = d.axle === "locked";
  const climbs = d.slope <= (locked ? steepestLocked : steepestOpen);
  const [left, right] = pushes(need, gripL, gripR, locked, climbs);
  const cage = PACE_M_S / TYRE_RADIUS_M;
  const [omegaL, omegaR] = turns(cage, muL, muR, !climbs && !locked);
  return {
    mu_left: muL,
    mu_right: muR,
    load_n: load,
    need_n: need,
    most_n: locked ? gripL + gripR : 2 * Math.min(gripL, gripR),
    left_n: left,
    right_n: right,
    left_nm: left * TYRE_RADIUS_M,
    right_nm: right * TYRE_RADIUS_M,
    climbs,
    steepest_open: steepestOpen,
    steepest_locked: steepestLocked,
    cage_rad_s: cage,
    left_rad_s: omegaL,
    right_rad_s: omegaR,
    small_rad_s: smallGearRadS(omegaL, omegaR),
  };
}
