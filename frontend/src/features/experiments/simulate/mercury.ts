/**
 * The day longer than the year, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/spin_orbit.py` (the day from noon to noon, the sun's
 * angle in the sky, where it stands still and how far it goes back), held to it by
 * `simulate.test.ts`. Kepler's equation is solved by `areas.ts`, as the engine's by
 * `kepler_areas.py`.
 *
 * Why here: the planet and the sun in its sky move frame by frame. Closed forms, no time loop. A
 * change to the model is made in Python first.
 */

import { helperAngle } from "./areas";

const TAU = 2 * Math.PI;
const DEG = 180 / Math.PI;
export const SUN_RADIUS_KM = 695_700.0;
export const AU_KM = 149_597_870.7;

/** The engine's `Planet`: a year, days; turns in it; the eccentricity; half the long axis, au. */
export interface Planet {
  year_d: number;
  turns: number;
  e: number;
  a_au: number;
}

export const PLANETS: Record<"mercury" | "venus" | "earth" | "mars", Planet> = {
  mercury: { year_d: 87.969, turns: 1.5, e: 0.2056, a_au: 0.3871 },
  venus: { year_d: 224.701, turns: (-224.701 * 24) / 5832.6, e: 0.0068, a_au: 0.7233 },
  earth: { year_d: 365.256, turns: (365.256 * 24) / 23.9345, e: 0.0167, a_au: 1.0 },
  mars: { year_d: 686.98, turns: (686.98 * 24) / 24.6229, e: 0.0935, a_au: 1.5237 },
};
export const BODIES = ["mercury", "venus"] as const;
export const PLACES = { noon: 0, east: -90.5, west: 90.5 } as const;
export const TURNS = [-2, 4] as const;
export const MOST_E = 0.4;
export const LAPS = 2;
export const HALVINGS = 60;

export type Body = (typeof BODIES)[number];
export type Place = keyof typeof PLACES;
export type Way = "west" | "east" | "loop" | "swing" | "still";

/** The engine's `Setup`: whose year and distance, turns in a year, the eccentricity, where one stands, the laps gone. */
export interface Setup {
  body: Body;
  turns: number;
  e: number;
  place: Place;
  laps: number;
}

/** The engine's `MercuryFigures`. */
export interface MercuryFigures {
  day_years: number | null;
  day_d: number | null;
  turn_d: number | null;
  way: Way;
  still_d: number | null;
  loop_deg: number | null;
  loop_d: number | null;
  thrice_d: number | null;
  twice: boolean;
  near_deg: number;
  far_deg: number;
  width_deg: number;
  angle_deg: number;
  x: number;
  y: number;
  looks_deg: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ body, turns, e, place, laps }: Setup): void {
  if (!BODIES.includes(body)) throw new Error("the orbit is Mercury's or Venus's");
  if (!(place in PLACES)) throw new Error("one stands where the sun is high, in the east or in the west");
  if (!(turns >= TURNS[0] && turns <= TURNS[1])) throw new Error("the planet turns -2 to 4 times a year");
  if (!(e >= 0 && e <= MOST_E)) throw new Error("the eccentricity is 0 to 0.4");
  if (!(laps >= 0 && laps <= LAPS)) throw new Error("the time is 0 to 2 laps");
}

/** From noon to noon, in years of the planet; `null` if it turns once a year. */
export function dayYears(turns: number): number | null {
  return turns === 1 ? null : 1 / Math.abs(turns - 1);
}

function trueAnomaly(e: number, angle: number): number {
  return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(angle / 2), Math.sqrt(1 - e) * Math.cos(angle / 2));
}

/** How often the planet has gone round the sun, by its direction, `laps` years after the farthest point. */
export function rounds(e: number, laps: number): number {
  const whole = Math.floor(laps - 0.5);
  const share = laps - 0.5 - whole;
  return whole + 0.5 + trueAnomaly(e, helperAngle(e, share)) / TAU;
}

/** The sun's angle from the highest point, west positive, not wound back to one round. */
export function sunAngleDeg(turns: number, e: number, place: Place, laps: number): number {
  return PLACES[place] + 360 * (turns * (laps - 0.5) - (rounds(e, laps) - 0.5));
}

function sunWidthDeg(body: Body, r: number): number {
  return 2 * DEG * Math.asin(SUN_RADIUS_KM / (r * PLANETS[body].a_au * AU_KM));
}

/** Kepler's helper angle where the planet goes round as fast as it turns, if it ever does. */
function stillAngle(turns: number, e: number): number | null {
  if (turns <= 0 || e === 0) return null;
  const cosine = (1 - Math.sqrt(Math.sqrt(1 - e * e) / turns)) / e;
  return cosine > -1 && cosine < 1 ? Math.acos(cosine) : null;
}

function wayOf(turns: number, e: number, still: number | null): Way {
  if (turns === 1) return e === 0 ? "still" : "swing";
  if (still !== null) return "loop";
  return turns > 1 ? "west" : "east";
}

/** The share of a year after the nearest point at which the sun is back where it was at it. */
function thirdPassage(turns: number, e: number, stillShare: number): number {
  let low = stillShare;
  let high = 0.5;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (turns * middle < rounds(e, 0.5 + middle) - 0.5) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The part of the figures round the places where the sun stands still. */
function loopOf(s: Setup): Pick<MercuryFigures, "still_d" | "loop_deg" | "loop_d" | "thrice_d" | "twice" | "way"> {
  const still = stillAngle(s.turns, s.e);
  const way = wayOf(s.turns, s.e, still);
  if (still === null) return { way, still_d: null, loop_deg: null, loop_d: null, thrice_d: null, twice: false };
  const year = PLANETS[s.body].year_d;
  const share = (still - s.e * Math.sin(still)) / TAU;
  const near = 720 * (trueAnomaly(s.e, still) / TAU - s.turns * share);
  const half = sunWidthDeg(s.body, 1 - s.e * Math.cos(still)) / 2;
  const below = PLACES.west - 90;
  const often = s.turns > 1;
  return {
    way,
    still_d: share * year,
    loop_deg: s.turns >= 1 ? near : near + 360 * (s.turns - 1),
    loop_d: (s.turns >= 1 ? 2 * share : 1 - 2 * share) * year,
    thrice_d: often ? 2 * thirdPassage(s.turns, s.e, share) * year : null,
    twice: often && near / 2 + half > below && below > half - near / 2,
  };
}

export function figures(s: Setup): MercuryFigures {
  checkSetup(s);
  const year = PLANETS[s.body].year_d;
  const day = dayYears(s.turns);
  const helper = helperAngle(s.e, s.laps - 0.5 - Math.floor(s.laps - 0.5));
  const angle = sunAngleDeg(s.turns, s.e, s.place, s.laps);
  const looks = (360 * rounds(s.e, s.laps) + angle) % 360;
  return {
    ...loopOf(s),
    day_years: day,
    day_d: day === null ? null : day * year,
    turn_d: s.turns === 0 ? null : year / Math.abs(s.turns),
    near_deg: sunWidthDeg(s.body, 1 - s.e),
    far_deg: sunWidthDeg(s.body, 1 + s.e),
    width_deg: sunWidthDeg(s.body, 1 - s.e * Math.cos(helper)),
    angle_deg: angle - 360 * Math.floor((angle + 180) / 360),
    x: Math.cos(helper) - s.e,
    y: Math.sqrt(1 - s.e ** 2) * Math.sin(helper),
    // As Python's `%`: from 0 up, whichever way the planet turns.
    looks_deg: looks < 0 ? looks + 360 : looks,
  };
}
