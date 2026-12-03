/**
 * The hyperbolic slot, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/slot.py` — the rod's axis turned,
 * where it meets the pane, its section there, the slot's middle and edges
 * (the hyperbola, or the wrong slot's circular arc), the room the section
 * leaves to them and the tightest over the rod's way, and the figures — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the axle with a finger, or lets it turn, and the
 * rod, its section and the room in the slot are drawn sixty times a second.
 * There is no route; a change to the model is made in Python first. Not
 * ported: the engine's refusals of a rod the page's sliders never make.
 */

import { TO_DEG, TO_RAD } from "./python";

export const SLOTS = ["hyperbola", "arc"] as const;
export type Slot = (typeof SLOTS)[number];
export const PANE_HALF_HEIGHT_M = 0.25;
export const PANE_INNER_M = 0.02;
export const PANE_OUTER_M = 0.5;
export const PLAY_M = 0.002;
export const SECTION_POINTS = 360;
export const NEWTON_STEPS = 12;
export const NEWTON_DONE = 1e-12;
export const TURN_SCAN = 90;
export const TIGHT_STEPS = 40;
export const EDGE_BEYOND_M = 0.05;

const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** The engine's `Rod`: its least distance from the axle, its slant from it, its thickness. */
export interface Rod {
  distance_m: number;
  slant_deg: number;
  thickness_m: number;
}

type Point = [number, number];

export function halfWidthM(rod: Rod): number {
  return rod.thickness_m / 2 + PLAY_M;
}

/** `c = a/tan φ`. */
export function semiAxisM(rod: Rod): number {
  return rod.distance_m / Math.tan(rod.slant_deg * TO_RAD);
}

/** `c²/a`: the slot's radius of curvature at the waist. */
export function bendM(rod: Rod): number {
  const c = semiAxisM(rod);
  return (c * c) / rod.distance_m;
}

/** `ρ = √(a² + z²·tan²φ)`: the rod's axis's distance from the axle at the height `z`. */
export function radiusM(rod: Rod, zM: number): number {
  const lean = Math.tan(rod.slant_deg * TO_RAD);
  const a = rod.distance_m;
  const rise = zM * lean;
  return Math.sqrt(a * a + rise * rise);
}

/** The point `alongM` along the rod's axis from its waist, turned by `θ`: `x`, `y`, `z`. */
export function axisPoint(rod: Rod, turnRad: number, alongM: number): [number, number, number] {
  const phi = rod.slant_deg * TO_RAD;
  const a = rod.distance_m;
  const c = Math.cos(turnRad);
  const s = Math.sin(turnRad);
  return [a * c - alongM * Math.sin(phi) * s, a * s + alongM * Math.sin(phi) * c, alongM * Math.cos(phi)];
}

/** Where the rod's axis meets the pane's plane on the pane's side; `null` behind the axle. */
export function crossing(rod: Rod, turnRad: number): Point | null {
  const c = Math.cos(turnRad);
  if (c <= 0) return null;
  return [rod.distance_m / c, -semiAxisM(rod) * Math.tan(turnRad)];
}

/** The turn at which the rod's axis meets the pane's bottom edge (its top's is the negative). */
export function throughRad(rod: Rod): number {
  return Math.atan(PANE_HALF_HEIGHT_M / semiAxisM(rod));
}

export function inPane(rod: Rod, turnRad: number): boolean {
  const cross = crossing(rod, turnRad);
  return cross !== null && Math.abs(cross[1]) <= PANE_HALF_HEIGHT_M;
}

/** The engine's `Section`: the rod's section in the pane, an ellipse. */
export interface Section {
  x_m: number;
  z_m: number;
  long_m: number;
  short_m: number;
  along_x: number;
  along_z: number;
}

