/**
 * The Sun on the scales, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/weigh_sun.py` — the weight a distance
 * and a lap tell, the lap round a given weight, the five systems and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the trial weight's companion must follow the reader's slider at
 * once. Closed forms, no time loop. A change to the model is made in Python
 * first.
 */

const G = 6.6743e-11;
const AU_KM = 149_597_870.7;
const DAY_S = 86_400;
const YEAR_D = 365.25;
const EARTH_KG = 5.9722e24;
const SUN_KG = 1.988416e30;
const ROUNDING = 1e-9;

export const SPAN: readonly [number, number] = [0.4, 2];
export const EVEN = 0.005;

export type SystemName = "sun" | "earth" | "jupiter" | "double" | "hole";

/** The engine's `System`: two bodies as measured, each figure in the system's own unit. */
interface System {
  distance: number;
  distance_km: number;
  lap: number;
  lap_d: number;
  mass_kg: number;
  share: number;
  least: number;
  most: number;
  guess: number;
}

/** A system from its figures in the engine's order. */
function system(
  [distance, distance_km]: [number, number],
  [lap, lap_d]: [number, number],
  [mass_kg, share]: [number, number],
  [least, most, guess]: [number, number, number],
): System {
  return { distance, distance_km, lap, lap_d, mass_kg, share, least, most, guess };
}

export const SYSTEMS: Readonly<Record<SystemName, System>> = {
  sun: system([149.598, 1e6], [365.256, 1], [EARTH_KG, 0], [5000, 2e7, 100_000]),
  earth: system([384.4, 1e3], [27.3217, 1], [EARTH_KG, 0.0122], [0.01, 60, 3]),
  jupiter: system([421.8, 1e3], [1.769138, 1], [EARTH_KG, 0], [5, 20_000, 1000]),
  double: system([23.299, AU_KM], [79.762, YEAR_D], [SUN_KG, 0.4573], [0.03, 100, 1]),
  hole: system([1031.3, AU_KM], [16.0455, YEAR_D], [SUN_KG, 0], [50_000, 3e8, 1e6]),
};

/** What goes round whom: distance, km, and lap, d. */
export const SATELLITES: Readonly<
  Record<"sun" | "earth" | "jupiter" | "hole", readonly (readonly [number, number])[]>
> = {
  sun: [
    [57.9e6, 88],
    [108.2e6, 224.7],
    [149.6e6, 365.2],
    [228e6, 687],
    [778.5e6, 4331],
    [1432e6, 10_747],
    [2867e6, 30_589],
    [4515e6, 59_800],
  ],
  earth: [[384.4e3, 27.3217]],
  jupiter: [
    [421.8e3, 1.769138],
    [671.1e3, 3.551181],
    [1070.4e3, 7.154553],
    [1882.7e3, 16.689017],
  ],
  hole: [[1031.3 * AU_KM, 16.0455 * YEAR_D]],
};

/** The engine's `Setup`. */
export interface Setup {
  system: SystemName;
  distance: number;
  lap: number;
  trial: number;
}

/** The engine's `WeighsunFigures`. */
export interface WeighsunFigures {
  weighed: number;
  weighed_kg: number;
  lighter: number;
  ratio: number;
  laps: number;
  trial_lap: number;
  speed_km_s: number;
  fall_mm: number;
}

const inSpan = (value: number, measured: number) =>
  value / measured >= SPAN[0] - ROUNDING && value / measured <= SPAN[1] + ROUNDING;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ system: name, distance, lap, trial }: Setup): void {
  const its = SYSTEMS[name];
  if (!inSpan(distance, its.distance)) {
    throw new Error(`the distance is ${SPAN[0]} to ${SPAN[1]} times the measured one`);
  }
  if (!inSpan(lap, its.lap)) throw new Error(`the lap is ${SPAN[0]} to ${SPAN[1]} times the measured one`);
  if (!(trial >= its.least && trial <= its.most)) {
    throw new Error(`the trial weight is ${its.least} to ${its.most}`);
  }
}

const positive = (x: number) => Number.isFinite(x) && x > 0;

export function weighedKg(distanceKm: number, lapD: number): number {
  if (!(positive(distanceKm) && positive(lapD))) throw new Error("a distance and a lap are more than naught");
  return (4 * Math.PI ** 2 * (distanceKm * 1000) ** 3) / (G * (lapD * DAY_S) ** 2);
}

export function lapOfD(distanceKm: number, massKg: number): number {
  if (!(positive(distanceKm) && positive(massKg))) throw new Error("a distance and a mass are more than naught");
  return (2 * Math.PI * Math.sqrt((distanceKm * 1000) ** 3 / (G * massKg))) / DAY_S;
}

export function figures(setup: Setup): WeighsunFigures {
  checkSetup(setup);
  const its = SYSTEMS[setup.system];
  const distanceKm = setup.distance * its.distance_km;
  const lapD = setup.lap * its.lap_d;
  const kg = weighedKg(distanceKm, lapD);
  const trialLap = lapOfD(distanceKm, setup.trial * its.mass_kg) / its.lap_d;
  const turning = (2 * Math.PI) / (lapD * DAY_S);
  return {
    weighed: kg / its.mass_kg,
    weighed_kg: kg,
    lighter: (its.share * kg) / its.mass_kg,
    ratio: (setup.trial * its.mass_kg) / kg,
    laps: setup.lap / trialLap,
    trial_lap: trialLap,
    speed_km_s: turning * distanceKm,
    fall_mm: (turning ** 2 * distanceKm * 1e6) / 2,
  };
}
