/**
 * What ruler and compass cannot do, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/angle_trisection.py`, the angle each way finds and how far it misses a third, held to it by
 * `simulate.test.ts`.
 *
 * Why here: ruler and paper follow the reader's hand. Closed forms, no time loop. A change to the model is made in Python first.
 */

export type Way = "halve" | "ruler" | "paper";

/** The angles to be cut, whole degrees. */
export const ANGLE_DEG = [30, 90] as const;
/** How many halvings. */
export const STEPS = [1, 8] as const;
/** The circle's radius, and so the distance between the ruler's two marks, centimetres. */
export const RADIUS_CM = 5;
/** Where the ruler's first mark can lie, centimetres from the angle's vertex. */
export const MARK_CM = [5, 15] as const;
/** How far apart the two creases are, and the first from the paper's edge, centimetres. */
export const CREASE_CM = 3;
/** Where on the first crease the corner can land, centimetres from the paper's left edge. */
export const CORNER_CM = [5.19, 19] as const;
/** Nearer than this it fits: half of the last figure the page shows. */
const FITS_CM = 0.005;

/** The engine's `Setup`: the way, the angle, how many halvings, where the ruler's first mark lies, where the paper's corner lands. */
export interface Setup {
  way: Way;
  angle_deg: number;
  steps: number;
  mark_cm: number;
  corner_cm: number;
}

/** The engine's `Figures`: a third and what is found instead, the miss and whether it fits, where mark and corner would fit, and whether
 *  ruler and compass alone can cut this angle in three. */
export interface RulercompassFigures {
  third_deg: number;
  found_deg: number;
  miss_cm: number;
  fits: boolean;
  mark_fit_cm: number;
  corner_fit_cm: number;
  exact: boolean;
}

const within = (value: number, [low, high]: readonly [number, number]) => low <= value && value <= high;

/** The engine's refusals. */
function check(s: Setup): void {
  if (s.way !== "halve" && s.way !== "ruler" && s.way !== "paper") throw new Error("the way is halve, ruler or paper");
  if (!within(s.angle_deg, ANGLE_DEG) || !Number.isInteger(s.angle_deg))
    throw new Error("the angle is 30 to 90 whole degrees");
  if (!within(s.steps, STEPS) || !Number.isInteger(s.steps)) throw new Error("there are 1 to 8 halvings");
  if (!within(s.mark_cm, MARK_CM)) throw new Error("the mark lies 5 to 15 cm from the vertex");
  if (!within(s.corner_cm, CORNER_CM)) throw new Error("the corner lands 5.19 to 19 cm from the edge");
}

/** Whether ruler and compass alone can cut an angle of so many whole degrees in three. */
export function canThird(degrees: number): boolean {
  return degrees % 9 === 0;
}

/** Where the second crease's end comes to lie when the corner lands there: right and up from the corner's old place, centimetres. */
export function secondPoint(cornerCm: number): [x: number, y: number] {
  const away = cornerCm ** 2 + CREASE_CM ** 2;
  return [
    cornerCm - (4 * CREASE_CM ** 2 * cornerCm) / away,
    CREASE_CM + (2 * CREASE_CM * (cornerCm ** 2 - CREASE_CM ** 2)) / away,
  ];
}

/** The angle found, in radians, and the miss. */
function found(s: Setup, angle: number): [found: number, miss: number] {
  if (s.way === "halve") {
    const share = (angle * (1 - (-0.5) ** s.steps)) / 3;
    return [share, RADIUS_CM * (share - angle / 3)];
  }
  if (s.way === "ruler") {
    const up = RADIUS_CM * Math.sin(angle);
    const tilt = Math.atan2(up, s.mark_cm + RADIUS_CM * Math.cos(angle));
    // From the mark to the leg's point on the circle, less the chord between the ruler's two crossings.
    return [tilt, up / Math.sin(tilt) - 2 * RADIUS_CM * Math.cos(angle - tilt) - RADIUS_CM];
  }
  const [x, y] = secondPoint(s.corner_cm);
  return [Math.atan2(CREASE_CM, s.corner_cm), x * Math.sin(angle) - y * Math.cos(angle)];
}

/** What the chosen way finds, and what it should find. */
export function figures(s: Setup): RulercompassFigures {
  check(s);
  const angle = (s.angle_deg * Math.PI) / 180;
  const [share, miss] = found(s, angle);
  return {
    third_deg: s.angle_deg / 3,
    found_deg: (share * 180) / Math.PI,
    miss_cm: miss,
    fits: s.way !== "halve" && Math.abs(miss) < FITS_CM,
    mark_fit_cm: 2 * RADIUS_CM * Math.cos(angle / 3),
    corner_fit_cm: CREASE_CM / Math.tan(angle / 3),
    exact: canThird(s.angle_deg),
  };
}
