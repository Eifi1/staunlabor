/**
 * Newton's cannon, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/newton_cannon.py` (the engine's module
 * is not called `orbit`, which the engine's barrel already exports, the hanging
 * sphere's), held to it by `simulate.test.ts`.
 *
 * The ball flies as the reader watches, so there is no route: the page steps
 * the flight a second at a time, some hundreds of steps a frame at the fastest
 * time-lapse, and the marks, the circle's lap and the picture's far side are
 * the closed forms here. A change to the physics is made in Python first.
 */

import { roundHalfEven } from "./python";

export const GM_M3_S2 = 3.986004418e14;
export const EARTH_RADIUS_M = 6.371e6;
export const STEP_S = 1.0;
export const SAMPLE_EVERY = 30;
export const MAX_S = 172_800.0;
export const FAR_M = 6 * EARTH_RADIUS_M;
export const MAX_HEIGHT_M = 2_000e3;
export const MAX_SPEED_M_S = 15_000.0;
export const GROUND_SLACK_M = 1e-3;
export const LANDING_HALVINGS = 40;

/** (x, y, ẋ, ẏ): m and m/s, the Earth's centre at the origin, the mountain's
 *  top on the y axis and the shot along x. */
export type State = [number, number, number, number];

/** The engine's `Cannon`: the mountain's height and the shot's speed, fired level. */
export interface Cannon {
  height_m: number;
  speed_m_s: number;
}

/** The engine's bounds, as the engine words them; null for a cannon it takes. */
export function refusal(c: Cannon): string | null {
  if (!(c.height_m >= 0 && c.height_m <= MAX_HEIGHT_M)) return "height";
  if (!(c.speed_m_s >= 0 && c.speed_m_s <= MAX_SPEED_M_S)) return "speed";
  return null;
}

/** The mountain's top, from the Earth's centre. */
export const radiusM = (c: Cannon) => EARTH_RADIUS_M + c.height_m;

/** The speed that keeps the ball on a circle at `heightM`. */
export const circularSpeedMS = (heightM: number) => Math.sqrt(GM_M3_S2 / (EARTH_RADIUS_M + heightM));

/** The least speed from which the ball never comes back: √2 times the circle's. */
export const escapeSpeedMS = (heightM: number) => Math.sqrt((2 * GM_M3_S2) / (EARTH_RADIUS_M + heightM));

/** One lap of the circle at `heightM`. */
export function circularPeriodS(heightM: number): number {
  const r = EARTH_RADIUS_M + heightM;
  return 2 * Math.PI * Math.sqrt(r ** 3 / GM_M3_S2);
}

/** The least level speed that does not land. */
export function grazingSpeedMS(heightM: number): number {
  const r = EARTH_RADIUS_M + heightM;
  return Math.sqrt((2 * GM_M3_S2 * EARTH_RADIUS_M) / (r * (r + EARTH_RADIUS_M)));
}

/** The path's other apsis, from the Earth's centre; null once the ball does
 *  not come back. */
export function farSideM(c: Cannon): number | null {
  const r = radiusM(c);
  const v = c.speed_m_s;
  const rest = 2 * GM_M3_S2 - r * v * v;
  if (rest <= 0) return null;
  return (r * r * v * v) / rest;
}

/** One lap of the path, Kepler's third law on its semi-major axis; null once
 *  the ball does not come back. */
export function periodS(c: Cannon): number | null {
  const far = farSideM(c);
  if (far === null) return null;
  const a = (radiusM(c) + far) / 2;
  return 2 * Math.PI * Math.sqrt(a ** 3 / GM_M3_S2);
}

/** ½v² − GM/r per kilogram. */
export function energyPerKg(y: State): number {
  const [x, z, vx, vz] = y;
  return 0.5 * (vx * vx + vz * vz) - GM_M3_S2 / Math.hypot(x, z);
}

/** x·ẏ − y·ẋ, m²/s. */
export function angularMomentumPerKg(y: State): number {
  const [x, z, vx, vz] = y;
  return x * vz - z * vx;
}

export const start = (c: Cannon): State => [0.0, radiusM(c), c.speed_m_s, 0.0];

function rates(y: State): State {
  const [x, z, vx, vz] = y;
  const r2 = x * x + z * z;
  const pull = -GM_M3_S2 / (r2 * Math.sqrt(r2));
  return [vx, vz, pull * x, pull * z];
}

const ahead = (y: State, k: State, h: number): State => [
  y[0] + h * k[0],
  y[1] + h * k[1],
  y[2] + h * k[2],
  y[3] + h * k[3],
];

