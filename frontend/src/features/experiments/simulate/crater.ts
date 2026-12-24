/**
 * How wide a hole a body from space leaves, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/crater_size.py`, the first hole, the crater that
 * stays, its depth, the energy, the mean time and the page's figures, held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the drawing and the chart follow at once. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export const G = 9.81;
export const FACTOR = 1.161;
export const FACTOR_RANGE = [0.8, 1.5] as const;
export const CAVES_IN_KM = 2.56;
export const CHANGE_KM = 3.2;
export const WIDER = 1.25;
export const TNT_J_KG = 4.18e6;
export const ASTEROIDS = 1148.0;
export const THINS_BY = 2.354;
export const CHANCE_A_YEAR = 1.6e-9;
export const BREAKS_UNDER_M = 100.0;

export const STUFFS = { iron: 8000, stone: 2700, ice: 1000 } as const;
export const GROUNDS = { sediment: 2500, crystalline: 2750 } as const;
export type Stuff = keyof typeof STUFFS;
export type Ground = keyof typeof GROUNDS;

/** The engine's `Impact`: what strikes, how big, how fast and how steeply, and what it strikes. */
export interface Impact {
  stuff: Stuff;
  diameter_m: number;
  speed_km_s: number;
  angle_deg: number;
  ground: Ground;
}

/** The engine's `CraterFigures`. */
export interface CraterFigures {
  mass_kg: number;
  energy_j: number;
  megatons: number;
  tnt_times: number;
  first_m: number;
  hole_m: number;
  crater_m: number;
  least_m: number;
  most_m: number;
  times: number;
  depth_m: number;
  rim_m: number | null;
  caved_in: boolean;
  years: number;
  breaks: boolean;
}

/** The engine's `Impact.__post_init__`: the same bounds, the same refusals. */
function checkImpact(i: Impact): void {
  const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;
  if (!Object.hasOwn(STUFFS, i.stuff)) throw new Error(`the body is one of ${Object.keys(STUFFS).join(", ")}`);
  if (!Object.hasOwn(GROUNDS, i.ground)) throw new Error(`the ground is one of ${Object.keys(GROUNDS).join(", ")}`);
  if (!within(i.diameter_m, 30, 20_000)) throw new Error("the body is 30 m to 20 km across");
  if (!within(i.speed_km_s, 5, 72)) throw new Error("the body strikes at 5 to 72 km/s");
  if (!within(i.angle_deg, 15, 90)) throw new Error("the path is 15 to 90 degrees steep");
}

function transientM(i: Impact, factor: number): number {
  const heavier = STUFFS[i.stuff] / GROUNDS[i.ground];
  const steep = Math.sin((i.angle_deg * Math.PI) / 180);
  const moved = i.diameter_m ** 0.78 * (i.speed_km_s * 1000) ** 0.44 * G ** -0.22;
  return factor * Math.cbrt(heavier) * moved * Math.cbrt(steep);
}

const cavesIn = (firstM: number) => firstM > CAVES_IN_KM * 1000;

function craterM(firstM: number): number {
  if (!cavesIn(firstM)) return WIDER * firstM;
  return (1000 * 1.17 * (firstM / 1000) ** 1.13) / CHANGE_KM ** 0.13;
}

const holeM = (firstM: number) => firstM / (2 * Math.sqrt(2));

const rimM = (firstM: number) => (cavesIn(firstM) ? null : (0.07 * firstM ** 4) / craterM(firstM) ** 3);

function depthM(firstM: number): number {
  const wide = craterM(firstM);
  const rim = rimM(firstM);
  if (rim === null) return 1000 * 0.4 * (wide / 1000) ** 0.3;
  const hole = holeM(firstM);
  const rubble = (2.8 * 0.032 * wide * (hole + rim)) / hole;
  return hole + rim - rubble;
}

/** How many times its own mass in TNT a body carries. */
export function tntTimes(speedKmS: number): number {
  return (speedKmS * 1000) ** 2 / 2 / TNT_J_KG;
}

const yearsBetween = (diameterM: number) => (diameterM / 1000) ** THINS_BY / (ASTEROIDS * CHANCE_A_YEAR);

export function figures(i: Impact): CraterFigures {
  checkImpact(i);
  const mass = (STUFFS[i.stuff] * Math.PI * i.diameter_m ** 3) / 6;
  const times = tntTimes(i.speed_km_s);
  const first = transientM(i, FACTOR);
  const wide = craterM(first);
  const [least, most] = FACTOR_RANGE.map((factor) => craterM(transientM(i, factor)));
  return {
    mass_kg: mass,
    energy_j: mass * times * TNT_J_KG,
    megatons: (mass * times) / 1e9,
    tnt_times: times,
    first_m: first,
    hole_m: holeM(first),
    crater_m: wide,
    least_m: least,
    most_m: most,
    times: wide / i.diameter_m,
    depth_m: depthM(first),
    rim_m: rimM(first),
    caved_in: cavesIn(first),
    years: yearsBetween(i.diameter_m),
    breaks: i.stuff !== "iron" && i.diameter_m < BREAKS_UNDER_M,
  };
}
