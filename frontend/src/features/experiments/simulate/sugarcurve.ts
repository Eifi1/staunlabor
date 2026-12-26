/**
 * Sugar after a meal, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/insulin_loop.py`: glucose comes
 * out of the gut into the blood, insulin answers, the tissues, the liver and the kidneys take, stepped by Runge and Kutta a minute at a
 * time over six hours; held to it by `simulate.test.ts`.
 *
 * Why here: the curves answer the sliders at once and the clock runs at the reader's pace. A change to the model is made in Python first.
 */

const K2 = 0.633;
const K3 = 5.0e-5;
const K4 = 1.0e-3;
const K5 = 3.8e-3;
const K6 = 0.582;
const K7 = 2.2e-2;
const K8 = 4.71;
const K9 = 1.08e-2;
const SHAPE = 1.35;
const KM_MMOL_L = 0.63;
const LIVER_MMOL_L_MIN = 0.043;
const KIDNEY_MMOL_L = 9;
const KIDNEY_RATE = 0.1;
const TAU_I_MIN = 31;
const TAU_D_MIN = 3;
const MMOL_PER_MG = 0.005551;
/** The glucose's room, L: 17/70 L a kilogram, 70 kg. */
const ROOM_L = (17 / 70) * 70;
const WINDOW_MIN = 30;
const FASTING_MU_L = 10;
const BLOOD_L = 5;

export const END_MIN = 360;
const BACK_MMOL_L = 0.5;
const LATER_MIN = 120;

export const SUGAR_G: readonly [number, number] = [10, 100];
export const HALF_MIN: readonly [number, number] = [40, 180];
export const FASTING_MMOL_L: readonly [number, number] = [4, 5.5];
export const ANSWER: readonly [number, number] = [0, 2];

/** The engine's `Setup`: the glucose eaten, g, after how long half of it has left the stomach, min, the fasting glucose, mmol/L, and how
 *  strongly the pancreas answers, 1 as published. */
export interface Setup {
  sugar_g: number;
  half_min: number;
  fasting_mmol_l: number;
  answer: number;
}

/** The engine's `Minute`: the body at one full minute, the flows in g a minute. */
export interface Minute {
  stomach_g: number;
  glucose_mmol_l: number;
  insulin_mu_l: number;
  gut_g_min: number;
  liver_g_min: number;
  tissue_g_min: number;
  kidney_g_min: number;
  urine_g: number;
}

/** The engine's `Figures`. */
export interface SugarFigures {
  peak_mmol_l: number;
  peak_min: number;
  insulin_mu_l: number;
  insulin_min: number;
  later_mmol_l: number;
  back_min: number | null;
  low_mmol_l: number;
  low_min: number;
  urine_g: number;
  blood_g: number;
  all_mmol_l: number;
}

/** Gut, mg; glucose, mmol/L; insulin, mU/L; the integral, mmol·min/L; urine, mmol/L of the glucose's room. */
type State = readonly [number, number, number, number, number];

