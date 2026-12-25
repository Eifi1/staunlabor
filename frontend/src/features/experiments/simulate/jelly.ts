/**
 * Water that stands, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/gelatin_gel.py` —
 * the helices a jelly has, how they melt, how stiff their net is and whether a piece of it stands — held to it by
 * `simulate.test.ts`.
 *
 * Why here: every slider and the warming ask anew. A change to the model is made in Python first.
 */

const G0 = 9.80665;
const BOLTZMANN = 1.380649e-23;
const KELVIN = 273.15;
const WATER_KG_M3 = 1000;

const WOUND: readonly (readonly [number, number])[] = [
  [5, 0.615],
  [10, 0.58],
  [20, 0.445],
  [26.5, 0.275],
  [28.2, 0.19],
];
const COLLAGEN_C = 36;
const COLLAGEN_WIDTH_C = 2;
const COOL_C = 10;
const COOL_MELTS_C = 25.5;
const COOL_WIDTH_C = 9;
const HALF_WIDTHS = 2 * Math.log(3 + Math.sqrt(8));

/** Helices in 100 g, g, from which the net hangs together. */
export const THRESHOLD_G = 0.07 * 4.7;
const TWICE_PA = 150;
const EXPONENT = 1.82;
const BOUND_G_G = 0.45;
const HEIGHT_M = 0.05;
const MOST_SAG = 0.3;

export const LEAST_G = 0.2;
export const MOST_G = 10;
export const COLDEST_C = 5;
export const WARMEST_SET_C = 28;
export const HOTTEST_C = 45;

const KNOTS_AT_THRESHOLD = 20;
const MOST_KNOTS = 120;

/** The engine's `Jelly`. */
export interface Jelly {
  gelatine_g: number;
  set_c: number;
  now_c: number;
}

/** The engine's `JellyFigures`. */
export interface JellyFigures {
  share: number;
  helices_g: number;
  stiffness_pa: number;
  mesh_nm: number | null;
  sag: number | null;
  state: "liquid" | "soft" | "stands";
  melting_c: number;
  runs_c: number | null;
  least_g: number;
  bound_g: number;
  free_g: number;
  knots: number;
}

/** The engine's bounds, refused in its words. */
function checkJelly(jelly: Jelly): void {
  const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && lo <= v && v <= hi;
  if (!within(jelly.gelatine_g, LEAST_G, MOST_G)) throw new Error("0.2 to 10 g of gelatine in 100 g");
  if (!within(jelly.set_c, COLDEST_C, WARMEST_SET_C)) throw new Error("it sets at 5 to 28 °C");
  if (!within(jelly.now_c, jelly.set_c, HOTTEST_C)) throw new Error("it has the temperature it set at, or up to 45 °C");
}

/** `χ_s`: the share of the gelatine wound into helices after a hundred hours at `setC`. */
function wound(setC: number): number {
  for (let k = 1; k < WOUND.length; k += 1) {
    const [[cold, more], [warm, less]] = [WOUND[k - 1], WOUND[k]];
    if (setC <= warm) return more + ((less - more) * (setC - cold)) / (warm - cold);
  }
  throw new Error("it sets at 5 to 28 °C");
}

/** `T_m`: the temperature round which the helices melt. */
function meltingC(setC: number): number {
  return COLLAGEN_C - ((COLLAGEN_C - setC) * (COLLAGEN_C - COOL_MELTS_C)) / (COLLAGEN_C - COOL_C);
}

/** `s`: the length of the melting step. */
function stepC(setC: number): number {
  const width = COLLAGEN_WIDTH_C + ((COLLAGEN_C - setC) * (COOL_WIDTH_C - COLLAGEN_WIDTH_C)) / (COLLAGEN_C - COOL_C);
  return width / HALF_WIDTHS;
}

/** The share of the helices still wound at `nowC`: one where it set. */
function left(setC: number, nowC: number): number {
  const [middle, step] = [meltingC(setC), stepC(setC)];
  return (1 + Math.exp((setC - middle) / step)) / (1 + Math.exp((nowC - middle) / step));
}

/** The temperature at which the net falls apart on warming; null where it never held. */
function runsC(jelly: Jelly): number | null {
  const [middle, step] = [meltingC(jelly.set_c), stepC(jelly.set_c)];
  const times = (jelly.gelatine_g * wound(jelly.set_c)) / THRESHOLD_G;
  if (times <= 1) return null;
  return middle + step * Math.log(times * (1 + Math.exp((jelly.set_c - middle) / step)) - 1);
}

/** The page's numbers for one jelly. */
export function figures(jelly: Jelly): JellyFigures {
  checkJelly(jelly);
  const share = wound(jelly.set_c) * left(jelly.set_c, jelly.now_c);
  const helices = jelly.gelatine_g * share;
  const times = helices / THRESHOLD_G;
  const stiff = TWICE_PA * Math.max(0, times - 1) ** EXPONENT;
  const sag = stiff > 0 ? (WATER_KG_M3 * G0 * HEIGHT_M) / (6 * stiff) : null;
  const bound = BOUND_G_G * jelly.gelatine_g;
  return {
    share,
    helices_g: helices,
    stiffness_pa: stiff,
    mesh_nm: stiff > 0 ? 1e9 * ((BOLTZMANN * (KELVIN + jelly.now_c)) / stiff) ** (1 / 3) : null,
    sag,
    state: sag === null ? "liquid" : sag > MOST_SAG ? "soft" : "stands",
    melting_c: meltingC(jelly.set_c),
    runs_c: runsC(jelly),
    least_g: THRESHOLD_G / wound(jelly.set_c),
    bound_g: bound,
    free_g: 100 - jelly.gelatine_g - bound,
    knots: Math.min(MOST_KNOTS, Math.floor(KNOTS_AT_THRESHOLD * times + 0.5)),
  };
}
