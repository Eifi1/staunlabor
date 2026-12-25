/**
 * The big moon on the horizon, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/moon_illusion.py`
 * — the moon's distance, width and height from the horizon to overhead, and what the visitor's own settings come to — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the slider moves the moon and the drawing follows at once, and the visitor's settings never leave the page.
 * Closed forms and a halving, no time loop. A change to the model is made in Python first.
 */

const MOON_KM = 1737.4;
const EARTH_KM = 6371;
const ARM_CM = 64;
export const ALTITUDE_DEG: readonly [number, number] = [0.25, 90];
export const DISTANCE_KM: readonly [number, number] = [356_400, 406_700];
export const SEEN_RATIO = 1.5;
/** The lower moon's width and where the upper one starts, in the drawing's units. */
export const ROUNDS: readonly (readonly [number, number])[] = [
  [44, 62],
  [48, 34],
  [40, 56],
  [46, 32],
  [42, 60],
  [50, 36],
  [41, 58],
  [47, 33],
];
const HALVINGS = 60;

/** The engine's `Moon`: how high the disc's middle is seen, degrees, and the distance from the earth's centre, km. */
export interface Moon {
  altitude_deg: number;
  distance_km: number;
}

/** The engine's `MoonFigures`. */
export interface MoonFigures {
  range_km: number;
  farther_pct: number;
  width_arcmin: number;
  narrower_pct: number;
  height_arcmin: number;
  flatter_pct: number;
  foot_deg: number;
  lift_arcmin: number;
  cover_mm: number;
}

/** The engine's `Moon.__post_init__`: the same bounds, the same refusals. */
function checkMoon({ altitude_deg, distance_km }: Moon): void {
  if (!(altitude_deg >= ALTITUDE_DEG[0] && altitude_deg <= ALTITUDE_DEG[1]))
    throw new Error("the moon stands 0.25 to 90 degrees high");
  if (!(distance_km >= DISTANCE_KM[0] && distance_km <= DISTANCE_KM[1]))
    throw new Error("the moon is 356400 to 406700 km away");
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function liftArcmin(seen: number): number {
  return 1 / Math.tan(radians(seen + 7.31 / (seen + 4.4)));
}

function rangeKm(distance: number, trueDeg: number): number {
  const h = radians(trueDeg);
  return Math.sqrt(distance ** 2 - (EARTH_KM * Math.cos(h)) ** 2) - EARTH_KM * Math.sin(h);
}

/** Where a point is seen that really stands at `trueDeg`. */
function seenDeg(trueDeg: number): number {
  let low = trueDeg - 0.01;
  let high = trueDeg + 1;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (middle - liftArcmin(middle) / 60 < trueDeg) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The page's numbers for one place of the moon. */
export function figures(moon: Moon): MoonFigures {
  checkMoon(moon);
  const lift = liftArcmin(moon.altitude_deg);
  const trueDeg = moon.altitude_deg - lift / 60;
  const away = rangeKm(moon.distance_km, trueDeg);
  const overhead = moon.distance_km - EARTH_KM;
  const half = Math.asin(MOON_KM / away);
  const width = 2 * degrees(half) * 60;
  const foot = seenDeg(trueDeg - degrees(half));
  const height = (seenDeg(trueDeg + degrees(half)) - foot) * 60;
  return {
    range_km: away,
    farther_pct: 100 * (away / overhead - 1),
    width_arcmin: width,
    narrower_pct: 100 * (1 - half / Math.asin(MOON_KM / overhead)),
    height_arcmin: height,
    flatter_pct: 100 * (1 - height / width),
    foot_deg: foot,
    lift_arcmin: lift,
    cover_mm: 2 * 10 * ARM_CM * Math.tan(half),
  };
}

/** How much wider the upper moon was set on average, per cent. */
export function meanPct(ratios: readonly number[]): number {
  if (!(ratios.length >= 1 && ratios.length <= ROUNDS.length)) throw new Error("one to eight settings are averaged");
  if (!ratios.every((ratio) => Number.isFinite(ratio) && ratio > 0))
    throw new Error("a setting is a ratio above naught");
  return 100 * (ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length - 1);
}
