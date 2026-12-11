/**
 * The trapezoid window, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ames_window.py` — where the window's
 * ends are as it turns, their picture on a pane before one eye, the rectangle
 * with the same picture and which way it faces, the painted panes, the
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the window turns on the page sixty times a second, each frame a
 * new picture and a new believed window, and the reader changes its taper and
 * the eye's distance with a finger. Closed forms, no time loop: the frame clock
 * only turns the angle. There is no route; a change to the model is made in
 * Python first.
 */

import { degrees, radians, roundHalfEven } from "./python";

export const PANE_M = 1.0;
export const PANES = 4;
export const PATH_POINTS = 360;

/** The engine's `Trapezoid`: the window, the eye's distance, its turns a minute. */
export interface Trapezoid {
  width_m: number;
  tall_m: number;
  taper: number;
  distance_m: number;
  rpm: number;
}

/** The engine's `Trapezoid(...)`: the same window, or the engine's refusal. */
export function makeTrapezoid(w: Trapezoid): Trapezoid {
  if (!(w.width_m >= 0.1 && w.width_m <= 3)) throw new RangeError("the window is 0.1 to 3 m wide");
  if (!(w.tall_m >= 0.05 && w.tall_m <= 3)) throw new RangeError("the window's tall end is 0.05 to 3 m high");
  if (!(w.taper >= 0.1 && w.taper <= 1))
    throw new RangeError("the short end is a tenth of the tall end's height to as high");
  if (!(w.width_m / 2 < w.distance_m && w.distance_m <= 50))
    throw new RangeError("the eye is outside the circle the window's ends turn on, at most 50 m away");
  if (!(w.rpm > 0 && w.rpm <= 60))
    throw new RangeError("the window turns more than not at all and at most once a second");
  return { width_m: w.width_m, tall_m: w.tall_m, taper: w.taper, distance_m: w.distance_m, rpm: w.rpm };
}

export function shortM(w: Trapezoid): number {
  return w.taper * w.tall_m;
}

type Place = [number, number];

/** Where the tall end and the short end are from above, `[x, z]` from the eye. */
export function endsM(w: Trapezoid, turnRad: number): [Place, Place] {
  const half = w.width_m / 2;
  const across = half * Math.sin(turnRad);
  const along = half * Math.cos(turnRad);
  return [
    [across, w.distance_m - along],
    [-across, w.distance_m + along],
  ];
}

/** Where a point of the middle line appears on the pane, and how tall the window is there. */
export function pictureAt(w: Trapezoid, turnRad: number, share: number): [number, number] {
  const [tall, short] = endsM(w, turnRad);
  const x = short[0] + share * (tall[0] - short[0]);
  const z = short[1] + share * (tall[1] - short[1]);
  const height = shortM(w) + share * (w.tall_m - shortM(w));
  return [(PANE_M * x) / z, (PANE_M * height) / z];
}

/** The engine's `Picture`. */
export interface Picture {
  tall_x: number;
  tall_h: number;
  short_x: number;
  short_h: number;
}

export function picture(w: Trapezoid, turnRad: number): Picture {
  const [tallX, tallH] = pictureAt(w, turnRad, 1.0);
  const [shortX, shortH] = pictureAt(w, turnRad, 0.0);
  return { tall_x: tallX, tall_h: tallH, short_x: shortX, short_h: shortH };
}

/** Which way the rectangle with this picture faces, from the picture alone. */
export function believedRad(p: Picture): number {
  const across = p.tall_x / p.tall_h - p.short_x / p.short_h;
  const away = PANE_M * (1 / p.tall_h - 1 / p.short_h);
  return Math.atan2(across, -away);
}

export function believedAtRad(w: Trapezoid, turnRad: number): number {
  return believedRad(picture(w, turnRad));
}

/** `D₀`, or null for a rectangle. */
export function turningDistanceM(w: Trapezoid): number | null {
  if (w.taper === 1) return null;
  return ((w.width_m / 2) * (1 + w.taper)) / (1 - w.taper);
}

export function distanceRatio(w: Trapezoid): number {
  const turning = turningDistanceM(w);
  return turning === null ? 0.0 : w.distance_m / turning;
}

/** The bars between the painted panes, as shares of the width from the short end. */
export function mullions(w: Trapezoid): number[] {
  const k = w.taper;
  const out: number[] = [];
  for (let j = 1; j < PANES; j++) {
    const t = j / PANES;
    out.push((k * t) / (1 - (1 - k) * t));
  }
  return out;
}

/** The believed turn over one true turn, degrees, carried on past ±180°. */
export function believedPathDeg(w: Trapezoid, points: number = PATH_POINTS): [number[], number[]] {
  const turns: number[] = [];
  for (let j = 0; j <= points; j++) turns.push((360 * j) / points);
  const believed: number[] = [];
  for (const turn of turns) {
    let b = degrees(believedAtRad(w, radians(turn)));
    if (believed.length > 0) b += 360 * roundHalfEven((believed[believed.length - 1] - b) / 360);
    believed.push(b);
  }
  return [turns, believed];
}

/** The engine's `TrapezoidFigures`. */
export interface TrapezoidFigures {
  short_m: number;
  turning_distance_m: number | null;
  distance_ratio: number;
  swings: boolean;
  swing_deg: number | null;
  reversal_deg: number | null;
  square_on_deg: number;
  far_ratio: number;
  near_ratio: number;
  period_s: number;
}

export function figures(w: Trapezoid): TrapezoidFigures {
  const half = w.width_m / 2;
  const ratio = distanceRatio(w);
  const swings = ratio > 1;
  return {
    short_m: shortM(w),
    turning_distance_m: turningDistanceM(w),
    distance_ratio: ratio,
    swings,
    swing_deg: swings ? 2 * degrees(Math.asin(1 / ratio)) : null,
    reversal_deg: swings ? degrees(Math.acos(-1 / ratio)) : null,
    square_on_deg: degrees(Math.atan(ratio)),
    far_ratio: (w.distance_m - half) / (w.taper * (w.distance_m + half)),
    near_ratio: (w.distance_m + half) / (w.taper * (w.distance_m - half)),
    period_s: 60 / w.rpm,
  };
}
