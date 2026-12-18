/**
 * The mirror's hot spot, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/concave_heat.py` — the lamp's image
 * by the mirror equation, its face's radiance from the lamp's power, the disc
 * of the mirror that glows with the lamp seen from the hand, the light that
 * gives, the zone where the whole mirror glows and its hottest point, the sun,
 * the black card and the skin's lines — held to it by `simulate.test.ts`.
 *
 * Why here: the hand's slider answers at once and the charts draw the light at
 * hundreds of points; every figure is a closed form, no time loop. There is no
 * route; a change to the model is made in Python first. Not ported: the page's
 * start, which the page takes from the defaults, and the lamp's visible share,
 * a figure of the texts only.
 */

/** σ, W/(m²·K⁴); the room the card stands in, K; 0 °C in K. */
export const SIGMA = 5.670374419e-8;
export const ROOM_K = 293.15;
export const CELSIUS_K = 273.15;
/** Philips' short-wave lamps: the input radiated, the reflector's gain in front. */
export const RADIANT_SHARE = 0.92;
export const REFLECTOR_GAIN = 2.0;
/** The sun: direct sunlight at the ground, W/m²; the nominal solar radius and the astronomical unit, m. */
export const SUN_W_M2 = 1050.0;
export const SUN_RADIUS_M = 6.957e8;
export const AU_M = 1.495978707e11;
/** The table's lines for skin, W/m². */
export const SKIN_W_M2 = [2500.0, 4500.0, 6400.0, 10400.0, 16000.0];
/** The page's ranges for the hand and the lamp, m. */
export const NEAREST_HAND_M = 0.1;
export const FARTHEST_HAND_M = 6.0;
export const NEAREST_LAMP_M = 0.3;
export const FARTHEST_LAMP_M = 6.0;

/** The engine's `Mirror`. */
export interface Mirror {
  diameter_m: number;
  focal_m: number;
  reflectance: number;
}

/** The engine's `Lamp`. */
export interface Lamp {
  power_w: number;
  face_m: number;
  distance_m: number;
}

/** The engine's `Light`: radiance, half-angle (radius over distance), distance. */
export interface Light {
  radiance_w_m2_sr: number;
  half_angle: number;
  distance_m: number;
}

export type Source = "lamp" | "sun";

