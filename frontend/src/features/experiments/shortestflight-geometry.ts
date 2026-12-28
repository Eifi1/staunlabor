/**
 * Where a place lies on the two pictures of the page `shortestflight`: Mercator's map, turned so that the way's middle is in the
 * middle, and the globe seen from straight above a place. For the drawing alone: no number on the page comes from here, and the coasts
 * are the world map's (`worldmap-land.ts`, `simulate/worldmap-outlines.ts`; Natural Earth, public domain).
 */

import { mapHeight, type Point } from "./simulate/shortestflight";
import { OUTLINES } from "./simulate/worldmap-outlines";
import { LAND } from "./worldmap-land";

/** A place on the drawing, right and down. */
export type Spot = readonly [number, number];

/** The map's frame and the globe's middle and radius, in the drawing's units. */
export const MAP = { left: 8, top: 8, width: 216, height: 284 } as const;
export const GLOBE = { x: 396, y: 150, r: 141 } as const;

/** Units for a radian on the map: 240 degrees of longitude fill its width. */
const PER_RADIAN = MAP.width / ((240 * Math.PI) / 180);
const MIDDLE = { x: MAP.left + MAP.width / 2, y: MAP.top + MAP.height / 2 };
/** Mercator's map has no pole: nothing is drawn beyond this, outside the frame already. */
const MOST_DEG = 86;
/** How finely a coast is cut on the globe, and an arc along its edge, degrees. */
const CUT_DEG = 4;
const EDGE_DEG = 8;

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;
/** A longitude brought back to -180 to 180 degrees. */
const turned = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180;
const DISC =
  `M${GLOBE.x - GLOBE.r},${GLOBE.y}a${GLOBE.r},${GLOBE.r} 0 1 0 ${2 * GLOBE.r},0` +
  `a${GLOBE.r},${GLOBE.r} 0 1 0 ${-2 * GLOBE.r},0Z`;
const COASTS = [...LAND, ...Object.values(OUTLINES).flat()].map((flat) =>
  Array.from({ length: flat.length / 2 }, (_, i): Point => [flat[2 * i + 1], flat[2 * i]]),
);

export const pathOf = (spots: readonly Spot[]) =>
  spots.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");

/** A place on the map whose middle meridian is `middle`. */
export function onMap([lat, lon]: Point, middle: number): Spot {
  const height = mapHeight(Math.max(-MOST_DEG, Math.min(MOST_DEG, lat)));
  return [MIDDLE.x + rad(lon - middle) * PER_RADIAN, MIDDLE.y - height * PER_RADIAN];
}

/** The latitude at a height of the drawing on the map. */
export const mapLatitude = (y: number) => deg(Math.atan(Math.sinh((MIDDLE.y - y) / PER_RADIAN)));

/** The coasts on the map, the middle meridian Greenwich's, and how far to push them for another one: three times, side by side. */
export const MAP_COASTS = COASTS.map((ring) => `${pathOf(ring.map((place) => onMap(place, 0)))}Z`).join("");
export const mapShifts = (middle: number) => [-360, 0, 360].map((lon) => rad(lon - turned(middle)) * PER_RADIAN);

/** The map's lines every 30 degrees, about its middle meridian: they are the same for every way. */
export const MAP_LINES = [
  ...[-90, -60, -30, 0, 30, 60, 90].map((lon) => [onMap([-MOST_DEG, lon], 0), onMap([MOST_DEG, lon], 0)]),
  ...[-60, -30, 0, 30, 60].map((lat) => [onMap([lat, -120], 0), onMap([lat, 120], 0)]),
].map(pathOf);

/** A place seen from straight above `centre`: right, up and towards the eye, in radii of the globe. */
function seen([lat, lon]: Point, centre: Point): readonly [number, number, number] {
  const [phi, phi0, lam] = [rad(lat), rad(centre[0]), rad(lon - centre[1])];
  return [
    Math.cos(phi) * Math.sin(lam),
    Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lam),
    Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lam),
  ];
}

const spot = (x: number, y: number): Spot => [GLOBE.x + x * GLOBE.r, GLOBE.y - y * GLOBE.r];