function rk4(y: State, h: number): State {
  const k1 = rates(y);
  const k2 = rates(ahead(y, k1, h / 2));
  const k3 = rates(ahead(y, k2, h / 2));
  const k4 = rates(ahead(y, k3, h));
  return [
    y[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    y[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    y[2] + (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
    y[3] + (h / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]),
  ];
}

/** How long after `y` the ball comes down to the ground, within the step. */
function toGroundS(y: State): number {
  let lo = 0.0;
  let hi = STEP_S;
  for (let i = 0; i < LANDING_HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    const [x, z] = rk4(y, mid);
    if (Math.hypot(x, z) > EARTH_RADIUS_M - GROUND_SLACK_M) lo = mid;
    else hi = mid;
  }
  return hi;
}

/** The angle from `a`'s place to `b`'s round the centre, positive along the shot. */
const swept = (a: State, b: State) => Math.atan2(a[1] * b[0] - a[0] * b[1], a[0] * b[0] + a[1] * b[1]);

/** The engine's `Lap`. */
export interface Lap {
  end_s: number;
  period_s: number;
}

export type Outcome = "flying" | "landed" | "away";

/** The engine's `Flight`. */
export interface Flight {
  t: number;
  y: State;
  outcome: Outcome;
  around_rad: number;
  laps: number;
  lap_start_s: number;
}

export const begin = (c: Cannon): Flight => ({
  t: 0.0,
  y: start(c),
  outcome: "flying",
  around_rad: 0.0,
  laps: 0,
  lap_start_s: 0.0,
});

/** One step, and the lap it completes if it completes one. */
export function advance(flight: Flight): [Flight, Lap | null] {
  if (flight.outcome !== "flying") return [flight, null];
  const y = rk4(flight.y, STEP_S);
  const t = flight.t + STEP_S;
  const r = Math.hypot(y[0], y[1]);
  if (r <= EARTH_RADIUS_M - GROUND_SLACK_M) {
    const tau = toGroundS(flight.y);
    const [x, z, vx, vz] = rk4(flight.y, tau);
    const onto = EARTH_RADIUS_M / Math.hypot(x, z);
    const landed: State = [x * onto, z * onto, vx, vz];
    return [
      {
        t: flight.t + tau,
        y: landed,
        outcome: "landed",
        around_rad: flight.around_rad + swept(flight.y, landed),
        laps: flight.laps,
        lap_start_s: flight.lap_start_s,
      },
      null,
    ];
  }
  const around = flight.around_rad + swept(flight.y, y);
  const outcome: Outcome = r >= FAR_M ? "away" : "flying";
  let lap: Lap | null = null;
  let laps = flight.laps;
  let lapStart = flight.lap_start_s;
  if (Math.floor(around / (2 * Math.PI)) > laps) {
    const mark = 2 * Math.PI * (laps + 1);
    const crossed = flight.t + ((mark - flight.around_rad) / (around - flight.around_rad)) * STEP_S;
    lap = { end_s: crossed, period_s: crossed - lapStart };
    laps += 1;
    lapStart = crossed;
  }
  return [{ t, y, outcome, around_rad: around, laps, lap_start_s: lapStart }, lap];
}

/** How far round the ground the ball has come from the mountain's foot. */
export const groundM = (flight: Flight) => EARTH_RADIUS_M * flight.around_rad;

export const heightM = (flight: Flight) => Math.hypot(flight.y[0], flight.y[1]) - EARTH_RADIUS_M;

export const speedMS = (flight: Flight) => Math.hypot(flight.y[2], flight.y[3]);

/** The engine's `OrbitRun`. */
export interface OrbitRun {
  t: number[];
  x_m: number[];
  y_m: number[];
  laps: Lap[];
  outcome: Outcome;
  end_s: number;
  ground_m: number;
}

/** The shot for `durationS`, or until it lands or leaves the picture. */
export function run(c: Cannon, durationS: number): OrbitRun {
  if (!(durationS > 0 && durationS <= MAX_S)) throw new RangeError(`a run lasts at most ${MAX_S} s`);
  let flight = begin(c);
  const ts: number[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  const laps: Lap[] = [];
  const steps = roundHalfEven(durationS / STEP_S);
  for (let i = 0; i <= steps; i++) {
    if (i % SAMPLE_EVERY === 0) {
      ts.push(flight.t);
      xs.push(flight.y[0]);
      ys.push(flight.y[1]);
    }
    if (flight.outcome !== "flying" || i === steps) break;
    const [next, lap] = advance(flight);
    flight = next;
    if (lap) laps.push(lap);
  }
  if (ts[ts.length - 1] !== flight.t) {
    ts.push(flight.t);
    xs.push(flight.y[0]);
    ys.push(flight.y[1]);
  }
  return {
    t: ts,
    x_m: xs,
    y_m: ys,
    laps,
    outcome: flight.outcome,
    end_s: flight.t,
    ground_m: groundM(flight),
  };
}
