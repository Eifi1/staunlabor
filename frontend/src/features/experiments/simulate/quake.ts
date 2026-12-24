/**
 * Where did the earth shake?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/earthquake.py` — the stations laid
 * flat on the map, the P and the S wave's times, the lag and the km it gives,
 * the lag as read, the IASPEI local magnitude both ways, the wave fronts along
 * the ground, two circles' crossings, the hypocentre three spheres share and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader taps the map and moves the sliders, and the waves, the
 * seismograms and the circles follow at once. Closed forms, no time loop. Not
 * ported: the page's quake, which the page takes from the defaults, and the
 * Wood–Anderson's magnification, which only the checks and the prose use. A
 * change to the model is made in Python first.
 */

export const VP_KM_S = 5.8;
export const VS_KM_S = 3.36;
export const ML_LOG = 1.11;
export const ML_PER_KM = 0.00189;
export const ML_CONSTANT = -2.09;
export const NEAREST_KM = 1.0;
export const EARTH_KM = 6371.0;
export const MIDDLE_LAT_DEG = 46.8;
export const MIDDLE_LON_DEG = 8.2;
export const MAP_EAST_KM = 175.0;
export const MAP_NORTH_KM = 115.0;
export const DEEPEST_KM = 50.0;
export const LEAST_MAGNITUDE = -1.0;
export const MOST_MAGNITUDE = 7.0;
export const VP_RANGE = [4.0, 8.0] as const;
export const VS_RANGE = [2.0, 5.0] as const;
export const MOST_SHARE = 0.8;
export const MOST_READING_S = 2.0;
export const SQUARE_ROUNDING = 1e-9;

/** The engine's `Station`: the SED's code and where it stands. */
export interface Station {
  code: string;
  lat_deg: number;
  lon_deg: number;
}

export const STATIONS: readonly Station[] = [
  { code: "ZUR", lat_deg: 47.36921, lon_deg: 8.58088 },
  { code: "DAVOX", lat_deg: 46.7805, lon_deg: 9.87952 },
  { code: "SENIN", lat_deg: 46.36335, lon_deg: 7.29938 },
];

/** The engine's `Quake`: the epicentre in km east and north of the map's middle, the depth, the magnitude,
 *  the crust's speeds and the reading's step. */
export interface Quake {
  east_km: number;
  north_km: number;
  depth_km: number;
  magnitude: number;
  vp_km_s: number;
  vs_km_s: number;
  reading_s: number;
}

export type Point = [number, number];

/** The engine's `Located`. */
export interface Located {
  east_km: number;
  north_km: number;
  depth_km: number;
}

/** The engine's `Reading`. */
export interface Reading {
  code: string;
  east_km: number;
  north_km: number;
  epicentral_km: number;
  hypocentral_km: number;
  p_s: number;
  s_s: number;
  lag_s: number;
  read_lag_s: number;
  distance_km: number;
  amplitude_nm: number;
  magnitude: number;
}

/** The engine's `QuakeFigures`. */
export interface QuakeFigures {
  factor_km_s: number;
  readings: Reading[];
  located: Located;
  miss_km: number;
  magnitude: number;
  first_p_s: number;
  last_s_s: number;
  p_front_km: number | null;
  s_front_km: number | null;
}

const finite = (x: number) => Number.isFinite(x);
const radians = (deg: number) => (deg * Math.PI) / 180;

/** The engine's `Quake.__post_init__`: the same bounds, the same refusals, in its order. */
export function checkQuake(q: Quake): void {
  checkPlace(q);
  checkWaves(q);
}

/** Where the quake is: on the map, naught to the deepest. */
function checkPlace(q: Quake): void {
  if (!(finite(q.east_km) && Math.abs(q.east_km) <= MAP_EAST_KM)) {
    throw new Error(`the quake is at most ${MAP_EAST_KM} km east or west of the middle`);
  }
  if (!(finite(q.north_km) && Math.abs(q.north_km) <= MAP_NORTH_KM)) {
    throw new Error(`the quake is at most ${MAP_NORTH_KM} km north or south of the middle`);
  }
  if (!(finite(q.depth_km) && q.depth_km >= 0 && q.depth_km <= DEEPEST_KM)) {
    throw new Error(`the quake is naught to ${DEEPEST_KM} km deep`);
  }
}

