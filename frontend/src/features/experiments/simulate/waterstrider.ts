/**
 * The runner on the water, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/surface_walker.py` (what
 * the water's surface can carry under four thin legs against what they have to carry, the dimple's depth and its shape), held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the drawings follow at once. Not ported: the page's start, which comes with the
 * defaults. A change to the model is made in Python first.
 */

export type Animal = "paludum" | "tigrina" | "gigas";

/** The engine's `Build`: an animal as it was measured. */
interface Build {
  mass_mg: number;
  body_mm: number;
  middle_mm: number;
  hind_mm: number;
}

/** The engine's `Setup`: the animal, its size against nature's, how many it carries, and the water. */
export interface Setup {
  animal: Animal;
  times: number;
  riders: number;
  tension_mn_m: number;
  contact_deg: number;
}

/** The engine's `WaterstriderFigures`. */
export interface WaterstriderFigures {
  mass_mg: number;
  body_mm: number;
  legs_mm: number;
  break_mn_m: number;
  most_mn: number;
  weight_mn: number;
  load_mn: number;
  margin: number;
  limit_times: number;
  needed_mm: number | null;
  floats: boolean;
  slope_deg: number | null;
  depth_mm: number | null;
  deepest_mm: number;
  hollow_mm3: number | null;
}

const DENSITY_KG_M3 = 1000.0;
const G_M_S2 = 9.80665;

export const ANIMALS: Readonly<Record<Animal, Build>> = {
  paludum: { mass_mg: 48.0, body_mm: 15.5, middle_mm: 13.4, hind_mm: 9.5 },
  tigrina: { mass_mg: 115.0, body_mm: 17.2, middle_mm: 23.9, hind_mm: 19.1 },
  gigas: { mass_mg: 414.0, body_mm: 35.2, middle_mm: 53.5, hind_mm: 73.5 },
};

/** The sliders' ends, which the engine keeps to as well. */
export const TIMES: readonly [number, number] = [0.5, 5.0];
export const RIDERS: readonly [number, number] = [0, 20];
export const TENSION_MN_M: readonly [number, number] = [20.0, 75.0];
export const CONTACT_DEG: readonly [number, number] = [0.0, 180.0];

const within = (value: number, [low, high]: readonly [number, number]) =>
  Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!Object.hasOwn(ANIMALS, setup.animal)) throw new Error("the animal is one of the three measured");
  if (!within(setup.times, TIMES)) throw new Error("the animal is 0.5 to 5 times as large as in nature");
  if (!Number.isInteger(setup.riders)) throw new Error("it carries whole animals");
  if (!within(setup.riders, RIDERS)) throw new Error("it carries 0 to 20 more of its kind");
  if (!within(setup.tension_mn_m, TENSION_MN_M)) throw new Error("the surface tension is 20 to 75 mN/m");
  if (!within(setup.contact_deg, CONTACT_DEG)) throw new Error("the contact angle is 0 to 180 degrees");
}

const radians = (deg: number) => (deg * Math.PI) / 180;

const capillaryMm = (setup: Setup) => 1000 * Math.sqrt(setup.tension_mn_m / 1000 / (DENSITY_KG_M3 * G_M_S2));

/** The steepest the surface can rise from the leg: the contact angle, and no more than upright. */
const steepest = (setup: Setup) => radians(Math.min(90, setup.contact_deg));

const depthMm = (setup: Setup, slope: number) => 2 * capillaryMm(setup) * Math.sin(slope / 2);

export function figures(setup: Setup): WaterstriderFigures {
  checkSetup(setup);
  const build = ANIMALS[setup.animal];
  const mass = build.mass_mg * setup.times ** 3;
  const legs = 2 * (build.middle_mm + build.hind_mm) * setup.times;
  const perMetre = 2 * setup.tension_mn_m * Math.sin(steepest(setup));
  const most = (perMetre * legs) / 1000;
  const weight = (mass * G_M_S2) / 1000;
  const load = weight * (1 + setup.riders);
  const floats = load <= most;
  const slope = floats ? Math.asin(Math.min(1, load / ((2 * setup.tension_mn_m * legs) / 1000))) : null;
  return {
    mass_mg: mass,
    body_mm: build.body_mm * setup.times,
    legs_mm: legs,
    break_mn_m: perMetre,
    most_mn: most,
    weight_mn: weight,
    load_mn: load,
    margin: most / weight,
    limit_times: setup.times * Math.sqrt(most / weight),
    needed_mm: perMetre > 0 ? (1000 * load) / perMetre : null,
    floats,
    slope_deg: slope === null ? null : (slope * 180) / Math.PI,
    depth_mm: slope === null ? null : depthMm(setup, slope),
    deepest_mm: depthMm(setup, steepest(setup)),
    hollow_mm3: slope === null ? null : 2 * legs * capillaryMm(setup) ** 2 * Math.sin(slope),
  };
}

/** The surface beside a leg where it rises at `slope_deg`: how far from the leg and how far under the level, mm, outwards. */
export function surface(setup: Setup, slope_deg: number, points: number): [number, number][] {
  checkSetup(setup);
  if (!within(slope_deg, [0, 90])) throw new Error("the surface rises at 0 to 90 degrees");
  if (points < 2) throw new Error("a line has two points or more");
  const length = capillaryMm(setup);
  const start = radians(slope_deg);
  if (start === 0) {
    return [
      [0, 0],
      [6 * length, 0],
    ];
  }
  const out = (slope: number) => Math.log(Math.tan(slope / 4)) + 2 * Math.cos(slope / 2);
  return Array.from({ length: points }, (_, k) => {
    const slope = start * Math.exp((-6 * k) / (points - 1));
    return [length * (out(start) - out(slope)), depthMm(setup, slope)];
  });
}
