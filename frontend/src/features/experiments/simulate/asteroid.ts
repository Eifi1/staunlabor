/**
 * A probe that hits an asteroid years ahead, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/asteroid_deflection.py`, the nudge, what the years make
 * of it, the way past the earth and the page's figures, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the drawing and the chart follow at once. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export const PROBE_KM_S = 6.1448;
export const DART_KG = 579.4;
export const BETA = 2.1;
export const DENSITY = 1540.0;
export const MEASURED_MM_S = 2.7;
export const PAIR_KM = 1.206;
export const PAIR_HOURS = 11.92148;
export const EARTH_KM = 6371.0;
export const EARTH_KM_S = 29.7827;
export const ESCAPE_KM_S = 11.186;
export const YEAR_S = 31_557_600.0;
export const CROSSING_DEG = 30.0;
export const SHATTERS_J_KG = 100.0;
export const STEPS = 60;

/** The engine's `Nudge`: how many whole years ahead, the probe's mass, the asteroid's width, and β. */
export interface Nudge {
  years: number;
  probe_kg: number;
  size_m: number;
  beta: number;
}

/** The engine's `AsteroidFigures`. */
export interface AsteroidFigures {
  mass_kg: number;
  push_mm_s: number;
  yearly_km: number;
  behind_km: number;
  late_s: number;
  aside_km: number;
  needed_km: number;
  nearest_km: number;
  misses: boolean;
  enough_years: number;
  enough_mm_s: number;
  enough_kg: number;
  energy_j_kg: number;
  shatters: boolean;
}

/** The engine's `Nudge.__post_init__`: the same bounds, the same refusals. */
function checkNudge(n: Nudge): void {
  const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;
  if (!within(n.years, 1, 50) || !Number.isInteger(n.years))
    throw new Error("the probe hits 1 to 50 whole years before");
  if (!within(n.probe_kg, 100, 10_000)) throw new Error("the probe has 100 to 10000 kg");
  if (!within(n.size_m, 50, 1000)) throw new Error("the asteroid is 50 to 1000 m across");
  if (!within(n.beta, 1, 6)) throw new Error("the push is 1 to 6 times the probe's momentum");
}

const asteroidKg = (sizeM: number) => (DENSITY * Math.PI * sizeM ** 3) / 6;

const pushMS = (n: Nudge) => (n.beta * n.probe_kg * PROBE_KM_S * 1000) / asteroidKg(n.size_m);

/** Half the angle at which the two ways cross. */
const HALF_CROSSING = (CROSSING_DEG * Math.PI) / 180 / 2;

/** By how many minutes a lap round Didymos gets shorter if Dimorphos is braked by this. */
export function shorterMin(pushMmS: number): number {
  const pairMS = (2 * Math.PI * PAIR_KM * 1000) / (PAIR_HOURS * 3600);
  return ((3 * pushMmS) / 1000 / pairMS) * PAIR_HOURS * 60;
}

/** How far a body pushed forwards is ahead of where it would be, km; negative is behind. */
export function aheadKm(pushMmS: number, years: number): number {
  const n = (2 * Math.PI) / YEAR_S;
  const t = years * YEAR_S;
  return (pushMmS / 1e6) * ((4 * Math.sin(n * t)) / n - 3 * t);
}

const approachKmS = () => 2 * EARTH_KM_S * Math.sin(HALF_CROSSING);

const aimKm = (speedKmS: number) => EARTH_KM * Math.sqrt(1 + (ESCAPE_KM_S / speedKmS) ** 2);

const bendKm = () => (EARTH_KM * (ESCAPE_KM_S / approachKmS()) ** 2) / 2;

function nearestKm(asideKm: number): number {
  const k = bendKm();
  return asideKm ** 2 / (Math.hypot(k, asideKm) + k);
}

/** The way past the earth, seen from it, km: from the left at `asideKm` over its middle, bent by its pull, as far
 *  as `farKm` out again or down to the ground. */
export function flyby(asideKm: number, farKm: number): [number, number][] {
  const k = bendKm();
  const nearest = nearestKm(asideKm);
  const e = 1 + nearest / k;
  const lowest = Math.max(EARTH_KM, nearest);
  const far = Math.max(farKm, 2 * lowest);
  const leaves = nearest > EARTH_KM;
  const opened = 2 * Math.atan(Math.sqrt(((e + 1) * k) / nearest));
  return Array.from({ length: STEPS * (leaves ? 2 : 1) + 1 }, (_, step) => {
    const r = lowest + (far - lowest) * (1 - step / STEPS) ** 2;
    const turned = 2 * Math.atan(Math.sqrt(((e + 1) * k * (r - nearest)) / (nearest * (r + k * (e + 1)))));
    const angle = Math.PI - opened + (step <= STEPS ? turned : -turned);
    return [r * Math.cos(angle), r * Math.sin(angle)];
  });
}

/** The page's numbers for `n`. */
export function figures(n: Nudge): AsteroidFigures {
  checkNudge(n);
  const mass = asteroidKg(n.size_m);
  const push = pushMS(n);
  const yearly = -aheadKm(push * 1000, 1);
  const behind = yearly * n.years;
  const aside = behind * Math.cos(HALF_CROSSING);
  const needed = aimKm(approachKmS());
  const energy = (n.probe_kg * (PROBE_KM_S * 1000) ** 2) / 2 / mass;
  return {
    mass_kg: mass,
    push_mm_s: push * 1000,
    yearly_km: yearly,
    behind_km: behind,
    late_s: behind / EARTH_KM_S,
    aside_km: aside,
    needed_km: needed,
    nearest_km: nearestKm(aside),
    misses: aside > needed,
    enough_years: (n.years * needed) / aside,
    enough_mm_s: (push * 1000 * needed) / aside,
    enough_kg: (n.probe_kg * needed) / aside,
    energy_j_kg: energy,
    shatters: energy >= SHATTERS_J_KG,
  };
}
