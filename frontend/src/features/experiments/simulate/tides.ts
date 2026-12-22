/**
 * Ebb and flow, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tides.py` — the tidal acceleration
 * exactly and in linear approximation, each body's equilibrium bulge
 * `(m/M)·a⁴/r³`, the water around the equator and at the place, the lunar and
 * solar day and the synodic month, the high waters found where the water stops
 * rising, the range over half a day, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the earth turns sixty times a second on the page, and the bulges,
 * the curve of the height and the month's ranges follow the clock and the
 * sliders at once. Closed forms; the high waters by bisection, the engine's.
 * Not ported: the page's start, which comes with the defaults. A change to the
 * model is made in Python first.
 */

export const GM_EARTH = 3.986004418e14;
export const GM_MOON = 4.902800118e12;
export const GM_SUN = 1.32712440042e20;
export const RADIUS_M = 6_371_000.0;
export const G_STANDARD = 9.80665;
export const MOON_KM = 384_399.0;
export const SUN_KM = 149_597_870.7;
export const MOON_NEAREST_KM = 356_352.93;
export const MOON_FARTHEST_KM = 406_719.97;
export const SUN_NEAREST_KM = 147_100_000.0;
export const SUN_FARTHEST_KM = 152_100_000.0;
export const SIDEREAL_DAY_H = 86_164.0905 / 3600;
export const TROPICAL_MONTH_D = 27.321582252;
export const TROPICAL_YEAR_D = 365.24219;
export const FUNDY_RANGE_M = 16.0;
export const BODIES = ["both", "moon", "sun"] as const;
export const SAMPLE_H = 0.25;
export const HALVINGS = 60;
export const MOST_H = 1_000_000.0;
export const WIDEST_H = 1_000.0;
export const AHEAD_H = 26.0;
export const NAMED_DEG = 10.0;

export type Bodies = (typeof BODIES)[number];

/** The engine's `Sky`: the moon's angle east of the sun at the clock's start, both distances, who pulls. */
export interface Sky {
  phase_deg: number;
  moon_km: number;
  sun_km: number;
  bodies: Bodies;
}

/** The engine's `tide_name`. */
export type TideName = "spring" | "neap" | "between";

/** The engine's `TidesFigures`. */
export interface TidesFigures {
  phase_deg: number;
  day_d: number;
  name: TideName;
  moon_bulge_m: number;
  sun_bulge_m: number;
  moon_range_m: number;
  sun_range_m: number;
  sun_share: number;
  spring_range_m: number;
  neap_range_m: number;
  spring_neap: number;
  range_now_m: number;
  height_m: number;
  moon_part_m: number;
  sun_part_m: number;
  next_high_h: number;
  next_high_m: number;
  between_h: number;
  lunar_day_h: number;
  fortnight_d: number;
  moon_pull_g: number;
  sun_pull_g: number;
  near_m_s2: number;
  far_m_s2: number;
  side_m_s2: number;
  fundy_times: number;
}

const finite = (x: number) => Number.isFinite(x);
/** As Python's `math.radians` and `math.degrees`: by the factor, to the same bit. */
const radians = (deg: number) => deg * (Math.PI / 180);
const degrees = (rad: number) => rad * (180 / Math.PI);
/** Python's `%`: the remainder with the divisor's sign. */
const mod = (a: number, b: number) => ((a % b) + b) % b;

/** The engine's `Sky.__post_init__`: the same bounds, the same refusals. */
export function checkSky(sky: Sky): void {
  if (!(finite(sky.phase_deg) && sky.phase_deg >= 0 && sky.phase_deg <= 360)) {
    throw new Error("the moon stands 0 to 360 degrees east of the sun");
  }
  if (!(finite(sky.moon_km) && sky.moon_km >= MOON_NEAREST_KM && sky.moon_km <= MOON_FARTHEST_KM)) {
    throw new Error(`the moon is ${MOON_NEAREST_KM} to ${MOON_FARTHEST_KM} km away`);
  }
  if (!(finite(sky.sun_km) && sky.sun_km >= SUN_NEAREST_KM && sky.sun_km <= SUN_FARTHEST_KM)) {
    throw new Error(`the sun is ${SUN_NEAREST_KM} to ${SUN_FARTHEST_KM} km away`);
  }
  if (!(BODIES as readonly string[]).includes(sky.bodies)) {
    throw new Error("the pull is the moon's and the sun's, the moon's or the sun's");
  }
}

