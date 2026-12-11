/**
 * The heat picture, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/thermal_image.py` — Planck's law, the
 * share of a black body's light below a wavelength, the light a camera sees
 * from a surface and the temperature it shows for it — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the water's and the room's temperature and taps
 * the cups, and the false colours, the readings and the curves answer at once.
 * There is no route; a change to the physics is made in Python first. Not
 * ported: the table's cups and the scene, which come with the defaults the
 * page fetches with their emissivities; the figures of a whole scene (the
 * page reads one cup at a time).
 */

export const PLANCK_H = 6.62607015e-34;
export const LIGHT_C = 299_792_458.0;
export const BOLTZMANN_K = 1.380649e-23;
/** `c₁ = 2hc²` (W·m²/sr) and `c₂ = hc/k` (m·K). */
export const C1 = 2 * PLANCK_H * LIGHT_C ** 2;
export const C2 = (PLANCK_H * LIGHT_C) / BOLTZMANN_K;
/** `σ = 2π⁵k⁴/(15c²h³)`, W/(m²·K⁴). */
export const SIGMA = (2 * Math.PI ** 5 * BOLTZMANN_K ** 4) / (15 * LIGHT_C ** 2 * PLANCK_H ** 3);
export const ZERO_C = 273.15;

/** The root of `x = 5·(1 − e^(−x))` beside naught, by the fixed point. */
function wienX(): number {
  let x = 5.0;
  for (let i = 0; i < 40; i++) x = 5 * (1 - Math.exp(-x));
  return x;
}

export const WIEN_X = wienX();
/** Wien's displacement constant `b = c₂/x`, m·K. */
export const WIEN_B = C2 / WIEN_X;

const MOST_LAMBDA_T = 0.06;
const SERIES_REACH = 42.0;
const COLDEST_K = 100.0;
const HOTTEST_K = 1000.0;
const HALVINGS = 60;

/** The engine's `Band`: the wavelengths the camera sees, m. */
export interface Band {
  low_m: number;
  high_m: number;
}

/** The engine's `Scene`: the water's (the cups'), the room's and the hand's
 *  temperature, °C; the skin's and the water surface's emissivity; the band. */
export interface Scene {
  water_c: number;
  room_c: number;
  hand_c: number;
  skin: number;
  water: number;
  band: Band;
}

export type CupName = "black" | "metal" | "white" | "glass";

/** The table's cups, left to right: the engine's `CUPS`, in its order. */
export const CUP_NAMES: readonly CupName[] = ["black", "metal", "white", "glass"];

/** What a surface mirrors where the camera looks at it. */
export type Mirrored = "room" | "hand";

export function kelvin(c: number): number {
  return c + ZERO_C;
}

/** Planck's law, W/(m²·sr·m): `c₁/λ⁵ · 1/(e^(c₂/(λT)) − 1)`. */
export function spectralRadiance(wavelengthM: number, tK: number): number {
  if (!(wavelengthM > 0 && tK > 0)) throw new Error("a wavelength and a temperature above naught");
  return C1 / wavelengthM ** 5 / Math.expm1(C2 / (wavelengthM * tK));
}

/** The share of a black body's light below `wavelengthM`, by the series
 *  `(15/π⁴)·Σ e^(−nx)·(x³/n + 3x²/n² + 6x/n³ + 6/n⁴)`, `x = c₂/(λT)`. */
export function belowShare(wavelengthM: number, tK: number): number {
  if (!(wavelengthM > 0 && tK > 0)) throw new Error("a wavelength and a temperature above naught");
  if (wavelengthM * tK > MOST_LAMBDA_T) throw new Error("so far in the long waves the series is not summed");
  const x = C2 / (wavelengthM * tK);
  let total = 0;
  const terms = Math.ceil(SERIES_REACH / x);
  for (let n = 1; n <= terms; n++) {
    total += Math.exp(-n * x) * (x ** 3 / n + (3 * x ** 2) / n ** 2 + (6 * x) / n ** 3 + 6 / n ** 4);
  }
  return (15 / Math.PI ** 4) * total;
}

export function bandShare(tK: number, band: Band): number {
  return belowShare(band.high_m, tK) - belowShare(band.low_m, tK);
}

/** A black body's radiance summed over the band, W/(m²·sr). */
export function bandRadiance(tK: number, band: Band): number {
  return ((SIGMA * tK ** 4) / Math.PI) * bandShare(tK, band);
}

/** `ε·σ·T⁴`, W/m². */
export function exitanceWM2(tK: number, emissivity = 1.0): number {
  if (!(emissivity >= 0 && emissivity <= 1)) throw new Error("an emissivity lies from 0 to 1");
  return emissivity * SIGMA * tK ** 4;
}

/** Wien's peak `b/T`, m. */
export function peakM(tK: number): number {
  if (!(tK > 0)) throw new Error("a temperature above naught");
  return WIEN_B / tK;
}

/** The temperature a black body would need to send `radiance` in the band, K. */
export function apparentK(radiance: number, band: Band): number {
  let lo = COLDEST_K;
  let hi = HOTTEST_K;
  if (!(bandRadiance(lo, band) <= radiance && radiance <= bandRadiance(hi, band))) {
    throw new Error("that much light needs a body below 100 K or above 1000 K");
  }
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (bandRadiance(mid, band) < radiance) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function roomRadiance(scene: Scene): number {
  return bandRadiance(kelvin(scene.room_c), scene.band);
}

/** The hand's light in the band: the skin's own and the room's it reflects. */
export function handRadiance(scene: Scene): number {
  const own = bandRadiance(kelvin(scene.hand_c), scene.band);
  return scene.skin * own + (1 - scene.skin) * roomRadiance(scene);
}

/** `ε·L(T) + (1 − ε)·L_U`, W/(m²·sr). */
export function seenRadiance(scene: Scene, emissivity: number, trueC: number, mirrored: Mirrored = "room"): number {
  if (!(emissivity >= 0 && emissivity <= 1)) throw new Error("an emissivity lies from 0 to 1");
  const before = mirrored === "room" ? roomRadiance(scene) : handRadiance(scene);
  const own = bandRadiance(kelvin(trueC), scene.band);
  return emissivity * own + (1 - emissivity) * before;
}

/** The temperature the camera shows for a surface at `trueC`, °C. */
export function apparentC(scene: Scene, emissivity: number, trueC: number, mirrored: Mirrored = "room"): number {
  return apparentK(seenRadiance(scene, emissivity, trueC, mirrored), scene.band) - ZERO_C;
}
