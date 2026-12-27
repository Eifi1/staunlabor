/**
 * The triangle nobody drew, as `illusory_contours.py` computes it: three notched discs, whether the drawn edges of one
 * side can be joined, and how much of the side is drawn. The formulas and their sources stand in the engine's docstring;
 * `cases/illusorytriangle.json` holds this port to it.
 */

import { TO_DEG, TO_RAD } from "./python";

/** A wedge that fits the corner of an equal-sided triangle, degrees. */
export const CORNER_DEG = 60;
/** Beyond this much out of line two parallel edges are hardly joined any more, minutes of arc. */
export const TOLERANCE_ARCMIN = 15;
/** A joining curve bends by no more than this, degrees. */
export const MOST_BEND_DEG = 90;
/** The settings' bounds: side, cm, discs over side, wedge and turn, degrees, distance, cm. */
export const SIDE_CM: [number, number] = [1.5, 20];
export const SHARE: [number, number] = [0.1, 0.95];
export const NOTCH_DEG: [number, number] = [10, 180];
export const TURN_DEG: [number, number] = [0, 180];
export const DISTANCE_CM: [number, number] = [20, 200];
/** Pieces the arc is drawn with. */
export const ARC_PIECES = 24;

/** Three notched discs: the side from middle to middle, the discs' diameter as a share of it, the wedge, how far every
 *  disc is turned, all the same way, and how far away the eye is. */
export interface Discs {
  side_cm: number;
  share: number;
  notch_deg: number;
  turn_deg: number;
  distance_cm: number;
}

/** `joins`: relatable; `close`: out of line within the tolerance; `apart`: further out; `sharp`: the curve would bend too
 *  far; `away`: the edges no longer lead to each other. */
export type State = "joins" | "close" | "apart" | "sharp" | "away";

export interface DiscsFigures {
  state: State;
  bend_deg: number;
  free_deg: number | null;
  limit_deg: number | null;
  miss_arcmin: number | null;
  gap_cm: number | null;
  support: number | null;
  picture_deg: number;
}

function check(discs: Discs): void {
  const bounds: [number, [number, number], string][] = [
    [discs.side_cm, SIDE_CM, "the side is 1.5 to 20 cm"],
    [discs.share, SHARE, "the discs are 0.1 to 0.95 of the side across"],
    [discs.notch_deg, NOTCH_DEG, "the wedge is 10 to 180 degrees"],
    [discs.turn_deg, TURN_DEG, "the discs are turned by 0 to 180 degrees"],
    [discs.distance_cm, DISTANCE_CM, "the eye is 20 to 200 cm away"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  }
}

/** How far each drawn edge leans off the side, radians: outwards if the wedge is wider than the corner. */
const halfOf = (discs: Discs) => ((discs.notch_deg - CORNER_DEG) * TO_RAD) / 2;

/** What the bend takes away from the turn: `r sin(2|b|)` over the side. */
const overlap = (discs: Discs) => (discs.share / 2) * Math.sin(2 * Math.abs(halfOf(discs)));

/** The turn, radians, up to which the edges are relatable, and up to which they are out of line by the tolerance. */
function limits(discs: Discs): [number, number] {
  const half = Math.abs(halfOf(discs));
  const shift = (discs.distance_cm * Math.tan((TOLERANCE_ARCMIN / 60) * TO_RAD)) / discs.side_cm;
  const free = half - Math.asin(overlap(discs));
  return [free, Math.min(half + Math.asin(shift - overlap(discs)), Math.PI / 2 - half)];
}

/** From the first and the second edge's end to where their lines meet, cm; half the gap each if they are one line. */
function tangents(discs: Discs): [number, number] {
  const half = halfOf(discs);
  const radius = (discs.share * discs.side_cm) / 2;
  if (half === 0) return [discs.side_cm / 2 - radius, discs.side_cm / 2 - radius];
  const turn = discs.turn_deg * TO_RAD;
  const whole = discs.side_cm / Math.sin(2 * half);
  return [whole * Math.sin(half - turn) - radius, whole * Math.sin(half + turn) - radius];
}

function stateOf(discs: Discs): State {
  if (Math.abs(discs.notch_deg - CORNER_DEG) > MOST_BEND_DEG) return "sharp";
  const half = Math.abs(halfOf(discs));
  const turn = discs.turn_deg * TO_RAD;
  const [free, limit] = limits(discs);
  if (turn <= free) return "joins";
  if (turn <= limit) return "close";
  return half + turn < Math.PI / 2 ? "apart" : "away";
}

/** The invented piece of a side: the arc and the straight rest, or the straight way between edges out of line. */
function gapCm(discs: Discs, state: State): number | null {
  const half = halfOf(discs);
  if (state === "joins") {
    const [first, second] = tangents(discs);
    const short = Math.min(first, second);
    const arc = half === 0 ? 2 * short : (short / Math.tan(Math.abs(half))) * 2 * Math.abs(half);
    return arc + Math.abs(first - second);
  }
  if (state === "close") {
    const turn = discs.turn_deg * TO_RAD;
    const along = discs.share * Math.cos(half);
    return discs.side_cm * Math.hypot(1 - along * Math.cos(turn), along * Math.sin(turn));
  }
  return null;
}

/** The state and the figures of one side; the other two are the same, turned by a third. */
export function figures(discs: Discs): DiscsFigures {
  check(discs);
  const state = stateOf(discs);
  const half = Math.abs(halfOf(discs));
  const turn = discs.turn_deg * TO_RAD;
  let miss: number | null = null;
  if (state === "joins") miss = 0;
  else if (state === "close" || state === "apart") {
    const off = discs.side_cm * (Math.sin(turn - half) + overlap(discs));
    miss = 60 * TO_DEG * Math.atan(off / discs.distance_cm);
  }
  const [free, limit] = state === "sharp" ? [null, null] : limits(discs).map((angle) => angle * TO_DEG);
  const gap = gapCm(discs, state);
  const drawn = discs.share * discs.side_cm;
  return {
    state,
    bend_deg: Math.abs(discs.notch_deg - CORNER_DEG),
    free_deg: free,
    limit_deg: limit,
    miss_arcmin: miss,
    gap_cm: gap,
    support: gap === null ? null : drawn / (drawn + gap),
    picture_deg: 2 * TO_DEG * Math.atan(discs.side_cm / 2 / discs.distance_cm),
  };
}

/** The invented piece of one side, from the first disc's drawn edge to the second's, in sides: along the side from the
 *  first disc's middle, and outwards. Empty where the edges are not relatable. */
export function bridge(discs: Discs): [number, number][] {
  check(discs);
  if (stateOf(discs) !== "joins") return [];
  const half = halfOf(discs);
  const heading = half + discs.turn_deg * TO_RAD;
  const radius = discs.share / 2;
  let x = radius * Math.cos(heading);
  let y = radius * Math.sin(heading);
  const points: [number, number][] = [[x, y]];
  if (half !== 0) {
    const [first, second] = tangents(discs).map((length) => length / discs.side_cm);
    const straight = Math.max(0, first - second);
    x += straight * Math.cos(heading);
    y += straight * Math.sin(heading);
    const bow = Math.min(first, second) / Math.tan(half);
    for (let k = 0; k <= ARC_PIECES; k += 1) {
      const on = heading - (2 * half * k) / ARC_PIECES;
      points.push([x + bow * (Math.sin(heading) - Math.sin(on)), y + bow * (Math.cos(on) - Math.cos(heading))]);
    }
  }
  const lean = half - discs.turn_deg * TO_RAD;
  points.push([1 - radius * Math.cos(lean), radius * Math.sin(lean)]);
  return points;
}
