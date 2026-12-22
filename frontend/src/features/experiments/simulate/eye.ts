/**
 * Seeing sharply, near and far, for the page `eye`: the port of
 * `backend/staunlabor/domain/experiments/eye_accommodation.py`, held to it by
 * `simulate.test.ts` against `engine-cases.json`. Emsley's reduced eye, the
 * vergence of the light from a book and from a mountain, what the lens adds and
 * the disc a point of light becomes; closed forms throughout. The model, its
 * sources and what it leaves out are written there.
 */

import type { EyeRequest } from "@/shared/types/experiments";

export const POWER_D = 60;
export const INDEX = 4 / 3;
export const SURFACE_MM = 1.67;
export const LENGTH_MM = (1000 * INDEX) / POWER_D;
export const VERTEX_M = 0.012;
export const SHARP_D = 0.25;
const ACUITY_PUPILS_MM = [2, 5] as const;
/** The moon's width in the sky, minutes of arc. */
export const MOON_ARCMIN = (60 * (3474 / 384_400) * 180) / Math.PI;
const LENS_FAR = [11.02, 6.0, 3.85] as const;
const LENS_NEAR = [8.38, 5.49, 4.03] as const;
const LENS_NEAR_D = 6;
const GLASS_STEP_D = 0.25;
export const MOST_GLASS_D = 12;

export type Eye = EyeRequest;

const within = (value: number, low: number, high: number) => Number.isFinite(value) && value >= low && value <= high;

function checked(e: Eye): Eye {
  if (!within(e.extra_mm, -2, 4)) throw new RangeError("the eyeball is 2 mm shorter to 4 mm longer");
  if (!within(e.age, 10, 80)) throw new RangeError("the age is 10 to 80 years");
  if (!within(e.glass_d, -MOST_GLASS_D, MOST_GLASS_D)) throw new RangeError("the glass has -12 to 12 dioptres");
  if (!within(e.book_m, 0.07, 2)) throw new RangeError("the book is held at 0.07 to 2 m");
  if (!within(e.pupil_mm, 1, 8)) throw new RangeError("the pupil is 1 to 8 mm wide");
  if (e.looks_at !== "book" && e.looks_at !== "mountain")
    throw new RangeError("the eye looks at the book or at the mountain");
  return e;
}

/** `n/L − P`: what the relaxed eye's focus is short of (or beyond) the retina's need. */
function refractionD(extraMm: number): number {
  return extraMm === 0 ? 0 : (-POWER_D * extraMm) / (LENGTH_MM + extraMm);
}

/** What the lens can add at an age: Hofstetter's average, never below naught. */
function amplitudeD(age: number): number {
  return Math.max(0, 18.5 - 0.3 * age);
}

/** The vergence behind the glass, carried on to the eye, and the way back. */
const atEyeD = (atGlass: number) => atGlass / (1 - VERTEX_M * atGlass);
const atGlassD = (atEye: number) => atEye / (1 + VERTEX_M * atEye);

/** The vergence of light at the eye from so far away (null: from the mountain), through the glass. */
export function arrivingD(distanceM: number | null, glassD: number): number {
  const fromThere = distanceM === null ? 0 : -1 / (distanceM - VERTEX_M);
  return atEyeD(fromThere + glassD);
}

/** The lens's front and back radius and its thickness, mm, with so much added. */
export function lensShape(used: number): [number, number, number] {
  const share = used / LENS_NEAR_D;
  const radius = (far: number, near: number) => 1 / (1 / far + share * (1 / near - 1 / far));
  return [
    radius(LENS_FAR[0], LENS_NEAR[0]),
    radius(LENS_FAR[1], LENS_NEAR[1]),
    LENS_FAR[2] + share * (LENS_NEAR[2] - LENS_FAR[2]),
  ];
}

export interface Seen {
  /** What is missing for a sharp picture: above naught the light would meet behind the retina, below, before it. */
  missing_d: number;
  /** How far behind the model's surface it meets. */
  focus_mm: number;
  /** The disc a point of light becomes: its angle, and its width on the retina. */
  blur_arcmin: number;
  spot_mm: number;
  /** The acuity left; null for a pupil it was not measured with. */
  acuity: number | null;
}

