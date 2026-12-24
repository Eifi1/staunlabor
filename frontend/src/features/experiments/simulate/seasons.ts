/**
 * Why winter is cold, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/seasons.py` — the almanac's sun over
 * 2026, the declination at the page's tilt, the noon and midnight sun, the
 * sunrise equation, the sun's place over the day, the day's mean light at the
 * top of the air, the equinoxes, solstices and apsides, the year at a latitude
 * and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the date, the latitude and the tilt and lets the
 * year run, and the sky, the year's charts and the figures follow at once.
 * Closed forms and one bisection, no time loop. Not ported: the page's start,
 * which the page takes from the defaults. A change to the model is made in
 * Python first.
 */

export const YEAR = 2026;
export const YEAR_START_N = 9497.0;
export const YEAR_DAYS = 365;
export const MEAN_LONGITUDE_DEG = 280.46;
export const LONGITUDE_RATE_DEG = 0.9856474;
export const MEAN_ANOMALY_DEG = 357.528;
export const ANOMALY_RATE_DEG = 0.9856003;
export const CENTRE_1_DEG = 1.915;
export const CENTRE_2_DEG = 0.02;
export const DISTANCE_0_AU = 1.00014;
export const DISTANCE_1_AU = 0.01671;
export const DISTANCE_2_AU = 0.00014;
export const AU_KM = 149_597_870.7;
export const TILT_DEG = 23.44;
export const MOST_TILT_DEG = 45.0;
export const RISE_DEG = -0.833;
export const SOLAR_W_M2 = 1361.0;
export const WINTERTHUR_DEG = 47 + 29 / 60 + 56 / 3600;
export const START_DAY = 3.0;
export const HALVINGS = 60;

/** The engine's `Place`: the latitude, the day of 2026 at 12:00 UT, the tilt. */
export interface Place {
  latitude_deg: number;
  day: number;
  tilt_deg: number;
}

/** The engine's `Sun`. */
export interface Sun {
  longitude_deg: number;
  anomaly_deg: number;
  distance_au: number;
}

/** The engine's `SkyPoint`: height and direction, and the unit vector east, north, up. */
export interface SkyPoint {
  altitude_deg: number;
  azimuth_deg: number;
  east: number;
  north: number;
  up: number;
}

/** The engine's `Calendar`: the year's marks as days of 2026 and the seasons' lengths. */
export interface Calendar {
  march: number;
  june: number;
  september: number;
  december: number;
  next_march: number;
  perihelion: number;
  aphelion: number;
  spring_d: number;
  summer_d: number;
  autumn_d: number;
  winter_d: number;
  summer_half_d: number;
  winter_half_d: number;
}

/** The engine's `YearDay`. */
export interface YearDay {
  day: number;
  declination_deg: number;
  noon_altitude_deg: number;
  day_h: number;
  insolation_w_m2: number;
}

/** The engine's `YearFigures`. */
export interface YearFigures {
  longest_day_h: number;
  shortest_day_h: number;
  most_w_m2: number;
  least_w_m2: number;
  most_day: number;
  least_day: number;
  least_share: number | null;
  polar_days: number;
  polar_nights: number;
}

export type Polar = "day" | "night" | "none";

/** The engine's `SeasonsFigures`. */
export interface SeasonsFigures {
  longitude_deg: number;
  declination_deg: number;
  distance_au: number;
  distance_km: number;
  light_share: number;
  noon_altitude_deg: number;
  midnight_altitude_deg: number;
  day_h: number;
  centre_day_h: number;
  polar: Polar;
  rise_azimuth_deg: number | null;
  set_azimuth_deg: number | null;
  noon_w_m2: number;
  spread_m2: number | null;
  insolation_w_m2: number;
  insolation_kwh_m2: number;
  year: YearFigures;
}

const finite = (x: number) => Number.isFinite(x);
const RAD = Math.PI / 180;
const sinD = (deg: number) => Math.sin(deg * RAD);
const cosD = (deg: number) => Math.cos(deg * RAD);
const asinD = (x: number) => Math.asin(Math.max(-1, Math.min(1, x))) / RAD;
/** Python's `%`: the remainder with the divisor's sign. */
const mod = (a: number, b: number) => ((a % b) + b) % b;

function checkDay(day: number): void {
  if (!(finite(day) && day >= 1 && day <= YEAR_DAYS)) throw new Error(`a day of ${YEAR} is 1 to ${YEAR_DAYS}`);
}

function checkTilt(tilt: number): void {
  if (!(finite(tilt) && tilt >= 0 && tilt <= MOST_TILT_DEG)) {
    throw new Error(`the axis is tilted 0° to ${MOST_TILT_DEG}°`);
  }
}

