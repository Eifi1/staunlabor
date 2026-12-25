/**
 * The disc that does not tip over, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/flying_disc.py` — the air's lift, drag and moment on a flying disc at any
 * angle, its flight with a spin, without one and without air, how far it tips over the spin and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and both ways, the disc's stand and the chart follow at once. The page's
 * start comes with the defaults. A change to the model is made in Python first.
 */

import { rk4 } from "./numerics";

export const MASS_KG = 0.175;
export const AREA_M2 = 0.057;
export const SPIN_KG_M2 = 0.002352;
export const CROSS_KG_M2 = 0.001219;
export const AIR_KG_M3 = 1.23;
export const G_M_S2 = 9.7935;
export const HAND_M = 1;
export const FORCE_DEG: readonly number[] = [-10, -3, 0, 5, 10, 15, 20, 25, 30];
export const LIFT: readonly number[] = [-0.225, 0, 0.15, 0.45, 0.725, 0.975, 1.2, 1.45, 1.675];
export const DRAG: readonly number[] = [0.15, 0.08, 0.1, 0.15, 0.26, 0.39, 0.57, 0.75, 0.92];
export const MOMENT_DEG: readonly number[] = [-10, -5, -3, 0, 3, 6, 9, 12, 15, 20, 23, 26, 30];
export const MOMENT: readonly number[] = [
  -0.038, -0.022, -0.014, -0.006, -0.006, -0.002, 0, 0.01, 0.022, 0.044, 0.06, 0.084, 0.11,
];
export const PLATE = 1.28;
export const PITCH_DAMPING = -0.0144;
export const ROLL_DAMPING = -0.0125;
export const SPEED_M_S: readonly [number, number] = [8, 20];
export const PATH_DEG: readonly [number, number] = [0, 20];
export const NOSE_DEG: readonly [number, number] = [0, 15];
export const BANK_DEG: readonly [number, number] = [-30, 30];
export const SPIN_HZ: readonly [number, number] = [0, 15];
export const STEP_S = 0.002;
export const KEPT = 5;
export const LONGEST_S = 8;

const DIAMETER_M = 2 * Math.sqrt(AREA_M2 / Math.PI);

/** The engine's `Throw`. */
export interface Throw {
  speed_m_s: number;
  path_deg: number;
  nose_deg: number;
  bank_deg: number;
  spin_hz: number;
}

/** The engine's `Moment`: the place (ahead, up, to the right), how the disc's plane stands, its angle to its way and
 *  how far it has turned from the one it was thrown in. */
export interface Moment {
  t_s: number;
  x_m: number;
  y_m: number;
  z_m: number;
  pitch_deg: number;
  lean: number;
  angle_deg: number;
  tip_deg: number;
}

/** The engine's `Flight`. */
export interface Flight {
  moments: Moment[];
  range_m: number;
  side_m: number;
  time_s: number;
  top_m: number;
  greatest_tip_deg: number;
}

/** The throw, the same without a spin, and the same without air. */
export type Flights = readonly [Flight, Flight, Flight];

