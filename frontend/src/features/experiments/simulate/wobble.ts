/**
 * The star that trembles, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/radial_velocity.py` — the page's four
 * planets, the star's place and speed on its own small path, the readings of
 * many nights with their errors, the best wave of a trial year, the search over
 * all years and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the star moves as the page runs, and the readings fall into line or
 * apart as the reader drags the trial year. No time loop: each speed follows
 * from the day. A change to the model is made in Python first.
 */

import { helperAngle } from "./areas";
import { draw } from "./hamming";

const TAU = 2 * Math.PI;
const GM_SUN = 1.32712440018e20;
const C_M_S = 299_792_458.0;
const AU_M = 149_597_870_700.0;
const DAY_S = 86_400.0;
const JUPITER_SUNS = 1 / 1047.348644;
export const JUPITER_EARTHS = 317.83;
/** Four dark lines of a star like the sun, nm. */
export const LINES_NM = [486.134, 518.362, 589.592, 656.281] as const;
export const GREEN = 1;

/** One reading's error, m/s. */
export type Instrument = "elodie" | "harps" | "espresso";
export const INSTRUMENTS: Readonly<Record<Instrument, number>> = { elodie: 13.0, harps: 0.97, espresso: 0.26 };

/** The bounds: the planet's mass, Jupiters; its year, days; the eccentricity; the error, m/s; the readings. */
export const MASS = [0.001, 20.0] as const;
export const PERIOD = [3.0, 5000.0] as const;
export const MOST_E = 0.95;
export const ERROR = [0.05, 100.0] as const;
export const MOST_NIGHTS = 600;
export const LEAST_NIGHTS = 5;
const A_LAP = 20;
/** The longest and the shortest trial year, in gaps between two readings. */
export const SPAN_GAPS = 60;
export const SHORTEST_GAPS = 2;
const FINENESS = 8;
const CLOSER = 41;
/** A wave counts as found once noise alone would bring one with at most this chance. */
export const FALSE_ALARM = 0.001;
const EXHIBIT_SEED = 18;

/** The engine's `Pair`. */
export interface Pair {
  star_mass: number;
  mass: number;
  period_days: number;
  eccentricity: number;
  omega_deg: number;
  incline_deg: number;
  error_m_s: number;
}

/** The engine's `WobbleFigures`. */
export interface WobbleFigures {
  speed_m_s: number;
  shift_pm: number;
  least_mass: number;
  distance_au: number;
  star_path_km: number;
  planet_km_s: number;
  gap: number;
  needed: number | null;
  wait_years: number | null;
}

/** The engine's `Wave`: `middle + cosine·cos(2πt/P) + sine·sin(2πt/P)`. */
export interface Wave {
  period_days: number;
  middle: number;
  cosine: number;
  sine: number;
  height: number;
  strength: number;
  spread: number;
}

/** A reading: its day, and the speed read, m/s. */
export type Reading = readonly [number, number];

/** The page's planets: the star's mass, the planet's, its year, eccentricity, ω and i. */
export type WorldName = "pegasi" | "hd80606" | "jupiter" | "earth";
const WORLDS: Readonly<Record<WorldName, readonly [number, number, number, number, number, number]>> = {
  pegasi: [1.07, 0.61, 4.2307966, 0.0, 0.0, 49.8],
  hd80606: [1.05, 4.1641, 111.436765, 0.93183, -58.887, 89.24],
  jupiter: [1.0, 1.0, 4332.59, 0.0489, 0.0, 90.0],
  earth: [1.0, 1 / JUPITER_EARTHS, 365.256, 0.0167, 0.0, 90.0],
};
export const WORLD_NAMES = Object.keys(WORLDS) as readonly WorldName[];

const radians = (deg: number) => (deg * Math.PI) / 180;
const inside = (v: number, [lo, hi]: readonly [number, number]) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Pair.__post_init__`: the same bounds, the same refusals. */
function checkPair(p: Pair): void {
  if (!inside(p.star_mass, [0.05, 5])) throw new Error("a star has 0.05 to 5 times the sun's mass");
  if (!inside(p.mass, MASS)) throw new Error(`a planet has ${MASS[0]} to ${MASS[1]} times Jupiter's mass`);
  if (!inside(p.period_days, PERIOD)) throw new Error(`a year lasts ${PERIOD[0]} to ${PERIOD[1]} days`);
  if (!inside(p.eccentricity, [0, MOST_E])) throw new Error(`the eccentricity is 0 to ${MOST_E}`);
  if (!inside(p.omega_deg, [-360, 360])) throw new Error("the nearest point lies at −360 to 360°");
  if (!inside(p.incline_deg, [0, 90])) throw new Error("the path is tilted by 0 to 90°");
  if (!inside(p.error_m_s, ERROR)) throw new Error(`a reading's error is ${ERROR[0]} to ${ERROR[1]} m/s`);
}