/** How strong it is, how fast its waves run and how their lags are read. */
function checkWaves(q: Quake): void {
  if (!(finite(q.magnitude) && q.magnitude >= LEAST_MAGNITUDE && q.magnitude <= MOST_MAGNITUDE)) {
    throw new Error(`the magnitude is ${LEAST_MAGNITUDE} to ${MOST_MAGNITUDE}`);
  }
  if (!(finite(q.vp_km_s) && q.vp_km_s >= VP_RANGE[0] && q.vp_km_s <= VP_RANGE[1])) {
    throw new Error(`the P wave runs ${VP_RANGE[0]} to ${VP_RANGE[1]} km/s`);
  }
  if (!(finite(q.vs_km_s) && q.vs_km_s >= VS_RANGE[0] && q.vs_km_s <= VS_RANGE[1])) {
    throw new Error(`the S wave runs ${VS_RANGE[0]} to ${VS_RANGE[1]} km/s`);
  }
  if (q.vs_km_s > MOST_SHARE * q.vp_km_s) {
    throw new Error(`the S wave is at most ${MOST_SHARE} times as fast as the P wave`);
  }
  if (!(finite(q.reading_s) && q.reading_s >= 0 && q.reading_s <= MOST_READING_S)) {
    throw new Error(`the lags are read to naught to ${MOST_READING_S} s`);
  }
}

export function stationKm(station: Station): Point {
  const east = EARTH_KM * radians(station.lon_deg - MIDDLE_LON_DEG) * Math.cos(radians(MIDDLE_LAT_DEG));
  const north = EARTH_KM * radians(station.lat_deg - MIDDLE_LAT_DEG);
  return [east, north];
}

export function epicentralKm(q: Quake, east: number, north: number): number {
  return Math.hypot(east - q.east_km, north - q.north_km);
}

export function hypocentralKm(q: Quake, east: number, north: number): number {
  return Math.hypot(epicentralKm(q, east, north), q.depth_km);
}

export function lagFactorKmS(vp: number, vs: number): number {
  if (!(finite(vp) && finite(vs) && vs > 0 && vs < vp)) {
    throw new Error("the S wave is slower than the P wave, and both run");
  }
  return (vp * vs) / (vp - vs);
}

export function readLagS(lag: number, step: number): number {
  if (!(finite(lag) && lag >= 0)) throw new Error("a lag is naught or more");
  if (!(finite(step) && step >= 0 && step <= MOST_READING_S)) {
    throw new Error(`the lags are read to naught to ${MOST_READING_S} s`);
  }
  return step === 0 ? lag : Math.floor(lag / step + 0.5) * step;
}

export function amplitudeNm(magnitude: number, rKm: number): number {
  if (!(finite(magnitude) && finite(rKm) && rKm >= 0)) throw new Error("a magnitude and a distance of naught or more");
  const r = Math.max(rKm, NEAREST_KM);
  return 10 ** (magnitude - ML_LOG * Math.log10(r) - ML_PER_KM * r - ML_CONSTANT);
}

export function magnitudeOf(amplitude: number, rKm: number): number {
  if (!(finite(amplitude) && amplitude > 0 && finite(rKm) && rKm >= 0)) {
    throw new Error("a swing above naught and a distance of naught or more");
  }
  const r = Math.max(rKm, NEAREST_KM);
  return Math.log10(amplitude) + ML_LOG * Math.log10(r) + ML_PER_KM * r + ML_CONSTANT;
}

export function frontKm(tS: number, vKmS: number, depthKm: number): number | null {
  if (!(finite(tS) && tS >= 0 && finite(vKmS) && vKmS > 0)) {
    throw new Error("a time of naught or more and a speed above naught");
  }
  const reach = vKmS * tS;
  return reach < depthKm ? null : Math.sqrt(reach * reach - depthKm * depthKm);
}