/** The engine's `Place.__post_init__`: the same bounds, the same refusals. */
export function checkPlace(p: Place): void {
  if (!(finite(p.latitude_deg) && p.latitude_deg >= -90 && p.latitude_deg <= 90)) {
    throw new Error("a latitude is −90° to 90°");
  }
  checkDay(p.day);
  checkTilt(p.tilt_deg);
}

export const nOf = (day: number) => YEAR_START_N + day - 1;
export const dayOf = (n: number) => n - YEAR_START_N + 1;

export function unwrappedLongitudeDeg(n: number): number {
  const g = MEAN_ANOMALY_DEG + ANOMALY_RATE_DEG * n;
  return MEAN_LONGITUDE_DEG + LONGITUDE_RATE_DEG * n + CENTRE_1_DEG * sinD(g) + CENTRE_2_DEG * sinD(2 * g);
}

export function sun(n: number): Sun {
  if (!finite(n)) throw new Error("a time is a finite number of days");
  const g = mod(MEAN_ANOMALY_DEG + ANOMALY_RATE_DEG * n, 360);
  const r = DISTANCE_0_AU - DISTANCE_1_AU * cosD(g) - DISTANCE_2_AU * cosD(2 * g);
  return { longitude_deg: mod(unwrappedLongitudeDeg(n), 360), anomaly_deg: g, distance_au: r };
}

export function declinationDeg(longitudeDeg: number, tiltDeg: number): number {
  checkTilt(tiltDeg);
  return asinD(sinD(tiltDeg) * sinD(longitudeDeg));
}

export const noonAltitudeDeg = (lat: number, dec: number) => 90 - Math.abs(lat - dec);
export const midnightAltitudeDeg = (lat: number, dec: number) => Math.abs(lat + dec) - 90;

export function riseHourAngleDeg(lat: number, dec: number, horizonDeg: number = RISE_DEG): number {
  const top = sinD(horizonDeg) - sinD(lat) * sinD(dec);
  const bottom = cosD(lat) * cosD(dec);
  if (bottom <= 1e-12) return top < 0 ? 180 : 0;
  const ratio = top / bottom;
  if (ratio <= -1) return 180;
  if (ratio >= 1) return 0;
  return Math.acos(ratio) / RAD;
}

export const dayHours = (lat: number, dec: number, horizonDeg: number = RISE_DEG) =>
  (2 * riseHourAngleDeg(lat, dec, horizonDeg)) / 15;

export function skyPoint(lat: number, dec: number, hourAngleDeg: number): SkyPoint {
  if (!finite(hourAngleDeg)) throw new Error("an hour angle is a finite number of degrees");
  const sp = sinD(lat);
  const cp = cosD(lat);
  const sd = sinD(dec);
  const cd = cosD(dec);
  const sh = sinD(hourAngleDeg);
  const ch = cosD(hourAngleDeg);
  const up = sp * sd + cp * cd * ch;
  const east = -cd * sh;
  const north = cp * sd - sp * cd * ch;
  const azimuth = mod(180 + Math.atan2(cd * sh, cd * ch * sp - sd * cp) / RAD, 360);
  return { altitude_deg: asinD(up), azimuth_deg: azimuth, east, north, up };
}

export const lightShare = (distanceAu: number) => 1 / distanceAu ** 2;

export const noonWM2 = (lat: number, dec: number, distanceAu: number) =>
  SOLAR_W_M2 * lightShare(distanceAu) * Math.max(0, sinD(noonAltitudeDeg(lat, dec)));

export const spreadM2 = (altitudeDeg: number): number | null => (altitudeDeg <= 0 ? null : 1 / sinD(altitudeDeg));

export function dailyInsolationWM2(lat: number, dec: number, distanceAu: number): number {
  const h0 = riseHourAngleDeg(lat, dec, 0) * RAD;
  const sp = sinD(lat);
  const cp = cosD(lat);
  const sd = sinD(dec);
  const cd = cosD(dec);
  const q = (SOLAR_W_M2 / Math.PI) * lightShare(distanceAu) * (h0 * sp * sd + cp * cd * Math.sin(h0));
  return Math.max(0, q);
}