export function world(name: WorldName, errorMS: number): Pair {
  const [star_mass, mass, period_days, eccentricity, omega_deg, incline_deg] = WORLDS[name];
  return { star_mass, mass, period_days, eccentricity, omega_deg, incline_deg, error_m_s: errorMS };
}

const planetSuns = (p: Pair) => p.mass * JUPITER_SUNS;

function axisM(p: Pair): number {
  const gm = GM_SUN * (p.star_mass + planetSuns(p));
  return (gm * ((p.period_days * DAY_S) / TAU) ** 2) ** (1 / 3);
}

/** `(2πG·M☉/P)^{1/3}`, m/s. */
const turning = (periodDays: number) => ((TAU * GM_SUN) / (periodDays * DAY_S)) ** (1 / 3);

function semiAmplitude(p: Pair): number {
  const whole = p.star_mass + planetSuns(p);
  const seen = planetSuns(p) * Math.sin(radians(p.incline_deg));
  return (turning(p.period_days) * seen) / whole ** (2 / 3) / Math.sqrt(1 - p.eccentricity ** 2);
}

/** `m·sin i` of a planet on a circle whose star goes at `speedMS`, in Jupiters. */
export function leastMass(starMass: number, speedMS: number, periodDays: number): number {
  return ((speedMS / turning(periodDays)) * starMass ** (2 / 3)) / JUPITER_SUNS;
}

/** How far round from the nearest point, `days` after it. */
function angleAt(p: Pair, days: number): number {
  const laps = days / p.period_days;
  const half = helperAngle(p.eccentricity, laps - Math.floor(laps)) / 2;
  const e = p.eccentricity;
  return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(half), Math.sqrt(1 - e) * Math.cos(half));
}

/** Where the star stands from the common centre as seen from above its path: across the line of
 *  sight and away from us, in half long axes of its own path. The planet stands opposite. */
export function place(p: Pair, days: number): readonly [number, number] {
  const angle = angleAt(p, days);
  const e = p.eccentricity;
  const r = (1 - e * e) / (1 + e * Math.cos(angle));
  const turned = angle + radians(p.omega_deg);
  return [r * Math.cos(turned), r * Math.sin(turned)];
}

/** How fast the star goes away from us, `days` after the nearest point, m/s. */
export function velocity(p: Pair, days: number): number {
  const [across, away] = place(p, days);
  const lean = p.eccentricity * Math.cos(radians(p.omega_deg));
  return semiAmplitude(p) * (across / Math.hypot(across, away) + lean);
}

/** How far a line at `nm` moves to the red for a star going away at `speedMS`. */
export function shiftNm(nm: number, speedMS: number): number {
  return (nm * speedMS) / C_M_S;
}

/** The nights from one reading to the next. */
export function gapNights(p: Pair): number {
  return Math.max(1, Math.floor(p.period_days / A_LAP + 0.5));
}

export function readings(p: Pair, nights: number, seed: number = EXHIBIT_SEED): readonly Reading[] {
  if (!inside(nights, [0, MOST_NIGHTS])) throw new Error(`0 to ${MOST_NIGHTS} nights are measured`);
  const gap = gapNights(p);
  return Array.from({ length: nights }, (_, k) => {
    const bell = Math.sqrt(-2 * Math.log(1 - draw(seed, 2 * k))) * Math.cos(TAU * draw(seed, 2 * k + 1));
    return [k * gap, velocity(p, k * gap) + p.error_m_s * bell] as const;
  });
}

/** The sums a wave's least squares needs, about the readings' means, one reading at a time. */
class Sums {
  n = 0;
  c = 0;
  s = 0;
  v = 0;
  vv = 0;
  private cc = 0;
  private ss = 0;
  private cs = 0;
  private cv = 0;
  private sv = 0;

  add(turn: number, v: number): void {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    this.n += 1;
    const [dc, ds, dv] = [c - this.c, s - this.s, v - this.v];
    this.c += dc / this.n;
    this.s += ds / this.n;
    this.v += dv / this.n;
    this.cc += dc * (c - this.c);
    this.ss += ds * (s - this.s);
    this.cs += dc * (s - this.s);
    this.cv += dc * (v - this.v);
    this.sv += ds * (v - this.v);
    this.vv += dv * (v - this.v);
  }

