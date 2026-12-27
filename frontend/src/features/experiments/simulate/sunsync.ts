/**
 * The satellite that keeps to the clock, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sun_synchronous_orbit.py`: how the Earth's bulge turns an
 * orbit's plane, the tilt at which it keeps up with the Sun, and the local time under the satellite.
 * Held to the engine by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow the sliders and the clock. Closed forms, no time loop.
 * A change to the model is made in Python first.
 */

const MU_KM3_S2 = 398_600.4418;
export const EARTH_KM = 6378.137;
const J2 = 1.08262668e-3;
export const YEAR_DAYS = 365.256363004;
const DAY_S = 86_400;

export const HEIGHT_KM: readonly [number, number] = [200, 6500];
export const TILT_DEG: readonly [number, number] = [0, 180];
export const HOUR: readonly [number, number] = [0, 24];
const LATITUDE_DEG: readonly [number, number] = [-90, 90];

/** The page's three orbits: straight over the poles, Sentinel-2's, a space station's. */
export const ORBITS = {
  polar: { height_km: 786, tilt_deg: 90 },
  sentinel: { height_km: 786, tilt_deg: 98.62 },
  station: { height_km: 400, tilt_deg: 51.6 },
};

const FLAT = 1e-9;
const RAD = Math.PI / 180;

/** The engine's `Orbit`: the height, the tilt against the equator, and the local time of the crossing southwards on the
 *  first day. */
export interface Orbit {
  height_km: number;
  tilt_deg: number;
  hour: number;
}

/** The engine's `OrbitFigures`. */
export interface OrbitFigures {
  lap_min: number;
  laps_day: number;
  node_deg_day: number;
  slip_min_day: number;
  slip_h_year: number;
  sync_tilt_deg: number | null;
}

/** The engine's `Orbit.__post_init__`: the same bounds, the same refusals. */
function checkOrbit(orbit: Orbit): void {
  const asked: [string, number, readonly [number, number]][] = [
    ["height", orbit.height_km, HEIGHT_KM],
    ["tilt", orbit.tilt_deg, TILT_DEG],
    ["local time", orbit.hour, HOUR],
  ];
  for (const [name, value, [low, high]] of asked) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`the ${name} is ${low} to ${high}`);
    }
  }
}

function motion(heightKm: number): number {
  return Math.sqrt(MU_KM3_S2 / (EARTH_KM + heightKm) ** 3);
}

function fastestDegDay(heightKm: number): number {
  const flattened = 1.5 * J2 * (EARTH_KM / (EARTH_KM + heightKm)) ** 2;
  return (flattened * motion(heightKm) * DAY_S) / RAD;
}

function nodeDegDay(orbit: Orbit): number {
  return -fastestDegDay(orbit.height_km) * Math.cos(orbit.tilt_deg * RAD);
}

export function syncTiltDeg(heightKm: number): number | null {
  const share = 360 / YEAR_DAYS / fastestDegDay(heightKm);
  return share <= 1 ? Math.acos(-share) / RAD : null;
}

export function syncLimitKm(): number {
  const surface = (fastestDegDay(0) * YEAR_DAYS) / 360;
  return EARTH_KM * (surface ** (2 / 7) - 1);
}

export function figures(orbit: Orbit): OrbitFigures {
  checkOrbit(orbit);
  const lap = (2 * Math.PI) / motion(orbit.height_km);
  const node = nodeDegDay(orbit);
  const slip = node - 360 / YEAR_DAYS;
  return {
    lap_min: lap / 60,
    laps_day: DAY_S / lap,
    node_deg_day: node,
    slip_min_day: slip * 4,
    slip_h_year: (slip * YEAR_DAYS) / 15,
    sync_tilt_deg: syncTiltDeg(orbit.height_km),
  };
}

/** The local time of the crossing southwards after so many days, from 0 up to 24. */
export function hourAfter(orbit: Orbit, days: number): number {
  const hour = (orbit.hour + (figures(orbit).slip_min_day * days) / 60) % 24;
  return hour < 0 ? hour + 24 : hour;
}

/** The latitude under the satellite `alongDeg` after its crossing southwards, and by how many hours the local time there
 *  is ahead of the crossing's. */
export function place(tiltDeg: number, alongDeg: number): [number, number] {
  const [tilt, along] = [tiltDeg * RAD, alongDeg * RAD];
  const south = Math.max(-1, Math.min(1, Math.sin(tilt) * Math.sin(along)));
  const ahead = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along));
  return [-Math.asin(south) / RAD, ahead / RAD / 15];
}

/** By how many hours the local times of the two passes over a latitude, southwards and northwards, are ahead of the
 *  equator's crossing southwards; `null` where the satellite never crosses it. */
export function passHours(tiltDeg: number, latitudeDeg: number): [number, number] | null {
  if (!(LATITUDE_DEG[0] <= latitudeDeg && latitudeDeg <= LATITUDE_DEG[1])) {
    throw new Error(`the latitude is ${LATITUDE_DEG[0]} to ${LATITUDE_DEG[1]}`);
  }
  const reach = Math.sin(tiltDeg * RAD);
  const asked = Math.sin(latitudeDeg * RAD);
  if (reach < FLAT || Math.abs(asked) >= reach) return null;
  const south = place(tiltDeg, -Math.asin(asked / reach) / RAD)[1];
  return [south, 12 - south];
}
