/**
 * The pupil and the light, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pupil.py` — Watson & Yellott's
 * unified formula (Stanley & Davies' diameter of the effective corneal flux
 * `F = L·a·M(e)`, aged from 28.58 years), the pupil's area and the lit eye's
 * trolands, the span between the page's darkest and brightest, the formula's
 * own limit, the straight line of the paper's Figure 19 and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the sliders answer at once and the charts draw the formula at
 * many points; every figure is a closed form, no time loop. There is no route;
 * a change to the model is made in Python first. Not ported: the page's start,
 * which the page takes from the defaults.
 */

/** Stanley & Davies (eq. 10): the dark's diameter, the span to the brightest, mm; the flux and the power. */
export const SD_LARGEST_MM = 7.75;
export const SD_SPAN_MM = 5.75;
export const SD_FLUX = 846.0;
export const SD_POWER = 0.41;
/** How much of the light counts with one eye lit and with both (eq. 17). */
export const ONE_EYE = 0.1;
export const BOTH_EYES = 1.0;
/** The age slope, `AGE_INTERCEPT − AGE_SLOPE·D_SD` mm a year (eq. 18), from the reference age. */
export const AGE_INTERCEPT = 0.021323;
export const AGE_SLOPE = 0.0095623;
export const REFERENCE_AGE = 28.58;
export const YOUNGEST = 20.0;
export const OLDEST = 83.0;
/** The bright field's diameter, degrees. */
export const LEAST_FIELD_DEG = 0.4;
export const MOST_FIELD_DEG = 60.0;
/** Luminances the engine takes, and the page's range, cd/m². */
export const LEAST_CD_M2 = 1e-6;
export const MOST_CD_M2 = 1e8;
export const DARKEST = 1e-4;
export const BRIGHTEST = 1e4;
/** Figure 19's points, a tenth of a decade apart over the page's range. */
export const FIT_POINTS = 81;

/** The engine's `Observer`: the age, the bright field's diameter, the eyes lit. */
export interface Observer {
  age_years: number;
  field_deg: number;
  eyes: 1 | 2;
}

/** The engine's `PupilFit`. */
export interface PupilFit {
  slope: number;
  intercept: number;
  r_squared: number;
}

/** The engine's `PupilFigures`. */
export interface PupilFigures {
  flux: number;
  reference_mm: number;
  diameter_mm: number;
  area_mm2: number;
  trolands: number;
  widest_mm: number;
  narrowest_mm: number;
  held_back: number;
  span: number;
  limit_span: number;
  light_decades: number;
  pupil_decades: number;
  retina_decades: number;
}

function ageOk(age: number): void {
  if (!(Number.isFinite(age) && age >= YOUNGEST && age <= OLDEST)) {
    throw new Error(`the formula covers ages from ${YOUNGEST} to ${OLDEST} years`);
  }
}

/** The engine's `Observer.__post_init__`. */
export function observerOk(observer: Observer): void {
  ageOk(observer.age_years);
  const field = observer.field_deg;
  if (!(Number.isFinite(field) && field >= LEAST_FIELD_DEG && field <= MOST_FIELD_DEG)) {
    throw new Error(`the bright field is ${LEAST_FIELD_DEG}° to ${MOST_FIELD_DEG}° across`);
  }
  if (observer.eyes !== 1 && observer.eyes !== 2) throw new Error("the light falls in one eye or in both");
}

function luminanceOk(luminance: number): void {
  if (!(Number.isFinite(luminance) && luminance >= LEAST_CD_M2 && luminance <= MOST_CD_M2)) {
    throw new Error(`the luminance is ${LEAST_CD_M2} to ${MOST_CD_M2} cd/m²`);
  }
}

export function fieldAreaDeg2(fieldDeg: number): number {
  return Math.PI * (fieldDeg / 2) ** 2;
}

export function flux(observer: Observer, luminance: number): number {
  observerOk(observer);
  luminanceOk(luminance);
  const share = observer.eyes === 1 ? ONE_EYE : BOTH_EYES;
  return luminance * fieldAreaDeg2(observer.field_deg) * share;
}

export function stanleyDaviesMm(f: number): number {
  if (!(Number.isFinite(f) && f >= 0)) throw new Error("the flux is naught or more");
  const x = (f / SD_FLUX) ** SD_POWER;
  return SD_LARGEST_MM - (SD_SPAN_MM * x) / (x + 2);
}

export function ageSlope(referenceMm: number): number {
  return AGE_INTERCEPT - AGE_SLOPE * referenceMm;
}

export function agedMm(referenceMm: number, ageYears: number): number {
  return referenceMm + (ageYears - REFERENCE_AGE) * ageSlope(referenceMm);
}

export function diameterMm(observer: Observer, luminance: number): number {
  return agedMm(stanleyDaviesMm(flux(observer, luminance)), observer.age_years);
}

export function areaMm2(diameter: number): number {
  return (Math.PI * diameter * diameter) / 4;
}

export function trolands(luminance: number, diameter: number): number {
  luminanceOk(luminance);
  return luminance * areaMm2(diameter);
}

export function span(observer: Observer): number {
  return (diameterMm(observer, DARKEST) / diameterMm(observer, BRIGHTEST)) ** 2;
}

export function limitSpan(ageYears: number): number {
  ageOk(ageYears);
  const widest = agedMm(SD_LARGEST_MM, ageYears);
  const narrowest = agedMm(SD_LARGEST_MM - SD_SPAN_MM, ageYears);
  return (widest / narrowest) ** 2;
}

export function fit(observer: Observer): PupilFit {
  const low = Math.log10(DARKEST);
  const high = Math.log10(BRIGHTEST);
  const xs = Array.from({ length: FIT_POINTS }, (_, i) => low + ((high - low) * i) / (FIT_POINTS - 1));
  const ys = xs.map((x) => Math.log10(trolands(10 ** x, diameterMm(observer, 10 ** x))));
  let mx = 0;
  let my = 0;
  for (let i = 0; i < FIT_POINTS; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= FIT_POINTS;
  my /= FIT_POINTS;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < FIT_POINTS; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let left = 0;
  let total = 0;
  for (let i = 0; i < FIT_POINTS; i++) {
    left += (ys[i] - intercept - slope * xs[i]) ** 2;
    total += (ys[i] - my) ** 2;
  }
  return { slope, intercept, r_squared: 1 - left / total };
}

export function figures(observer: Observer, luminance: number): PupilFigures {
  const f = flux(observer, luminance);
  const d = diameterMm(observer, luminance);
  const widest = diameterMm(observer, DARKEST);
  const narrowest = diameterMm(observer, BRIGHTEST);
  const held = (widest / d) ** 2;
  const light = Math.log10(luminance / DARKEST);
  return {
    flux: f,
    reference_mm: stanleyDaviesMm(f),
    diameter_mm: d,
    area_mm2: areaMm2(d),
    trolands: trolands(luminance, d),
    widest_mm: widest,
    narrowest_mm: narrowest,
    held_back: held,
    span: (widest / narrowest) ** 2,
    limit_span: limitSpan(observer.age_years),
    light_decades: light,
    pupil_decades: Math.log10(held),
    retina_decades: light - Math.log10(held),
  };
}
