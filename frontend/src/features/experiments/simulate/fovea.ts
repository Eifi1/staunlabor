/**
 * How far beside the gaze a letter can still be read, in the browser: a port of
 * `backend/staunlabor/domain/experiments/peripheral_vision.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the gaze over the page and every letter is judged anew at once. Closed
 * forms, no time loop. There is no route; a change to the model is made in Python first.
 */

import type { FoveaRequest } from "@/shared/types/experiments";
import { degrees, radians } from "./python";

export const FOVEA_ARCMIN = 5.0;
export const E2_DEG = 2.0;
export const BOUMA = 0.5;
export const ANSTIS = [0.046, -0.031] as const;
export const LINEAR_DEG = 30.0;
export const THUMB_DEG = 2.0;
export const MEASURED = [
  [2.5, 0.4],
  [5.0, 0.5],
  [7.5, 0.7],
  [10.0, 0.8],
  [12.5, 1.0],
  [15.0, 1.1],
] as const;
/** What the page draws beside its own line, angle and arc minutes: the two ends of Anstis's line from 4° on, and the
 *  measured medians as a letter's height, five times the gap of `10^logMAR` arc minutes. */
export const ANSTIS_LINE = [4.0, LINEAR_DEG].map((angle) => [angle, 60 * (ANSTIS[0] * angle + ANSTIS[1])] as const);
export const MEASURED_ARCMIN = MEASURED.map(([angle, logMar]) => [angle, FOVEA_ARCMIN * 10 ** logMar] as const);
export const HALF_PAGE_MM = [100.0, 70.0] as const;
export const EDGE_MM = 5.0;
export const RINGS_MM = [8.0, 13.0, 21.0, 34.0, 55.0] as const;
export const SIDES_MM = 88.0;
export const AROUND = 8;
export const PAGES = ["even", "grown"] as const;
export const LIMITS = ["size", "both"] as const;
export const DISTANCES_CM = [35.0, 100.0] as const;
export const LETTERS_MM = [1.0, 10.0] as const;
export const SPACINGS_MM = [12.0, 40.0] as const;
export const TIMES = [1.2, 2.5] as const;
export const GAZE_MM = [60.0, 40.0] as const;

/** The engine's `Setup`: the page's letters and the eyes before it. */
export type Setup = FoveaRequest;
export type Verdict = "read" | "small" | "crowded";

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** The engine's refusals. */
function check(s: Setup): void {
  if (!PAGES.includes(s.page)) throw new RangeError("the page's letters are even or grown");
  if (!LIMITS.includes(s.limit)) throw new RangeError("the limit is the size or both");
  if (!within(s.distance_cm, DISTANCES_CM)) throw new RangeError("the eyes are 35 to 100 cm away");
  if (!within(s.letter_mm, LETTERS_MM)) throw new RangeError("a letter is 1 to 10 mm high");
  if (!within(s.spacing_mm, SPACINGS_MM)) throw new RangeError("the letters stand 12 to 40 mm apart");
  if (!within(s.times, TIMES)) throw new RangeError("a grown letter is 1.2 to 2.5 times its threshold");
  if (!(Math.abs(s.gaze_x_mm) <= GAZE_MM[0] && Math.abs(s.gaze_y_mm) <= GAZE_MM[1]))
    throw new RangeError("the eyes rest within 60 mm across and 40 mm up or down");
}

/** The lowest letter that can be read `angle` degrees from the gaze: `S₀·(1 + E/E₂)`, arc minutes. */
export function thresholdArcmin(angle: number): number {
  return FOVEA_ARCMIN * (1 + angle / E2_DEG);
}

/** The acuity as a share of the one straight ahead: `E₂/(E₂ + E)`. */
export function acuity(angle: number): number {
  return E2_DEG / (E2_DEG + angle);
}

/** The angle of `sizeMm` straight before the eyes, degrees. */
export function angleDeg(sizeMm: number, distanceCm: number): number {
  return degrees(Math.atan(sizeMm / (10 * distanceCm)));
}

