/**
 * Every sunset on the moon, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lunar_eclipse_colour.py` — how far the
 * earth's air bends a ray and how much of it the ray crosses, where it lands,
 * what comes through at each wavelength, the light at a place in the shadow,
 * the profile across the shadow, the whole moon's brightness and the page's
 * figures — held to it by `simulate.test.ts`. The glowing edge as the moon sees
 * it (`ringLight`) is only drawn, so the engine has none: its pieces, summed
 * round the earth, must be the engine's light at that place.
 *
 * Why here: the moon crosses the shadow frame by frame, and the profile is
 * worked out again whenever the air changes. The figures take the profile from
 * the caller, who keeps it while only the moon moves. A change to the model is
 * made in Python first.
 */

import { WAVELENGTHS_NM, lamp, type Rgb } from "./colour";
import { BLUE_NM, RED_NM, SUN_K, brightness, hue as skyHue, ozoneDepth, scattering } from "./sky";

const EARTH_KM = 6371.0;
const MOON_KM = 1737.4;
const MOON_AWAY_KM = 384_400.0;
const SUN_AWAY_KM = 149_597_870.7;
const SUN_KM = 695_700.0;
const SCALE_KM = 8.0;
const REFRACTIVITY = 2.8e-4;
const HAZE = 0.05;
const HAZE_POWER = 1.2;
export const TOP_KM = 80.0;
const MONTH_D = 29.530589;
const STEPS = 120;
const RING_STEPS = 60;
const DISC_STEPS = 60;
export const ARCMIN = Math.PI / 180 / 60;
export const SUN_RAD = SUN_KM / SUN_AWAY_KM;
export const MOON_RAD = MOON_KM / MOON_AWAY_KM;

/** The engine's `OZONE_KM`, `DUST_KM` and `PROFILE_ARCMIN`. */
const OZONE_KM = [15.0, 35.0] as const;
const DUST_KM = [15.0, 25.0] as const;
const PROFILE_ARCMIN = Array.from({ length: 91 }, (_, k) => k);

const SUNLIGHT = lamp(SUN_K);
/** The air straight up: `sky`'s `AIR_DEPTH` at its `REFERENCE_NM`, and the haze. */
const AIR = WAVELENGTHS_NM.map((nm) => scattering(0.097, nm) + HAZE * (550.0 / nm) ** HAZE_POWER);
const OZONE = ozoneDepth();

/** The engine's `Air`. */
export interface Air {
  there: boolean;
  dust: number;
  cloud_km: number;
}

/** The engine's `Eclipse`. */
export interface Eclipse extends Air {
  miss_arcmin: number;
  hours: number;
}

type Phase = "out" | "penumbral" | "partial" | "total";

/** The engine's `Place`. */
export interface Place {
  bright: number;
  hue: Rgb;
  red: number;
  blue: number;
}

/** The engine's `RedmoonFigures`. */
export interface RedmoonFigures {
  off_arcmin: number;
  phase: Phase;
  middle: Place;
  moon_bright: number;
  lowest_km: number;
  highest_km: number;
  ray_km: number;
  ray_arcmin: number;
  ray_masses: number;
  total_h: number;
}

/** The engine's `Air.__post_init__`: the same bounds, the same refusals. */
function checkAir(air: Air): void {
  if (!(air.dust >= 0 && air.dust <= 0.5)) throw new Error("the dust's optical depth is naught to 0.5");
  if (!(air.cloud_km >= 0 && air.cloud_km <= 15)) throw new Error("the clouds reach from the ground to 15 km at most");
}

function checkEclipse(eclipse: Eclipse): void {
  checkAir(eclipse);
  if (!(eclipse.miss_arcmin >= 0 && eclipse.miss_arcmin <= 90)) {
    throw new Error("the moon passes 0 to 90 minutes of arc from the axis");
  }
  if (!(eclipse.hours >= -4 && eclipse.hours <= 4)) throw new Error("the time is within four hours of the middle");
}