export function crossings(a: Point, ra: number, b: Point, rb: number): Point[] {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (d === 0 || d > ra + rb || d < Math.abs(ra - rb)) return [];
  const along = (d * d + ra * ra - rb * rb) / (2 * d);
  const half = Math.sqrt(Math.max(0, ra * ra - along * along));
  const ux = (b[0] - a[0]) / d;
  const uy = (b[1] - a[1]) / d;
  const mx = a[0] + along * ux;
  const my = a[1] + along * uy;
  if (half === 0) return [[mx, my]];
  return [
    [mx - half * uy, my + half * ux],
    [mx + half * uy, my - half * ux],
  ];
}

export function locate(points: readonly Point[], radii: readonly number[]): Located | null {
  if (points.length !== 3 || radii.length !== 3) throw new Error("three stations and three distances");
  const [[x1, y1], [x2, y2], [x3, y3]] = points;
  const [r1, r2, r3] = radii;
  const a11 = 2 * (x2 - x1);
  const a12 = 2 * (y2 - y1);
  const a21 = 2 * (x3 - x1);
  const a22 = 2 * (y3 - y1);
  const b1 = r1 * r1 - r2 * r2 + x2 * x2 - x1 * x1 + y2 * y2 - y1 * y1;
  const b2 = r1 * r1 - r3 * r3 + x3 * x3 - x1 * x1 + y3 * y3 - y1 * y1;
  const det = a11 * a22 - a12 * a21;
  if (det === 0) return null;
  const x = (b1 * a22 - a12 * b2) / det;
  const y = (a11 * b2 - b1 * a21) / det;
  // Summed in the engine's order, so the last bits agree.
  let left = 0;
  points.forEach(([px, py], i) => {
    left += radii[i] * radii[i] - (px - x) ** 2 - (py - y) ** 2;
  });
  left /= 3;
  // A quake at the surface leaves some 1e-11 km² of rounding: naught, as in the engine.
  if (left <= SQUARE_ROUNDING * Math.max(...radii.map((r) => r * r))) left = 0;
  return { east_km: x, north_km: y, depth_km: Math.sqrt(left) };
}

export function reading(q: Quake, station: Station): Reading {
  const [east, north] = stationKm(station);
  const r = hypocentralKm(q, east, north);
  const lag = r / q.vs_km_s - r / q.vp_km_s;
  const read = readLagS(lag, q.reading_s);
  const distance = read * lagFactorKmS(q.vp_km_s, q.vs_km_s);
  const swing = amplitudeNm(q.magnitude, r);
  return {
    code: station.code,
    east_km: east,
    north_km: north,
    epicentral_km: epicentralKm(q, east, north),
    hypocentral_km: r,
    p_s: r / q.vp_km_s,
    s_s: r / q.vs_km_s,
    lag_s: lag,
    read_lag_s: read,
    distance_km: distance,
    amplitude_nm: swing,
    magnitude: magnitudeOf(swing, distance),
  };
}

export function figures(q: Quake): QuakeFigures {
  checkQuake(q);
  const readings = STATIONS.map((s) => reading(q, s));
  const located = locate(
    readings.map((r): Point => [r.east_km, r.north_km]),
    readings.map((r) => r.distance_km),
  );
  if (!located) throw new Error("the stations stand in a line");
  const last = Math.max(...readings.map((r) => r.s_s));
  return {
    factor_km_s: lagFactorKmS(q.vp_km_s, q.vs_km_s),
    readings,
    located,
    miss_km: Math.hypot(located.east_km - q.east_km, located.north_km - q.north_km),
    magnitude: readings.reduce((sum, r) => sum + r.magnitude, 0) / readings.length,
    first_p_s: Math.min(...readings.map((r) => r.p_s)),
    last_s_s: last,
    p_front_km: frontKm(last, q.vp_km_s, q.depth_km),
    s_front_km: frontKm(last, q.vs_km_s, q.depth_km),
  };
}
