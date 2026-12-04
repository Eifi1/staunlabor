/**
 * The bent electron beam, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/beam.py` — the electrons' speed, the
 * coils' field along their axis, the circle, the helix, the magnet's two
 * poles, the path stepped by Runge–Kutta to the glass or the gun, and the
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the magnet over the bulb and turns the voltage,
 * the current and the gun, and the beam is stepped anew for every frame of it.
 * There is no route; a change to the physics is made in Python first. Not
 * ported: the point dipole (the checks' alone) and the bounds the server
 * takes.
 */

import { radians } from "./python";

export const ELEMENTARY_CHARGE_C = 1.602176634e-19;
export const ELECTRON_MASS_KG = 9.1093837139e-31;
export const MU0 = 1.25663706127e-6;
export const LIGHT_M_S = 299792458.0;
export const CHARGE_TO_MASS = ELEMENTARY_CHARGE_C / ELECTRON_MASS_KG;

/** A 240th of a turn at the field where a step starts, or 2 mm. */
export const STEPS_PER_TURN = 240;
export const STEP_M = 0.002;
export const MOST_STEPS = 6000;
/** The gun, a cylinder behind its hole: a beam that comes back round runs into it. */
export const GUN_RADIUS_M = 0.006;
export const GUN_LENGTH_M = 0.03;
export const LEAVE_M = 0.02;
export const ENDS = ["glass", "gun", "steps"] as const;
export type End = (typeof ENDS)[number];

/** The engine's `Tube`. */
export interface Tube {
  voltage_v: number;
  current_a: number;
  tilt_deg: number;
  turns: number;
  coil_radius_m: number;
  bulb_radius_m: number;
  gun_drop_m: number;
}

/** The engine's `Magnet`. */
export interface Magnet {
  x_m: number;
  y_m: number;
  gap_m: number;
  moment_a_m2: number;
  length_m: number;
  north_in: boolean;
}

export type Point = [number, number, number];

export function speedMS(voltageV: number): number {
  if (!(voltageV > 0)) throw new Error("the gun's voltage is more than nothing");
  return Math.sqrt(2 * CHARGE_TO_MASS * voltageV);
}

export function lightShare(voltageV: number): number {
  return speedMS(voltageV) / LIGHT_M_S;
}

export function relativisticExcess(voltageV: number): number {
  if (!(voltageV > 0)) throw new Error("the gun's voltage is more than nothing");
  const x = (voltageV * ELEMENTARY_CHARGE_C) / (2 * ELECTRON_MASS_KG * LIGHT_M_S ** 2);
  return x / (Math.sqrt(1 + x) + 1);
}

export function loopAxisT(turns: number, currentA: number, radiusM: number, xM: number): number {
  return (MU0 * turns * currentA * radiusM ** 2) / (2 * (radiusM ** 2 + xM ** 2) ** 1.5);
}

function pairT(turns: number, currentA: number, radiusM: number, xM: number): number {
  const half = radiusM / 2;
  return loopAxisT(turns, currentA, radiusM, xM - half) + loopAxisT(turns, currentA, radiusM, xM + half);
}

/** The pair's field on its axis, `xM` from the middle between the coils. */
export function axisFieldT(tube: Tube, xM: number): number {
  return pairT(tube.turns, tube.current_a, tube.coil_radius_m, xM);
}

/** The middle's field, which the engine takes for the whole bulb. */
export function coilFieldT(tube: Tube): number {
  return axisFieldT(tube, 0.0);
}

export function radiusM(voltageV: number, fieldT: number): number {
  if (!(fieldT > 0)) throw new Error("a circle needs a field");
  return speedMS(voltageV) / (CHARGE_TO_MASS * fieldT);
}

export function periodS(fieldT: number): number {
  if (!(fieldT > 0)) throw new Error("a circle needs a field");
  return (2 * Math.PI) / (CHARGE_TO_MASS * fieldT);
}

/** The engine's `Helix`. */
export interface Helix {
  radius_m: number;
  pitch_m: number;
}

export function helix(tube: Tube): Helix {
  const field = coilFieldT(tube);
  const v = speedMS(tube.voltage_v);
  const beta = radians(tube.tilt_deg);
  return {
    radius_m: (v * Math.cos(beta)) / (CHARGE_TO_MASS * field),
    pitch_m: v * Math.sin(beta) * periodS(field),
  };
}

