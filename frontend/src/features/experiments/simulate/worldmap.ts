/**
 * The Earth on a flat sheet, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/map_projection.py` — three world maps with what each does to a
 * small circle, a coastline moved about the ball like a rigid shell, its true and its drawn area, and
 * the two ways from Zurich to Los Angeles — held to it by `simulate.test.ts`.
 *
 * Why here: the coastline follows the reader's hand. The page's start comes with the defaults.
 * `unproject` and `nearestPlace` are the hand's and have no counterpart there. A change to the model is
 * made in Python first.
 */

import { OUTLINES, type Piece } from "./worldmap-outlines";

export type { Piece } from "./worldmap-outlines";
export type MapName = "mercator" | "equal_earth" | "winkel";
export type Point = readonly [number, number];

export const MAPS = ["mercator", "equal_earth", "winkel"] as const;
export const EARTH_KM = 6371;
export const A1 = 1.340264;
export const A2 = -0.081106;
export const A3 = 0.000893;
export const A4 = 0.003796;
export const WINKEL_COS = 2 / Math.PI;
export const HOME: Readonly<Record<Piece, Point>> = {
  greenland: [-42, 73],
  africa: [19, 7],
  south_america: [-60, -14],
  australia: [134, -26],
};
export const LAT_LIMITS: Readonly<Record<Piece, Point>> = {
  greenland: [-47, 73],
  africa: [-18, 58],
  south_america: [-18, 59],
  australia: [-47, 69],
};
export const SOUTH_EDGE = -60;
export const NORTH_EDGE = 84;
export const ZURICH: Point = [8 + 32 / 60 + 57 / 3600, 47 + 27 / 60 + 53 / 3600];
export const LOS_ANGELES: Point = [-(118 + 24 / 60 + 29 / 3600), 33 + 56 / 60 + 33 / 3600];
export const SMALL = 3e-3;

/** The engine's `Ellipse`. */
export interface Ellipse {
  long: number;
  short: number;
  tilt_deg: number;
  area: number;
}

/** The engine's `Figures`. */
export interface WorldmapFigures {
  true_km2: number;
  drawn_km2: number;
  growth: number;
  africa_true: number;
  africa_drawn: number;
  centre: Ellipse;
}