/** The way on the page that is `angle` degrees wide for the eyes, mm. */
export function onPageMm(angle: number, distanceCm: number): number {
  return 10 * distanceCm * Math.tan(radians(angle));
}

/** How far from the gaze a letter of that height can be read, degrees; `null` for one too small even straight ahead. */
export function sizeLimitDeg(letterArcmin: number): number | null {
  if (letterArcmin < FOVEA_ARCMIN) return null;
  return Math.min(LINEAR_DEG, E2_DEG * (letterArcmin / FOVEA_ARCMIN - 1));
}

/** How far from the gaze letters with that much free space between them can be told apart, degrees. */
export function crowdLimitDeg(gapDeg: number): number {
  return gapDeg / BOUMA;
}

export interface Letter {
  x_mm: number;
  y_mm: number;
  height_mm: number;
}

/** The page's letters: rows and columns out from the middle, or rings of growing ones. */
export function letters(s: Setup): Letter[] {
  if (s.page === "even") {
    const across = Math.floor((HALF_PAGE_MM[0] - EDGE_MM) / s.spacing_mm);
    const down = Math.floor((HALF_PAGE_MM[1] - EDGE_MM) / s.spacing_mm);
    const out: Letter[] = [];
    for (let j = -down; j <= down; j++)
      for (let i = -across; i <= across; i++)
        out.push({ x_mm: i * s.spacing_mm, y_mm: j * s.spacing_mm, height_mm: s.letter_mm });
    return out;
  }
  const places: [number, number][] = RINGS_MM.flatMap((r) =>
    Array.from({ length: AROUND }, (_, k): [number, number] => [
      r * Math.cos((2 * Math.PI * k) / AROUND),
      r * Math.sin((2 * Math.PI * k) / AROUND),
    ]),
  );
  places.push([-SIDES_MM, 0], [SIDES_MM, 0]);
  return places.map(([x, y]) => {
    const least = thresholdArcmin(angleDeg(Math.hypot(x, y), s.distance_cm));
    return { x_mm: x, y_mm: y, height_mm: onPageMm((s.times * least) / 60, s.distance_cm) };
  });
}

function crowdDeg(s: Setup): number | null {
  if (s.page !== "even" || s.limit !== "both") return null;
  return crowdLimitDeg(angleDeg(s.spacing_mm - s.letter_mm, s.distance_cm));
}

/** Each letter in `letters`'s order: read, too small so far out, or large enough with its neighbours too near. */
export function judged(s: Setup): Verdict[] {
  const crowd = crowdDeg(s);
  return letters(s).map((letter) => {
    const angle = angleDeg(Math.hypot(letter.x_mm - s.gaze_x_mm, letter.y_mm - s.gaze_y_mm), s.distance_cm);
    const size = sizeLimitDeg(60 * angleDeg(letter.height_mm, s.distance_cm));
    if (size === null || angle > size) return "small";
    return crowd !== null && angle > crowd ? "crowded" : "read";
  });
}

/** The engine's `Figures`. */
export interface FoveaFigures {
  letter_arcmin: number;
  size_deg: number | null;
  size_mm: number | null;
  crowd_deg: number | null;
  crowd_mm: number | null;
  read: number;
  total: number;
  thumb_mm: number;
  thumb_percent: number;
}

export function figures(s: Setup): FoveaFigures {
  check(s);
  const height = 60 * angleDeg(s.letter_mm, s.distance_cm);
  const size = sizeLimitDeg(height);
  const crowd = crowdDeg(s);
  const verdicts = judged(s);
  const thumb = 2 * onPageMm(THUMB_DEG / 2, s.distance_cm);
  return {
    letter_arcmin: height,
    size_deg: size,
    size_mm: size === null ? null : onPageMm(size, s.distance_cm),
    crowd_deg: crowd,
    crowd_mm: crowd === null ? null : onPageMm(crowd, s.distance_cm),
    read: verdicts.filter((v) => v === "read").length,
    total: verdicts.length,
    thumb_mm: thumb,
    thumb_percent: (100 * Math.PI * (thumb / 2) ** 2) / (4 * HALF_PAGE_MM[0] * HALF_PAGE_MM[1]),
  };
}
