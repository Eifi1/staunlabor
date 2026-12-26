/**
 * The telescope looks into the past, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lookback_time.py` — how old the light of fifteen things in the sky is, how far they
 * are today and were when it left, and the light's way through growing space — held to it by `simulate.test.ts`.
 *
 * Why here: the light's way is drawn at 60 frames a second. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

const LIGHT_YEAR_KM = 9_460_730_472_580.8;
export const YEAR_S = 31_557_600;
const AU_KM = 149_597_870.7;
/** Planck's Hubble constant and share of matter, as in `expanding_universe.py`. */
const HUBBLE_GYR = 3.085677581491367e19 / 3.15576e16;
const PLANCK = 67.4;
const OMEGA_M = 0.315;
const HUBBLE_YR = (1e9 * HUBBLE_GYR) / PLANCK;
const OMEGA_R = 9.21e-5;
const OMEGA_L = 1 - OMEGA_M - OMEGA_R;

/** What one can look at, near to far: its name, its distance in light-years (0: from its redshift), its redshift. */
export const TARGETS = [
  ["moon", 384_402 / LIGHT_YEAR_KM, 0],
  ["sun", AU_KM / LIGHT_YEAR_KM, 0],
  ["neptune", (30.1 * AU_KM) / LIGHT_YEAR_KM, 0],
  ["alpha", 4.344, 0],
  ["pleiades", 444, 0],
  ["orion", 1267, 0],
  ["omega", 17_090, 0],
  ["magellan", 163_000, 0],
  ["andromeda", 2.5e6, 0],
  ["virgo", 53.5e6, 0],
  ["merger", 140e6, 0],
  ["quasar", 0, 0.158],
  ["twin", 0, 1.41],
  ["young", 0, 14.44],
  ["glow", 0, 1089.92],
] as const;
/** What happened on Earth, years ago, the latest first. */
export const EVENTS = [
  ["telescope", 418],
  ["writing", 5200],
  ["ice", 11_700],
  ["sapiens", 300_000],
  ["homo", 2.8e6],
  ["dinosaurs_end", 66e6],
  ["dinosaurs", 233e6],
  ["cambrian", 538.8e6],
  ["oxygen", 2.43e9],
  ["life", 3.5e9],
  ["earth", 4.54e9],
] as const;
const STEPS = 200;
const HALVINGS = 60;
const WAY_POINTS = 61;

/** The engine's `Look`. */
export interface Look {
  target: number;
  way_pct: number;
}

/** The engine's `Moment`: years since the light left, its distance from us then and the thing's, light-years. */
interface Moment {
  elapsed_yr: number;
  light_ly: number;
  thing_ly: number;
}

/** The engine's `Figures`. */
export interface LookbackFigures {
  travel_yr: number;
  distance_ly: number;
  then_ly: number;
  stretch: number;
  age_then_yr: number;
  now: Moment;
  turned_yr: number;
  farthest_ly: number;
  younger: number;
}

/** The same refusals as the engine's `Look`. */
function check({ target, way_pct }: Look): void {
  if (!(Number.isInteger(target) && target >= 0 && target < TARGETS.length))
    throw new Error(`the things to look at are numbered 0 to ${TARGETS.length - 1}`);
  if (!(way_pct >= 0 && way_pct <= 100)) throw new Error("the light has 0 to 100 percent of its time behind it");
}

/** The variable the integrals run in, and the size of all distances at it. */
const root = (a: number) => Math.sqrt(OMEGA_R + OMEGA_M * a);
const sizeAt = (s: number) => Math.max(0, (s * s - OMEGA_R) / OMEGA_M);