/** The engine's `Flight`. */
export interface Flight {
  great_km: number;
  rhumb_km: number;
  great: Point[];
  rhumb: Point[];
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;
const cut = (v: number) => Math.max(-1, Math.min(1, v));

function checkMap(name: MapName): void {
  if (!MAPS.includes(name)) throw new Error("the map is Mercator's, the Equal Earth map or Winkel's");
}

function radians(lonDeg: number, latDeg: number): Point {
  if (!(Number.isFinite(lonDeg) && Math.abs(latDeg) <= 89.9)) {
    throw new Error("a place on the map: any longitude, a latitude within 89.9 degrees");
  }
  return [rad(lonDeg), rad(latDeg)];
}

/** `α/sin α` for `cos α = cos φ · cos(λ/2)`, and its derivative by `cos α`. */
function winkelParts(lam: number, phi: number): Point {
  const alpha = Math.acos(cut(Math.cos(phi) * Math.cos(lam / 2)));
  if (alpha < SMALL) return [1 + (alpha * alpha) / 6, -(1 / 3 + (2 * alpha * alpha) / 15)];
  const sine = Math.sin(alpha);
  return [alpha / sine, -(sine - alpha * Math.cos(alpha)) / sine ** 3];
}

/** The place on the sheet, right and up from its middle, in radii of the globe. */
export function project(name: MapName, lonDeg: number, latDeg: number): Point {
  checkMap(name);
  const [lam, phi] = radians(lonDeg, latDeg);
  if (name === "mercator") return [lam, Math.asinh(Math.tan(phi))];
  if (name === "equal_earth") {
    const t = Math.asin((Math.sqrt(3) / 2) * Math.sin(phi));
    const slope = 9 * A4 * t ** 8 + 7 * A3 * t ** 6 + 3 * A2 * t ** 2 + A1;
    return [(((2 * Math.sqrt(3)) / 3) * lam * Math.cos(t)) / slope, A4 * t ** 9 + A3 * t ** 7 + A2 * t ** 3 + A1 * t];
  }
  const [g] = winkelParts(lam, phi);
  return [(lam * WINKEL_COS + 2 * Math.cos(phi) * Math.sin(lam / 2) * g) / 2, (phi + Math.sin(phi) * g) / 2];
}

/** `∂x/∂λ, ∂x/∂φ, ∂y/∂λ, ∂y/∂φ`. */
export function slopes(name: MapName, lonDeg: number, latDeg: number): readonly [number, number, number, number] {
  checkMap(name);
  const [lam, phi] = radians(lonDeg, latDeg);
  if (name === "mercator") return [1, 0, 0, 1 / Math.cos(phi)];
  if (name === "equal_earth") {
    const t = Math.asin((Math.sqrt(3) / 2) * Math.sin(phi));
    const turn = ((Math.sqrt(3) / 2) * Math.cos(phi)) / Math.cos(t);
    const slope = 9 * A4 * t ** 8 + 7 * A3 * t ** 6 + 3 * A2 * t ** 2 + A1;
    const bend = 72 * A4 * t ** 7 + 42 * A3 * t ** 5 + 6 * A2 * t;
    const wide = (2 * Math.sqrt(3)) / 3;
    const xByT = (wide * lam * (-Math.sin(t) * slope - Math.cos(t) * bend)) / slope ** 2;
    return [(wide * Math.cos(t)) / slope, xByT * turn, 0, slope * turn];
  }
  const [g, q] = winkelParts(lam, phi);
  const half = lam / 2;
  const cLam = (-Math.cos(phi) * Math.sin(half)) / 2;
  const cPhi = -Math.sin(phi) * Math.cos(half);
  const xLam = Math.cos(phi) * Math.cos(half) * g + 2 * Math.cos(phi) * Math.sin(half) * q * cLam;
  const xPhi = -2 * Math.sin(phi) * Math.sin(half) * g + 2 * Math.cos(phi) * Math.sin(half) * q * cPhi;
  const yLam = Math.sin(phi) * q * cLam;
  const yPhi = Math.cos(phi) * g + Math.sin(phi) * q * cPhi;
  return [(xLam + WINKEL_COS) / 2, xPhi / 2, yLam / 2, (yPhi + 1) / 2];
}

/** Tissot's ellipse at a place: the two singular values of the map's stretch there. */
export function ellipse(name: MapName, lonDeg: number, latDeg: number): Ellipse {
  const [xLam, b, yLam, d] = slopes(name, lonDeg, latDeg);
  const along = Math.cos(rad(latDeg));
  const [a, c] = [xLam / along, yLam / along];
  const even = Math.hypot((a + d) / 2, (c - b) / 2);
  const odd = Math.hypot((a - d) / 2, (c + b) / 2);
  const tilt = (Math.atan2(c - b, a + d) + Math.atan2(c + b, a - d)) / 2;
  return { long: even + odd, short: even - odd, tilt_deg: deg(tilt), area: a * d - b * c };
}

function checkPiece(piece: Piece): void {
  if (!(piece in OUTLINES)) throw new Error("the piece is Greenland, Africa, South America or Australia");
}

/** The coastline as seen from the piece's centre: distance and course from north, radians. */
function polar(piece: Piece): Point[][] {
  const [lam0, phi0] = radians(...HOME[piece]);
  return OUTLINES[piece].map((flat) =>
    Array.from({ length: flat.length / 2 }, (_, i): Point => {
      const [lam, phi] = [rad(flat[2 * i]) - lam0, rad(flat[2 * i + 1])];
      const east = Math.cos(phi) * Math.sin(lam);
      const north = Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lam);
      const up = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lam);
      return [Math.atan2(Math.hypot(east, north), up), Math.atan2(east, north)];
    }),
  );
}

const POLAR: Readonly<Record<Piece, Point[][]>> = {
  greenland: polar("greenland"),
  africa: polar("africa"),
  south_america: polar("south_america"),
  australia: polar("australia"),
};

/** The coastline with its centre at another place: every point keeps its distance and its course from
 *  there. Degrees; the longitude runs on past 180. */
export function moved(piece: Piece, lonDeg: number, latDeg: number): Point[][] {
  checkPiece(piece);
  const [south, north] = LAT_LIMITS[piece];
  if (!(Number.isFinite(lonDeg) && latDeg >= south && latDeg <= north)) {
    throw new Error(`the piece's centre lies between ${south} and ${north} degrees of latitude`);
  }
  const phi0 = rad(latDeg);
  return POLAR[piece].map((ring) =>
    ring.map(([far, course]): Point => {
      const up = Math.sin(phi0) * Math.cos(far) + Math.cos(phi0) * Math.sin(far) * Math.cos(course);
      const aside = Math.sin(far) * Math.sin(course);
      const ahead = Math.cos(phi0) * Math.cos(far) - Math.sin(phi0) * Math.sin(far) * Math.cos(course);
      return [lonDeg + deg(Math.atan2(aside, ahead)), deg(Math.asin(cut(up)))];
    }),
  );
}

/** How far east or west the piece's centre may go at a latitude before a part leaves the map's side. */
export function reachDeg(piece: Piece, latDeg: number): number {
  return 180 - Math.max(...moved(piece, 0, latDeg).flatMap((ring) => ring.map(([lon]) => Math.abs(lon))));
}

