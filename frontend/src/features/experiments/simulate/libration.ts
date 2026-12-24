/**
 * The moon shakes its head, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/moon_libration.py` (the way round the
 * ellipse, the sun's two terms, the place under the earth, the farthest edge
 * seen and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the moon sways frame by frame and the figures follow the sliders at
 * once. One thing differs from the engine: six years are 4384 looks at the moon,
 * so the looks at one path are kept until another path is asked for ({@link looksAt}).
 * The numbers are the same. A change to the model is made in Python first.
 */

export const ECCENTRICITY = 0.0549;
export const TILT_DEG = 6.688;
export const ANOMALISTIC_D = 27.554551;
export const DRACONIC_D = 27.21222;
export const SYNODIC_D = 29.530588;
export const EVECTION_DEG = 4586 / 3600;
export const VARIATION_DEG = 2370 / 3600;
export const MOON_KM = 384_400.0;
export const EARTH_RADIUS_KM = 6378.14;
export const MOON_RADIUS_KM = 1737.4;
export const ECCENTRICITIES = [0.0, 0.1] as const;
export const TILTS_DEG = [0.0, 15.0] as const;
export const LAST_D = 2191.5;
export const STEP_D = 0.5;
export const DIRECTIONS = 72;

/** The seas drawn, each its latitude, longitude (east positive) and diameter in km. */
export const SEAS = {
  imbrium: [32.8, -15.6, 1145.0],
  serenitatis: [28.0, 17.5, 674.0],
  tranquillitatis: [8.5, 31.4, 876.0],
  crisium: [17.0, 59.1, 556.0],
  fecunditatis: [-7.8, 51.3, 840.0],
  nectaris: [-15.2, 34.6, 340.0],
  nubium: [-21.3, -16.6, 715.0],
  humorum: [-24.4, -38.6, 420.0],
  humboldtianum: [56.9, 81.5, 230.0],
  marginis: [13.3, 86.1, 358.0],
  smythii: [1.3, 87.5, 373.0],
  orientale: [-19.4, -92.8, 294.0],
} as const;

const RAD = Math.PI / 180;
const degrees = (rad: number) => rad / RAD;

/** The engine's `Setup`: the path's eccentricity, the axis' lean, whether the sun disturbs, days since the start. */
export interface Setup {
  eccentricity: number;
  tilt_deg: number;
  sun: boolean;
  days: number;
}

/** The engine's `LibrationFigures`. */
export interface LibrationFigures {
  turned_deg: number;
  gone_deg: number;
  lon_deg: number;
  lat_deg: number;
  most_lon_deg: number;
  most_lat_deg: number;
  edge_deg: number[];
  share_middle: number;
  share_earth: number;
  crisium_gap: number;
  orientale_deg: number;
}

/** A place on the moon as a direction: towards the middle of the mean face, the moon's east, its north. */
export type Unit = readonly [number, number, number];

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ eccentricity, tilt_deg, days }: Setup): void {
  if (!(eccentricity >= ECCENTRICITIES[0] && eccentricity <= ECCENTRICITIES[1])) {
    throw new Error("the path's eccentricity is 0 to 0.1");
  }
  if (!(tilt_deg >= TILTS_DEG[0] && tilt_deg <= TILTS_DEG[1])) throw new Error("the moon's axis leans 0 to 15 degrees");
  if (!(days >= 0 && days <= LAST_D)) throw new Error("the clock runs from 0 to six years");
}

export function trueAnomaly(mean: number, eccentricity: number): number {
  const e = eccentricity;
  let anomaly = mean;
  for (let i = 0; i < 5; i += 1) {
    anomaly -= (anomaly - e * Math.sin(anomaly) - mean) / (1 - e * Math.cos(anomaly));
  }
  const beta = e / (1 + Math.sqrt(1 - e * e));
  return anomaly + 2 * Math.atan2(beta * Math.sin(anomaly), 1 - beta * Math.cos(anomaly));
}

function ahead(setup: Setup, day: number): number {
  const mean = (2 * Math.PI * day) / ANOMALISTIC_D;
  let far = trueAnomaly(mean, setup.eccentricity) - mean;
  if (setup.sun) {
    const elongation = (2 * Math.PI * day) / SYNODIC_D;
    const evection = (EVECTION_DEG * setup.eccentricity) / ECCENTRICITY;
    far += evection * RAD * Math.sin(2 * elongation - mean);
    far += VARIATION_DEG * RAD * Math.sin(2 * elongation);
  }
  return far;
}

