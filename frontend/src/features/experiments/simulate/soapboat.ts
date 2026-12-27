/**
 * The boat driven by soap, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/soap_boat.py` (the
 * pull of the clean water ahead over the soapy water behind, the drag along the bottom and at the bow, the film that spreads
 * over the dish, and the run by Runge and Kutta's rule), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the boat follows at once. Not ported: the page's start, which comes with the
 * defaults. A change to the model is made in Python first.
 */

export type Fuel = "soap" | "camphor";

/** The engine's `Setup`: the boat, what drives it and the dish. */
export interface Setup {
  fuel: Fuel;
  drop_mn_m: number;
  length_cm: number;
  width_cm: number;
  draft_mm: number;
  dish_cm: number;
}

/** The engine's `Track`: the speed and the way every 0.05 s. */
export interface Track {
  speeds_cm_s: readonly number[];
  ways_m: readonly number[];
}

/** The engine's `SoapboatFigures`. */
export interface SoapboatFigures {
  push_mn: number;
  boat_g: number;
  start_m_s2: number;
  steady_cm_s: number;
  skin_mn: number;
  bow_mn: number;
  full_s: number | null;
  share_end: number;
  last_cm_s: number;
  top_cm_s: number;
  way_m: number;
}

/** The engine's `Moment`. */
export interface Moment {
  covered: number;
  front_mn: number;
  back_mn: number;
  speed_cm_s: number;
  way_m: number;
}

const WATER_MN_M = 72.8;
const DENSITY_KG_M3 = 1000.0;
const VISCOSITY_PA_S = 0.001;
const SKIN = 0.664;
const BOW = 0.5;
const SPREAD_CM2_S: Readonly<Record<Fuel, number>> = { soap: 125.0, camphor: 4.0 };
const LEAVES_S: Readonly<Record<Fuel, number>> = { soap: 0.0, camphor: 0.018 };
const STEP_S = 0.01;
const KEEP = 5;

/** How long the run is shown, s. */
export const END_S = 40.0;

/** The sliders' ends, which the engine keeps to as well. */
export const DROP_MN_M: readonly [number, number] = [0.0, 47.0];
export const LENGTH_CM: readonly [number, number] = [3.0, 12.0];
export const WIDTH_CM: readonly [number, number] = [1.0, 5.0];
export const DRAFT_MM: readonly [number, number] = [0.2, 3.0];
export const DISH_CM: readonly [number, number] = [30.0, 70.0];

const within = (value: number, [low, high]: readonly [number, number]) =>
  Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!Object.hasOwn(SPREAD_CM2_S, setup.fuel)) throw new Error("the boat runs on soap or camphor");
  if (!within(setup.drop_mn_m, DROP_MN_M)) throw new Error("the tension falls by 0 to 47 mN/m");
  if (!within(setup.length_cm, LENGTH_CM)) throw new Error("the boat is 3 to 12 cm long");
  if (!within(setup.width_cm, WIDTH_CM)) throw new Error("the boat is 1 to 5 cm wide");
  if (!within(setup.draft_mm, DRAFT_MM)) throw new Error("the boat lies 0.2 to 3 mm deep");
  if (!within(setup.dish_cm, DISH_CM)) throw new Error("the dish is 30 to 70 cm across");
}

const dishCm2 = (setup: Setup) => (Math.PI * setup.dish_cm ** 2) / 4;

/** The share of the dish's surface that is covered `at_s` after the start. */
function covered(setup: Setup, at_s: number): number {
  const fills = SPREAD_CM2_S[setup.fuel] / dishCm2(setup);
  const leaves = LEAVES_S[setup.fuel];
  return Math.min(1, leaves === 0 ? fills * at_s : (fills / leaves) * (1 - Math.exp(-leaves * at_s)));
}

/** The drag along the bottom and at the bow, N. */
function drags(setup: Setup, speed: number) {
  const width = setup.width_cm / 100;
  return {
    skin: SKIN * width * Math.sqrt(((DENSITY_KG_M3 * VISCOSITY_PA_S * setup.length_cm) / 100) * speed ** 3),
    bow: ((BOW * DENSITY_KG_M3 * width * setup.draft_mm) / 1000) * speed ** 2,
  };
}