/** The piece's area on the ball, millions of km²: triangles from its centre to every stretch of coast. */
export function trueAreaKm2(piece: Piece): number {
  checkPiece(piece);
  const total = POLAR[piece].reduce((sum, ring) => {
    const excess = ring.reduce((so, [d1, c1], i) => {
      const [d2, c2] = ring[(i + 1) % ring.length];
      const both = Math.tan(d1 / 2) * Math.tan(d2 / 2);
      return so + 2 * Math.atan2(both * Math.sin(c2 - c1), 1 + both * Math.cos(c2 - c1));
    }, 0);
    return sum + Math.abs(excess);
  }, 0);
  return (total * EARTH_KM ** 2) / 1e6;
}

/** The area the piece takes up on the map, with the scale of the map's globe, millions of km². */
function drawnAreaKm2(name: MapName, piece: Piece, lonDeg: number, latDeg: number): number {
  const total = moved(piece, lonDeg, latDeg).reduce((sum, ring) => {
    const flat = ring.map(([lon, lat]) => project(name, lon, lat));
    const twice = flat.reduce((so, [x, y], i) => {
      const [u, v] = flat[(i + 1) % flat.length];
      return so + x * v - u * y;
    }, 0);
    return sum + Math.abs(twice) / 2;
  }, 0);
  return (total * EARTH_KM ** 2) / 1e6;
}

export function figures(name: MapName, piece: Piece, lonDeg: number, latDeg: number): WorldmapFigures {
  checkMap(name);
  const [real, drawn] = [trueAreaKm2(piece), drawnAreaKm2(name, piece, lonDeg, latDeg)];
  return {
    true_km2: real,
    drawn_km2: drawn,
    growth: drawn / real,
    africa_true: trueAreaKm2("africa") / real,
    africa_drawn: drawnAreaKm2(name, "africa", ...HOME.africa) / drawn,
    centre: ellipse(name, lonDeg, latDeg),
  };
}

/** Zurich to Los Angeles in `steps` equal steps, on the great circle and at one course. */
export function flight(steps: number): Flight {
  if (!(steps >= 1 && steps <= 1000)) throw new Error("a flight is drawn in 1 to 1000 steps");
  const [lam1, phi1] = radians(...ZURICH);
  const [lam2, phi2] = radians(...LOS_ANGELES);
  const half = Math.sin((phi2 - phi1) / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin((lam2 - lam1) / 2) ** 2;
  const arc = 2 * Math.asin(Math.sqrt(half));
  const [psi1, psi2] = [Math.asinh(Math.tan(phi1)), Math.asinh(Math.tan(phi2))];
  const course = Math.atan2(lam2 - lam1, psi2 - psi1);
  const shares = Array.from({ length: steps + 1 }, (_, i) => i / steps);
  return {
    great_km: arc * EARTH_KM,
    rhumb_km: Math.abs((phi2 - phi1) / Math.cos(course)) * EARTH_KM,
    great: shares.map((s): Point => {
      const [a, b] = [Math.sin((1 - s) * arc) / Math.sin(arc), Math.sin(s * arc) / Math.sin(arc)];
      const x = a * Math.cos(phi1) * Math.cos(lam1) + b * Math.cos(phi2) * Math.cos(lam2);
      const y = a * Math.cos(phi1) * Math.sin(lam1) + b * Math.cos(phi2) * Math.sin(lam2);
      const z = a * Math.sin(phi1) + b * Math.sin(phi2);
      return [deg(Math.atan2(y, x)), deg(Math.atan2(z, Math.hypot(x, y)))];
    }),
    rhumb: shares.map((s): Point => {
      const phi = phi1 + s * (phi2 - phi1);
      return [deg(lam1 + Math.tan(course) * (Math.asinh(Math.tan(phi)) - psi1)), deg(phi)];
    }),
  };
}

/** The place whose point on the sheet is nearest to `target`, by Newton's steps from `guess`: no step
 *  longer than half a radian, no latitude past 85 degrees, where Mercator's map runs off. */
export function unproject(name: MapName, target: Point, guess: Point): Point {
  let [lon, lat] = guess;
  for (let i = 0; i < 40; i += 1) {
    const [x, y] = project(name, lon, lat);
    const [a, b, c, d] = slopes(name, lon, lat);
    const [dx, dy] = [target[0] - x, target[1] - y];
    const area = a * d - b * c;
    const [dLam, dPhi] = [(d * dx - b * dy) / area, (a * dy - c * dx) / area];
    const short = Math.min(1, 0.5 / Math.max(Math.abs(dLam), Math.abs(dPhi), 1e-300));
    lon = Math.max(-180, Math.min(180, lon + deg(short * dLam)));
    lat = Math.max(-85, Math.min(85, lat + deg(short * dPhi)));
    if (Math.abs(dLam) + Math.abs(dPhi) < 1e-10) break;
  }
  return [lon, lat];
}

/** The place nearest to the one wished for at which the whole piece is still on the map. */
export function nearestPlace(piece: Piece, [lonDeg, latDeg]: Point): Point {
  const [south, north] = LAT_LIMITS[piece];
  const lat = Math.max(south, Math.min(north, latDeg));
  const reach = reachDeg(piece, lat);
  return [Math.max(-reach, Math.min(reach, lonDeg)), lat];
}