/** The place on the moon over which the earth stands: longitude and latitude, rad. */
export function earthOver(setup: Setup, day: number): [number, number] {
  const turned = (2 * Math.PI * day) / DRACONIC_D;
  const u = turned + ahead(setup, day);
  const tilt = setup.tilt_deg * RAD;
  const lon = Math.atan2(Math.cos(tilt) * Math.sin(u), Math.cos(u)) - turned;
  return [Math.atan2(Math.sin(lon), Math.cos(lon)), -Math.asin(Math.sin(tilt) * Math.sin(u))];
}

export function unit(lon: number, lat: number): Unit {
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

/** One look at the moon: how far it is turned sideways and up or down, and the hemisphere's middle. */
interface Look {
  lon: number;
  lat: number;
  middle: Unit;
}

function look(setup: Setup, day: number): Look {
  const [lon, lat] = earthOver(setup, day);
  return { lon, lat, middle: unit(lon, lat) };
}

let kept: { key: string; looks: Look[] } = { key: "", looks: [] };

/** The looks at each step up to the setup's moment, kept while the path stays the same. */
function looksAt(setup: Setup): readonly Look[] {
  const key = `${setup.eccentricity} ${setup.tilt_deg} ${setup.sun}`;
  if (kept.key !== key) kept = { key, looks: [] };
  const count = Math.floor(setup.days / STEP_D) + 1;
  while (kept.looks.length < count) kept.looks.push(look(setup, kept.looks.length * STEP_D));
  return kept.looks;
}

const WAYS = Array.from({ length: DIRECTIONS }, (_, k) => [
  Math.cos((2 * Math.PI * k) / DIRECTIONS),
  Math.sin((2 * Math.PI * k) / DIRECTIONS),
]);

function seenFrom(sea: keyof typeof SEAS, earth: Unit): number {
  const [lat, lon] = SEAS[sea];
  const [x, y, z] = unit(lon * RAD, lat * RAD);
  return x * earth[0] + y * earth[1] + z * earth[2];
}

export function figures(setup: Setup): LibrationFigures {
  checkSetup(setup);
  const now = look(setup, setup.days);
  const before = looksAt(setup);
  const count = Math.floor(setup.days / STEP_D) + 1;
  const slopes = new Array<number>(DIRECTIONS).fill(0);
  let mostLon = 0;
  let mostLat = 0;
  for (let i = 0; i <= count; i += 1) {
    const { lon, lat, middle } = i < count ? before[i] : now;
    mostLon = Math.max(mostLon, Math.abs(lon));
    mostLat = Math.max(mostLat, Math.abs(lat));
    for (let k = 0; k < DIRECTIONS; k += 1) {
      const slope = (middle[1] * WAYS[k][0] + middle[2] * WAYS[k][1]) / middle[0];
      if (slope > slopes[k]) slopes[k] = slope;
    }
  }
  const middle = -Math.asin(MOON_RADIUS_KM / MOON_KM);
  const earth = Math.asin((EARTH_RADIUS_KM - MOON_RADIUS_KM) / MOON_KM);
  const beyond = slopes.map((slope) => Math.atan(slope));
  const share = (horizon: number) => beyond.reduce((sum, b) => sum + 1 + Math.sin(b + horizon), 0) / (2 * DIRECTIONS);
  const turned = (360 * setup.days) / ANOMALISTIC_D;
  const crisium = seenFrom("crisium", now.middle);
  return {
    turned_deg: turned % 360,
    gone_deg: (((turned + degrees(ahead(setup, setup.days))) % 360) + 360) % 360,
    lon_deg: degrees(now.lon),
    lat_deg: degrees(now.lat),
    most_lon_deg: degrees(mostLon),
    most_lat_deg: degrees(mostLat),
    edge_deg: beyond.map((b) => 90 + degrees(b + earth)),
    share_middle: share(middle),
    share_earth: share(earth),
    crisium_gap: 1 - Math.sqrt(1 - crisium * crisium),
    orientale_deg: degrees(Math.asin(seenFrom("orientale", now.middle))),
  };
}
