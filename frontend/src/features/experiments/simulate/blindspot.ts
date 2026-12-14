/**
 * The blind spot, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/blind_spot.py` — where the spot lies
 * in the field of view, at what distance the dot falls on it and over which
 * range it is gone whole, what the eye sees of it from a given distance, and
 * the screen measured against a bank card — held to it by `simulate.test.ts`.
 *
 * Why here: the reader slides the dot along the card, its width and the
 * eye's distance with a finger, and the card is drawn at its true size from
 * the screen's measure, which never leaves the page. Closed forms, no time
 * loop. There is no route; a change to the model is made in Python first.
 */

import type { BlindSpotRequest } from "@/shared/types/experiments";
import { degrees, radians } from "./python";

export const DISC_DEG = 15.5;
export const DISC_BELOW_DEG = 1.5;
export const SPOT_WIDTH_DEG = 5.5;
export const SPOT_HEIGHT_DEG = 7.5;
export const CARD_WIDTH_MM = 85.6;
export const CARD_HEIGHT_MM = 53.98;
export const CSS_MM_PER_PX = 25.4 / 96;
export const EYES = ["right", "left"] as const;

export type Eye = (typeof EYES)[number];
export type Covered = "gone" | "partly" | "seen";

/** The engine's `BlindSpot`: the dot's distance from the cross, its width, the open eye. */
export type BlindSpot = BlindSpotRequest;

/** The engine's `BlindSpot(...)`: the same card, or the engine's refusal. */
export function makeBlindSpot(b: BlindSpot): BlindSpot {
  if (!(b.separation_mm >= 10 && b.separation_mm <= 300))
    throw new RangeError("the dot stands 10 to 300 mm beside the cross");
  if (!(b.dot_mm >= 0 && b.dot_mm <= 60)) throw new RangeError("the dot is 0 to 60 mm across");
  if (b.dot_mm >= b.separation_mm)
    throw new RangeError("the dot stays clear of the cross: narrower than twice its distance");
  if (!EYES.includes(b.eye)) throw new RangeError("the open eye is the right or the left");
  return { separation_mm: b.separation_mm, dot_mm: b.dot_mm, eye: b.eye };
}

/** Where the dot stands from the cross on the screen: +1 right, −1 left. */
export function side(eye: Eye): number {
  return eye === "right" ? 1 : -1;
}

/** How far to the side a point `offsetMm` beside the cross is seen from `distanceMm`, degrees. */
export function angleDeg(offsetMm: number, distanceMm: number): number {
  if (distanceMm <= 0) throw new RangeError("the eye is before the screen");
  return degrees(Math.atan2(offsetMm, distanceMm));
}

/** How far either side of θ₀ the spot reaches at the cross's level: `a·√(1 − (φ₀/b)²)`. */
export function chordHalfDeg(): number {
  const a = SPOT_WIDTH_DEG / 2;
  const b = SPOT_HEIGHT_DEG / 2;
  return a * Math.sqrt(1 - (DISC_BELOW_DEG / b) ** 2);
}

/** The spot's inner and outer edge at the cross's level, degrees. */
export function spotEdgesDeg(): [number, number] {
  const c = chordHalfDeg();
  return [DISC_DEG - c, DISC_DEG + c];
}

function tangents(): [number, number] {
  const [inner, outer] = spotEdgesDeg();
  return [Math.tan(radians(inner)), Math.tan(radians(outer))];
}

/** Where the dot's middle falls on the spot's middle: `s/tan θ₀`, mm. */
export function vanishDistanceMm(separationMm: number): number {
  return separationMm / Math.tan(radians(DISC_DEG));
}

/** From how near to how far the whole dot is inside the spot, mm; `null` for a dot too wide. */
export function rangeMm(b: BlindSpot): [number, number] | null {
  const r = b.dot_mm / 2;
  const [inner, outer] = tangents();
  const near = (b.separation_mm + r) / outer;
  const far = (b.separation_mm - r) / inner;
  return near <= far ? [near, far] : null;
}

/** The widest dot that still vanishes whole, mm. */
export function largestDotMm(separationMm: number): number {
  const [inner, outer] = tangents();
  return (2 * separationMm * (outer - inner)) / (outer + inner);
}

/** How much of the screen the spot covers at the cross's level, the eye `distanceMm` before it. */
export function spotOnScreenMm(distanceMm: number): number {
  const [inner, outer] = tangents();
  return distanceMm * (outer - inner);
}

/** The dot's inner and outer edge, seen from `distanceMm`, degrees. */
export function dotSpanDeg(b: BlindSpot, distanceMm: number): [number, number] {
  const r = b.dot_mm / 2;
  return [angleDeg(b.separation_mm - r, distanceMm), angleDeg(b.separation_mm + r, distanceMm)];
}

/** What the eye at `distanceMm` sees of the dot. */
export function covered(b: BlindSpot, distanceMm: number): Covered {
  const [inner, outer] = dotSpanDeg(b, distanceMm);
  const [low, high] = spotEdgesDeg();
  if (inner >= low && outer <= high) return "gone";
  if (outer < low || inner > high) return "seen";
  return "partly";
}

/** The screen measured: the card's long side matched at `cardPx` pixels, mm a pixel. */
export function mmPerPx(cardPx: number): number {
  if (cardPx <= 0) throw new RangeError("the rectangle is more than no pixels wide");
  return CARD_WIDTH_MM / cardPx;
}

/** The card's short side for a long side of `cardPx` pixels. */
export function cardShortPx(cardPx: number): number {
  return (cardPx * CARD_HEIGHT_MM) / CARD_WIDTH_MM;
}

/** The card's long side in pixels by CSS's inch: the rectangle the page starts with. */
export function guessedCardPx(): number {
  return CARD_WIDTH_MM / CSS_MM_PER_PX;
}

/** The engine's `BlindSpotFigures`. */
export interface BlindSpotFigures {
  vanish_mm: number;
  near_mm: number | null;
  far_mm: number | null;
  largest_dot_mm: number;
  spot_mm: number;
  dot_deg: number;
}

export function figures(b: BlindSpot): BlindSpotFigures {
  const vanish = vanishDistanceMm(b.separation_mm);
  const reach = rangeMm(b);
  const [inner, outer] = dotSpanDeg(b, vanish);
  return {
    vanish_mm: vanish,
    near_mm: reach ? reach[0] : null,
    far_mm: reach ? reach[1] : null,
    largest_dot_mm: largestDotMm(b.separation_mm),
    spot_mm: spotOnScreenMm(vanish),
    dot_deg: outer - inner,
  };
}
