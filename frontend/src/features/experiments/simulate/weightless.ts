/**
 * To float is to fall, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/free_fall_cabins.py` (gravity at a height, the
 * aeroplane's flight in its three phases, the speed of an orbit, the small rest beside the
 * station's middle and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the cabin's height, speed and acceleration, and the scale, the
 * arrows and the chart follow at once. Closed forms, no time loop. Not ported: nothing; the
 * page's start comes with the defaults. A change to the model is made in Python first.
 */

export const GM = 3.986004418e14;
export const EARTH_RADIUS_M = 6.371e6;
export const G0 = 9.80665;
export const PERSON_KG = 70.0;
export const PULL_UP = 1.8;
export const FLOATS_KG = 0.05;
export const DRIFT_S = 60.0;
export const TENTH = 0.1;
export const CABINS = ["lift", "plane", "station"] as const;
export const MOST_UP = 3.0;
export const CLIMBS_M_S = [20.0, 150.0] as const;
export const MOST_HEIGHT_KM = 2000.0;
export const MOST_SPEED_KM_S = 9.0;

export type Cabin = (typeof CABINS)[number];
export type Phase = "pull_up" | "arc" | "pull_out";

/** The engine's `Setup`: the cabin, and what each of the three is set to. */
export interface Setup {
  cabin: Cabin;
  accel_m_s2: number;
  climb_m_s: number;
  second: number;
  height_km: number;
  speed_km_s: number;
}

/** The engine's `CabinFigures`. */
export interface CabinFigures {
  gravity: number;
  gravity_share: number;
  falling: number;
  tenth_km: number;
  push: number;
  scale_kg: number;
  floats: boolean;
  fall_m: number;
  circle_km_s: number;
  lap_min: number;
  tide_ug: number;
  drift_mm: number;
  phase: Phase;
  arc_s: number;
  flight_s: number;
  height_m: number;
  top_m: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

export function gravity(heightM: number): number {
  if (!(Number.isFinite(heightM) && heightM >= 0)) throw new Error("a height is naught or more");
  return GM / (EARTH_RADIUS_M + heightM) ** 2;
}

function pullS(climb: number): number {
  return climb / ((PULL_UP - 1) * gravity(0));
}

function arcS(climb: number): number {
  return (2 * climb) / gravity(0);
}

export function flightS(climb: number): number {
  return 2 * pullS(climb) + arcS(climb);
}

/** The aeroplane `second` into its flight: the phase, how fast it gathers speed downwards, its height. */
export function flight(climb: number, second: number): [Phase, number, number] {
  const g = gravity(0);
  const up = (PULL_UP - 1) * g;
  const pull = pullS(climb);
  const arc = arcS(climb);
  const begins = (up * pull ** 2) / 2;
  if (second < pull) return ["pull_up", -up, (up * second ** 2) / 2];
  if (second < pull + arc) {
    const t = second - pull;
    return ["arc", g, begins + climb * t - (g * t ** 2) / 2];
  }
  const t = second - pull - arc;
  return ["pull_out", -up, begins - climb * t + (up * t ** 2) / 2];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!CABINS.includes(s.cabin)) throw new Error(`the cabin is one of ${CABINS.join(", ")}`);
  if (!within(s.accel_m_s2, -MOST_UP, gravity(0))) {
    throw new Error(`the lift gathers speed from ${MOST_UP} m/s² upwards to free fall`);
  }
  if (!within(s.climb_m_s, CLIMBS_M_S[0], CLIMBS_M_S[1])) {
    throw new Error("the aeroplane climbs with 20 to 150 m/s as its arc begins");
  }
  if (!within(s.second, 0, flightS(s.climb_m_s))) throw new Error("the second shown lies within the flight");
  if (!within(s.height_km, 0, MOST_HEIGHT_KM)) throw new Error("the rail runs 0 to 2000 km up");
  if (!within(s.speed_km_s, 0, MOST_SPEED_KM_S)) throw new Error("the cabin goes 0 to 9 km/s along the rail");
}

function circleMS(heightM: number): number {
  return Math.sqrt(GM / (EARTH_RADIUS_M + heightM));
}

function tidePerMetre(heightM: number): number {
  return (3 * GM) / (EARTH_RADIUS_M + heightM) ** 3;
}

function driftMm(heightM: number): number {
  const turn = DRIFT_S * Math.sqrt(GM / (EARTH_RADIUS_M + heightM) ** 3);
  return 1000 * 3 * (1 - Math.cos(turn));
}

export function figures(s: Setup): CabinFigures {
  checkSetup(s);
  const g = gravity(s.cabin === "station" ? 1000 * s.height_km : 0);
  const rail = EARTH_RADIUS_M + 1000 * s.height_km;
  const [phase, planeA, planeH] = flight(s.climb_m_s, s.second);
  const falling = { lift: s.accel_m_s2, plane: planeA, station: (1000 * s.speed_km_s) ** 2 / rail }[s.cabin];
  const push = (g - falling) / gravity(0);
  const circle = circleMS(1000 * s.height_km);
  return {
    gravity: g,
    gravity_share: g / gravity(0),
    falling,
    tenth_km: (EARTH_RADIUS_M * (1 / Math.sqrt(TENTH) - 1)) / 1000,
    push,
    scale_kg: PERSON_KG * push,
    floats: Math.abs(PERSON_KG * push) < FLOATS_KG,
    fall_m: falling / 2,
    circle_km_s: circle / 1000,
    lap_min: (2 * Math.PI * rail) / circle / 60,
    tide_ug: (1e6 * tidePerMetre(1000 * s.height_km)) / G0,
    drift_mm: driftMm(1000 * s.height_km),
    phase,
    arc_s: arcS(s.climb_m_s),
    flight_s: flightS(s.climb_m_s),
    height_m: planeH,
    top_m: flight(s.climb_m_s, flightS(s.climb_m_s) / 2)[2],
  };
}