function sectionAt(rod: Rod, turnRad: number): Section {
  const phi = rod.slant_deg * TO_RAD;
  const c = Math.cos(turnRad);
  const seenX = -Math.sin(phi) * Math.sin(turnRad);
  const seenZ = Math.cos(phi);
  const norm = Math.hypot(seenX, seenZ);
  const r = rod.thickness_m / 2;
  return {
    x_m: rod.distance_m / c,
    z_m: -semiAxisM(rod) * Math.tan(turnRad),
    long_m: r / (Math.sin(phi) * c),
    short_m: r,
    along_x: seenX / norm,
    along_z: seenZ / norm,
  };
}

export function section(rod: Rod, turnRad: number): Section | null {
  return Math.cos(turnRad) > 0 ? sectionAt(rod, turnRad) : null;
}

export function outline(s: Section, points: number): Point[] {
  if (points < 8) throw new Error("an outline needs at least 8 points");
  const out: Point[] = [];
  for (let k = 0; k < points; k++) {
    const u = (2 * Math.PI * k) / points;
    const along = s.long_m * Math.cos(u);
    const across = s.short_m * Math.sin(u);
    out.push([s.x_m + along * s.along_x + across * s.along_z, s.z_m + along * s.along_z - across * s.along_x]);
  }
  return out;
}

/** The wrong slot's circle: its centre's distance from the axle, and its radius. */
export function arc(rod: Rod): [number, number] {
  const a = rod.distance_m;
  const h = PANE_HALF_HEIGHT_M;
  const top = radiusM(rod, h);
  const centre = (top * top + h * h - a * a) / (2 * (top - a));
  return [centre, centre - a];
}

/** `v` of the hyperbola's point `(a·cosh v, c·sinh v)` nearest the point, by Newton's method. */
export function nearest(rod: Rod, xM: number, zM: number): number {
  const a = rod.distance_m;
  const c = semiAxisM(rod);
  let v = Math.asinh(zM / c);
  for (let i = 0; i < NEWTON_STEPS; i++) {
    const sh = Math.sinh(v);
    const ch = Math.cosh(v);
    const slope = (a * a + c * c) * sh * ch - a * xM * sh - c * zM * ch;
    const curve = (a * a + c * c) * (ch * ch + sh * sh) - a * xM * ch - c * zM * sh;
    const step = slope / curve;
    v -= step;
    if (Math.abs(step) < NEWTON_DONE) break;
  }
  return v;
}

export function offMiddleM(rod: Rod, slot: Slot, xM: number, zM: number): number {
  if (slot === "arc") {
    const [centre, radius] = arc(rod);
    return Math.abs(Math.hypot(xM - centre, zM) - radius);
  }
  const v = nearest(rod, xM, zM);
  return Math.hypot(xM - rod.distance_m * Math.cosh(v), zM - semiAxisM(rod) * Math.sinh(v));
}

/** Whether a point of the pane's plane is on the pane. */
export function onPane(xM: number, zM: number): boolean {
  return PANE_INNER_M <= xM && xM <= PANE_OUTER_M && Math.abs(zM) <= PANE_HALF_HEIGHT_M;
}

function roomAt(rod: Rod, slot: Slot, turnRad: number): number {
  let far = -Infinity;
  for (const [x, z] of outline(sectionAt(rod, turnRad), SECTION_POINTS)) {
    if (onPane(x, z)) far = Math.max(far, offMiddleM(rod, slot, x, z));
  }
  return halfWidthM(rod) - far;
}

/** The room the rod's section leaves to the slot's edges at this turn; `null` while its axis misses the pane. */
export function roomM(rod: Rod, slot: Slot, turnRad: number): number | null {
  return inPane(rod, turnRad) ? roomAt(rod, slot, turnRad) : null;
}

/** The engine's `Tightest`. */
export interface Tightest {
  room_m: number;
  turn_rad: number;
}