/** The engine's `HotspotFigures`. */
export interface HotspotFigures {
  image_m: number | null;
  spot_m: number | null;
  magnification: number | null;
  hottest_m: number | null;
  zone_far_m: number | null;
  hottest_w_m2: number | null;
  image_w_m2: number | null;
  focus_w_m2: number;
  hand_w_m2: number;
  lit: number;
  level: number;
  suns: number;
  radiance_w_m2_sr: number;
  ceiling_w_m2: number;
  equivalent_m: number | null;
  card_c: number;
  hottest_card_c: number | null;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Mirror.__post_init__`: the same bounds, the same refusals. */
export function checkMirror(m: Mirror): void {
  if (!(finite(m.focal_m) && m.focal_m >= 0.2 && m.focal_m <= 5)) {
    throw new Error("the focal length is 0.2 to 5 m");
  }
  if (!(finite(m.diameter_m) && m.diameter_m >= 0.1 && m.diameter_m <= 2 * m.focal_m)) {
    throw new Error("the mirror is 0.1 m across, and at most twice its focal length");
  }
  if (!(finite(m.reflectance) && m.reflectance > 0 && m.reflectance <= 1)) {
    throw new Error("a mirror reflects more than nothing and at most everything");
  }
}

/** The engine's `Lamp.__post_init__`. */
export function checkLamp(l: Lamp): void {
  if (!(finite(l.power_w) && l.power_w >= 10 && l.power_w <= 2000)) {
    throw new Error("a heat lamp takes 10 to 2000 W");
  }
  if (!(finite(l.face_m) && l.face_m >= 0.01 && l.face_m <= 0.5)) {
    throw new Error("a lamp's face is 1 to 50 cm across");
  }
  if (!(finite(l.distance_m) && l.distance_m >= l.face_m && l.distance_m <= 1000)) {
    throw new Error("the lamp stands at least its face's width and at most 1 km from the mirror");
  }
}

function handOk(z: number): void {
  if (!(finite(z) && z > 0 && z <= 100)) throw new Error("the hand is in front of the mirror, at most 100 m");
}

function powerOk(e: number): void {
  if (!(finite(e) && e >= 0)) throw new Error("an irradiance is naught or more");
}

/** `κ = 1/f − 1/g`, 1/m. */
export function vergence(focalM: number, distanceM: number): number {
  return 1 / focalM - 1 / distanceM;
}

/** `b` from `1/g + 1/b = 1/f`; null with the lamp at the focus or inside it. */
export function imageM(focalM: number, distanceM: number): number | null {
  const k = vergence(focalM, distanceM);
  return k > 0 ? 1 / k : null;
}

/** `I = 2·η·P/(4π)`, W/sr. */
export function lampIntensityWSr(lamp: Lamp): number {
  return (REFLECTOR_GAIN * RADIANT_SHARE * lamp.power_w) / (4 * Math.PI);
}

/** `L = I/A`, W/(m²·sr). */
export function lampRadiance(lamp: Lamp): number {
  return lampIntensityWSr(lamp) / ((Math.PI * lamp.face_m ** 2) / 4);
}

export function lampLight(lamp: Lamp): Light {
  return {
    radiance_w_m2_sr: lampRadiance(lamp),
    half_angle: lamp.face_m / 2 / lamp.distance_m,
    distance_m: lamp.distance_m,
  };
}

/** `Ω = 2π·(1 − cos α)`, `sin α = R☉/au`. */
export function sunSolidAngleSr(): number {
  return 2 * Math.PI * (1 - Math.cos(Math.asin(SUN_RADIUS_M / AU_M)));
}

export function sunLight(): Light {
  return { radiance_w_m2_sr: SUN_W_M2 / sunSolidAngleSr(), half_angle: SUN_RADIUS_M / AU_M, distance_m: AU_M };
}

/** `2β·b`: the image's diameter; null without a real image. */
export function spotM(mirror: Mirror, light: Light): number | null {
  const b = imageM(mirror.focal_m, light.distance_m);
  return b === null ? null : 2 * light.half_angle * b;
}

/** `ρ_lit = min(a, β·z/|1 − κ·z|)`. */
export function litRadiusM(mirror: Mirror, light: Light, z: number): number {
  handOk(z);
  const a = mirror.diameter_m / 2;
  const off = Math.abs(1 - vergence(mirror.focal_m, light.distance_m) * z);
  return light.half_angle * z >= a * off ? a : (light.half_angle * z) / off;
}

/** `E = R·L·π·ρ²/(ρ² + z²)`, W/m². */
export function irradianceWM2(mirror: Mirror, light: Light, z: number): number {
  const rho = litRadiusM(mirror, light, z);
  return (mirror.reflectance * light.radiance_w_m2_sr * Math.PI * rho * rho) / (rho * rho + z * z);
}

/** `[z₁, z₂]`, z₂ null where the whole mirror glows all the way out; null without a real image. */
export function hotZoneM(mirror: Mirror, light: Light): [number, number | null] | null {
  const a = mirror.diameter_m / 2;
  const beta = light.half_angle;
  const k = vergence(mirror.focal_m, light.distance_m);
  if (k <= 0) return null;
  return [a / (beta + a * k), a * k > beta ? a / (a * k - beta) : null];
}

/** `R·π·L`. */
export function ceilingWM2(mirror: Mirror, light: Light): number {
  return mirror.reflectance * Math.PI * light.radiance_w_m2_sr;
}

/** `d = √(I/E)`; null in the dark. */
export function equivalentM(lamp: Lamp, e: number): number | null {
  powerOk(e);
  return e > 0 ? Math.sqrt(lampIntensityWSr(lamp) / e) : null;
}

/** `T = (T_room⁴ + E/(2σ))^¼`, K. */
export function cardK(e: number): number {
  powerOk(e);
  return (ROOM_K ** 4 + e / (2 * SIGMA)) ** 0.25;
}

/** How many of the skin's lines `e` reaches. */
export function skinLevel(e: number): number {
  powerOk(e);
  return SKIN_W_M2.filter((line) => e >= line).length;
}

export function figures(mirror: Mirror, lamp: Lamp, source: Source, handM: number): HotspotFigures {
  checkMirror(mirror);
  checkLamp(lamp);
  if (source !== "lamp" && source !== "sun") throw new Error("the light is the lamp's or the sun's");
  const light = source === "lamp" ? lampLight(lamp) : sunLight();
  const b = imageM(mirror.focal_m, light.distance_m);
  const zone = hotZoneM(mirror, light);
  const e = irradianceWM2(mirror, light, handM);
  const hot = zone === null ? null : irradianceWM2(mirror, light, zone[0]);
  const a = mirror.diameter_m / 2;
  return {
    image_m: b,
    spot_m: spotM(mirror, light),
    magnification: b === null ? null : b / light.distance_m,
    hottest_m: zone === null ? null : zone[0],
    zone_far_m: zone === null ? null : zone[1],
    hottest_w_m2: hot,
    image_w_m2: b === null ? null : irradianceWM2(mirror, light, b),
    focus_w_m2: irradianceWM2(mirror, light, mirror.focal_m),
    hand_w_m2: e,
    lit: (litRadiusM(mirror, light, handM) / a) ** 2,
    level: skinLevel(e),
    suns: e / SUN_W_M2,
    radiance_w_m2_sr: light.radiance_w_m2_sr,
    ceiling_w_m2: ceilingWM2(mirror, light),
    equivalent_m: source === "lamp" ? equivalentM(lamp, e) : null,
    card_c: cardK(e) - CELSIUS_K,
    hottest_card_c: hot === null ? null : cardK(hot) - CELSIUS_K,
  };
}
