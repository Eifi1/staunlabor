/**
 * The water bell, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bell.py` — the sheet stepped by
 * Runge–Kutta along its path from the disc's edge to where it closes, the
 * thrown water without surface tension, and the figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: a hand moves the flow, the disc and the angle, and the bell must
 * answer at once, and the chart steps forty bells more. There is no route; a
 * change to the physics is made in Python first.
 */

import { radians } from "./python";

/** Water's density at 20 °C, kg/m³. */
export const WATER_DENSITY = 998.2;
/** The pipe's wall round the nozzle's bore. */
export const WALL_M = 0.001;
/** How far below the disc the basin's water stands. */
export const BASIN_M = 0.4;
/** Runge–Kutta steps per Taylor radius at the disc. */
export const STEPS_PER_RADIUS = 400;
/** A step's largest share of the way to the local Taylor radius, over `1 + τg/u`. */
export const GAP_SHARE = 0.1;
/** The rim: this share of the Taylor radius at the disc from the local one. */
export const RIM_SHARE = 1e-6;
/** Halvings that place an end, the widest point or the top within a step. */
export const HALVINGS = 60;
/** Steps at most. */
export const MAX_STEPS = 50000;

/** The engine's `Bell`. */
export interface Bell {
  flow_l_min: number;
  disc_m: number;
  angle_deg: number;
  nozzle_m: number;
  tension_n_m: number;
  gravity_m_s2: number;
}

/** How a sheet ends (the engine's `Sheet.ends`). */
export type Ends = "closed" | "above" | "basin" | "rim" | "none";

/** `Q` in m³/s. */
export function flowM3S(bell: Bell): number {
  return bell.flow_l_min / 60000;
}

/** `U = Q/(πD²/4)`: the jet's speed, and the sheet's as it leaves the disc. */
export function speedMS(bell: Bell): number {
  return flowM3S(bell) / ((Math.PI * bell.nozzle_m ** 2) / 4);
}

function tauS(bell: Bell): number {
  return (WATER_DENSITY * flowM3S(bell)) / (4 * Math.PI * bell.tension_n_m);
}

/** Taylor's `ρ·Q·U/(4πσ)`: where a flat sheet at the disc's speed ends. */
export function taylorRadiusM(bell: Bell): number {
  return tauS(bell) * speedMS(bell);
}

/** The pipe's outside, which the bell closes on. */
export function pipeRadiusM(bell: Bell): number {
  return bell.nozzle_m / 2 + WALL_M;
}

/** The least flow that leaves the disc as a sheet: `Q = πD·√(Rσ/ρ)`, in l/min. */
export function leastFlowLMin(bell: Bell): number {
  const radius = bell.disc_m / 2;
  return Math.PI * bell.nozzle_m * Math.sqrt((radius * bell.tension_n_m) / WATER_DENSITY) * 60000;
}

/** `We = ρU²D/σ`. */
export function weber(bell: Bell): number {
  const u = speedMS(bell);
  return (WATER_DENSITY * u * u * bell.nozzle_m) / bell.tension_n_m;
}

/** Bernoulli: `u = √(U² − 2g·z)`. */
export function sheetSpeedMS(bell: Bell, zM: number): number {
  const u = speedMS(bell);
  return Math.sqrt(u * u - 2 * bell.gravity_m_s2 * zM);
}

/** `h = Q/(2π·r·u)`. */
export function thicknessM(bell: Bell, rM: number, zM: number): number {
  return flowM3S(bell) / (2 * Math.PI * rM * sheetSpeedMS(bell, zM));
}

/** `dψ/ds = (s − (τg/u)·c)/(τu − r)`: how fast the tangent `(c, s)` turns, per metre, up positive. */
export function turningPerM(bell: Bell, rM: number, zM: number, c: number, s: number): number {
  const u = sheetSpeedMS(bell, zM);
  const tau = tauS(bell);
  return (s - ((tau * bell.gravity_m_s2) / u) * c) / (tau * u - rM);
}

/** A point of the sheet: radius, height, unit tangent, the water's time. */
type State = [number, number, number, number, number];

function rates(bell: Bell, tau: number, u0: number, state: State): State {
  const [r, z, c, s] = state;
  const u = Math.sqrt(u0 * u0 - 2 * bell.gravity_m_s2 * z);
  const k = (s - ((tau * bell.gravity_m_s2) / u) * c) / (tau * u - r);
  return [c, s, -k * s, k * c, 1 / u];
}

function ahead(state: State, k: State, ds: number): State {
  return [state[0] + ds * k[0], state[1] + ds * k[1], state[2] + ds * k[2], state[3] + ds * k[3], state[4] + ds * k[4]];
}

/** The sheet `dsM` further along: one classical Runge–Kutta step. */
function step(bell: Bell, state: State, dsM: number): State {
  const tau = tauS(bell);
  const u0 = speedMS(bell);
  const k1 = rates(bell, tau, u0, state);
  const k2 = rates(bell, tau, u0, ahead(state, k1, dsM / 2));
  const k3 = rates(bell, tau, u0, ahead(state, k2, dsM / 2));
  const k4 = rates(bell, tau, u0, ahead(state, k3, dsM));
  const mean: State = [
    (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6,
    (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6,
    (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]) / 6,
    (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]) / 6,
    (k1[4] + 2 * k2[4] + 2 * k3[4] + k4[4]) / 6,
  ];
  return ahead(state, mean, dsM);
}

/** Where, within a step from `state`, `holds` stops holding: the step's length halved. */
function within(bell: Bell, state: State, dsM: number, holds: (p: State) => boolean): [number, State] {
  let lo = 0.0;
  let hi = dsM;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (holds(step(bell, state, mid))) lo = mid;
    else hi = mid;
  }
  const at = (lo + hi) / 2;
  return [at, step(bell, state, at)];
}

