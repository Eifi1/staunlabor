/**
 * Sauerkraut, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/lactic_ferment.py`: how the early and the
 * late lactic bacteria and the others grow in a crock of cabbage, the acid and the pH, and when the acid stops the others, held to it
 * by `simulate.test.ts`.
 *
 * Why here: the days run at the page's pace and the sliders answer at once. A change to the model is made in Python first.
 */

const FRESH_PH = 6;
const BUFFER_MM = 25;
const PK = 3.86;
const LACTIC_G_MOL = 90.08;
const WATER = 0.997;
const WATER_PER_PCT = 0.006;
const EARLY_PACE = 2.35e-3;
const EARLY_COLDEST = -3.32;
const EARLY_PH = [4.23, 9.53] as const;
const EARLY_WATER = 0.926;
const LATE_PACE = 0.041;
const LATE_COLDEST = 3.99;
const LATE_FALL = 0.161;
const LATE_HOTTEST = 43.7;
const LATE_PH = [3.2, 8.3, 9.2] as const;
const LATE_ACID_MM = 35.59;
const LATE_MEASURED_PH = 6.5;
const OTHERS_GENERATION_MIN = 120;
const OTHERS_COLDEST = 4;
const OTHERS_WATER = 0.934;
const OTHERS_PH = 3.9;
const OTHERS_ACID_MM = 10.7;
const OTHERS_LACTATE_MM = 823.4;
const EARLY_ACID_MG = 2.71e-9;
const LATE_ACID_MG = 8.5e-9;
const EARLY_PER_LATE = 100;
export const TEMP_C: readonly [number, number] = [8, 28];
export const SALT_PCT: readonly [number, number] = [0, 5];
export const START_LOG: readonly [number, number] = [4, 6];
export const DAYS: readonly [number, number] = [0, 14];
const STEP_H = 0.5;

const DOUBLINGS_A_DAY = 24 / Math.LN2;
const OTHERS_PACE = (60 * Math.LN2) / OTHERS_GENERATION_MIN / ((WATER - OTHERS_WATER) * (15 - OTHERS_COLDEST) ** 2);

type Rates = readonly [number, number, number];

/** The engine's `Crock`: how warm it stands, °C, the salt, %, the lactic bacteria at the start as a power of ten in a millilitre, and
 *  whether there are any. */
export interface Crock {
  temp_c: number;
  salt_pct: number;
  start_log: number;
  lactic: boolean;
}

/** The engine's `Moment`: the acid in g/L, its undissociated share in mmol/L, the bacteria in a millilitre, how often each kind doubles
 *  in a day now, and how often the others have doubled since the start. */
export interface SauerkrautMoment {
  day: number;
  ph: number;
  acid_g_l: number;
  undissociated_mm: number;
  early_ml: number;
  late_ml: number;
  early_a_day: number;
  late_a_day: number;
  others_a_day: number;
  others_doubled: number;
}

/** The engine's `Stop`: the day the acid stops the others, how often they had doubled by then, the pH and the acid, g/L. */
export interface SauerkrautStop {
  day: number;
  doubled: number;
  ph: number;
  acid_g_l: number;
}

