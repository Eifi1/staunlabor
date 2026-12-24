/**
 * Two lenses and the moon, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/kepler_telescope.py` — the magnification, the tube's length, a
 * ray's way through both lenses, the field, the limit the objective's width sets and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and both views follow at once. Closed forms, no time loop. Not
 * ported: the page's start, which the page takes from the defaults. A change to the model is made in Python
 * first.
 */

export const MOON_KM = 3474.0;
export const MOON_AWAY_KM = 384_400.0;
export const LIGHT_M = 550e-9;
export const AIRY = 1.22;
export const EYE_ARCMIN = 1.0;
export const FIELD_DEG = 50.0;
export const EVEN = 1e-9;
export const MOST_PER_MM = 2.0;
export const KINDS = ["kepler", "galilei"] as const;
export const OBJECTIVES_MM = [200.0, 1200.0] as const;
export const EYEPIECES_MM = [5.0, 50.0] as const;
export const APERTURES_MM = [10.0, 100.0] as const;
export const PUPILS_MM = [2.5, 8.0] as const;

export type Kind = (typeof KINDS)[number];

/** The engine's `Telescope`: Kepler's or Galilei's, both focal lengths, the objective's width, the eye's pupil. */
export interface Telescope {
  kind: Kind;
  objective_mm: number;
  eyepiece_mm: number;
  aperture_mm: number;
  pupil_mm: number;
}

/** The engine's `Ray`. */
export interface Ray {
  first_mm: number;
  slope: number;
  second_mm: number;
  leaving: number;
}

/** The engine's `TelescopeFigures`. */
export interface TelescopeFigures {
  magnification: number;
  length_mm: number;
  picture_mm: number;
  moon_seen_deg: number;
  field_deg: number;
  field_seen_deg: number;
  exit_pupil_mm: number;
  light: number;
  brightness: number;
  lens_arcsec: number;
  finest_arcsec: number;
  finest_km: number;
  fit_power: number;
  most_power: number;
  state: "wasted" | "eye" | "lens" | "empty";
}

const degrees = (rad: number) => (rad * 180) / Math.PI;
const radians = (deg: number) => (deg * Math.PI) / 180;
const within = (v: number, [lo, hi]: readonly [number, number]) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Telescope.__post_init__`: the same bounds, the same refusals. */
export function checkTelescope(t: Telescope): void {
  if (!KINDS.includes(t.kind)) throw new Error("the telescope is Kepler's or Galilei's");
  if (!within(t.objective_mm, OBJECTIVES_MM)) throw new Error("the objective's focal length is 200 to 1200 mm");
  if (!within(t.eyepiece_mm, EYEPIECES_MM)) throw new Error("the eyepiece's focal length is 5 to 50 mm");
  if (!within(t.aperture_mm, APERTURES_MM)) throw new Error("the objective is 10 to 100 mm wide");
  if (!within(t.pupil_mm, PUPILS_MM)) throw new Error("the eye's pupil is 2.5 to 8 mm wide");
}

export function eyepieceF(t: Telescope): number {
  return t.kind === "kepler" ? t.eyepiece_mm : -t.eyepiece_mm;
}

export function magnification(t: Telescope): number {
  return -t.objective_mm / eyepieceF(t);
}

export function lengthMm(t: Telescope): number {
  return t.objective_mm + eyepieceF(t);
}

export function fieldSeenDeg(t: Telescope): number {
  if (t.kind === "kepler") return FIELD_DEG;
  const widest = Math.max(t.aperture_mm, magnification(t) * t.pupil_mm);
  return Math.min(FIELD_DEG, degrees(widest / lengthMm(t)));
}

export function moonDeg(): number {
  return degrees(MOON_KM / MOON_AWAY_KM);
}

export function lensArcsec(apertureMm: number): number {
  if (!(Number.isFinite(apertureMm) && apertureMm > 0)) throw new Error("an opening is wider than naught");
  return degrees((AIRY * LIGHT_M) / (apertureMm / 1000)) * 3600;
}

export function finestKm(apertureMm: number, power: number): number {
  if (!(Number.isFinite(power) && power > 0)) throw new Error("a magnification is more than naught");
  const seen = Math.max(lensArcsec(apertureMm), (EYE_ARCMIN * 60) / power);
  return radians(seen / 3600) * MOON_AWAY_KM;
}

export function trace(t: Telescope, heightMm: number, angle: number): Ray {
  if (!(Number.isFinite(heightMm) && Number.isFinite(angle))) throw new Error("a ray has a height and an angle");
  const slope = angle - heightMm / t.objective_mm;
  const second = heightMm + slope * lengthMm(t);
  return { first_mm: heightMm, slope, second_mm: second, leaving: slope - second / eyepieceF(t) };
}

export function figures(t: Telescope): TelescopeFigures {
  checkTelescope(t);
  const m = magnification(t);
  const power = Math.abs(m);
  const lens = lensArcsec(t.aperture_mm);
  const eye = (EYE_ARCMIN * 60) / power;
  const pupil = t.aperture_mm / power;
  const used = Math.min(t.aperture_mm, power * t.pupil_mm);
  const seen = fieldSeenDeg(t);
  const fit = (EYE_ARCMIN * 60) / lens;
  const most = MOST_PER_MM * t.aperture_mm;
  const short = power < fit * (1 - EVEN);
  const state = pupil > t.pupil_mm ? "wasted" : short ? "eye" : power <= most * (1 + EVEN) ? "lens" : "empty";
  return {
    magnification: m,
    length_mm: lengthMm(t),
    picture_mm: (t.objective_mm * MOON_KM) / MOON_AWAY_KM,
    moon_seen_deg: power * moonDeg(),
    field_deg: seen / power,
    field_seen_deg: seen,
    exit_pupil_mm: pupil,
    light: (used / t.pupil_mm) ** 2,
    brightness: (used / (power * t.pupil_mm)) ** 2,
    lens_arcsec: lens,
    finest_arcsec: Math.max(lens, eye),
    finest_km: finestKm(t.aperture_mm, power),
    fit_power: fit,
    most_power: most,
    state,
  };
}
