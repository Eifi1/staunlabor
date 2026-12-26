/**
 * The pop in the ear, in the browser: a port of `backend/staunlabor/domain/experiments/eardrum_pressure.py` — the air outside by
 * height, the car's way up and down, the air shut in the middle ear and the tube that opens on the way up — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the ride runs while the reader watches and swallows. A change to the model is made in Python first.
 */

const SEA_HPA = 1013.25;
const SEA_K = 288.15;
const LAPSE_K_M = 0.0065;
const G0 = 9.80665;
const POWER = (G0 * 28.9644) / (8314.32 * LAPSE_K_M);
const DRUM_M2 = 58.84e-6;

export const CLOSING_HPA = 9.1;

export const VALLEY_M = [0, 3000] as const;
export const RISE_M = [50, 2500] as const;
export const MINUTES = [1, 60] as const;
export const OPENING_HPA = [12, 60] as const;

export type Swallow = "never" | "minute";

/** The engine's `Ride`: the valley and the climb, the minutes each way, the tube's opening pressure, whether one swallows. */
export interface Ride {
  valley_m: number;
  rise_m: number;
  minutes: number;
  opening_hpa: number;
  swallow: Swallow;
}

/** The engine's `Moment`. */
export interface Moment {
  height_m: number;
  outside_hpa: number;
  held_hpa: number;
  difference_hpa: number;
  grams: number;
  pops: number;
  popped: boolean;
}

/** The engine's `EarpopFigures`. */
export interface EarpopFigures {
  valley_hpa: number;
  top_hpa: number;
  first_m: number | null;
  pops: number;
  short_hpa: number;
  push_n: number;
}

const within = ([low, high]: readonly [number, number], v: number) => v >= low && v <= high;

/** The engine's `Ride.__post_init__`: the same bounds, the same refusals. */
function checkRide(ride: Ride): void {
  if (!within(VALLEY_M, ride.valley_m)) throw new Error("the valley lies 0 to 3000 m up");
  if (!within(RISE_M, ride.rise_m)) throw new Error("the climb is 50 to 2500 m");
  if (!within(MINUTES, ride.minutes)) throw new Error("one way takes 1 to 60 minutes");
  if (!within(OPENING_HPA, ride.opening_hpa)) throw new Error("the tube opens at 12 to 60 hPa");
  if (ride.swallow !== "never" && ride.swallow !== "minute") {
    throw new Error("the passenger swallows never or every minute");
  }
}

export function outsideHpa(heightM: number): number {
  return SEA_HPA * (1 - (LAPSE_K_M * heightM) / SEA_K) ** POWER;
}

const heightM = (hpa: number) => (SEA_K / LAPSE_K_M) * (1 - (hpa / SEA_HPA) ** (1 / POWER));

const placeM = (ride: Ride, minute: number) => ride.valley_m + ride.rise_m * (1 - Math.abs(minute / ride.minutes - 1));

const airHpa = (ride: Ride, minute: number) => outsideHpa(placeM(ride, minute));

const pushN = (differenceHpa: number) => 100 * Math.abs(differenceHpa) * DRUM_M2;

/** How often the tube opens by itself between two moments without a swallow. */
function popsBetween(ride: Ride, held: number, since: number, until: number): number {
  const thinnest = airHpa(ride, Math.min(Math.max(ride.minutes, since), until));
  const over = held - ride.opening_hpa - thinnest;
  return over < 0 ? 0 : Math.floor(over / (ride.opening_hpa - CLOSING_HPA)) + 1;
}

const ownSwallows = (ride: Ride, minute: number) =>
  ride.swallow === "minute" ? Array.from({ length: Math.floor(minute) }, (_, k) => k + 1) : [];

export function moment(ride: Ride, minute: number, swallows: readonly number[] = []): Moment {
  checkRide(ride);
  if (!(minute >= 0 && minute <= 2 * ride.minutes)) throw new Error("the ride is there and back, no longer");
  let [held, since, pops] = [airHpa(ride, 0), 0, 0];
  const stops = new Set([...ownSwallows(ride, minute), ...swallows.filter((s) => s >= 0 && s <= minute)]);
  for (const stop of [...stops].sort((a, b) => a - b)) {
    pops += popsBetween(ride, held, since, stop);
    [held, since] = [airHpa(ride, stop), stop];
  }
  const last = popsBetween(ride, held, since, minute);
  held -= last * (ride.opening_hpa - CLOSING_HPA);
  const outside = airHpa(ride, minute);
  return {
    height_m: placeM(ride, minute),
    outside_hpa: outside,
    held_hpa: held,
    difference_hpa: held - outside,
    grams: (1000 * pushN(held - outside)) / G0,
    pops: pops + last,
    popped: last > 0,
  };
}

export function figures(ride: Ride): EarpopFigures {
  checkRide(ride);
  const end = 2 * ride.minutes;
  let [held, since, pops, short] = [airHpa(ride, 0), 0, 0, 0];
  let first: number | null = null;
  for (const stop of [...ownSwallows(ride, end).filter((s) => s < end), end]) {
    const found = popsBetween(ride, held, since, stop);
    if (found > 0 && first === null) first = heightM(held - ride.opening_hpa) - ride.valley_m;
    pops += found;
    short = Math.max(short, airHpa(ride, stop) - (held - found * (ride.opening_hpa - CLOSING_HPA)));
    [held, since] = [airHpa(ride, stop), stop];
  }
  return {
    valley_hpa: airHpa(ride, 0),
    top_hpa: airHpa(ride, ride.minutes),
    first_m: first,
    pops,
    short_hpa: short,
    push_n: pushN(ride.opening_hpa),
  };
}