/** The engine's `Sheet`. */
export interface Sheet {
  r_m: number[];
  z_m: number[];
  t_s: number[];
  ends: Ends;
  end_r_m: number;
  end_z_m: number;
  widest_m: number;
  widest_z_m: number;
  top_m: number;
  transit_s: number;
  length_m: number;
}

function endOf(bell: Bell, state: State, after: State, dsM: number): [Ends, number, State] | null {
  const radius = bell.disc_m / 2;
  const pipe = pipeRadiusM(bell);
  if (state[1] > 0 && after[1] <= 0) {
    const [ds, crossing] = within(bell, state, dsM, (p) => p[1] > 0);
    if (crossing[0] < radius) return ["above", ds, crossing];
  }
  if (after[1] > 0 && after[0] <= 0) return ["above", ...within(bell, state, dsM, (p) => p[0] > 0)];
  if (after[1] <= 0 && after[0] <= pipe)
    return ["closed", ...within(bell, state, dsM, (p) => !(p[1] <= 0 && p[0] <= pipe))];
  if (after[1] <= -BASIN_M) return ["basin", ...within(bell, state, dsM, (p) => p[1] > -BASIN_M)];
  return null;
}

/** The sheet stepped from the disc's edge to its end, as the engine's `sheet`. */
export function sheet(bell: Bell): Sheet {
  const radius = bell.disc_m / 2;
  const tau = tauS(bell);
  const u0 = speedMS(bell);
  const taylor = tau * u0;
  if (taylor - radius <= RIM_SHARE * taylor) {
    return {
      r_m: [radius],
      z_m: [0.0],
      t_s: [0.0],
      ends: "none",
      end_r_m: radius,
      end_z_m: 0.0,
      widest_m: radius,
      widest_z_m: 0.0,
      top_m: 0.0,
      transit_s: 0.0,
      length_m: 0.0,
    };
  }
  const angle = radians(bell.angle_deg);
  let state: State = [radius, 0.0, Math.cos(angle), Math.sin(angle), 0.0];
  const rs = [radius];
  const zs = [0.0];
  const ts = [0.0];
  let widest = radius;
  let widestZ = 0.0;
  let top = 0.0;
  let length = 0.0;
  let ends: Ends = "rim";
  for (let n = 0; n < MAX_STEPS; n++) {
    const [r, z, c, s] = state;
    const u = Math.sqrt(u0 * u0 - 2 * bell.gravity_m_s2 * z);
    const gap = tau * u - r;
    if (gap <= RIM_SHARE * taylor) break;
    let ds = Math.min(taylor / STEPS_PER_RADIUS, (GAP_SHARE * gap) / (1 + (tau * bell.gravity_m_s2) / u));
    let after = step(bell, state, ds);
    if (c > 0 && after[2] <= 0) {
      const [, turn] = within(bell, state, ds, (p) => p[2] > 0);
      if (turn[0] > widest) {
        widest = turn[0];
        widestZ = turn[1];
      }
    }
    if (s > 0 && after[3] <= 0) top = Math.max(top, within(bell, state, ds, (p) => p[3] > 0)[1][1]);
    const end = endOf(bell, state, after, ds);
    if (end !== null) [ends, ds, after] = end;
    state = after;
    length += ds;
    rs.push(after[0]);
    zs.push(after[1]);
    ts.push(after[4]);
    top = Math.max(top, after[1]);
    if (after[0] > widest) {
      widest = after[0];
      widestZ = after[1];
    }
    if (end !== null) break;
  }
  return {
    r_m: rs,
    z_m: zs,
    t_s: ts,
    ends,
    end_r_m: state[0],
    end_z_m: state[1],
    widest_m: widest,
    widest_z_m: widestZ,
    top_m: top,
    transit_s: state[4],
    length_m: length,
  };
}

/** The water without surface tension, thrown from the disc's edge as a stone. */
export function throwZM(bell: Bell, rM: number): number {
  const x = rM - bell.disc_m / 2;
  const angle = radians(bell.angle_deg);
  const u = speedMS(bell);
  return Math.tan(angle) * x - (bell.gravity_m_s2 * x * x) / (2 * u * u * Math.cos(angle) ** 2);
}

/** The engine's `BellFigures`. */
export interface BellFigures {
  speed_m_s: number;
  weber: number;
  taylor_m: number;
  least_flow_l_min: number;
  thickness_m: number;
  widest_thickness_m: number;
  ends: Ends;
  width_m: number;
  depth_m: number | null;
  transit_s: number;
  turning_per_m: number;
}

/** The page's figures, from `made` (the bell's sheet, stepped here if not given). */
export function figures(bell: Bell, made?: Sheet): BellFigures {
  const path = made ?? sheet(bell);
  const radius = bell.disc_m / 2;
  const angle = radians(bell.angle_deg);
  const flows = path.ends !== "none";
  return {
    speed_m_s: speedMS(bell),
    weber: weber(bell),
    taylor_m: taylorRadiusM(bell),
    least_flow_l_min: leastFlowLMin(bell),
    thickness_m: thicknessM(bell, radius, 0.0),
    widest_thickness_m: thicknessM(bell, path.widest_m, path.widest_z_m),
    ends: path.ends,
    width_m: 2 * path.widest_m,
    depth_m: path.ends === "closed" ? -path.end_z_m : null,
    transit_s: path.transit_s,
    turning_per_m: flows ? turningPerM(bell, radius, 0.0, Math.cos(angle), Math.sin(angle)) : 0.0,
  };
}