function checkSetup(setup: Setup): void {
  const bounds: [keyof Setup, readonly [number, number]][] = [
    ["sugar_g", SUGAR_G],
    ["half_min", HALF_MIN],
    ["fasting_mmol_l", FASTING_MMOL_L],
    ["answer", ANSWER],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(setup[name] >= low && setup[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** What a concentration in the glucose's room weighs, g. */
const grams = (mmolL: number) => (mmolL * ROOM_L) / (MMOL_PER_MG * 1000);

const rateOf = (setup: Setup) => Math.log(2) ** (1 / SHAPE) / setup.half_min;

/** The share of the meal still in the stomach. */
const leftAt = (setup: Setup, t: number) => Math.exp(-((rateOf(setup) * t) ** SHAPE));

/** Out of the gut, out of the liver, into the tissues, into the urine, mmol/L a minute. */
function flows(setup: Setup, [gut, glucose, insulin]: State): readonly [number, number, number, number] {
  const fasting = setup.fasting_mmol_l;
  const resting = (LIVER_MMOL_L_MIN * (KM_MMOL_L + fasting)) / fasting - K5 * FASTING_MU_L;
  return [
    (K2 * gut * MMOL_PER_MG) / ROOM_L,
    LIVER_MMOL_L_MIN - K3 * (glucose - fasting) - K4 * (insulin - FASTING_MU_L),
    ((resting + K5 * insulin) * glucose) / (KM_MMOL_L + glucose),
    (KIDNEY_RATE / ROOM_L) * Math.max(0, glucose - KIDNEY_MMOL_L),
  ];
}

/** The five rates of change `t` minutes after the meal; `before` is the glucose 30 minutes earlier. */
function slopes(setup: Setup, t: number, state: State, before: number): State {
  const [gut, glucose, insulin, recent] = state;
  const rate = rateOf(setup);
  const meal = SHAPE * rate ** SHAPE * t ** (SHAPE - 1) * leftAt(setup, t) * setup.sugar_g * 1000;
  const [into, liver, tissue, kidney] = flows(setup, state);
  const rise = into + liver - tissue - kidney;
  const clearing = (K7 * setup.fasting_mmol_l * WINDOW_MIN) / (TAU_I_MIN * FASTING_MU_L) + K9;
  const secreted = K6 * (glucose - setup.fasting_mmol_l) + (K7 / TAU_I_MIN) * recent + K8 * TAU_D_MIN * rise;
  return [
    meal - K2 * gut,
    rise,
    setup.answer * secreted - clearing * (insulin - FASTING_MU_L),
    glucose - before,
    kidney,
  ];
}

const along = (s: State, v: State, dt: number): State => [
  s[0] + dt * v[0],
  s[1] + dt * v[1],
  s[2] + dt * v[2],
  s[3] + dt * v[3],
  s[4] + dt * v[4],
];

function minuteOf(setup: Setup, t: number, state: State): Minute {
  const [into, liver, tissue, kidney] = flows(setup, state);
  return {
    stomach_g: setup.sugar_g * leftAt(setup, t),
    glucose_mmol_l: state[1],
    insulin_mu_l: state[2],
    gut_g_min: grams(into),
    liver_g_min: grams(liver),
    tissue_g_min: grams(tissue),
    kidney_g_min: grams(kidney),
    urine_g: grams(state[4]),
  };
}

/** The body at every full minute from the meal to six hours after it. */
export function course(setup: Setup): Minute[] {
  checkSetup(setup);
  const fasting = setup.fasting_mmol_l;
  let state: State = [0, fasting, FASTING_MU_L, 0, 0];
  const minutes: Minute[] = [];
  const values: number[] = [];
  const rises: number[] = [];
  const earlier = (k: number) => (k <= 0 ? fasting : values[k]);
  /** Half a minute after minute `k`, by Hermite's cubic. */
  const between = (k: number) => (k < 0 ? fasting : (values[k] + values[k + 1]) / 2 + (rises[k] - rises[k + 1]) / 8);
  for (let t = 0; t <= END_MIN; t++) {
    const back = t - WINDOW_MIN;
    minutes.push(minuteOf(setup, t, state));
    values.push(state[1]);
    const one = slopes(setup, t, state, earlier(back));
    rises.push(one[1]);
    const two = slopes(setup, t + 0.5, along(state, one, 0.5), between(back));
    const three = slopes(setup, t + 0.5, along(state, two, 0.5), between(back));
    const four = slopes(setup, t + 1, along(state, three, 1), earlier(back + 1));
    state = along(state, along(along(along(one, two, 2), three, 2), four, 1), 1 / 6);
  }
  return minutes;
}

const highest = (values: number[]) => values.reduce((best, v, k) => (v > values[best] ? k : best), 0);

/** The page's numbers, read from the `minutes` of `course`. */
export function figures(setup: Setup, minutes: Minute[]): SugarFigures {
  const fasting = setup.fasting_mmol_l;
  const glucose = minutes.map((m) => m.glucose_mmol_l);
  const insulin = minutes.map((m) => m.insulin_mu_l);
  const [peak, most] = [highest(glucose), highest(insulin)];
  let low = peak;
  let back = 0;
  glucose.forEach((g, k) => {
    if (k > peak && g < glucose[low]) low = k;
    if (Math.abs(g - fasting) > BACK_MMOL_L) back = k + 1;
  });
  return {
    peak_mmol_l: glucose[peak],
    peak_min: peak,
    insulin_mu_l: insulin[most],
    insulin_min: most,
    later_mmol_l: glucose[LATER_MIN],
    back_min: back <= END_MIN ? back : null,
    low_mmol_l: glucose[low],
    low_min: low,
    urine_g: minutes[minutes.length - 1].urine_g,
    blood_g: (fasting * BLOOD_L) / (MMOL_PER_MG * 1000),
    all_mmol_l: fasting + (setup.sugar_g * 1000 * MMOL_PER_MG) / ROOM_L,
  };
}
