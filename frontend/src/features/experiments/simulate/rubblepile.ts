/**
 * The asteroid that flies apart, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/asteroid_spin_limit.py`, held to it by `simulate.test.ts`: the shortest turn, the
 * pull on a cut through the middle, the shortest turn a given strength allows, and where a loosened stone is.
 *
 * Why here: the stones are drawn at every frame and answer the sliders at once. Closed forms and Kepler's problem by the
 * universal variable, no time loop. A change to the model is made in Python first.
 */

const G = 6.6743e-11;
export const DENSITY = [800, 4000] as const;
export const DIAMETER_M = [10, 10_000] as const;
export const PERIOD_H = [1, 12] as const;
/** Weak lunar soil, Pa: the chart's second line. */
export const LUNAR_PA = 100;
/** The chart's asteroids: diameter, m, and one turn, h. */
export const ASTEROIDS = {
  Vesta: [522_770, 5.342],
  Itokawa: [330, 12.132],
  Bennu: [490, 4.296],
  "1950 DA": [1300, 2.1216],
  "2001 OE84": [650, 29.19 / 60],
  "2025 MN45": [710, 1.88 / 60],
  "2010 JL88": [13, 25 / 3600],
} as const;

const SMALL = 1e-2;

/** The engine's `Asteroid`: its density, kg/m³, its diameter, m, and one turn, h. */
export interface Asteroid {
  density: number;
  diameter_m: number;
  period_h: number;
}

/** The engine's `SpinFigures`. */
export interface SpinFigures {
  barrier_h: number;
  escape_h: number;
  glued_h: number;
  gravity: number;
  needed: number;
  ground_m_s: number;
  glue_pa: number;
  highest: number | null;
  back_h: number | null;
}

/** The engine's `Stone`: seen from above the pole, in radii from the middle. */
export interface Stone {
  x: number;
  y: number;
}

function between(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `Asteroid` checks as it is made. */
function checkAsteroid(asteroid: Asteroid): void {
  between(asteroid.density, DENSITY, "the density is 800 to 4000 kg/m³");
  between(asteroid.diameter_m, DIAMETER_M, "the diameter is 10 to 10000 m");
  between(asteroid.period_h, PERIOD_H, "one turn takes 1 to 12 hours");
}

/** `ω_c = √(4/3·π·G·ρ)`, 1/s. */
function barrierRadS(density: number): number {
  return Math.sqrt((4 / 3) * Math.PI * G * density);
}

const turnH = (radS: number) => (2 * Math.PI) / radS / 3600;

/** `¼·ρ·R²·(ω² − ω_c²)`, naught below the barrier: the mean pull on a cut through the axis, Pa. */
function neededPa(density: number, diameterM: number, periodH: number): number {
  const omega = (2 * Math.PI) / (periodH * 3600);
  return Math.max(0, (density * (diameterM / 2) ** 2 * (omega ** 2 - barrierRadS(density) ** 2)) / 4);
}

/** The shortest turn, h, at which a cut bears no more than `strengthPa`. */
export function fastestH(density: number, diameterM: number, strengthPa: number): number {
  if (!(Number.isFinite(strengthPa) && strengthPa >= 0)) throw new Error("the strength is naught or more");
  return turnH(Math.sqrt(barrierRadS(density) ** 2 + (4 * strengthPa) / (density * (diameterM / 2) ** 2)));
}

/** The page's numbers. */
export function figures(asteroid: Asteroid): SpinFigures {
  checkAsteroid(asteroid);
  const radius = asteroid.diameter_m / 2;
  const omega = (2 * Math.PI) / (asteroid.period_h * 3600);
  const limit = barrierRadS(asteroid.density);
  const u2 = (omega / limit) ** 2;
  const comesBack = u2 > 1 && u2 < 2;
  return {
    barrier_h: turnH(limit),
    escape_h: turnH(limit * Math.sqrt(2)),
    glued_h: fastestH(asteroid.density, asteroid.diameter_m, LUNAR_PA),
    gravity: limit ** 2 * radius,
    needed: omega ** 2 * radius,
    ground_m_s: omega * radius,
    glue_pa: neededPa(asteroid.density, asteroid.diameter_m, asteroid.period_h),
    highest: comesBack ? u2 / (2 - u2) : null,
    back_h: comesBack ? turnH(limit) * (2 - u2) ** -1.5 : null,
  };
}

/** `c₂` and `c₃` of the universal variable. */
function stumpff(z: number): [number, number] {
  if (Math.abs(z) < SMALL) {
    return [1 / 2 - z / 24 + (z * z) / 720 - z ** 3 / 40320, 1 / 6 - z / 120 + (z * z) / 5040 - z ** 3 / 362880];
  }
  const root = Math.sqrt(Math.abs(z));
  if (z > 0) return [(1 - Math.cos(root)) / z, (root - Math.sin(root)) / (z * root)];
  return [(Math.cosh(root) - 1) / -z, (Math.sinh(root) - root) / (-z * root)];
}

/** Kepler's problem from the lowest point at radius 1 with speed `u` across, gravity 1 there. */
function flight(u: number, seconds: number): Stone {
  const alpha = 2 - u * u;
  const e = u * u - 1;
  let tau = seconds;
  let back = 1;
  let chi = tau;
  if (alpha > 0) {
    const lap = 2 * Math.PI * alpha ** -1.5;
    tau %= lap;
    if (tau > lap / 2) {
      tau = lap - tau;
      back = -1;
    }
    chi = Math.min(tau, Math.PI / Math.sqrt(alpha));
  } else if (alpha < 0) {
    const root = Math.sqrt(-alpha);
    chi = Math.min(tau, Math.asinh(root * tau + (root ** 3 * tau) / e) / root);
  }
  for (let i = 0; i < 60; i += 1) {
    const [c2, c3] = stumpff(alpha * chi * chi);
    const step = (chi + e * chi ** 3 * c3 - tau) / (1 + e * chi * chi * c2);
    chi -= step;
    if (Math.abs(step) <= 1e-14 * (1 + chi)) break;
  }
  const [c2, c3] = stumpff(alpha * chi * chi);
  return { x: 1 - chi * chi * c2, y: back * u * (tau - chi ** 3 * c3) };
}

/** Where a stone from the equator's right side is `hours` after it was let go: turning with the ground, or in flight. */
export function stone(asteroid: Asteroid, hours: number): Stone {
  checkAsteroid(asteroid);
  if (!(Number.isFinite(hours) && hours >= 0)) throw new Error("the time is naught or more");
  const omega = (2 * Math.PI) / asteroid.period_h;
  const limit = barrierRadS(asteroid.density) * 3600;
  if (omega <= limit) return { x: Math.cos(omega * hours), y: Math.sin(omega * hours) };
  return flight(omega / limit, limit * hours);
}