function moment(tH: number): void {
  if (!(finite(tH) && tH >= 0 && tH <= MOST_H)) throw new Error(`the clock runs from 0 to ${MOST_H} hours`);
}

export function synodicMonthD(): number {
  return 1 / (1 / TROPICAL_MONTH_D - 1 / TROPICAL_YEAR_D);
}

export function lunarDayH(): number {
  return 1 / (1 / SIDEREAL_DAY_H - 1 / (24 * TROPICAL_MONTH_D));
}

export function solarDayH(): number {
  return 1 / (1 / SIDEREAL_DAY_H - 1 / (24 * TROPICAL_YEAR_D));
}

export function bulgeM(gm: number, distanceKm: number): number {
  const d = distanceKm * 1000;
  return ((gm / GM_EARTH) * RADIUS_M ** 4) / d ** 3;
}

export function axialMS2(gm: number, distanceKm: number): number {
  const d = distanceKm * 1000;
  return (2 * RADIUS_M * gm) / d ** 3;
}

/** The engine's `tidal_pull`: (outwards, along the surface towards larger angles), m/s². */
export function tidalPull(gm: number, distanceKm: number, angle: number): [number, number] {
  const d = distanceKm * 1000;
  const e = RADIUS_M / d;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  // The engine's form without a difference of near equals (see `tidal_pull`).
  const w = e * (2 * c - e);
  const q = Math.sqrt(1 - w);
  const g = gm / d ** 2;
  const ax = g * ((w * (1 + q + q * q)) / ((1 + q) * q ** 3) - (e * c) / q ** 3);
  const ay = (-g * e * s) / q ** 3;
  return [ax * c + ay * s, -ax * s + ay * c];
}

export function bulges(sky: Sky): [number, number] {
  const moon = sky.bodies !== "sun" ? bulgeM(GM_MOON, sky.moon_km) : 0;
  const sun = sky.bodies !== "moon" ? bulgeM(GM_SUN, sky.sun_km) : 0;
  return [moon, sun];
}

export function phaseAt(sky: Sky, tH: number): number {
  moment(tH);
  return radians(sky.phase_deg) + (2 * Math.PI * tH) / (24 * synodicMonthD());
}

export function hourAngles(sky: Sky, tH: number): [number, number] {
  const sun = (2 * Math.PI * tH) / solarDayH();
  return [sun - phaseAt(sky, tH), sun];
}

const p2 = (c: number) => (3 * c * c - 1) / 2;

export function waterM(sky: Sky, tH: number, angle: number): number {
  const [moon, sun] = bulges(sky);
  return moon * p2(Math.cos(angle - phaseAt(sky, tH))) + sun * p2(Math.cos(angle));
}

export function partsM(sky: Sky, tH: number): [number, number] {
  const [moon, sun] = bulges(sky);
  const [hMoon, hSun] = hourAngles(sky, tH);
  return [moon * p2(Math.cos(hMoon)), sun * p2(Math.cos(hSun))];
}

export function heightM(sky: Sky, tH: number): number {
  return waterM(sky, tH, hourAngles(sky, tH)[1]);
}

export function rateMH(sky: Sky, tH: number): number {
  const [moon, sun] = bulges(sky);
  const [hMoon, hSun] = hourAngles(sky, tH);
  const wMoon = (2 * Math.PI) / lunarDayH();
  const wSun = (2 * Math.PI) / solarDayH();
  return -1.5 * (moon * wMoon * Math.sin(2 * hMoon) + sun * wSun * Math.sin(2 * hSun));
}