function checkCrock(crock: Crock): void {
  const bounds: ["temp_c" | "salt_pct" | "start_log", readonly [number, number]][] = [
    ["temp_c", TEMP_C],
    ["salt_pct", SALT_PCT],
    ["start_log", START_LOG],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(crock[name] >= low && crock[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The pH at which the juice has taken up the dissociated share of the acid, by halving. */
function phOf(acidMm: number): number {
  let low = 2;
  let high = FRESH_PH;
  for (let k = 0; k < 44; k++) {
    const middle = (low + high) / 2;
    if (acidMm / (1 + 10 ** (PK - middle)) > BUFFER_MM * (FRESH_PH - middle)) high = middle;
    else low = middle;
  }
  return high;
}

const undissociated = (acidMm: number, ph: number) => acidMm / (1 + 10 ** (ph - PK));

/** The late kind's pace by the pH, 1 where it grows best. */
function latePh(ph: number): number {
  const [low, best, high] = LATE_PH;
  const fall = (ph - low) * (ph - high);
  return fall / (fall - (ph - best) ** 2);
}

/** How fast the early, the late and the others grow, 1/h. */
function rates(crock: Crock, acidMm: number, ph: number): Rates {
  const t = crock.temp_c;
  const water = WATER - WATER_PER_PCT * crock.salt_pct;
  const free = undissociated(acidMm, ph);
  const early =
    EARLY_PACE * (water - EARLY_WATER) * Math.max(0, ph - EARLY_PH[0]) * (EARLY_PH[1] - ph) * (t - EARLY_COLDEST) ** 2;
  const late =
    (LATE_PACE * (t - LATE_COLDEST)) ** 2 *
    (1 - Math.exp(LATE_FALL * (t - LATE_HOTTEST))) *
    (latePh(ph) / latePh(LATE_MEASURED_PH)) *
    Math.max(0, 1 - free / LATE_ACID_MM) *
    ((water - EARLY_WATER) / (WATER - EARLY_WATER));
  const others =
    OTHERS_PACE *
    (water - OTHERS_WATER) *
    (t - OTHERS_COLDEST) ** 2 *
    Math.max(0, 1 - 10 ** (OTHERS_PH - ph)) *
    Math.max(0, 1 - free / OTHERS_ACID_MM) *
    (1 - (acidMm - free) / OTHERS_LACTATE_MM);
  return [early, late, others];
}

/** The crock every half hour: the logarithms of the three growths, by Runge and Kutta. */
function* moments(crock: Crock): Generator<SauerkrautMoment> {
  checkCrock(crock);
  const early0 = crock.lactic ? 10 ** crock.start_log : 0;
  const late0 = early0 / EARLY_PER_LATE;
  /** mmol/L, from the cells that have come: mg/mL are g/L. */
  const acid = (early: number, late: number) =>
    (1000 * (EARLY_ACID_MG * early0 * Math.expm1(early) + LATE_ACID_MG * late0 * Math.expm1(late))) / LACTIC_G_MOL;
  const pace = (early: number, late: number) => {
    const now = acid(early, late);
    return rates(crock, now, phOf(now));
  };
  let [early, late, others] = [0, 0, 0];
  const h = STEP_H;
  const steps = Math.round((24 * DAYS[1]) / h);
  for (let k = 0; k <= steps; k++) {
    const now = acid(early, late);
    const ph = phOf(now);
    const a = rates(crock, now, ph);
    yield {
      day: (k * h) / 24,
      ph,
      acid_g_l: (now * LACTIC_G_MOL) / 1000,
      undissociated_mm: undissociated(now, ph),
      early_ml: early0 * Math.exp(early),
      late_ml: late0 * Math.exp(late),
      early_a_day: crock.lactic ? a[0] * DOUBLINGS_A_DAY : 0,
      late_a_day: crock.lactic ? a[1] * DOUBLINGS_A_DAY : 0,
      others_a_day: a[2] * DOUBLINGS_A_DAY,
      others_doubled: others / Math.LN2,
    };
    const b = pace(early + (h / 2) * a[0], late + (h / 2) * a[1]);
    const c = pace(early + (h / 2) * b[0], late + (h / 2) * b[1]);
    const d = pace(early + h * c[0], late + h * c[1]);
    const grown = (i: 0 | 1 | 2) => (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
    early += grown(0);
    late += grown(1);
    others += grown(2);
  }
}

/** Two weeks, every half hour. */
export function course(crock: Crock): SauerkrautMoment[] {
  return [...moments(crock)];
}

/** The first moment at which the acid stops the others, between two half hours by proportion; none without lactic bacteria. */
export function stop(crock: Crock): SauerkrautStop | null {
  let was: SauerkrautMoment | null = null;
  for (const now of moments(crock)) {
    if (was && now.undissociated_mm >= OTHERS_ACID_MM) {
      const share = (OTHERS_ACID_MM - was.undissociated_mm) / (now.undissociated_mm - was.undissociated_mm);
      return {
        day: was.day + share * (now.day - was.day),
        doubled: now.others_doubled,
        ph: was.ph + share * (now.ph - was.ph),
        acid_g_l: was.acid_g_l + share * (now.acid_g_l - was.acid_g_l),
      };
    }
    was = now;
  }
  return null;
}