/** Whether the flat circle stays inside the bulb. */
export function closes(tube: Tube): boolean {
  if (tube.current_a === 0) return false;
  const r = radiusM(tube.voltage_v, coilFieldT(tube));
  return Math.abs(r - tube.gun_drop_m) + r < tube.bulb_radius_m;
}

/** The gun's hole and the way it shoots. */
export function gun(tube: Tube): [Point, Point] {
  const beta = radians(tube.tilt_deg);
  return [
    [0.0, -tube.gun_drop_m, 0.0],
    [Math.cos(beta), 0.0, Math.sin(beta)],
  ];
}

/** The engine's `Poles`. */
export interface Poles {
  near: Point;
  far: Point;
  strength_a_m: number;
}

export function poles(tube: Tube, magnet: Magnet): Poles {
  const rb = tube.bulb_radius_m;
  const inside = rb * rb - magnet.x_m ** 2 - magnet.y_m ** 2;
  if (!(inside > 0)) throw new Error("the magnet is held in front of the bulb");
  const nearZ = Math.sqrt(inside) + magnet.gap_m;
  const q = magnet.moment_a_m2 / magnet.length_m;
  return {
    near: [magnet.x_m, magnet.y_m, nearZ],
    far: [magnet.x_m, magnet.y_m, nearZ + magnet.length_m],
    strength_a_m: magnet.north_in ? q : -q,
  };
}

function poleField(strength: number, pole: Point, x: number, y: number, z: number): Point {
  const dx = x - pole[0];
  const dy = y - pole[1];
  const dz = z - pole[2];
  const d2 = dx * dx + dy * dy + dz * dz;
  const k = ((MU0 / (4 * Math.PI)) * strength) / (d2 * Math.sqrt(d2));
  return [k * dx, k * dy, k * dz];
}