function peak(sky: Sky, low: number, high: number): number {
  let lo = low;
  let hi = high;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (rateMH(sky, mid) >= 0) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** The engine's `highs`: the high waters from `startH` to `endH`, as [time, height]. */
export function highs(sky: Sky, startH: number, endH: number): [number, number][] {
  moment(startH);
  moment(endH);
  if (!(startH <= endH && endH <= startH + WIDEST_H)) {
    throw new Error(`a window of high waters is up to ${WIDEST_H} hours long`);
  }
  const steps = Math.ceil((endH - startH) / SAMPLE_H);
  const out: [number, number][] = [];
  let before = rateMH(sky, startH);
  for (let k = 0; k < steps; k++) {
    const a = startH + k * SAMPLE_H;
    const b = Math.min(endH, a + SAMPLE_H);
    const after = rateMH(sky, b);
    if (before >= 0 && 0 > after) {
      const t = peak(sky, a, b);
      out.push([t, heightM(sky, t)]);
    }
    before = after;
  }
  return out;
}

export function rangeM(sky: Sky, alpha: number): number {
  const [moon, sun] = bulges(sky);
  return 1.5 * Math.sqrt(Math.max(0, moon * moon + sun * sun + 2 * moon * sun * Math.cos(2 * alpha)));
}

export function tideName(alpha: number): TideName {
  const deg = mod(degrees(alpha), 180);
  if (Math.min(deg, 180 - deg) <= NAMED_DEG) return "spring";
  return Math.abs(deg - 90) <= NAMED_DEG ? "neap" : "between";
}

export function figures(sky: Sky, tH: number): TidesFigures {
  checkSky(sky);
  if (!(finite(tH) && tH >= 0 && tH <= MOST_H - AHEAD_H)) {
    throw new Error(`the figures are reckoned from 0 to ${MOST_H - AHEAD_H} hours`);
  }
  const both: Sky = { phase_deg: sky.phase_deg, moon_km: sky.moon_km, sun_km: sky.sun_km, bodies: "both" };
  const moonH = bulgeM(GM_MOON, sky.moon_km);
  const sunH = bulgeM(GM_SUN, sky.sun_km);
  const alpha = phaseAt(sky, tH);
  const [moonPart, sunPart] = partsM(sky, tH);
  const coming = highs(sky, tH, tH + AHEAD_H);
  const spring = rangeM(both, 0);
  const neap = rangeM(both, Math.PI / 2);
  return {
    phase_deg: mod(degrees(alpha), 360),
    day_d: tH / 24,
    name: tideName(alpha),
    moon_bulge_m: moonH,
    sun_bulge_m: sunH,
    moon_range_m: 1.5 * moonH,
    sun_range_m: 1.5 * sunH,
    sun_share: sunH / moonH,
    spring_range_m: spring,
    neap_range_m: neap,
    spring_neap: spring / neap,
    range_now_m: rangeM(sky, alpha),
    height_m: moonPart + sunPart,
    moon_part_m: moonPart,
    sun_part_m: sunPart,
    next_high_h: coming[0][0] - tH,
    next_high_m: coming[0][1],
    between_h: coming[1][0] - coming[0][0],
    lunar_day_h: lunarDayH(),
    fortnight_d: synodicMonthD() / 2,
    moon_pull_g: axialMS2(GM_MOON, sky.moon_km) / G_STANDARD,
    sun_pull_g: axialMS2(GM_SUN, sky.sun_km) / G_STANDARD,
    near_m_s2: tidalPull(GM_MOON, sky.moon_km, 0)[0],
    far_m_s2: tidalPull(GM_MOON, sky.moon_km, Math.PI)[0],
    side_m_s2: tidalPull(GM_MOON, sky.moon_km, Math.PI / 2)[0],
    fundy_times: FUNDY_RANGE_M / (1.5 * moonH),
  };
}
