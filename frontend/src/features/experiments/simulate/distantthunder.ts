/**
 * Far thunder, in the browser: a port of `backend/staunlabor/domain/experiments/sound_absorption_air.py`: what the air
 * takes from each of eight octaves on the way from the flash to the ear, what is left of their pressure, how far each
 * comes until a tenth is left, and above which pitch less than a tenth arrives. Held to it by `simulate.test.ts`. The
 * air's absorption itself is the whispering dishes' port (`whisper.ts`), as the engine takes it from there.
 *
 * Why here: the reader moves the flash and the air, and the drawing, the charts and the noise follow at once. A change
 * to the model is made in Python first.
 */

import { airDbPerM } from "./whisper";

export const BANDS_HZ = [63, 125, 250, 500, 1000, 2000, 4000, 8000];
const SOUND_0 = 331.3;
const ZERO_K = 273.15;
export const DISTANCE_M = [100, 20_000] as const;
export const CELSIUS = [-10, 35] as const;
export const HUMIDITY = [10, 100] as const;
const NEAR_M = 100;
export const TENTH_DB = 20;
const PITCH_HZ = [50, 10_000] as const;
const HALVINGS = 50;

/** The engine's `Way`: how far the flash is, m, the air's temperature, °C, and its relative humidity, %. */
export interface Way {
  distance_m: number;
  celsius: number;
  humidity: number;
}

/** The engine's `DistantthunderFigures`. */
export interface DistantthunderFigures {
  delay_s: number;
  spread_db: number;
  lost_db: number[];
  left: number[];
  reach_km: number[];
  tenth_hz: number | null;
}

/** The engine's `Way.__post_init__`: the same bounds, the same refusals. */
function checkWay(way: Way): void {
  const bounds = [
    ["the flash is", way.distance_m, DISTANCE_M, "m away"],
    ["the air has", way.celsius, CELSIUS, "°C"],
    ["the humidity is", way.humidity, HUMIDITY, "%"],
  ] as const;
  for (const [name, value, [low, high], unit] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`${name} ${low} to ${high} ${unit}`);
    }
  }
}

function lostDb(way: Way, hz: number): number {
  return airDbPerM(hz, way.celsius, way.humidity) * way.distance_m;
}

function tenthHz(way: Way): number | null {
  let [low, high]: [number, number] = [PITCH_HZ[0], PITCH_HZ[1]];
  if (lostDb(way, high) <= TENTH_DB) return null;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = Math.sqrt(low * high);
    if (lostDb(way, middle) <= TENTH_DB) low = middle;
    else high = middle;
  }
  return low;
}

export function figures(way: Way): DistantthunderFigures {
  checkWay(way);
  const lost = BANDS_HZ.map((hz) => lostDb(way, hz));
  return {
    delay_s: way.distance_m / (SOUND_0 * Math.sqrt(1 + way.celsius / ZERO_K)),
    spread_db: 20 * Math.log10(way.distance_m / NEAR_M),
    lost_db: lost,
    left: lost.map((db) => 10 ** (-db / 20)),
    reach_km: lost.map((db) => ((TENTH_DB / db) * way.distance_m) / 1000),
    tenth_hz: tenthHz(way),
  };
}