/** The engine's `FrisbeeFigures`. */
export interface FrisbeeFigures {
  range_m: number;
  side_m: number;
  time_s: number;
  top_m: number;
  greatest_tip_deg: number;
  still_range_m: number;
  still_tip_deg: number;
  stone_range_m: number;
  roll_deg_s: number | null;
  nose_deg_s2: number;
  level_m_s: number;
  glide_deg: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;
const within = (v: number, [lo, hi]: readonly [number, number]) => lo <= v && v <= hi;

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(thrown: Throw): void {
  if (!within(thrown.speed_m_s, SPEED_M_S)) throw new Error("the disc leaves the hand at 8 to 20 m/s");
  if (!within(thrown.path_deg, PATH_DEG)) throw new Error("the way rises at 0 to 20 degrees");
  if (!within(thrown.nose_deg, NOSE_DEG)) throw new Error("the nose stands 0 to 15 degrees above the way");
  if (!within(thrown.bank_deg, BANK_DEG)) throw new Error("the disc hangs to one side by up to 30 degrees");
  if (!within(thrown.spin_hz, SPIN_HZ)) throw new Error("the disc turns 0 to 15 times a second");
}

function between(x: number, places: readonly number[], values: readonly number[]): number {
  let i = 1;
  while (i < places.length - 1 && x > places[i]) i += 1;
  const share = (x - places[i - 1]) / (places[i] - places[i - 1]);
  return values[i - 1] + share * (values[i] - values[i - 1]);
}

/** The coefficients of lift, drag and the nose-lifting moment, at any angle from −90° to 90°. */
function airAt(angleDeg: number): readonly [number, number, number] {
  const end = Math.min(FORCE_DEG[FORCE_DEG.length - 1], Math.max(FORCE_DEG[0], angleDeg));
  const lift = between(end, FORCE_DEG, LIFT);
  const drag = between(end, FORCE_DEG, DRAG);
  const moment = between(end, MOMENT_DEG, MOMENT);
  if (end === angleDeg) return [lift, drag, moment];
  const square = angleDeg > end ? 90 : -90;
  const left = (square - angleDeg) / (square - end);
  const a = radians(end);
  const b = radians(angleDeg);
  const across = left * (lift * Math.cos(a) + drag * Math.sin(a)) + (1 - left) * Math.sign(square) * PLATE;
  const along = left * (drag * Math.cos(a) - lift * Math.sin(a));
  return [across * Math.cos(b) - along * Math.sin(b), along * Math.cos(b) + across * Math.sin(b), left * moment];
}

const pushN = (speedMS: number) => 0.5 * AIR_KG_M3 * speedMS ** 2 * AREA_M2;

function rates(y: readonly number[], air: boolean): number[] {
  const [, , , vx, vy, vz, lx, ly, lz, nx, ny, nz] = y;
  if (!air) return [vx, vy, vz, 0, -G_M_S2, 0, 0, 0, 0, 0, 0, 0];
  const speed = Math.sqrt(vx * vx + vy * vy + vz * vz);
  const down = vx * nx + vy * ny + vz * nz;
  // The way's part in the disc's plane: its direction points to the edge in front, across it to the right-hand edge.
  const px = vx - down * nx;
  const py = vy - down * ny;
  const pz = vz - down * nz;
  const level = Math.max(1e-9, Math.sqrt(px * px + py * py + pz * pz));
  const [fx, fy, fz] = [px / level, py / level, pz / level];
  const [rx, ry, rz] = [fy * nz - fz * ny, fz * nx - fx * nz, fx * ny - fy * nx];
  const [lift, drag, moment] = airAt(degrees(Math.atan2(-down, level)));
  const push = pushN(speed);
  const up = (push * lift) / MASS_KG / speed;
  const ahead = (push * drag) / MASS_KG / speed;
  const pitching = (lx * rx + ly * ry + lz * rz) / CROSS_KG_M2;
  const rolling = (lx * fx + ly * fy + lz * fz) / CROSS_KG_M2;
  const nose = push * DIAMETER_M * (moment + PITCH_DAMPING * pitching);
  const side = push * DIAMETER_M * ROLL_DAMPING * rolling;
  return [
    vx,
    vy,
    vz,
    up * (level * nx - down * fx) - ahead * vx,
    up * (level * ny - down * fy) - ahead * vy - G_M_S2,
    up * (level * nz - down * fz) - ahead * vz,
    nose * rx + side * fx,
    nose * ry + side * fy,
    nose * rz + side * fz,
    (ly * nz - lz * ny) / CROSS_KG_M2,
    (lz * nx - lx * nz) / CROSS_KG_M2,
    (lx * ny - ly * nx) / CROSS_KG_M2,
  ];
}

function momentOf(t_s: number, y: readonly number[], thrown: readonly number[]): Moment {
  const [x_m, y_m, z_m, vx, vy, vz, , , , nx, ny, nz] = y;
  const down = vx * nx + vy * ny + vz * nz;
  const level = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - down * down));
  const [ox, oy, oz] = thrown;
  const cx = oy * nz - oz * ny;
  const cy = oz * nx - ox * nz;
  const cz = ox * ny - oy * nx;
  return {
    t_s,
    x_m,
    y_m,
    z_m,
    pitch_deg: degrees(Math.atan2(-nx, ny)),
    lean: nz,
    angle_deg: degrees(Math.atan2(-down, level)),
    tip_deg: degrees(Math.atan2(Math.sqrt(cx * cx + cy * cy + cz * cz), ox * nx + oy * ny + oz * nz)),
  };
}