function dragN(setup: Setup, speed: number): number {
  const { skin, bow } = drags(setup, speed);
  return skin + bow;
}

const pushN = (setup: Setup) => ((setup.drop_mn_m / 1000) * setup.width_cm) / 100;

const massKg = (setup: Setup) =>
  (((DENSITY_KG_M3 * setup.width_cm) / 100) * (setup.length_cm / 100) * setup.draft_mm) / 1000;

/** The speed at which the drag takes up `share` of the full push, by halving. */
function steadyMS(setup: Setup, share: number): number {
  const push = share * pushN(setup);
  if (push <= 0) return 0;
  let [low, high] = [0, 2];
  for (let k = 0; k < 60; k += 1) {
    const middle = (low + high) / 2;
    if (dragN(setup, middle) < push) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The run from rest over `END_S`, by Runge and Kutta's rule. */
export function track(setup: Setup): Track {
  checkSetup(setup);
  const push = pushN(setup);
  const mass = massKg(setup);
  const gain = (at_s: number, speed: number) =>
    (push * (1 - covered(setup, at_s)) - dragN(setup, Math.max(0, speed))) / mass;
  const half = STEP_S / 2;
  let [speed, way] = [0, 0];
  const speeds = [0];
  const ways = [0];
  for (let step = 0; step < Math.round(END_S / STEP_S); step += 1) {
    const at = step * STEP_S;
    const a = gain(at, speed);
    const b = gain(at + half, speed + half * a);
    const c = gain(at + half, speed + half * b);
    const d = gain(at + STEP_S, speed + STEP_S * c);
    way += STEP_S * speed + (STEP_S ** 2 / 6) * (a + b + c);
    speed = Math.max(0, speed + (STEP_S / 6) * (a + 2 * b + 2 * c + d));
    if ((step + 1) % KEEP === 0) {
      speeds.push(100 * speed);
      ways.push(way);
    }
  }
  return { speeds_cm_s: speeds, ways_m: ways };
}

/** What pulls in front and behind `at_s` after the start, and how the boat goes then. */
export function moment(setup: Setup, run: Track, at_s: number): Moment {
  if (!within(at_s, [0, END_S])) throw new Error("a moment of the 40 s shown");
  const share = covered(setup, at_s);
  const place = at_s / (KEEP * STEP_S);
  const before = Math.min(run.ways_m.length - 2, Math.floor(place));
  const between = (values: readonly number[]) =>
    values[before] + (place - before) * (values[before + 1] - values[before]);
  const perMn = setup.width_cm / 100;
  return {
    covered: share,
    front_mn: (WATER_MN_M - setup.drop_mn_m * share) * perMn,
    back_mn: (WATER_MN_M - setup.drop_mn_m) * perMn,
    speed_cm_s: between(run.speeds_cm_s),
    way_m: between(run.ways_m),
  };
}

export function figures(setup: Setup, run: Track): SoapboatFigures {
  const push = pushN(setup);
  const mass = massKg(setup);
  const steady = steadyMS(setup, 1);
  const { skin, bow } = drags(setup, steady);
  const fills = SPREAD_CM2_S[setup.fuel] / dishCm2(setup);
  const leaves = LEAVES_S[setup.fuel];
  const shareEnd = leaves === 0 ? 1 : fills / leaves;
  return {
    push_mn: 1000 * push,
    boat_g: 1000 * mass,
    start_m_s2: push / mass,
    steady_cm_s: 100 * steady,
    skin_mn: 1000 * skin,
    bow_mn: 1000 * bow,
    full_s: leaves === 0 ? 1 / fills : null,
    share_end: shareEnd,
    last_cm_s: 100 * steadyMS(setup, 1 - shareEnd),
    top_cm_s: Math.max(...run.speeds_cm_s),
    way_m: run.ways_m[run.ways_m.length - 1],
  };
}
