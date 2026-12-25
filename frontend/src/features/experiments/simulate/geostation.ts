/**
 * The satellite that stands still, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/geostationary_orbit.py` (a satellite's lap by Kepler's third law, its place over
 * the turning ground, where a dish must point, how far it slips out of a fixed dish's beam and when, and the page's
 * figures), held to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows the clock and the sliders at once. Closed forms but for `sightS`, the walk to the
 * beam's edge. A change to the model is made in Python first.
 */

const MU_KM3_S2 = 398_600.4418;
export const TURN_S = 86_164.09054;
export const EARTH_KM = 6378.137;
const LIGHT_KM_S = 299_792.458;
const DAY_S = 86_400;
const DISH_M = 0.6;
const BAND_GHZ = 12;
const WIDTH_K = 70;
export const BEAM_DEG = (WIDTH_K * (LIGHT_KM_S / (BAND_GHZ * 1e6))) / DISH_M / 2;
const STILL_DEG_DAY = 0.01;
export const HEIGHTS_KM = [300, 50_000] as const;
export const MOST_TILT_DEG = 90;
const LEAST_STEP = 1e-3;
const OVERHEAD_KM = 1e-6;

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (angle: number) => (angle * 180) / Math.PI;

function heightKm(lap: number): number {
  return Math.cbrt((MU_KM3_S2 * lap ** 2) / (4 * Math.PI ** 2)) - EARTH_KM;
}

/** The height with a lap of one turn of the Earth, km. */
export const DAY_HEIGHT_KM = heightKm(TURN_S);

/** The engine's `Setup`: the satellite's height, its orbit's tilt, the house's latitude, how far east of the house the
 *  satellite stands at the start. */
export interface Setup {
  height_km: number;
  tilt_deg: number;
  lat_deg: number;
  east_deg: number;
}

/** The engine's `Look`: where the dish must point, the way there and the point beneath the satellite. */
interface Look {
  elevation_deg: number;
  azimuth_deg: number | null;
  distance_km: number;
  under_lat_deg: number;
  under_east_deg: number;
}

/** The engine's `GeostationFigures`. */
export interface GeostationFigures {
  lap_s: number;
  drift_deg_day: number | null;
  speed_km_s: number;
  still: boolean;
  elevation_deg: number;
  azimuth_deg: number | null;
  distance_km: number;
  delay_ms: number | null;
  reach_deg: number;
  share: number;
  sight_s: number | null;
}

const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.height_km, HEIGHTS_KM[0], HEIGHTS_KM[1])) throw new Error("the satellite flies 300 to 50000 km up");
  if (!within(s.tilt_deg, 0, MOST_TILT_DEG)) throw new Error("the orbit is tilted by 0 to 90 degrees");
  if (!within(s.lat_deg, -90, 90)) throw new Error("a latitude is -90 to 90 degrees");
  if (!within(s.east_deg, -180, 180)) throw new Error("the satellite stands at most 180 degrees east or west");
}

export function lapS(height: number): number {
  return 2 * Math.PI * Math.sqrt((EARTH_KM + height) ** 3 / MU_KM3_S2);
}

type Way = readonly [number, number, number];

/** The satellite `t` seconds after the start in axes that turn with the ground, km: along the house's meridian, east
 *  of it and north. */
export function place(s: Setup, t: number): Way {
  const i = rad(s.tilt_deg);
  const r = EARTH_KM + s.height_km;
  const first = i > 0 ? Math.asin(Math.max(-1, Math.min(1, Math.sin(rad(s.lat_deg)) / Math.sin(i)))) : 0;
  const along = Math.atan2(Math.sin(first) * Math.cos(i), Math.cos(first));
  const u = first + (2 * Math.PI * t) / lapS(s.height_km);
  const turned = rad(s.east_deg) - along - (2 * Math.PI * t) / TURN_S;
  const x = r * Math.cos(u);
  const y = r * Math.sin(u) * Math.cos(i);
  const z = r * Math.sin(u) * Math.sin(i);
  return [x * Math.cos(turned) - y * Math.sin(turned), x * Math.sin(turned) + y * Math.cos(turned), z];
}

/** The way from the house to the satellite, split into east, north and up, km. */
function fromHouse(s: Setup, t: number): Way {
  const [x, y, z] = place(s, t);
  const phi = rad(s.lat_deg);
  return [y, z * Math.cos(phi) - x * Math.sin(phi), x * Math.cos(phi) + z * Math.sin(phi) - EARTH_KM];
}

export function look(s: Setup, t: number): Look {
  if (!Number.isFinite(t)) throw new Error("a time is a number");
  const [east, north, up] = fromHouse(s, t);
  const flat = Math.hypot(east, north);
  const [x, y, z] = place(s, t);
  return {
    elevation_deg: deg(Math.atan2(up, flat)),
    azimuth_deg: flat > OVERHEAD_KM ? (deg(Math.atan2(east, north)) + 360) % 360 : null,
    distance_km: Math.hypot(flat, up),
    under_lat_deg: deg(Math.atan2(z, Math.hypot(x, y))),
    under_east_deg: deg(Math.atan2(y, x)),
  };
}

/** The angle between the dish, aimed at the start, and the satellite `t` seconds later, degrees. */
export function offDeg(s: Setup, t: number): number {
  const a = fromHouse(s, 0);
  const b = fromHouse(s, t);
  const cross = Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
  return deg(Math.atan2(cross, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
}

function fastestDegS(s: Setup): number {
  const n = (2 * Math.PI) / lapS(s.height_km);
  const w = (2 * Math.PI) / TURN_S;
  const r = EARTH_KM + s.height_km;
  return deg((r * Math.sqrt((n - w) ** 2 + 2 * n * w * (1 - Math.cos(rad(s.tilt_deg))))) / s.height_km);
}

function sightS(s: Setup): number | null {
  const fastest = fastestDegS(s);
  let t = 0;
  while (t < TURN_S) {
    const left = Math.min(BEAM_DEG - offDeg(s, t), look(s, t).elevation_deg);
    if (left <= 0) return t;
    if (fastest === 0) return null;
    t += Math.max(left, BEAM_DEG * LEAST_STEP) / fastest;
  }
  return null;
}

export function figures(s: Setup): GeostationFigures {
  checkSetup(s);
  const lap = lapS(s.height_km);
  const r = EARTH_KM + s.height_km;
  const drift = 360 * DAY_S * (1 / lap - 1 / TURN_S);
  const at = look(s, 0);
  return {
    lap_s: lap,
    drift_deg_day: s.tilt_deg < MOST_TILT_DEG ? drift : null,
    speed_km_s: (2 * Math.PI * r) / lap,
    still: s.tilt_deg === 0 && Math.abs(drift) < STILL_DEG_DAY,
    elevation_deg: at.elevation_deg,
    azimuth_deg: at.azimuth_deg,
    distance_km: at.distance_km,
    delay_ms: at.elevation_deg > 0 ? (2000 * at.distance_km) / LIGHT_KM_S : null,
    reach_deg: deg(Math.acos(EARTH_KM / r)),
    share: (1 - EARTH_KM / r) / 2,
    sight_s: sightS(s),
  };
}