export function fly(thrown: Throw, air = true): Flight {
  checkThrow(thrown);
  const way = radians(thrown.path_deg);
  const nose = radians(thrown.path_deg + thrown.nose_deg);
  const bank = radians(thrown.bank_deg);
  const axis = [-Math.sin(nose) * Math.cos(bank), Math.cos(nose) * Math.cos(bank), Math.sin(bank)];
  const spin = -SPIN_KG_M2 * 2 * Math.PI * thrown.spin_hz;
  const v = thrown.speed_m_s;
  let y = [0, HAND_M, 0, v * Math.cos(way), v * Math.sin(way), 0, ...axis.map((n) => spin * n), ...axis];
  let now = momentOf(0, y, axis);
  const moments = [now];
  let top_m = now.y_m;
  let greatest_tip_deg = 0;
  for (let i = 1; i <= Math.round(LONGEST_S / STEP_S); i++) {
    const before = y;
    const after = rk4((_t, s) => rates(s, air), 0, before, STEP_S);
    const landed = after[1] < 0;
    const share = landed ? before[1] / (before[1] - after[1]) : 1;
    y = landed ? before.map((p, j) => p + share * (after[j] - p)) : after;
    now = momentOf((i - 1 + share) * STEP_S, y, axis);
    top_m = Math.max(top_m, now.y_m);
    greatest_tip_deg = Math.max(greatest_tip_deg, now.tip_deg);
    if (landed || i % KEPT === 0) moments.push(now);
    if (landed) break;
  }
  return { moments, range_m: now.x_m, side_m: now.z_m, time_s: now.t_s, top_m, greatest_tip_deg };
}

export function flights(thrown: Throw): Flights {
  const still = { ...thrown, spin_hz: 0 };
  return [fly(thrown), fly(still), fly(still, false)];
}

/** How far the disc of the same throw tips at each whole number of turns a second: `[turns a second, degrees]`. */
export function bySpin(thrown: Throw): [number, number][] {
  return Array.from({ length: SPIN_HZ[1] + 1 }, (_, spin_hz) => [
    spin_hz,
    fly({ ...thrown, spin_hz }).greatest_tip_deg,
  ]);
}

/** The page's numbers; `flown` where the caller has the three flights already. */
export function figures(thrown: Throw, flown: Flights = flights(thrown)): FrisbeeFigures {
  const [shown, still, stone] = flown;
  const [lift, , moment] = airAt(thrown.nose_deg);
  const turning = pushN(thrown.speed_m_s) * DIAMETER_M * moment;
  const held = SPIN_KG_M2 * 2 * Math.PI * thrown.spin_hz;
  const [middleLift, middleDrag] = airAt(MOMENT_DEG[MOMENT.indexOf(0)]);
  return {
    range_m: shown.range_m,
    side_m: shown.side_m,
    time_s: shown.time_s,
    top_m: shown.top_m,
    greatest_tip_deg: shown.greatest_tip_deg,
    still_range_m: still.range_m,
    still_tip_deg: still.greatest_tip_deg,
    stone_range_m: stone.range_m,
    roll_deg_s: held > 0 ? degrees(-turning / held) : null,
    nose_deg_s2: degrees(turning / CROSS_KG_M2),
    level_m_s: Math.sqrt((MASS_KG * G_M_S2) / (pushN(1) * lift)),
    glide_deg: degrees(Math.atan2(middleDrag, middleLift)),
  };
}