/** The least room over the rod's way from the waist down (the way up is its mirror). */
export function tightest(rod: Rod, slot: Slot): Tightest {
  const edge = throughRad(rod);
  const turns = Array.from({ length: TURN_SCAN + 1 }, (_, i) => (edge * i) / TURN_SCAN);
  const rooms = turns.map((t) => roomAt(rod, slot, t));
  let i = 0;
  for (let k = 1; k < rooms.length; k++) if (rooms[k] < rooms[i]) i = k;
  let lo = turns[Math.max(i - 1, 0)];
  let hi = turns[Math.min(i + 1, TURN_SCAN)];
  let left = hi - GOLDEN * (hi - lo);
  let right = lo + GOLDEN * (hi - lo);
  let atLeft = roomAt(rod, slot, left);
  let atRight = roomAt(rod, slot, right);
  for (let step = 0; step < TIGHT_STEPS; step++) {
    if (atLeft < atRight) {
      [hi, right, atRight] = [right, left, atLeft];
      left = hi - GOLDEN * (hi - lo);
      atLeft = roomAt(rod, slot, left);
    } else {
      [lo, left, atLeft] = [left, right, atRight];
      right = lo + GOLDEN * (hi - lo);
      atRight = roomAt(rod, slot, right);
    }
  }
  // The turn to the scan's step: the least room is pinned down, not where it is.
  return { room_m: Math.min(rooms[i], atLeft, atRight), turn_rad: turns[i] };
}

/** The slot's two edges, the one nearer the axle first, from below the pane to above it. */
export function edges(rod: Rod, slot: Slot, points: number): [Point[], Point[]] {
  if (points < 2) throw new Error("an edge needs at least 2 points");
  const w = halfWidthM(rod);
  const reach = PANE_HALF_HEIGHT_M + EDGE_BEYOND_M;
  if (slot === "arc") {
    const [centre, radius] = arc(rod);
    const side = (rim: number): Point[] => {
      const top = Math.asin(Math.min(1.0, reach / rim));
      return Array.from({ length: points }, (_, k) => {
        const u = -top + (2 * top * k) / (points - 1);
        return [centre - rim * Math.cos(u), rim * Math.sin(u)];
      });
    };
    return [side(radius + w), side(radius - w)];
  }
  const a = rod.distance_m;
  const c = semiAxisM(rod);
  const top = Math.asinh(reach / c);
  const inner: Point[] = [];
  const outer: Point[] = [];
  for (let k = 0; k < points; k++) {
    const v = -top + (2 * top * k) / (points - 1);
    const ch = Math.cosh(v);
    const sh = Math.sinh(v);
    const norm = Math.hypot(c * ch, -a * sh);
    const nx = (c * ch) / norm;
    const nz = (-a * sh) / norm;
    inner.push([a * ch - w * nx, c * sh - w * nz]);
    outer.push([a * ch + w * nx, c * sh + w * nz]);
  }
  return [inner, outer];
}

/** The engine's `SlotFigures`. */
export interface SlotFigures {
  waist_m: number;
  semi_axis_m: number;
  edge_m: number;
  asymptote_deg: number;
  bend_m: number;
  waist_long_m: number;
  through_deg: number;
  width_m: number;
  hyperbola_room_m: number;
  arc_room_m: number;
  arc_tight_z_m: number;
  arc_centre_m: number;
  arc_radius_m: number;
}

export function figures(rod: Rod): SlotFigures {
  const phi = rod.slant_deg * TO_RAD;
  const a = rod.distance_m;
  const c = semiAxisM(rod);
  const [centre, radius] = arc(rod);
  const hyperbola = tightest(rod, "hyperbola");
  const wrong = tightest(rod, "arc");
  return {
    waist_m: a,
    semi_axis_m: c,
    edge_m: radiusM(rod, PANE_HALF_HEIGHT_M),
    asymptote_deg: Math.atan(a / c) * TO_DEG,
    bend_m: bendM(rod),
    waist_long_m: rod.thickness_m / 2 / Math.sin(phi),
    through_deg: throughRad(rod) * TO_DEG,
    width_m: 2 * halfWidthM(rod),
    hyperbola_room_m: hyperbola.room_m,
    arc_room_m: wrong.room_m,
    arc_tight_z_m: c * Math.tan(wrong.turn_rad),
    arc_centre_m: centre,
    arc_radius_m: radius,
  };
}
