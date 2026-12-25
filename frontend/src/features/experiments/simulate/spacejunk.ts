/**
 * Junk that makes junk, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/debris_cascade.py` (Kessler and Anz-Meador's two-particle box: the satellites
 * kept at their number, the fragments of their collisions, the air that brings them down), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the years run while the reader launches, removes and smashes satellites, and the drawing, the figures and
 * the curve follow at once. Not ported: the page's start, which comes with the defaults. A change to the model is made
 * in Python first.
 */

export type Fleet = "all_1999" | "payloads_1999" | "all_2025";

/** The engine's `Objects`: heavy fragments of a breakup, their mass over area, kg/m², the two cross-sections, m². */
interface Objects {
  pieces: number;
  load_kg_m2: number;
  hit_m2: number;
  meet_m2: number;
}

export const FLEETS: Record<Fleet, Objects> = {
  all_1999: { pieces: 90.0, load_kg_m2: 125.0, hit_m2: 14.0, meet_m2: 53.0 },
  payloads_1999: { pieces: 90.0, load_kg_m2: 125.0, hit_m2: 4.9, meet_m2: 18.6 },
  all_2025: { pieces: 112.0, load_kg_m2: 102.0, hit_m2: 18.0, meet_m2: 60.0 },
};
export const SPEED_M_S = 7500.0;
export const DRAG = 2.2;
export const OVAL = 1.1;
export const EARTH_M = 6.371e6;
export const MU = 3.986004e14;
export const YEAR_S = 365.25 * 86400.0;
export const BAND_KM = 100.0;
export const AIR_FROM_KM = 500.0;
export const AIR_STEP_KM = 50.0;
export const AIR_KG_M3 = [
  5.215e-13, 2.384e-13, 1.137e-13, 5.712e-14, 3.07e-14, 1.788e-14, 1.136e-14, 7.824e-15, 5.759e-15, 4.453e-15,
  3.561e-15,
] as const;
export const ALTITUDE_KM = [500.0, 1000.0] as const;
export const SATELLITES = [0, 20_000] as const;
export const FRAGMENTS = [0.0, 2000.0] as const;
export const YEARS = 1000.0;
export const CHANCE_YEARS = 10.0;

/** The engine's `Shell`: the band's lower edge, km, the satellites kept in it, the fragments now, which objects. */
export interface Shell {
  altitude_km: number;
  satellites: number;
  fragments: number;
  fleet: Fleet;
}

/** The engine's `ShellFigures`. */
export interface ShellFigures {
  air_mg_km3: number;
  lifetime_years: number;
  critical: number;
  offspring: number;
  change_per_year: number;
  ceiling: number | null;
  collisions_per_year: number;
  chance: number;
  double_years: number | null;
  in_1000_years: number;
}

/** The engine's `Shell.__post_init__`: the same bounds, the same refusals. */
function checkShell(s: Shell): void {
  if (!(s.altitude_km >= ALTITUDE_KM[0] && s.altitude_km <= ALTITUDE_KM[1])) {
    throw new Error("the band lies 500 to 1000 km up");
  }
  if (!(s.satellites >= SATELLITES[0] && s.satellites <= SATELLITES[1])) {
    throw new Error("the band holds 0 to 20000 satellites");
  }
  if (!(Number.isFinite(s.fragments) && s.fragments >= 0)) {
    throw new Error("the fragments are a number, naught or more");
  }
  if (!(s.fleet in FLEETS)) {
    throw new Error("the objects are those of 1999, with or without rocket stages, or of 2025");
  }
}

function airKgM3(altitudeKm: number): number {
  const place = (altitudeKm - AIR_FROM_KM) / AIR_STEP_KM;
  const row = Math.min(Math.trunc(place), AIR_KG_M3.length - 2);
  const share = place - row;
  return AIR_KG_M3[row] ** (1 - share) * AIR_KG_M3[row + 1] ** share;
}

function lifetimeS(altitudeKm: number, objects: Objects): number {
  const a = EARTH_M + 1000 * altitudeKm;
  const sinking = (a * airKgM3(altitudeKm) * DRAG * Math.sqrt(MU / a)) / objects.load_kg_m2;
  return (OVAL * 1000 * BAND_KM) / sinking;
}

function sweep(altitudeKm: number): number {
  const a = EARTH_M + 1000 * altitudeKm;
  return SPEED_M_S / (4 * Math.PI * a * a * 1000 * BAND_KM);
}

export function critical(altitudeKm: number, fleet: Fleet): number {
  const objects = FLEETS[fleet];
  return 1 / (objects.pieces * sweep(altitudeKm) * objects.hit_m2 * lifetimeS(altitudeKm, objects));
}

/** What comes from the satellites alone a year, and the fragments' breeding less their coming down, a year. */
function rates(s: Shell): [number, number] {
  const objects = FLEETS[s.fleet];
  const yearly = objects.pieces * sweep(s.altitude_km) * YEAR_S;
  const source = yearly * objects.meet_m2 * s.satellites ** 2;
  const growth = yearly * objects.hit_m2 * s.satellites - YEAR_S / lifetimeS(s.altitude_km, objects);
  return [source, growth];
}

export function fragmentsAfter(s: Shell, years: number): number {
  checkShell(s);
  if (!(years >= 0 && years <= YEARS)) throw new Error("the page runs 0 to 1000 years");
  const [source, growth] = rates(s);
  const gained = growth !== 0 ? Math.expm1(growth * years) / growth : years;
  return s.fragments * Math.exp(growth * years) + source * gained;
}

function doubleYears(s: Shell, change: number): number | null {
  const [source, growth] = rates(s);
  if (s.fragments === 0 || change <= 0) return null;
  if (growth === 0) return s.fragments / source;
  const ratio = 1 + (growth * s.fragments) / change;
  return ratio > 0 ? Math.log(ratio) / growth : null;
}

export function figures(s: Shell): ShellFigures {
  checkShell(s);
  const objects = FLEETS[s.fleet];
  const [source, growth] = rates(s);
  const change = source + growth * s.fragments;
  const n = s.satellites;
  const met = (objects.meet_m2 * n * n) / 2 + objects.hit_m2 * n * s.fragments;
  const collisions = sweep(s.altitude_km) * YEAR_S * met;
  const most = critical(s.altitude_km, s.fleet);
  return {
    air_mg_km3: airKgM3(s.altitude_km) * 1e15,
    lifetime_years: lifetimeS(s.altitude_km, objects) / YEAR_S,
    critical: most,
    offspring: n / most,
    change_per_year: change,
    ceiling: growth < 0 ? -source / growth : null,
    collisions_per_year: collisions,
    chance: -Math.expm1(-collisions * CHANCE_YEARS),
    double_years: doubleYears(s, change),
    in_1000_years: fragmentsAfter(s, YEARS),
  };
}
