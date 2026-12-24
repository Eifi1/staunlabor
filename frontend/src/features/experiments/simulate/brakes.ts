/**
 * Two cars braking for the same obstacle (the page `brakes`), in the browser: a
 * line-for-line port of `backend/staunlabor/domain/experiments/braking_distance.py`
 * — the grip over the slip, the best slip, the ways, the speed left at a place,
 * the way after a time and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the cars drive at 60 frames a second and the sliders move the charts
 * at once. Closed forms, no time loop. Not ported: the exhibit's two cars, which
 * the page takes from the defaults. A change to the model is made in Python first.
 */

export const G0 = 9.80665;
export const KMH = 3.6;
export const ROADS = {
  dry: [10.0, 1.9, 1.0, 0.97],
  wet: [12.0, 2.3, 0.82, 1.0],
  snow: [5.0, 2.0, 0.3, 1.0],
  ice: [4.0, 2.0, 0.1, 1.0],
} as const;
export const BRAKES = ["abs", "locked"] as const;
export const SLOW_LEAST = 10.0;
export const SLOW_MOST = 200.0;
export const MORE_MOST = 100.0;
export const REACTION_MOST = 5.0;
export const HALVINGS = 60;

export type Road = keyof typeof ROADS;
export type Brakes = (typeof BRAKES)[number];

/** The engine's `Cars`: the slower car's speed and how much more the other does, the reaction, road and brakes. */
export interface Cars {
  slow_kmh: number;
  more_kmh: number;
  reaction_s: number;
  road: Road;
  brakes: Brakes;
}

/** The engine's `Stop`: the ways until the brakes bite, braking, and both; and the time until it stands. */
export interface Stop {
  reaction_m: number;
  braking_m: number;
  stop_m: number;
  stop_s: number;
}

/** The engine's `BrakesFigures`. */
export interface BrakesFigures {
  fast_kmh: number;
  slip: number;
  grip: number;
  deceleration: number;
  slow: Stop;
  fast: Stop;
  further_m: number;
  braking_ratio: number;
  rest_kmh: number;
  unbraked: boolean;
  floor_kmh: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Cars.__post_init__`: the same bounds, the same refusals. */
function checkCars(c: Cars): void {
  if (!within(c.slow_kmh, SLOW_LEAST, SLOW_MOST)) throw new Error("the slower car does 10 to 200 km/h");
  if (!within(c.more_kmh, 0, MORE_MOST)) throw new Error("the faster car does naught to 100 km/h more");
  if (!within(c.reaction_s, 0, REACTION_MOST)) throw new Error("the reaction takes naught to 5 seconds");
  if (!(c.road in ROADS)) throw new Error("the road is dry, wet, snow or ice");
  if (!BRAKES.includes(c.brakes)) throw new Error("the brakes are abs or locked");
}

/** The engine's `grip`: µ at a slip from 0, rolling freely, to 1, locked. */
export function grip(road: Road, slip: number): number {
  if (!within(slip, 0, 1)) throw new Error("the slip is between naught and one");
  const [b, c, d, e] = ROADS[road];
  const x = b * slip;
  return d * Math.sin(c * Math.atan(x - e * (x - Math.atan(x))));
}

/** The engine's `best_slip`: the slip of the highest grip, halved down to. */
export function bestSlip(road: Road): number {
  const [b, c, , e] = ROADS[road];
  const wanted = Math.tan(Math.PI / (2 * c));
  let low = 0;
  let high = 1;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    const x = b * middle;
    if (x - e * (x - Math.atan(x)) < wanted) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

const slipOf = (c: Cars) => (c.brakes === "abs" ? bestSlip(c.road) : 1);
const deceleration = (c: Cars) => grip(c.road, slipOf(c)) * G0;

function stopOf(c: Cars, kmh: number): Stop {
  const v = kmh / KMH;
  const a = deceleration(c);
  const reaction = v * c.reaction_s;
  const braking = v ** 2 / (2 * a);
  return { reaction_m: reaction, braking_m: braking, stop_m: reaction + braking, stop_s: c.reaction_s + v / a };
}

/** The engine's `speed_at_kmh`: the speed left `placeM` after the driver saw the obstacle. */
export function speedAtKmh(c: Cars, kmh: number, placeM: number): number {
  if (!within(placeM, 0, Infinity)) throw new Error("a place lies ahead");
  const v = kmh / KMH;
  const braked = placeM - v * c.reaction_s;
  if (braked <= 0) return kmh;
  return Math.sqrt(Math.max(0, v ** 2 - 2 * deceleration(c) * braked)) * KMH;
}

/** The engine's `way_m`: how far a car has come `timeS` after its driver saw the obstacle. */
export function wayM(c: Cars, kmh: number, timeS: number): number {
  if (!within(timeS, 0, Infinity)) throw new Error("time runs on from the moment both see it");
  const v = kmh / KMH;
  const a = deceleration(c);
  if (timeS <= c.reaction_s) return v * timeS;
  const braking = Math.min(timeS - c.reaction_s, v / a);
  return v * c.reaction_s + v * braking - (a * braking ** 2) / 2;
}

export function figures(c: Cars): BrakesFigures {
  checkCars(c);
  const fastKmh = c.slow_kmh + c.more_kmh;
  const slow = stopOf(c, c.slow_kmh);
  const fast = stopOf(c, fastKmh);
  return {
    fast_kmh: fastKmh,
    slip: slipOf(c),
    grip: grip(c.road, slipOf(c)),
    deceleration: deceleration(c),
    slow,
    fast,
    further_m: fast.stop_m - slow.stop_m,
    braking_ratio: (fastKmh / c.slow_kmh) ** 2,
    rest_kmh: speedAtKmh(c, fastKmh, slow.stop_m),
    unbraked: slow.stop_m <= fast.reaction_m,
    floor_kmh: Math.sqrt(fastKmh ** 2 - c.slow_kmh ** 2),
  };
}