/** Between two sizes: the light's time in years, and the distance it covers as that distance is today, light-years. */
function flown(start: number, end: number): [number, number] {
  const first = root(start);
  const step = (root(end) - first) / STEPS;
  let time = 0;
  let way = 0;
  for (let k = 0; k <= STEPS; k++) {
    const s = first + k * step;
    const a = sizeAt(s);
    const weight = k === 0 || k === STEPS ? 1 : k % 2 ? 4 : 2;
    const slice = (weight * 2 * s) / (OMEGA_M * Math.sqrt(s * s + OMEGA_L * a ** 4));
    way += slice;
    time += slice * a;
  }
  return [((time * step) / 3) * HUBBLE_YR, ((way * step) / 3) * HUBBLE_YR];
}

/** `c/H` when all distances were `a` of today's, light-years. */
const lightEdge = (a: number) => HUBBLE_YR / Math.sqrt(OMEGA_R / a ** 4 + OMEGA_M / a ** 3 + OMEGA_L);

/** The size at which light on its way to us since `start` stops moving away; `start` if it never does. */
function turning(start: number): number {
  const recedes = (a: number) => a * flown(a, 1)[1] > lightEdge(a);
  if (!recedes(start)) return start;
  let low = Math.log(start);
  let high = 0;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (recedes(Math.exp(middle))) low = middle;
    else high = middle;
  }
  return Math.exp((low + high) / 2);
}

/** The moment at size `a` of light that left at `start`. */
const at = (start: number, distance: number, a: number): Moment => ({
  elapsed_yr: flown(start, a)[0],
  light_ly: a * flown(a, 1)[1],
  thing_ly: a * distance,
});

/** Where the light and the thing are once a `share` (0 to 1) of the light's time has passed. */
function moment(target: number, share: number): Moment {
  const [, near, redshift] = TARGETS[target];
  if (!redshift) return { elapsed_yr: share * near, light_ly: (1 - share) * near, thing_ly: near };
  const start = 1 / (1 + redshift);
  const [whole, distance] = flown(start, 1);
  if (share === 0 || share === 1) return at(start, distance, share ? 1 : start);
  let low = root(start);
  let high = root(1);
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (flown(start, sizeAt(middle))[0] < share * whole) low = middle;
    else high = middle;
  }
  return at(start, distance, sizeAt((low + high) / 2));
}

/** The sizes between two, evenly from root to root, the ends as they are. */
function sizesBetween(from: number, to: number): number[] {
  const first = root(from);
  const span = root(to) - first;
  const inner = Array.from({ length: WAY_POINTS - 2 }, (_, k) => sizeAt(first + ((k + 1) / (WAY_POINTS - 1)) * span));
  return [from, ...inner, to];
}

/** The light's way from leaving to arriving, for drawing. */
export function way(target: number): Moment[] {
  const redshift = TARGETS[target][2];
  if (!redshift) return [moment(target, 0), moment(target, 1)];
  const start = 1 / (1 + redshift);
  const distance = flown(start, 1)[1];
  return sizesBetween(start, 1).map((a) => at(start, distance, a));
}

let age: number | null = null;
/** The universe's age in the model, years. */
export function ageYr(): number {
  age ??= flown(0, 1)[0];
  return age;
}

/** Light of every age, from today's to the beginning's: its time in years, and how far away today what sent it is. */
export const horizon = (): [number, number][] => sizesBetween(1, 0).map((a) => flown(a, 1));

export function figures(look: Look): LookbackFigures {
  check(look);
  const [, near, redshift] = TARGETS[look.target];
  const start = 1 / (1 + redshift);
  const [travel, distance] = redshift ? flown(start, 1) : [near, near];
  const farthest = redshift ? at(start, distance, turning(start)) : moment(look.target, 0);
  return {
    travel_yr: travel,
    distance_ly: distance,
    then_ly: start * distance,
    stretch: 1 + redshift,
    age_then_yr: ageYr() - travel,
    now: moment(look.target, look.way_pct / 100),
    turned_yr: farthest.elapsed_yr,
    farthest_ly: farthest.light_ly,
    younger: EVENTS.filter(([, ago]) => ago < travel).length,
  };
}
