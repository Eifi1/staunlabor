/**
 * The spinning ball of fluid, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/earth_bulge.py`: the shape at a length of the day, the
 * flattest shape and the shortest day, and the share of the mass in the middle that a measured
 * flattening asks for. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow the sliders. Closed forms and bisection, no time loop.
 * A change to the model is made in Python first.
 */

const GRAVITY = 6.6743e-11;

const RADIUS_KM: readonly [number, number] = [100, 200_000];
export const DENSITY: readonly [number, number] = [300, 10_000];
const CORE: readonly [number, number] = [0, 1];
export const DAY_H: readonly [number, number] = [1, 100];

/** The page's planets: size, mean density, one turn, and the flattening measured. */
export const PLANETS = {
  earth: { radius_km: 6371, density: 5513, day_h: 23.9345, flattening: 1 / 298.257223563 },
  jupiter: { radius_km: 69_911, density: 1326, day_h: 9.925, flattening: 0.06487 },
  saturn: { radius_km: 58_232, density: 687, day_h: 10.656, flattening: 0.09796 },
};

const STRETCH_E = 0.81267;
const SERIES_BELOW = 0.1;
const SERIES_TERMS = 20;
const FLATTEST = 0.95;
const HALVINGS = 60;

/** The engine's `Ball`: the radius of the sphere of the same volume, the mean density, the share of the mass in the
 *  middle and the length of a turn. */
export interface Ball {
  radius_km: number;
  density: number;
  core: number;
  day_h: number;
}

/** The engine's `BulgeFigures`. */
export interface BulgeFigures {
  holds: boolean;
  flattening: number;
  equator_km: number;
  pole_km: number;
  bulge_km: number;
  lighter: number;
  speed_m_s: number;
  limit_flattening: number;
  limit_day_h: number;
  stretches: boolean;
}

/** The engine's `Ball.__post_init__`: the same bounds, the same refusals. */
function checkBall(ball: Ball): void {
  const asked: [string, number, readonly [number, number]][] = [
    ["radius", ball.radius_km, RADIUS_KM],
    ["mean density", ball.density, DENSITY],
    ["share in the middle", ball.core, CORE],
    ["day", ball.day_h, DAY_H],
  ];
  for (const [name, value, [low, high]] of asked) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`the ${name} is ${low} to ${high}`);
    }
  }
}

function stretch(flattening: number): number {
  return (flattening * (2 - flattening)) / (1 - flattening) ** 2;
}

function arc(t2: number): number {
  if (t2 < SERIES_BELOW) {
    let sum = 0;
    for (let k = 0; k < SERIES_TERMS; k += 1) sum += (-t2) ** k / (2 * k + 3);
    return sum;
  }
  const t = Math.sqrt(t2);
  return (t - Math.atan(t)) / (t * t2);
}

function even(flattening: number): number {
  const t2 = stretch(flattening);
  return 2 - 2 * arc(t2) * (3 + t2);
}

function spin(core: number, flattening: number): number {
  return (1 - core) * even(flattening) + (core * 8 * flattening) / 3;
}

function spinGrows(core: number, flattening: number): boolean {
  const t2 = stretch(flattening);
  const t = Math.sqrt(t2);
  const a = arc(t2);
  const arcSlope = 1 / (t * (1 + t2)) - (3 * a) / t;
  const evenSlope = -2 * arcSlope * (3 + t2) - 4 * a * t;
  return ((1 - core) * evenSlope) / (t * (1 - flattening) ** 3) + (core * 8) / 3 > 0;
}

function weights(core: number, flattening: number): [number, number] {
  const t2 = stretch(flattening);
  const slim = 1 - flattening;
  const pull = 4 * (1 + t2) * arc(t2);
  const pole = (1 - core) * 0.75 * pull * slim + core / slim;
  const pulled = (1 - core) * 0.75 * (2 - pull / 2) + core * slim;
  return [pulled - 0.75 * spin(core, flattening), pole];
}

function last(holds: (flattening: number) => boolean, high: number): number {
  if (holds(high)) return high;
  let [low, top] = [0, high];
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + top) / 2;
    if (holds(middle)) low = middle;
    else top = middle;
  }
  return low;
}

function limitFlattening(core: number): number {
  const weighs = last((f) => weights(core, f)[0] > 0, FLATTEST);
  return last((f) => spinGrows(core, f), weighs);
}

export function dayH(ball: Ball, flattening: number): number {
  if (!(flattening > 0 && flattening <= FLATTEST)) {
    throw new Error(`the flattening is above naught, up to ${FLATTEST}`);
  }
  const omega = Math.sqrt(spin(ball.core, flattening) * Math.PI * GRAVITY * ball.density);
  return (2 * Math.PI) / omega / 3600;
}

function wanted(ball: Ball): number {
  const omega = (2 * Math.PI) / (ball.day_h * 3600);
  return omega ** 2 / (Math.PI * GRAVITY * ball.density);
}

export function coreFor(ball: Ball, flattening: number): number {
  const none = even(flattening);
  const middle = (8 * flattening) / 3;
  return (wanted(ball) - none) / (middle - none);
}

export function figures(ball: Ball): BulgeFigures {
  checkBall(ball);
  const limit = limitFlattening(ball.core);
  const asked = wanted(ball);
  const holds = asked <= spin(ball.core, limit);
  const f = holds ? last((x) => spin(ball.core, x) <= asked, limit) : limit;
  const equator = ball.radius_km * (1 - f) ** (-1 / 3);
  const [atEquator, atPole] = weights(ball.core, f);
  const shortest = dayH(ball, limit);
  const day = holds ? ball.day_h : shortest;
  return {
    holds,
    flattening: f,
    equator_km: equator,
    pole_km: equator * (1 - f),
    bulge_km: equator * f,
    lighter: 1 - atEquator / atPole,
    speed_m_s: (2 * Math.PI * equator) / (day * 3.6),
    limit_flattening: limit,
    limit_day_h: shortest,
    stretches: ball.core === 0 && Math.sqrt(f * (2 - f)) > STRETCH_E,
  };
}
