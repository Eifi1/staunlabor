/**
 * Venus as a crescent, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/venus_phases.py`, held to it by
 * `simulate.test.ts`.
 *
 * Why here: she goes round at sixty frames a second. No time loop: everything is closed form. Not ported: the page's start, which the
 * page takes from the defaults. A change to the model is made in Python first.
 */

const VENUS_GM = 108.21;
const EARTH_GM = 149.598;
const VENUS_YEAR_D = 224.701;
const EARTH_YEAR_D = 365.256;
const RADIUS_KM = 6051.8;
export const RATIO = VENUS_GM / EARTH_GM;
const SYNODIC_D = 1 / (1 / VENUS_YEAR_D - 1 / EARTH_YEAR_D);

export type World = "around" | "below" | "beyond";
export const WORLDS: readonly World[] = ["around", "below", "beyond"];
export const CENTRE: Readonly<Record<World, number>> = { around: 1, below: 0.55, beyond: 4 };
export const DAY: readonly [number, number] = [-292, 292];

/** The engine's `Setup`: the day, counted from the one on which Venus is nearest, and the picture of the world. */
export interface Setup {
  day: number;
  world: World;
}

/** The engine's `Sighting`: lengths in distances of the sun, angles in degrees, the disc in arcseconds. */
export interface Sighting {
  ahead: number;
  east: number;
  distance: number;
  lit_pct: number;
  diameter_as: number;
  from_sun_deg: number;
  area_as2: number;
}

/** What the engine's `Setup` refuses. */
function check({ day, world }: Setup): void {
  if (!(day >= DAY[0] && day <= DAY[1])) throw new Error(`the day is ${DAY[0]} to ${DAY[1]}`);
  if (!WORLDS.includes(world)) throw new Error("the circle is around, below or beyond the sun");
}

const degrees = (rad: number) => (rad * 180) / Math.PI;

/** Venus on that day in that picture of the world. */
export function moment(setup: Setup): Sighting {
  check(setup);
  const centre = CENTRE[setup.world];
  const angle = (2 * Math.PI * setup.day) / SYNODIC_D;
  const ahead = centre * (1 - RATIO * Math.cos(angle));
  const east = -centre * RATIO * Math.sin(angle);
  const distance = Math.hypot(ahead, east);
  const toSun = Math.hypot(1 - ahead, east);
  const lit = (1 + (east ** 2 - ahead * (1 - ahead)) / (distance * toSun)) / 2;
  const diameter = degrees((2 * RADIUS_KM) / ((distance / centre) * EARTH_GM * 1e6)) * 3600;
  return {
    ahead,
    east,
    distance,
    lit_pct: 100 * lit,
    diameter_as: diameter,
    from_sun_deg: degrees(Math.atan2(Math.abs(east), ahead)),
    area_as2: ((lit * Math.PI) / 4) * diameter ** 2,
  };
}

/** So many days before and after her nearest Venus stands farthest from the sun in the sky. */
export function widestDay(): number {
  return (Math.acos(RATIO) / (2 * Math.PI)) * SYNODIC_D;
}

/** So many days before and after her nearest the lit area is greatest, on a circle around the sun. */
export function brightestDay(): number {
  const distance = Math.sqrt(RATIO ** 2 + 3) - 2 * RATIO;
  return (Math.acos((1 + RATIO ** 2 - distance ** 2) / (2 * RATIO)) / (2 * Math.PI)) * SYNODIC_D;
}