export function magnetFieldT(at: Poles, x: number, y: number, z: number): Point {
  const a = poleField(at.strength_a_m, at.near, x, y, z);
  const b = poleField(-at.strength_a_m, at.far, x, y, z);
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function fieldT(tube: Tube, at: Poles | null, x: number, y: number, z: number): Point {
  const coils = coilFieldT(tube);
  if (at === null) return [0.0, 0.0, coils];
  const [bx, by, bz] = magnetFieldT(at, x, y, z);
  return [bx, by, bz + coils];
}

/** The engine's `Trace`. */
export interface Trace {
  x_m: number[];
  y_m: number[];
  z_m: number[];
  end: End;
  length_m: number;
  speed_share: number;
}

function accel(k: number, b: Point, vx: number, vy: number, vz: number): Point {
  return [-k * (vy * b[2] - vz * b[1]), -k * (vz * b[0] - vx * b[2]), -k * (vx * b[1] - vy * b[0])];
}

function pastGun(hole: Point, way: Point, x: number, y: number, z: number): boolean {
  const dx = x - hole[0];
  const dy = y - hole[1];
  const dz = z - hole[2];
  const back = -(dx * way[0] + dy * way[1] + dz * way[2]);
  if (!(back >= 0 && back <= GUN_LENGTH_M)) return false;
  const ax = dx + back * way[0];
  const ay = dy + back * way[1];
  const az = dz + back * way[2];
  return ax * ax + ay * ay + az * az < GUN_RADIUS_M * GUN_RADIUS_M;
}

function toGlass(rb: number, p: Point, q: Point): number {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const dz = q[2] - p[2];
  const a = dx * dx + dy * dy + dz * dz;
  const b = p[0] * dx + p[1] * dy + p[2] * dz;
  const c = p[0] * p[0] + p[1] * p[1] + p[2] * p[2] - rb * rb;
  return (-b + Math.sqrt(b * b - a * c)) / a;
}

/** The beam from the gun's hole, stepped by classical Runge–Kutta, as the engine steps it. */
export function trace(tube: Tube, magnet: Magnet | null = null): Trace {
  const at = magnet !== null ? poles(tube, magnet) : null;
  const k = CHARGE_TO_MASS;
  const v0 = speedMS(tube.voltage_v);
  const [hole, way] = gun(tube);
  let [x, y, z] = hole;
  let vx = v0 * way[0];
  let vy = v0 * way[1];
  let vz = v0 * way[2];
  const xs = [x];
  const ys = [y];
  const zs = [z];
  const rb = tube.bulb_radius_m;
  let flown = 0.0;
  let end: End = "steps";
  for (let step = 0; step < MOST_STEPS; step++) {
    const b1 = fieldT(tube, at, x, y, z);
    const strength = Math.sqrt(b1[0] * b1[0] + b1[1] * b1[1] + b1[2] * b1[2]);
    let h = STEP_M / v0;
    if (strength > 0) h = Math.min(h, (2 * Math.PI) / (STEPS_PER_TURN * k * strength));
    const a1 = accel(k, b1, vx, vy, vz);
    const x2 = x + (h / 2) * vx;
    const y2 = y + (h / 2) * vy;
    const z2 = z + (h / 2) * vz;
    const vx2 = vx + (h / 2) * a1[0];
    const vy2 = vy + (h / 2) * a1[1];
    const vz2 = vz + (h / 2) * a1[2];
    const a2 = accel(k, fieldT(tube, at, x2, y2, z2), vx2, vy2, vz2);
    const x3 = x + (h / 2) * vx2;
    const y3 = y + (h / 2) * vy2;
    const z3 = z + (h / 2) * vz2;
    const vx3 = vx + (h / 2) * a2[0];
    const vy3 = vy + (h / 2) * a2[1];
    const vz3 = vz + (h / 2) * a2[2];
    const a3 = accel(k, fieldT(tube, at, x3, y3, z3), vx3, vy3, vz3);
    const x4 = x + h * vx3;
    const y4 = y + h * vy3;
    const z4 = z + h * vz3;
    const vx4 = vx + h * a3[0];
    const vy4 = vy + h * a3[1];
    const vz4 = vz + h * a3[2];
    const a4 = accel(k, fieldT(tube, at, x4, y4, z4), vx4, vy4, vz4);
    let nx = x + (h / 6) * (vx + 2 * vx2 + 2 * vx3 + vx4);
    let ny = y + (h / 6) * (vy + 2 * vy2 + 2 * vy3 + vy4);
    let nz = z + (h / 6) * (vz + 2 * vz2 + 2 * vz3 + vz4);
    vx += (h / 6) * (a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0]);
    vy += (h / 6) * (a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1]);
    vz += (h / 6) * (a1[2] + 2 * a2[2] + 2 * a3[2] + a4[2]);
    if (nx * nx + ny * ny + nz * nz >= rb * rb) {
      const s = toGlass(rb, [x, y, z], [nx, ny, nz]);
      nx = x + s * (nx - x);
      ny = y + s * (ny - y);
      nz = z + s * (nz - z);
      end = "glass";
    }
    flown += Math.sqrt((nx - x) ** 2 + (ny - y) ** 2 + (nz - z) ** 2);
    x = nx;
    y = ny;
    z = nz;
    xs.push(x);
    ys.push(y);
    zs.push(z);
    if (end === "glass") break;
    if (flown > LEAVE_M && pastGun(hole, way, x, y, z)) {
      end = "gun";
      break;
    }
  }
  return {
    x_m: xs,
    y_m: ys,
    z_m: zs,
    end,
    length_m: flown,
    speed_share: Math.sqrt(vx * vx + vy * vy + vz * vz) / v0,
  };
}

/** The engine's `BeamFigures`. */
export interface BeamFigures {
  speed_m_s: number;
  light_share: number;
  field_t: number;
  field_per_a_t: number;
  radius_m: number | null;
  period_s: number | null;
  helix_radius_m: number | null;
  pitch_m: number | null;
  closes: boolean;
  relativistic_excess: number;
}

export function figures(tube: Tube): BeamFigures {
  const field = coilFieldT(tube);
  const on = tube.current_a > 0;
  const turned = on ? helix(tube) : null;
  return {
    speed_m_s: speedMS(tube.voltage_v),
    light_share: lightShare(tube.voltage_v),
    field_t: field,
    field_per_a_t: pairT(tube.turns, 1.0, tube.coil_radius_m, 0.0),
    radius_m: on ? radiusM(tube.voltage_v, field) : null,
    period_s: on ? periodS(field) : null,
    helix_radius_m: turned ? turned.radius_m : null,
    pitch_m: turned ? turned.pitch_m : null,
    closes: closes(tube),
    relativistic_excess: relativisticExcess(tube.voltage_v),
  };
}
