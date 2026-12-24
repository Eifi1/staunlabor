/**
 * The star that shifts, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/light_bending.py` — the turn of a ray
 * at the sun's rim, where the rays round the sun meet, a star's two pictures,
 * the seven stars of 1919 and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the star passes behind the sun sixty times a second and follows the
 * finger. Closed forms, no time steps. Not ported: the line through the seven
 * measured stars, which only a sentence and a check name. A change to the model
 * is made in Python first.
 */

export const GM_SUN = 1.32712440042e20;
export const SUN_RADIUS_M = 6.957e8;
export const LIGHT_M_S = 299_792_458.0;
export const AU_M = 149_597_870_700.0;
export const ARCSEC = (180 * 3600) / Math.PI;
export const LAWS = ["einstein", "newton"] as const;
export const SKIES = ["eclipse", "far"] as const;
export const MOST_MASS = 3.0;
export const MOST_AWAY_AU = 2000.0;
export const MOST_X = 6.0;
export const MOST_Y = 5.5;
export const SOURCE = 0.3;
export const SUN_AT = [0.438, -0.263] as const;
export const SUN_RADIUS_1919 = (15 + 47 / 60) / 50;
/** Number, east, north (units of 50′), the shift by Einstein and as measured, arcseconds. */
export const STARS_1919 = [
  [11, -1.261, -0.16, 0.32, 0.2],
  [10, 0.86, 1.321, 0.33, 0.32],
  [6, 0.587, 1.099, 0.4, 0.56],
  [5, -0.16, -1.107, 0.53, 0.54],
  [4, 0.334, 0.472, 0.75, 0.84],
  [2, 1.079, -0.328, 0.85, 0.97],
  [3, 0.348, 0.36, 0.88, 1.02],
] as const;

export type Law = (typeof LAWS)[number];
export type Sky = (typeof SKIES)[number];
export type Seen = "hidden" | "edge" | "one" | "two" | "ring";

/** The engine's `Setup`. */
export interface Setup {
  sky: Sky;
  law: Law;
  /** The sun's mass, 1 as it is; how far away one looks from in the far sky, AU. */
  mass: number;
  away_au: number;
  /** Where the reader's star would stand without the sun, sun's radii from its middle: right and up. */
  x: number;
  y: number;
}

/** The engine's `Star`: north up, east to the left, sun's radii and arcseconds. */
export interface Star {
  number: number;
  x: number;
  y: number;
  r: number;
  reckoned: number;
  measured: number;
}

/** The engine's `LensingFigures`. */
export interface LensingFigures {
  /** From where one looks, AU; `E`; the ring's radius `√E`, sun's radii. */
  from_au: number;
  pull: number;
  ring: number;
  /** How far out the star would stand, and its two pictures, sun's radii. */
  r: number;
  outer: number;
  inner: number;
  seen: Seen;
  /** How far the star seems shifted, the sun's radius and the ring's, a grazing ray's turn, arcseconds. */
  shift_arcsec: number;
  sun_arcsec: number;
  ring_arcsec: number;
  rim_arcsec: number;
  /** Where the ring first shows, AU; none without a mass. */
  focus_au: number | null;
}

/** `4GM/(c²R)`: how far a ray that grazes the sun is turned, arcseconds; by Newton half. */
export function rimArcsec(mass: number, law: Law): number {
  const full = ((4 * GM_SUN * mass) / (LIGHT_M_S * LIGHT_M_S * SUN_RADIUS_M)) * ARCSEC;
  return law === "einstein" ? full : full / 2;
}

/** `F = R/α`: where the rays that graze the sun meet behind it, AU; without a mass nowhere. */
function focusAu(mass: number, law: Law): number | null {
  return mass === 0 ? null : SUN_RADIUS_M / (rimArcsec(mass, law) / ARCSEC) / AU_M;
}

/** `R/D`: the sun's radius as seen from `awayAu`, arcseconds. */
function radiusArcsec(awayAu: number): number {
  return (SUN_RADIUS_M / (awayAu * AU_M)) * ARCSEC;
}

/** Where a star at `(x, y)` is seen, sun's radii: the outer picture and the one on the sun's other side. */
export function images(x: number, y: number, pull: number): [number, number, number, number] {
  const r = Math.hypot(x, y);
  const [ux, uy] = r > 0 ? [x / r, y / r] : [1, 0];
  const outer = (r + Math.sqrt(r * r + 4 * pull)) / 2;
  const inner = outer - r;
  return [outer * ux, outer * uy, -inner * ux, -inner * uy];
}

/** How high a ray that came in level at `b` sun's radii runs `zAu` behind the sun. */
export function ray(b: number, zAu: number, focus: number | null): number {
  return focus === null || zAu <= 0 ? b : b - zAu / (focus * b);
}

/** The seven stars of the 4-inch lens at Sobral. */
export function stars(): Star[] {
  return STARS_1919.map(([number, east, north, reckoned, measured]) => {
    const x = (SUN_AT[0] - east) / SUN_RADIUS_1919;
    const y = (north - SUN_AT[1]) / SUN_RADIUS_1919;
    return { number, x, y, r: Math.hypot(x, y), reckoned, measured };
  });
}

function checked({ sky, law, mass, away_au, x, y }: Setup): void {
  if (!SKIES.includes(sky)) throw new Error(`the sky is one of ${SKIES.join(", ")}`);
  if (!LAWS.includes(law)) throw new Error(`the law is one of ${LAWS.join(", ")}`);
  if (!(mass >= 0 && mass <= MOST_MASS)) throw new Error(`the mass is 0 to ${MOST_MASS} suns`);
  if (!(away_au >= 1 && away_au <= MOST_AWAY_AU)) throw new Error(`one looks from 1 to ${MOST_AWAY_AU} AU`);
  if (!(Math.abs(x) <= MOST_X && Math.abs(y) <= MOST_Y)) {
    throw new Error(`the star stands up to ${MOST_X} to the side and ${MOST_Y} up or down`);
  }
}

/** The engine's `_seen`: the star a point, the faraway thing a disc whose edge may show with its middle covered. */
function seenOf(sky: Sky, r: number, pull: number): Seen {
  const [outer, , inner] = images(r, 0, pull);
  if (outer < 1) return sky === "far" && images(r + SOURCE, 0, pull)[0] >= 1 ? "edge" : "hidden";
  if (Math.sqrt(pull) >= 1 && r < SOURCE) return "ring";
  return -inner >= 1 ? "two" : "one";
}

/** The page's numbers for one star. */
export function figures(setup: Setup): LensingFigures {
  checked(setup);
  const from = setup.sky === "eclipse" ? 1 : setup.away_au;
  const focus = focusAu(setup.mass, setup.law);
  const pull = focus === null ? 0 : from / focus;
  const r = Math.hypot(setup.x, setup.y);
  const [ox, oy, ix, iy] = images(setup.x, setup.y, pull);
  const outer = Math.hypot(ox, oy);
  const inner = Math.hypot(ix, iy);
  const ring = Math.sqrt(pull);
  const sun = radiusArcsec(from);
  return {
    from_au: from,
    pull,
    ring,
    r,
    outer,
    inner,
    seen: seenOf(setup.sky, r, pull),
    shift_arcsec: (outer - r) * sun,
    sun_arcsec: sun,
    ring_arcsec: ring * sun,
    rim_arcsec: rimArcsec(setup.mass, setup.law),
    focus_au: focus,
  };
}