export function airMasses(hKm: number): number {
  if (!(hKm >= 0 && hKm <= TOP_KM)) throw new Error(`a ray passes between the ground and ${TOP_KM} km`);
  return Math.sqrt((2 * Math.PI * EARTH_KM) / SCALE_KM) * Math.exp(-hKm / SCALE_KM);
}

function bendRad(hKm: number): number {
  return REFRACTIVITY * airMasses(hKm);
}

export function landsRad(hKm: number, there: boolean): number {
  const straight = (EARTH_KM + hKm) * (1 / MOON_AWAY_KM + 1 / SUN_AWAY_KM);
  return there ? straight - bendRad(hKm) : straight;
}

export function heightFor(aRad: number): number {
  let low = 0.0;
  let high = TOP_KM;
  if (landsRad(low, true) >= aRad) return low;
  if (landsRad(high, true) <= aRad) return high;
  for (let k = 0; k < 50; k++) {
    const middle = (low + high) / 2;
    if (landsRad(middle, true) < aRad) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function layerCrossings(hKm: number, [bottom, top]: readonly [number, number]): number {
  const r = EARTH_KM + hKm;
  const half = (edge: number) => Math.sqrt(Math.max(0.0, (EARTH_KM + edge) ** 2 - r * r));
  return (2 * (half(top) - half(bottom))) / (top - bottom);
}

export function through(air: Air, hKm: number): number[] {
  const m = airMasses(hKm);
  const w = layerCrossings(hKm, OZONE_KM);
  const grey = layerCrossings(hKm, DUST_KM) * air.dust;
  return AIR.map((a, k) => Math.exp(-m * a - w * OZONE[k] - grey));
}

function halfAngle(ring: number, off: number, disc: number): number {
  if (ring + off <= disc) return Math.PI;
  if (Math.abs(ring - off) >= disc) return 0.0;
  return Math.acos((ring * ring + off * off - disc * disc) / (2 * ring * off));
}

function freeShare(etaRad: number, edgeRad: number): number {
  const s = SUN_RAD;
  if (etaRad >= edgeRad + s) return 1.0;
  if (etaRad <= edgeRad - s) return 0.0;
  const atSun = halfAngle(s, etaRad, edgeRad);
  const atEdge = halfAngle(edgeRad, etaRad, s);
  const lens = s * s * (atSun - Math.sin(2 * atSun) / 2) + edgeRad ** 2 * (atEdge - Math.sin(2 * atEdge) / 2);
  return 1 - lens / (Math.PI * s * s);
}

function lightAt(air: Air, etaRad: number): number[] {
  if (!(etaRad >= 0 && etaRad <= Math.PI / 60)) {
    throw new Error("a place in the shadow is 0 to 3 degrees from its axis");
  }
  if (!air.there) return WAVELENGTHS_NM.map(() => freeShare(etaRad, landsRad(0.0, false)));
  const free = freeShare(etaRad, landsRad(TOP_KM, true));
  const out = WAVELENGTHS_NM.map(() => free);
  const low = air.cloud_km;
  const high = heightFor(etaRad + SUN_RAD);
  if (high <= low) return out;
  const step = (high - low) / STEPS;
  for (let k = 0; k < STEPS; k++) {
    const h = low + (k + 0.5) * step;
    const half = halfAngle(Math.abs(landsRad(h, true)), etaRad, SUN_RAD);
    if (half > 0) {
      const share = (2 * half * (EARTH_KM + h) * step) / (MOON_AWAY_KM ** 2 * Math.PI * SUN_RAD ** 2);
      through(air, h).forEach((t, i) => (out[i] += share * t));
    }
  }
  return out;
}

/** What the edge of the earth shows a point `etaRad` from the axis at the angle `phi` from the sun's side: km of undimmed sun. */
export function ringLight(air: Air, etaRad: number, phi: number): number[] {
  const out = WAVELENGTHS_NM.map(() => 0.0);
  const low = air.cloud_km;
  const high = heightFor(etaRad + SUN_RAD);
  if (!air.there || high <= low) return out;
  const step = (high - low) / RING_STEPS;
  for (let k = 0; k < RING_STEPS; k++) {
    const h = low + (k + 0.5) * step;
    const a = landsRad(h, true);
    if (a * a - 2 * a * etaRad * Math.cos(phi) + etaRad ** 2 < SUN_RAD ** 2) {
      through(air, h).forEach((t, i) => (out[i] += step * t));
    }
  }
  return out;
}

export function bright(light: readonly number[]): number {
  return brightness(SUNLIGHT, light);
}

export function hue(light: readonly number[]): Rgb {
  return skyHue(SUNLIGHT, light);
}

function atNm(light: readonly number[], nm: number): number {
  return light[WAVELENGTHS_NM.indexOf(nm)];
}

function place(air: Air, etaRad: number): Place {
  const light = lightAt(air, etaRad);
  return { bright: bright(light), hue: hue(light), red: atNm(light, RED_NM), blue: atNm(light, BLUE_NM) };
}

export function profile(air: Air): Place[] {
  checkAir(air);
  return PROFILE_ARCMIN.map((arcmin) => place(air, arcmin * ARCMIN));
}

function moonBright(shadow: readonly Place[], offRad: number): number {
  const low = Math.max(0.0, offRad - MOON_RAD);
  const step = (offRad + MOON_RAD - low) / DISC_STEPS;
  let total = 0.0;
  let area = 0.0;
  for (let k = 0; k < DISC_STEPS; k++) {
    const eta = low + (k + 0.5) * step;
    const piece = 2 * halfAngle(eta, offRad, MOON_RAD) * eta;
    const at = eta / ARCMIN;
    const n = Math.trunc(at);
    let here = 1.0;
    if (n + 1 < shadow.length) here = shadow[n].bright + (at - n) * (shadow[n + 1].bright - shadow[n].bright);
    total += piece * here;
    area += piece;
  }
  return total / area;
}

export function umbraRad(): number {
  return landsRad(0.0, false) - SUN_RAD;
}

export function penumbraRad(): number {
  return landsRad(0.0, false) + SUN_RAD;
}

export function speedRadH(): number {
  return (2 * Math.PI) / (MONTH_D * 24);
}

function offsetRad(eclipse: Eclipse): number {
  return Math.hypot(eclipse.miss_arcmin * ARCMIN, speedRadH() * eclipse.hours);
}

function phase(offRad: number): Phase {
  if (offRad >= penumbraRad() + MOON_RAD) return "out";
  if (offRad >= umbraRad() + MOON_RAD) return "penumbral";
  return offRad > umbraRad() - MOON_RAD ? "partial" : "total";
}

function totalH(missArcmin: number): number {
  const reach = umbraRad() - MOON_RAD;
  const miss = missArcmin * ARCMIN;
  return miss < reach ? (2 * Math.sqrt(reach ** 2 - miss ** 2)) / speedRadH() : 0.0;
}

/** The engine's `figures`, its `profile` of the same air handed in. */
export function figures(eclipse: Eclipse, shadow: readonly Place[]): RedmoonFigures {
  checkEclipse(eclipse);
  const off = offsetRad(eclipse);
  const ray = heightFor(off);
  return {
    off_arcmin: off / ARCMIN,
    phase: phase(off),
    middle: place(eclipse, off),
    moon_bright: moonBright(shadow, off),
    lowest_km: heightFor(off - SUN_RAD),
    highest_km: heightFor(off + SUN_RAD),
    ray_km: ray,
    ray_arcmin: bendRad(ray) / ARCMIN,
    ray_masses: airMasses(ray),
    total_h: totalH(eclipse.miss_arcmin),
  };
}
