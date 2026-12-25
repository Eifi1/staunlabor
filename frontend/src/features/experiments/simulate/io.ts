/**
 * The moon that is kneaded, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/io_tides.py`: Io's bulge on an orbit that is not quite a
 * circle, the heat its kneading makes, and how the ellipse fades without the neighbours.
 * Held to the engine by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow the sliders and the clock. Closed forms but for
 * Kepler's equation (`areas.ts`), no time loop. A change to the model is made in Python first.
 */

import { helperAngle } from "./areas";

const G = 6.6743e-11;
const JUPITER_KG = 1.898125e27;
const IO_KG = 8.9296e22;
export const IO_KM = 1821.5;
const K2 = 0.125;
export const EARTH_W_M2 = 0.0916;

export const DISTANCE_KM: readonly [number, number] = [300_000, 1_100_000];
export const ECCENTRICITY: readonly [number, number] = [0, 0.02];
export const LOSS: readonly [number, number] = [0.002, 0.03];
export const LIVES: readonly [number, number] = [0, 5];

/** Io's distance and its two neighbours', km. */
export const PLACES_KM = { io: 421_800, europa: 671_100, ganymede: 1_070_400 };

const YEAR_S = 365.25 * 86_400;
const DEG = 180 / Math.PI;

/** The engine's `Moon`: half the ellipse's length, km, how far it is from a circle, and k₂/Q. */
export interface Moon {
  distance_km: number;
  eccentricity: number;
  loss: number;
}

/** The engine's `IoFigures`. */
export interface IoFigures {
  eccentricity: number;
  lap_h: number;
  swing_km: number;
  rise_m: number;
  heat_tw: number;
  flux_w_m2: number;
  earths: number;
  fade_years: number;
  years: number;
}

/** The engine's `Tide`. */
export interface Tide {
  distance_km: number;
  sway_deg: number;
  lift_m: number;
}

/** The engine's `Moon.__post_init__`: the same bounds, the same refusals. */
function checkMoon(moon: Moon): void {
  const asked: [string, number, readonly [number, number]][] = [
    ["distance", moon.distance_km, DISTANCE_KM],
    ["eccentricity", moon.eccentricity, ECCENTRICITY],
    ["loss", moon.loss, LOSS],
  ];
  for (const [name, value, [low, high]] of asked) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`the ${name} is ${low} to ${high}`);
    }
  }
}

function motion(moon: Moon): number {
  return Math.sqrt((G * (JUPITER_KG + IO_KG)) / (moon.distance_km * 1000) ** 3);
}

function stillBulgeM(moon: Moon): number {
  const share = (JUPITER_KG / IO_KG) * (IO_KM / moon.distance_km) ** 3;
  return (5 / 3) * K2 * share * IO_KM * 1000;
}

function heatW(moon: Moon, eccentricity: number): number {
  const radius = IO_KM * 1000;
  const distance = moon.distance_km * 1000;
  const kneaded = (G * JUPITER_KG ** 2 * radius ** 5 * motion(moon) * eccentricity ** 2) / distance ** 6;
  return (21 / 2) * moon.loss * kneaded;
}

export function figures(moon: Moon, lives = 0): IoFigures {
  checkMoon(moon);
  if (!(Number.isFinite(lives) && LIVES[0] <= lives && lives <= LIVES[1])) {
    throw new Error(`the fading times gone by are ${LIVES[0]} to ${LIVES[1]}`);
  }
  const e = moon.eccentricity * Math.exp(-lives);
  const heat = heatW(moon, e);
  const flux = heat / (4 * Math.PI * (IO_KM * 1000) ** 2);
  const store = (G * JUPITER_KG * IO_KG) / (moon.distance_km * 1000);
  const fade = store / heatW(moon, 1) / YEAR_S;
  return {
    eccentricity: e,
    lap_h: (2 * Math.PI) / motion(moon) / 3600,
    swing_km: 2 * e * moon.distance_km,
    rise_m: stillBulgeM(moon) * ((1 - e) ** -3 - (1 + e) ** -3),
    heat_tw: heat / 1e12,
    flux_w_m2: flux,
    earths: flux / EARTH_W_M2,
    fade_years: fade,
    years: lives * fade,
  };
}

/** Where on its ellipse a body is, `lap` (0 to 1) of a lap after the nearest point: the distance over half the ellipse's
 *  length, and the angle at the focus from the nearest point, rad. */
export function place(eccentricity: number, lap: number): [number, number] {
  const helper = helperAngle(eccentricity, lap);
  const along = Math.sqrt(1 - eccentricity ** 2) * Math.sin(helper);
  return [1 - eccentricity * Math.cos(helper), Math.atan2(along, Math.cos(helper) - eccentricity)];
}

/** Distance, sway and bulge `lap` (0 to 1) of a lap after the point nearest to Jupiter. */
export function tide(moon: Moon, eccentricity: number, lap: number): Tide {
  const [share, angle] = place(eccentricity, lap);
  const ahead = angle - 2 * Math.PI * lap;
  return {
    distance_km: moon.distance_km * share,
    sway_deg: Math.atan2(Math.sin(ahead), Math.cos(ahead)) * DEG,
    lift_m: stillBulgeM(moon) * (share ** -3 - 1),
  };
}
