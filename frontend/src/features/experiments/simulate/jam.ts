/**
 * Where a jam comes from when nothing blocks the road, in the browser: a
 * line-for-line port of `backend/staunlabor/domain/experiments/phantom_jam.py`
 * — the ring's start, one second of it by the four rules, the long run's means,
 * the flow over the number of cars, and what is known without a run — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the ring runs up to a dozen seconds a second, and the sliders change
 * the drivers while it does. A change to the model is made in Python first.
 */

const CELL_M = 7.5;
const STEP_S = 1.0;
export const KMH_PER_CELL = (CELL_M / STEP_S) * 3.6;
export const CELLS = 120;
export const LEAST_CARS = 5;
export const MOST_CARS = 60;
export const MOST_DAWDLE = 0.5;
export const MOST_TOP = 5;
const WARM_S = 600;
const RUN_S = 6000;
const CURVE_S = 1500;
const CURVE_CARS = 3;
const EXHIBIT_SEED = 1992;

const STEP = 0x6d2b79f5;

export interface Road {
  /** N: the cars on the ring. */
  cars: number;
  /** p: the chance that a car dawdles in a second. */
  dawdle: number;
  /** The top speed, cells a second. */
  top: number;
}

/** The ring after `second` seconds: each car's cell and the cells it drove in the last second. */
export interface Traffic {
  second: number;
  places: readonly number[];
  speeds: readonly number[];
}

/** Refuses what the engine's `Road` refuses. */
function checkRoad({ cars, dawdle, top }: Road): void {
  if (!(Number.isInteger(cars) && cars >= LEAST_CARS && cars <= MOST_CARS))
    throw new RangeError(`the cars are ${LEAST_CARS} to ${MOST_CARS}, whole`);
  if (!(dawdle >= 0 && dawdle <= MOST_DAWDLE)) throw new RangeError(`the chance to dawdle is naught to ${MOST_DAWDLE}`);
  if (!(Number.isInteger(top) && top >= 1 && top <= MOST_TOP))
    throw new RangeError(`the top speed is 1 to ${MOST_TOP} cells a second, whole`);
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The free cells ahead of car `k`. */
const gapOf = (places: readonly number[], k: number): number =>
  (places[(k + 1) % places.length] - places[k] - 1 + CELLS) % CELLS;

/** The cars spread as evenly as the cells allow, each as fast as its gap lets it. */
export function start(road: Road): Traffic {
  checkRoad(road);
  const places = Array.from({ length: road.cars }, (_, k) => Math.floor((k * CELLS) / road.cars));
  return { second: 0, places, speeds: places.map((_, k) => Math.min(road.top, gapOf(places, k))) };
}

/** One second on, by the four rules; the car `brakes` stops for it whatever is ahead. */
export function step(road: Road, traffic: Traffic, seed: number, brakes: number | null = null): Traffic {
  checkRoad(road);
  if (traffic.places.length !== road.cars) throw new RangeError("the traffic is another road's");
  const first = traffic.second * MOST_CARS;
  const speeds = traffic.speeds.map((speed, k) => {
    const faster = Math.min(speed + 1, road.top, gapOf(traffic.places, k));
    if (k === brakes) return 0;
    return faster > 0 && draw(seed, first + k) < road.dawdle ? faster - 1 : faster;
  });
  const places = traffic.places.map((place, k) => (place + speeds[k]) % CELLS);
  return { second: traffic.second + 1, places, speeds };
}

/** Means over many seconds: the speed, the cars that stand, the cars that pass a point in an hour. */
export interface LongRun {
  speed_kmh: number;
  standing: number;
  per_hour: number;
}

/** The means over `seconds` after the first ten minutes, from the page's seed. */
export function longRun(road: Road, seconds: number = RUN_S): LongRun {
  let traffic = start(road);
  let [driven, stood] = [0, 0];
  for (let second = 0; second < WARM_S + seconds; second++) {
    traffic = step(road, traffic, EXHIBIT_SEED);
    if (second < WARM_S) continue;
    for (const speed of traffic.speeds) {
      driven += speed;
      if (speed === 0) stood += 1;
    }
  }
  const speed = driven / (seconds * road.cars);
  return {
    speed_kmh: speed * KMH_PER_CELL,
    standing: stood / seconds,
    per_hour: (((road.cars / CELLS) * speed) / STEP_S) * 3600,
  };
}

/** The cars an hour over the cars on the ring, by shorter runs. */
export function flowCurve(dawdle: number, top: number): [number, number][] {
  const out: [number, number][] = [];
  for (let cars = CURVE_CARS; cars <= MOST_CARS; cars += CURVE_CARS)
    if (cars >= LEAST_CARS) out.push([cars, longRun({ cars, dawdle, top }, CURVE_S).per_hour]);
  return out;
}

/** The most cars that all reach the top speed where nobody dawdles. */
export const calmCars = (top: number): number => Math.floor(CELLS / (top + 1));

/** The mean speed in the long run where nobody dawdles. */
export const calmSpeedKmh = (cars: number, top: number): number => Math.min(top, (CELLS - cars) / cars) * KMH_PER_CELL;

/** How fast the front of a jam runs backwards. */
export const jamKmh = (dawdle: number): number => (1 - dawdle) * KMH_PER_CELL;
