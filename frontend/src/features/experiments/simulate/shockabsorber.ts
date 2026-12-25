/**
 * Springs alone will not do, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/car_suspension.py` (the quarter car driven over a bump, its two beats and
 * its damping ratio, the two closed forms for a rough road, and the page's figures), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drive is worked out anew at every move of a slider. A change to the model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";

export const BODY_KG = 300.0;
export const WHEEL_KG = 30.0;
export const TYRE_NM = 160_000.0;
export const BUMP_M = 1.0;
export const DAMPERS_NSM = [0.0, 5_000.0] as const;
export const SPRINGS_NM = [15_000.0, 40_000.0] as const;
export const HEIGHTS_M = [0.02, 0.08] as const;
export const SPEEDS_KMH = [10.0, 50.0] as const;
export const STEP_S = 0.001;
export const RUN_S = 10.0;
export const KEEP = 5;
export const CALM = 0.1;
export const SURE_S = 1.0;

const ALL_KG = BODY_KG + WHEEL_KG;

/** The engine's `Ride`: the damper, the spring, the bump's height and the car's speed. */
export interface Ride {
  damper_nsm: number;
  spring_nm: number;
  height_m: number;
  speed_kmh: number;
}

/** The engine's `Moment`: the body and the wheel above their rest, the road, the tyre's load, the body's
 *  acceleration and the heat so far. */
export interface Moment {
  t: number;
  body: number;
  wheel: number;
  road: number;
  load: number;
  push: number;
  heat: number;
}

/** The engine's `RideFigures`. */
export interface RideFigures {
  ratio: number;
  body_hz: number;
  wheel_hz: number;
  calm_s: number | null;
  highest_m: number;
  push_ms2: number;
  least_load: number;
  air_s: number;
  heat_j: number;
  shake: number | null;
  tyre_load: number | null;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Ride.__post_init__`: the same bounds, the same refusals. */
function checkRide(ride: Ride): void {
  if (!within(ride.damper_nsm, DAMPERS_NSM)) throw new Error("the damper is 0 to 5000 N s/m");
  if (!within(ride.spring_nm, SPRINGS_NM)) throw new Error("the spring is 15000 to 40000 N/m");
  if (!within(ride.height_m, HEIGHTS_M)) throw new Error("the bump is 0.02 to 0.08 m high");
  if (!within(ride.speed_kmh, SPEEDS_KMH)) throw new Error("the speed is 10 to 50 km/h");
}

export function roadM(ride: Ride, t: number): number {
  const along = (ride.speed_kmh / 3.6) * t;
  return along > 0 && along < BUMP_M ? (ride.height_m / 2) * (1 - Math.cos((2 * Math.PI * along) / BUMP_M)) : 0;
}

export function drive(ride: Ride): Moment[] {
  checkRide(ride);
  const [k, c, rest] = [ride.spring_nm, ride.damper_nsm, ALL_KG * G];
  const load = (t: number, wheel: number) => Math.max(0, rest + TYRE_NM * (roadM(ride, t) - wheel));
  const f = (t: number, y: readonly number[]) => {
    const [body, up, wheel, wheelUp] = y;
    const apart = up - wheelUp;
    const strut = k * (body - wheel) + c * apart;
    return [up, -strut / BODY_KG, wheelUp, (strut + load(t, wheel) - rest) / WHEEL_KG, c * apart * apart];
  };
  const seen = (t: number, y: readonly number[]): Moment => ({
    t,
    body: y[0],
    wheel: y[2],
    road: roadM(ride, t),
    load: load(t, y[2]),
    push: f(t, y)[1],
    heat: y[4],
  });
  let y = [0, 0, 0, 0, 0];
  const out = [seen(0, y)];
  for (let i = 0; i < Math.round(RUN_S / STEP_S); i += 1) {
    y = rk4(f, i * STEP_S, y, STEP_S);
    if ((i + 1) % KEEP === 0) out.push(seen((i + 1) * STEP_S, y));
  }
  return out;
}

function rideRate(ride: Ride): number {
  return (ride.spring_nm * TYRE_NM) / (ride.spring_nm + TYRE_NM);
}

function bodyHz(ride: Ride): number {
  return Math.sqrt(rideRate(ride) / BODY_KG) / (2 * Math.PI);
}

function wheelHz(ride: Ride): number {
  return Math.sqrt((ride.spring_nm + TYRE_NM) / WHEEL_KG) / (2 * Math.PI);
}

export function ratio(ride: Ride): number {
  return ride.damper_nsm / (2 * Math.sqrt(rideRate(ride) * BODY_KG));
}

export function comfortNsm(ride: Ride): number {
  return ride.spring_nm * Math.sqrt(ALL_KG / TYRE_NM);
}

export function gripNsm(ride: Ride): number {
  const [k, m, total] = [ride.spring_nm, BODY_KG * WHEEL_KG, ALL_KG];
  return Math.sqrt((k * k * total ** 3 + TYRE_NM * m * (TYRE_NM * BODY_KG - 2 * k * total)) / TYRE_NM) / total;
}

export function shake(ride: Ride, c: number): number {
  const j = (d: number) => Math.sqrt((ride.spring_nm ** 2 * ALL_KG + d * d * TYRE_NM) / d);
  return j(c) / j(comfortNsm(ride));
}

export function tyreLoad(ride: Ride, c: number): number {
  const [k, total] = [ride.spring_nm, ALL_KG];
  const own = TYRE_NM * BODY_KG * WHEEL_KG * (TYRE_NM * BODY_KG - 2 * k * total);
  const j = (d: number) => Math.sqrt((total ** 2 * (k * k * total + d * d * TYRE_NM) + own) / d);
  return j(c) / j(gripNsm(ride));
}

export function figures(ride: Ride, moments: readonly Moment[]): RideFigures {
  checkRide(ride);
  let [last, highest, push, least, aloft] = [0, -Infinity, 0, Infinity, 0];
  for (const m of moments) {
    if (Math.abs(m.body) > CALM * ride.height_m) last = m.t;
    highest = Math.max(highest, m.body);
    push = Math.max(push, Math.abs(m.push));
    least = Math.min(least, m.load);
    if (m.load === 0) aloft += 1;
  }
  const c = ride.damper_nsm;
  return {
    ratio: ratio(ride),
    body_hz: bodyHz(ride),
    wheel_hz: wheelHz(ride),
    calm_s: last <= RUN_S - SURE_S ? last : null,
    highest_m: highest,
    push_ms2: push,
    least_load: least / (ALL_KG * G),
    air_s: aloft * KEEP * STEP_S,
    heat_j: moments[moments.length - 1].heat,
    shake: c > 0 ? shake(ride, c) : null,
    tyre_load: c > 0 ? tyreLoad(ride, c) : null,
  };
}