  /** The wave's two parts and what they take off the sum of squares. */
  solved(): readonly [number, number, number] {
    const det = this.cc * this.ss - this.cs * this.cs;
    if (det <= 1e-9 * this.n * this.n) return [0, 0, 0];
    const a = (this.cv * this.ss - this.sv * this.cs) / det;
    const b = (this.sv * this.cc - this.cv * this.cs) / det;
    return [a, b, Math.max(0, a * this.cv + b * this.sv)];
  }
}

/** The best wave of `periodDays` through the readings; flat with fewer than `LEAST_NIGHTS`. */
export function fit(read: readonly Reading[], periodDays: number, errorMS: number): Wave {
  if (!(Number.isFinite(periodDays) && periodDays > 0)) throw new Error("a trial year is longer than naught");
  const sums = new Sums();
  for (const [day, v] of read) sums.add((TAU * day) / periodDays, v);
  if (sums.n < LEAST_NIGHTS) {
    return { period_days: periodDays, middle: sums.v, cosine: 0, sine: 0, height: 0, strength: 0, spread: 0 };
  }
  const [a, b, less] = sums.solved();
  return {
    period_days: periodDays,
    middle: sums.v - a * sums.c - b * sums.s,
    cosine: a,
    sine: b,
    height: Math.hypot(a, b),
    strength: less / (2 * errorMS ** 2),
    spread: Math.sqrt(Math.max(0, sums.vv - less) / (sums.n - 3)) / errorMS,
  };
}

const longest = (nights: number) => Math.max(LEAST_NIGHTS - 1, Math.min(SPAN_GAPS, nights - 1));
const steps = (nights: number) =>
  Math.ceil(FINENESS * Math.max(nights, LEAST_NIGHTS) * (1 / SHORTEST_GAPS - 1 / longest(nights)));

/** At most this often noise alone brings so strong a wave somewhere among the years tried. */
export function chance(strength: number, nights: number): number {
  return Math.min(1, (steps(nights) + CLOSER) * Math.exp(-strength));
}

/** The strongest wave among all the years tried. */
export function search(read: readonly Reading[], gap: number, errorMS: number): Wave {
  const [slowest, fastest] = [1 / (longest(read.length) * gap), 1 / (SHORTEST_GAPS * gap)];
  const count = steps(read.length);
  const step = (fastest - slowest) / (count - 1);
  const strongest = (rates: readonly number[]): number => {
    let [best, top] = [rates[0], -1];
    for (const rate of rates) {
      const { strength } = fit(read, 1 / rate, errorMS);
      if (strength > top) [best, top] = [rate, strength];
    }
    return best;
  };
  const near = strongest(Array.from({ length: count }, (_, k) => slowest + step * k));
  const half = (CLOSER - 1) / 2;
  const closer = Array.from({ length: CLOSER }, (_, k) =>
    Math.min(fastest, Math.max(slowest, near + (step * (k - half)) / half)),
  );
  return fit(read, 1 / strongest(closer), errorMS);
}

function neededNights(p: Pair): number | null {
  const gap = gapNights(p);
  const sums = new Sums();
  for (let k = 0; k < MOST_NIGHTS; k += 1) {
    sums.add((TAU * k * gap) / p.period_days, velocity(p, k * gap));
    if (sums.n < LEAST_NIGHTS || k * gap < p.period_days) continue;
    if (chance(sums.solved()[2] / (2 * p.error_m_s ** 2), sums.n) <= FALSE_ALARM) return sums.n;
  }
  return null;
}

export function figures(p: Pair): WobbleFigures {
  checkPair(p);
  const axis = axisM(p);
  const share = planetSuns(p) / (p.star_mass + planetSuns(p));
  const speed = semiAmplitude(p);
  const gap = gapNights(p);
  const needed = neededNights(p);
  return {
    speed_m_s: speed,
    shift_pm: 1000 * shiftNm(LINES_NM[GREEN], speed),
    least_mass: p.mass * Math.sin(radians(p.incline_deg)),
    distance_au: axis / AU_M,
    star_path_km: (axis * share) / 1000,
    planet_km_s: (TAU * axis * (1 - share)) / (p.period_days * DAY_S) / 1000,
    gap,
    needed,
    wait_years: needed === null ? null : ((needed - 1) * gap) / 365.25,
  };
}