function seen(e: Eye, distanceM: number | null, used: number): Seen {
  const arriving = arrivingD(distanceM, e.glass_d);
  const missing = refractionD(e.extra_mm) - arriving - used;
  const angle = (e.pupil_mm / 1000) * Math.abs(missing);
  const measured = e.pupil_mm >= ACUITY_PUPILS_MM[0] && e.pupil_mm <= ACUITY_PUPILS_MM[1];
  return {
    missing_d: missing,
    focus_mm: (1000 * INDEX) / (POWER_D + used + arriving),
    blur_arcmin: (60 * angle * 180) / Math.PI,
    spot_mm: (angle * (LENGTH_MM + e.extra_mm)) / INDEX,
    acuity: measured ? 1 / (1 + missing * missing) : null,
  };
}

/** The book and the mountain, seen with so much accommodation. */
export function look(e: Eye, used: number): { book: Seen; mountain: Seen } {
  if (!(Number.isFinite(used) && used >= 0)) throw new RangeError("a lens only adds dioptres");
  return { book: seen(e, e.book_m, used), mountain: seen(e, null, used) };
}

/** What the lens adds for the thing looked at: what it asks for, as far as it goes. */
function usedD(e: Eye): number {
  const asked = refractionD(e.extra_mm) - arrivingD(e.looks_at === "book" ? e.book_m : null, e.glass_d);
  return Math.min(Math.max(asked, 0), amplitudeD(e.age));
}

/** The eye's window: `1/d` of the farthest and of the nearest it sees sharply through its glass. Below naught lies
 *  beyond infinity, where nothing is. */
export function windowD(e: Eye): [number, number] {
  const relaxed = refractionD(e.extra_mm);
  const at = (k: number) => 0 - atEyeD(atGlassD(k) - e.glass_d);
  return [at(relaxed), at(relaxed - amplitudeD(e.age))];
}

/** The nearest and the farthest seen sharply. Farthest null: as far as one likes; nearest null: nothing is sharp. */
function reachM(e: Eye): [number | null, number | null] {
  const [far, near] = windowD(e);
  return [near < -SHARP_D ? null : 1 / Math.max(near, SHARP_D), far < SHARP_D ? null : 1 / far];
}

/** The glass for the thing looked at, in quarter dioptres. */
function fittedD(e: Eye): number {
  const relaxed = refractionD(e.extra_mm);
  let steps = Math.floor(atGlassD(relaxed) / GLASS_STEP_D + 0.5);
  if (e.looks_at === "book") {
    const reading = atGlassD(relaxed - amplitudeD(e.age)) + 1 / (e.book_m - VERTEX_M);
    steps = Math.max(steps, Math.ceil(reading / GLASS_STEP_D));
  }
  return Math.min(Math.max(GLASS_STEP_D * steps, -MOST_GLASS_D), MOST_GLASS_D);
}

export interface EyeFigures {
  refraction_d: number;
  amplitude_d: number;
  used_d: number;
  near_m: number | null;
  far_m: number | null;
  /** The glass that would do. */
  fitted_d: number;
  /** The lens's front radius. */
  front_mm: number;
  book: Seen;
  mountain: Seen;
}

/** The page's numbers for `e`. */
export function figures(e: Eye): EyeFigures {
  checked(e);
  const used = usedD(e);
  const [near, far] = reachM(e);
  return {
    refraction_d: refractionD(e.extra_mm),
    amplitude_d: amplitudeD(e.age),
    used_d: used,
    near_m: near,
    far_m: far,
    fitted_d: fittedD(e),
    front_mm: lensShape(used)[0],
    ...look(e, used),
  };
}

const SHORT: Eye = { extra_mm: 1.5, age: 30, glass_d: 0, book_m: 0.25, pupil_mm: 4, looks_at: "mountain" };
/** The eyes the trick's chart sets side by side, all thirty years old. */
export const COMPANY: Record<"fits" | "short" | "glasses" | "long", Eye> = {
  fits: { ...SHORT, extra_mm: 0 },
  short: SHORT,
  glasses: { ...SHORT, glass_d: fittedD(SHORT) },
  long: { ...SHORT, extra_mm: -1 },
};