/** A place on the globe, or null on its far side. */
export function onGlobe(place: Point, centre: Point): Spot | null {
  const [x, y, z] = seen(place, centre);
  return z >= -1e-9 ? spot(x, y) : null;
}

/** The latitude of the globe's place at a point of the drawing; beyond the edge, the edge's. */
export function globeLatitude([px, py]: Spot, centre: Point): number {
  const [x, y] = [(px - GLOBE.x) / GLOBE.r, (GLOBE.y - py) / GLOBE.r];
  const far = Math.max(1, Math.hypot(x, y));
  const up = y / far;
  const z = Math.sqrt(Math.max(0, 1 - (x / far) ** 2 - up ** 2));
  const phi0 = rad(centre[0]);
  return deg(Math.asin(Math.max(-1, Math.min(1, z * Math.sin(phi0) + up * Math.cos(phi0)))));
}

/** A line on the globe, its parts on the far side left out. */
export function globeLine(places: readonly Point[], centre: Point): string {
  let drawing = false;
  return places
    .map((place) => {
      const at = onGlobe(place, centre);
      const step = at ? `${drawing ? "L" : "M"}${at[0].toFixed(1)},${at[1].toFixed(1)}` : "";
      drawing = at !== null;
      return step;
    })
    .join("");
}

const every = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

/** The globe's lines every 30 degrees. */
export const globeLines = (centre: Point) =>
  [
    ...every(-180, 150, 30).map((lon) => every(-90, 90, 5).map((lat): Point => [lat, lon])),
    ...every(-60, 60, 30).map((lat) => every(-180, 180, 5).map((lon): Point => [lat, lon])),
  ]
    .map((line) => globeLine(line, centre))
    .join("");

/** Whether a place lies inside a coast, both on a flat sheet of degrees, as the coasts are cut. */
function inside(ring: readonly Point[], [lat, lon]: Point): boolean {
  return ring.reduce((within, [lat1, lon1], i) => {
    const [lat2, lon2] = ring[(i + 1) % ring.length];
    const crosses = lat1 > lat !== lat2 > lat && lon < lon1 + ((lat - lat1) / (lat2 - lat1)) * (lon2 - lon1);
    return crosses ? !within : within;
  }, false);
}

/** A coast on the globe, for the even-odd rule: what lies on the far side is pushed straight out to the edge, where the land is cut off.
 *  A coast round `behind`, the point opposite the eye, comes out inside out that way; the whole disc added turns it right again. */
function globeRing(ring: readonly Point[], centre: Point, behind: Point): string {
  const cut = ring.flatMap(([lat1, lon1], i) => {
    const [lat2, lon2] = ring[(i + 1) % ring.length];
    const parts = Math.max(1, Math.ceil(Math.hypot(lat2 - lat1, lon2 - lon1) / CUT_DEG));
    return every(0, parts - 1, 1).map((k): Point => [
      lat1 + (k / parts) * (lat2 - lat1),
      lon1 + (k / parts) * (lon2 - lon1),
    ]);
  });
  const views = cut.map((place) => seen(place, centre));
  if (views.every(([, , z]) => z < 0)) return "";
  const spots = views.flatMap(([x, y, z], i): Spot[] => {
    if (z >= 0) return [spot(x, y)];
    const [u, v, w] = views[(i + 1) % views.length];
    const from = Math.atan2(y, x);
    if (w >= 0) return [spot(Math.cos(from), Math.sin(from))];
    // Both behind: along the edge the short way round, or the chord between them would cut into the land in front.
    const turn = Math.atan2(x * v - y * u, x * u + y * v);
    const parts = Math.max(1, Math.ceil(Math.abs(deg(turn)) / EDGE_DEG));
    return every(0, parts - 1, 1).map((k) => {
      const angle = from + (k / parts) * turn;
      return spot(Math.cos(angle), Math.sin(angle));
    });
  });
  return `${pathOf(spots)}Z${inside(ring, behind) ? DISC : ""}`;
}

/** The land on the globe, to be filled by the even-odd rule. */
export function globeCoasts(centre: Point): string {
  const behind: Point = [-centre[0], turned(centre[1] + 180)];
  return COASTS.map((ring) => globeRing(ring, centre, behind)).join("");
}
