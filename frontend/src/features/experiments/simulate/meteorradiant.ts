/**
 * Shooting stars from one point, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/meteor_radiant.py`: where the
 * Perseids' radiant stands, the hour's paths side by side or each its own way, how they look in a camera's picture, and how many one sees;
 * held to it by `simulate.test.ts`.
 *
 * Why here: the picture follows the sliders under the hand. A change to the model is made in Python first.
 */

import { direction, SIDEREAL_DAY_H } from "./startrails";

export type Flight = "parallel" | "any";
type Vector = [north: number, east: number, up: number];
export type Point = [right: number, up: number];

const LATITUDE_DEG = 47;
export const RADIANT_RA_DEG = 48;
export const RADIANT_DEC_DEG = 58;
const SUN_LONGITUDE_DEG = 140;
const SPEED_KM_S = 59;
const POPULATION = 2.2;
const ZHR = 100;
const FAINTEST_MAG = 6.5;
const TILT_DEG = 23.4;
export const GLOW_KM: readonly [number, number] = [100, 80];
export const LOWEST_DEG = 15;
export const CAMERA_DEG = 38;
export const FRAME: readonly [number, number] = [1.2, 0.85];
const AHEAD = 0.05;
export const HOURS: readonly [number, number] = [-3, 3];
export const LOOK_DEG: readonly [number, number] = [0, 360];
export const LIMIT_MAG: readonly [number, number] = [3, 6.5];
export const FLIGHTS: readonly Flight[] = ["parallel", "any"];
const STEPS = [0.7548776662466927, 0.5698402909980532, 0.6180339887498949, 0.4142135623730951, 0.7320508075688772];
const STEEP = 0.3;
const RAD = Math.PI / 180;

/** The engine's `Setup`. */
export interface Setup {
  hours: number;
  look_deg: number;
  limit_mag: number;
  flight: Flight;
}

/** The engine's `RadiantFigures`. */
export interface RadiantFigures {
  height_deg: number;
  azimuth_deg: number;
  where: "in" | "outside" | "behind";
  sine: number;
  seen: number;
  rate_h: number;
  count: number;
  trail_km: number;
  flight_s: number;
}

/** The engine's `Path`. */
export interface Path {
  start: Vector;
  end: Vector;
  at: number;
}

/** The engine's `Streak`. */
export interface Streak {
  number: number;
  start: Point;
  end: Point;
  back: Point;
  at: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  const asked: [string, number, readonly [number, number]][] = [
    ["hour", setup.hours, HOURS],
    ["way one looks", setup.look_deg, LOOK_DEG],
    ["faintest star", setup.limit_mag, LIMIT_MAG],
  ];
  for (const [name, value, [least, most]] of asked) {
    if (!(Number.isFinite(value) && least <= value && value <= most))
      throw new Error(`the ${name} is ${least} to ${most}`);
  }
  if (!FLIGHTS.includes(setup.flight)) throw new Error("the meteors fly parallel or any way");
}

function sunRaDeg(): number {
  const longitude = SUN_LONGITUDE_DEG * RAD;
  return Math.atan2(Math.sin(longitude) * Math.cos(TILT_DEG * RAD), Math.cos(longitude)) / RAD;
}

export function star(raDeg: number, decDeg: number, hours: number): Vector {
  const south = sunRaDeg() + 180 + (360 * hours) / SIDEREAL_DAY_H;
  return direction(LATITUDE_DEG, decDeg, south - raDeg);
}

function seenByCamera([north, east, up]: Vector, lookDeg: number): Vector {
  const turn = lookDeg * RAD;
  const tilt = CAMERA_DEG * RAD;
  const level = north * Math.cos(turn) + east * Math.sin(turn);
  const right = east * Math.cos(turn) - north * Math.sin(turn);
  return [right, up * Math.cos(tilt) - level * Math.sin(tilt), level * Math.cos(tilt) + up * Math.sin(tilt)];
}

export function picture(towards: Vector, lookDeg: number): Point | null {
  const [right, over, ahead] = seenByCamera(towards, lookDeg);
  if (ahead < AHEAD * Math.hypot(...towards)) return null;
  return [right / ahead, over / ahead];
}

const share = (k: number, step: number) => (k * step) % 1;

function anyWay(k: number): Vector {
  const up = STEEP + (1 - STEEP) * share(k, STEPS[3]);
  const round = 2 * Math.PI * share(k, STEPS[4]);
  const level = Math.sqrt(1 - up * up);
  return [level * Math.cos(round), level * Math.sin(round), up];
}

export function paths(setup: Setup): Path[] {
  const [top, foot] = GLOW_KM;
  const low = Math.sin(LOWEST_DEG * RAD);
  const radiant = star(RADIANT_RA_DEG, RADIANT_DEC_DEG, setup.hours);
  return Array.from({ length: figures(setup).count }, (_, i) => {
    const k = i + 1;
    const up = low + (1 - low) * share(k, STEPS[0]);
    const round = 2 * Math.PI * share(k, STEPS[1]);
    const away = ((top + foot) / 2 / up) * Math.sqrt(1 - up * up);
    const from = setup.flight === "parallel" ? radiant : anyWay(k);
    const half = (top - foot) / 2 / from[2];
    const middle = [away * Math.cos(round), away * Math.sin(round)];
    return {
      start: [middle[0] + half * from[0], middle[1] + half * from[1], top],
      end: [middle[0] - half * from[0], middle[1] - half * from[1], foot],
      at: share(k, STEPS[2]),
    };
  });
}

export function streaks(setup: Setup): Streak[] {
  return paths(setup).flatMap((path, number) => {
    const start = picture(path.start, setup.look_deg);
    const end = picture(path.end, setup.look_deg);
    if (!start || !end) return [];
    const from: Vector = [path.start[0] - path.end[0], path.start[1] - path.end[1], path.start[2] - path.end[2]];
    const [right, over, ahead] = seenByCamera(from, setup.look_deg);
    const back = [right - start[0] * ahead, over - start[1] * ahead];
    const size = Math.hypot(...back);
    return [{ number, start, end, back: [back[0] / size, back[1] / size], at: path.at }];
  });
}

export function apartDeg(nearestKm: number, backKm: number): number {
  if (!(nearestKm > 0 && backKm > 0 && Number.isFinite(nearestKm) && Number.isFinite(backKm))) {
    throw new Error("both distances are more than naught");
  }
  return Math.atan2(nearestKm, backKm) / RAD;
}

export function figures(setup: Setup): RadiantFigures {
  checkSetup(setup);
  const radiant = star(RADIANT_RA_DEG, RADIANT_DEC_DEG, setup.hours);
  const [north, east, sine] = radiant;
  const spot = picture(radiant, setup.look_deg);
  const inside = spot !== null && Math.abs(spot[0]) <= FRAME[0] && Math.abs(spot[1]) <= FRAME[1];
  const seen = POPULATION ** (setup.limit_mag - FAINTEST_MAG);
  const rate = ZHR * sine * seen;
  const trail = (GLOW_KM[0] - GLOW_KM[1]) / sine;
  return {
    height_deg: Math.asin(sine) / RAD,
    azimuth_deg: Math.atan2(east, north) / RAD,
    where: spot === null ? "behind" : inside ? "in" : "outside",
    sine,
    seen,
    rate_h: rate,
    count: Math.floor(rate + 0.5),
    trail_km: trail,
    flight_s: trail / SPEED_KM_S,
  };
}
