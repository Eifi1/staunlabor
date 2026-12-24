/**
 * The Moon that brakes the day, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lunar_recession.py` — the one store of
 * angular momentum, the earth's rate and the Moon's at every distance, the two
 * distances where they are equal, the distance over time and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: time runs through billions of years sixty times a second, and the
 * friction's slider draws the whole curve anew. Closed forms, no time steps
 * (the two meetings are bisected once). A change to the model is made in
 * Python first.
 */

export const GM_EARTH = 3.986004418e14;
export const GM_MOON = 4.902800118e12;
export const G = 6.6743e-11;
export const EQUATOR_M = 6_378_137.0;
export const EARTH_KM = 6371.0;
export const MOON_KM = 1737.15;
export const INERTIA_FACTOR = 0.3307;
export const TURN_S = 86164.0905;
export const DISTANCE_M = 384_399_000.0;
export const RATE_M_A = 0.0383;
export const YEAR_S = 365.25 * 86400;
export const YEAR_D = 365.256363;
export const ROCKS_GA = 0.62;
export const ROCKS_SHARE = 0.965;
export const ROCKS_FRICTION = 0.515;
export const MOON_AGE_GA = 4.425;
export const SUN_GA = 4.5;
export const FIRST_GA = -4.42;
export const LAST_GA = 16.0;
export const FRICTION = [0.2, 1.5] as const;
export const POWER = 2 / 13;

/** The engine's `Setup`: billions of years from now, and the friction as a share of today's. */
export interface Setup {
  at_ga: number;
  friction: number;
}

type State = "contact" | "past" | "today" | "future" | "locked";

/** The engine's `Figures`. */
export interface MoonbrakeFigures {
  state: State;
  distance_km: number;
  share: number;
  gap_km: number;
  turn_h: number;
  month_d: number;
  days_a_year: number;
  earth_share: number;
  recession_cm_a: number | null;
  longer_ms_cy: number | null;
  heat_tw: number | null;
  to_moon_tw: number | null;
  contact_ga: number;
  lock_ga: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ at_ga, friction }: Setup): void {
  if (!(at_ga >= FIRST_GA && at_ga <= LAST_GA)) {
    throw new Error(`the time runs from ${FIRST_GA} to ${LAST_GA} billion years from now`);
  }
  if (!(friction >= FRICTION[0] && friction <= FRICTION[1])) {
    throw new Error(`the friction is ${FRICTION[0]} to ${FRICTION[1]} times today's`);
  }
}

function inertia(): number {
  return ((INERTIA_FACTOR * GM_EARTH) / G) * EQUATOR_M ** 2;
}

function orbitL(a: number): number {
  const both = GM_EARTH + GM_MOON;
  return ((GM_EARTH * GM_MOON) / (both * G)) * Math.sqrt(both * a);
}

function totalL(): number {
  return (inertia() * 2 * Math.PI) / TURN_S + orbitL(DISTANCE_M);
}

/** How fast the earth turns with the Moon at `a` metres, rad/s. */
export function earthRate(a: number): number {
  return (totalL() - orbitL(a)) / inertia();
}

/** How fast the Moon goes round at `a` metres, rad/s. */
export function moonRate(a: number): number {
  return Math.sqrt((GM_EARTH + GM_MOON) / a ** 3);
}

function meeting(from: number, to: number): number {
  let [low, high] = [from, to];
  const ahead = earthRate(low) > moonRate(low);
  for (let i = 0; i < 100; i++) {
    const middle = (low + high) / 2;
    if (earthRate(middle) > moonRate(middle) === ahead) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The engine's `meetings()`, worked out once: the two distances, m, where one turn is one month. */
export const MEETINGS: readonly [number, number] = [meeting(1e7, 5e7), meeting(DISTANCE_M, 6e8)];

function spanGa(): number {
  return (POWER * DISTANCE_M) / RATE_M_A / 1e9;
}

function whenGa(a: number, friction: number): number {
  return (spanGa() * ((a / DISTANCE_M) ** (1 / POWER) - 1)) / friction;
}

/** The Moon's distance, m, at a time and friction. */
export function distanceM(s: Setup): number {
  checkSetup(s);
  const [near, far] = MEETINGS;
  const grown = 1 + (s.friction * s.at_ga) / spanGa();
  return grown <= 0 ? near : Math.min(far, Math.max(near, DISTANCE_M * grown ** POWER));
}

function stateOf(s: Setup, a: number): State {
  const [near, far] = MEETINGS;
  if (a <= near) return "contact";
  if (a >= far) return "locked";
  if (s.at_ga === 0) return "today";
  return s.at_ga < 0 ? "past" : "future";
}

type Rates = Pick<MoonbrakeFigures, "recession_cm_a" | "longer_ms_cy" | "heat_tw" | "to_moon_tw">;

/** What the friction does at `a`: nothing once turn and month are equal, and no word of the inner meeting. */
function ratesAt(state: State, a: number, friction: number): Rates {
  if (state === "contact") return { recession_cm_a: null, longer_ms_cy: null, heat_tw: null, to_moon_tw: null };
  if (state === "locked") return { recession_cm_a: 0, longer_ms_cy: 0, heat_tw: 0, to_moon_tw: 0 };
  const [spin, round] = [earthRate(a), moonRate(a)];
  const speed = friction * RATE_M_A * (DISTANCE_M / a) ** 5.5;
  const torque = ((orbitL(a) / 2) * speed) / a / YEAR_S;
  return {
    recession_cm_a: 100 * speed,
    longer_ms_cy: (((2 * Math.PI) / spin) * torque * 100 * YEAR_S * 1000) / (inertia() * spin),
    heat_tw: (torque * (spin - round)) / 1e12,
    to_moon_tw: (torque * round) / 1e12,
  };
}

/** The page's numbers at `s`. */
export function figures(s: Setup): MoonbrakeFigures {
  const a = distanceM(s);
  const [near, far] = MEETINGS;
  const state = stateOf(s, a);
  const [spin, round] = [earthRate(a), moonRate(a)];
  return {
    state,
    distance_km: a / 1000,
    share: a / DISTANCE_M,
    gap_km: a / 1000 - EARTH_KM - MOON_KM,
    turn_h: (2 * Math.PI) / spin / 3600,
    month_d: (2 * Math.PI) / round / 86400,
    days_a_year: (YEAR_D * 86400 * spin) / (2 * Math.PI) - 1,
    earth_share: (inertia() * spin) / totalL(),
    ...ratesAt(state, a, s.friction),
    contact_ga: whenGa(near, s.friction),
    lock_ga: whenGa(far, s.friction),
  };
}