export function crossingN(targetDeg: number, afterN: number): number {
  if (!(finite(targetDeg) && finite(afterN))) throw new Error("a longitude and a time are finite");
  const start = unwrappedLongitudeDeg(afterN);
  const goal = targetDeg + 360 * Math.ceil((start - targetDeg) / 360);
  let lo = afterN;
  let hi = afterN + 372;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (unwrappedLongitudeDeg(mid) < goal) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function apsisN(anomalyDeg: number, afterN: number): number {
  if (!(finite(anomalyDeg) && finite(afterN))) throw new Error("an anomaly and a time are finite");
  const g = MEAN_ANOMALY_DEG + ANOMALY_RATE_DEG * afterN;
  return afterN + mod(anomalyDeg - g, 360) / ANOMALY_RATE_DEG;
}

export function calendar(): Calendar {
  const start = nOf(0.5);
  const march = crossingN(0, start);
  const june = crossingN(90, march);
  const september = crossingN(180, june);
  const december = crossingN(270, september);
  const nextMarch = crossingN(0, december);
  return {
    march: dayOf(march),
    june: dayOf(june),
    september: dayOf(september),
    december: dayOf(december),
    next_march: dayOf(nextMarch),
    perihelion: dayOf(apsisN(0, start)),
    aphelion: dayOf(apsisN(180, start)),
    spring_d: june - march,
    summer_d: september - june,
    autumn_d: december - september,
    winter_d: nextMarch - december,
    summer_half_d: september - march,
    winter_half_d: nextMarch - september,
  };
}

export function year(lat: number, tiltDeg: number): YearDay[] {
  checkPlace({ latitude_deg: lat, day: START_DAY, tilt_deg: tiltDeg });
  const out: YearDay[] = [];
  for (let d = 1; d <= YEAR_DAYS; d++) {
    const s = sun(nOf(d));
    const dec = declinationDeg(s.longitude_deg, tiltDeg);
    out.push({
      day: d,
      declination_deg: dec,
      noon_altitude_deg: noonAltitudeDeg(lat, dec),
      day_h: dayHours(lat, dec),
      insolation_w_m2: dailyInsolationWM2(lat, dec, s.distance_au),
    });
  }
  return out;
}

/** The first of `days` whose `key` is the most (`sign` 1) or the least (−1), as Python's `max` and `min` pick. */
function extreme(days: YearDay[], sign: 1 | -1): YearDay {
  return days.reduce((best, d) => (sign * d.insolation_w_m2 > sign * best.insolation_w_m2 ? d : best));
}

export function yearFigures(lat: number, tiltDeg: number): YearFigures {
  const days = year(lat, tiltDeg);
  const most = extreme(days, 1);
  const least = extreme(days, -1);
  return {
    longest_day_h: Math.max(...days.map((d) => d.day_h)),
    shortest_day_h: Math.min(...days.map((d) => d.day_h)),
    most_w_m2: most.insolation_w_m2,
    least_w_m2: least.insolation_w_m2,
    most_day: most.day,
    least_day: least.day,
    least_share: most.insolation_w_m2 > 0 ? least.insolation_w_m2 / most.insolation_w_m2 : null,
    polar_days: days.filter((d) => midnightAltitudeDeg(lat, d.declination_deg) > RISE_DEG).length,
    polar_nights: days.filter((d) => d.noon_altitude_deg < RISE_DEG).length,
  };
}

function polarOf(lat: number, dec: number): Polar {
  if (midnightAltitudeDeg(lat, dec) > RISE_DEG) return "day";
  if (noonAltitudeDeg(lat, dec) < RISE_DEG) return "night";
  return "none";
}

export function figures(place: Place): SeasonsFigures {
  checkPlace(place);
  const s = sun(nOf(place.day));
  const phi = place.latitude_deg;
  const dec = declinationDeg(s.longitude_deg, place.tilt_deg);
  const noon = noonAltitudeDeg(phi, dec);
  const polar = polarOf(phi, dec);
  const rise = riseHourAngleDeg(phi, dec);
  const q = dailyInsolationWM2(phi, dec, s.distance_au);
  return {
    longitude_deg: s.longitude_deg,
    declination_deg: dec,
    distance_au: s.distance_au,
    distance_km: s.distance_au * AU_KM,
    light_share: lightShare(s.distance_au),
    noon_altitude_deg: noon,
    midnight_altitude_deg: midnightAltitudeDeg(phi, dec),
    day_h: dayHours(phi, dec),
    centre_day_h: dayHours(phi, dec, 0),
    polar,
    rise_azimuth_deg: polar === "none" ? skyPoint(phi, dec, -rise).azimuth_deg : null,
    set_azimuth_deg: polar === "none" ? skyPoint(phi, dec, rise).azimuth_deg : null,
    noon_w_m2: noonWM2(phi, dec, s.distance_au),
    spread_m2: spreadM2(noon),
    insolation_w_m2: q,
    insolation_kwh_m2: (q * 24) / 1000,
    year: yearFigures(phi, place.tilt_deg),
  };
}
