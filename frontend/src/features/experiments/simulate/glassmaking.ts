/**
 * Glass from sand, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/glass_network.py`: what soda and lime do to
 * silica's network, how tough the melt is, and how a lump of it sinks under its own weight; held to it by `simulate.test.ts`.
 *
 * Why here: the lump follows the clock and the sliders at once. A change to the model is made in Python first.
 */

export const RECIPES = ["sand", "soda", "glass"] as const;
export type Recipe = (typeof RECIPES)[number];
export const SPANS = ["second", "minute", "hour", "day"] as const;
export type Span = (typeof SPANS)[number];
export const SPANS_S: Readonly<Record<Span, number>> = { second: 1, minute: 60, hour: 3600, day: 86400 };
export const SODA: readonly [number, number] = [13, 30];
export const LIME: readonly [number, number] = [5, 15];
export const TEMPERATURE: readonly [number, number] = [400, 1800];

export const SAND_MELTS_C = 1723;
const SILICA_LOG = -8.6;
const SILICA_J_MOL = 587_400;
const GAS_J_MOL_K = 8.314462618;
const ZERO_C = 273.15;

export const MELTING_LOG = 1;
export const WORKING_LOG = 3;
export const SOFTENING_LOG = 6.6;
export const STIFF_LOG = 12;
const ISOKOM_LOGS = [1.5, 6.6, 12] as const;
/** For each of the three powers of ten the coefficients of 1, n, n², n³, c, c², n·c (n soda, c lime, mol%), °C. */
const ISOKOMS = [
  [1824.497, -30.61, 0.27887, 0, -17.453, 0.12038, 0.19254],
  [939.479, -19.051, 0.32209, -0.00208, -1.791, 0, 0.09392],
  [624.829, -12.854, 0.35785, -0.004179, 6.84, -0.08269, -0.10283],
] as const;

export const HEIGHT_M = 0.1;
export const RADIUS_M = 0.05;
const SILICA_KG_M3 = 2200;
const GLASS_KG_M3 = 2500;
const G_M_S2 = 9.81;
export const TRAY = 3;
const SLICES = 20;

const SIO2_G = 60.084;
const NA2O_G = 61.979;
const CAO_G = 56.077;
const CO2_G = 44.009;

/** The engine's `Setup`. */
export interface Setup {
  recipe: Recipe;
  soda: number;
  lime: number;
  temperature_c: number;
  span: Span;
}

/** The engine's `GlassFigures`. */
export interface GlassFigures {
  state: "grains" | "stiff" | "lump" | "pool";
  log_viscosity: number;
  softens_c: number;
  works_c: number;
  melts_c: number;
  broken_share: number;
  co2_g_per_kg: number;
  height_m: number;
  half_s: number | null;
  outline: [number, number][];
}

/** Refuses what the engine's `Setup` refuses. */
function check({ recipe, soda, lime, temperature_c, span }: Setup): void {
  if (!RECIPES.includes(recipe)) throw new Error(`the recipe is one of ${RECIPES.join(", ")}`);
  if (!SPANS.includes(span)) throw new Error(`the time is one of ${SPANS.join(", ")}`);
  const bounded: [string, number, readonly [number, number]][] = [
    ["the soda, mol%,", soda, SODA],
    ["the lime, mol%,", lime, LIME],
    ["the temperature, °C,", temperature_c, TEMPERATURE],
  ];
  for (const [name, value, [low, high]] of bounded) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

/** The soda and the lime that are in, mol%. */
export function shares({ recipe, soda, lime }: Setup): [number, number] {
  if (recipe === "sand") return [0, 0];
  return [soda, recipe === "glass" ? lime : 0];
}

/** The equation's A, B in °C and T₀ in °C through the model's three points. */
function curve(soda: number, lime: number): [number, number, number] {
  const powers = [1, soda, soda ** 2, soda ** 3, lime, lime ** 2, soda * lime];
  const [thin, soft, stiff] = ISOKOMS.map((row) => row.reduce<number>((sum, b, i) => sum + b * powers[i], 0));
  const [low, mid, high] = ISOKOM_LOGS;
  const ratio = (((mid - low) / (high - low)) * (thin - stiff)) / (thin - soft);
  const t0 = (stiff - ratio * soft) / (1 - ratio);
  const b = ((mid - low) * (soft - t0) * (thin - t0)) / (thin - soft);
  return [low - b / (thin - t0), b, t0];
}

/** The power of ten of the viscosity, Pa·s; without soda, of silica alone. */
export function logViscosity(soda: number, lime: number, celsius: number): number {
  if (soda === 0) return SILICA_LOG + SILICA_J_MOL / (Math.LN10 * GAS_J_MOL_K * (celsius + ZERO_C));
  const [a, b, t0] = curve(soda, lime);
  return a + b / (celsius - t0);
}

/** Where the viscosity has this power of ten, °C. */
function temperatureAt(soda: number, lime: number, logEta: number): number {
  if (soda === 0) return SILICA_J_MOL / (Math.LN10 * GAS_J_MOL_K * (logEta - SILICA_LOG)) - ZERO_C;
  const [a, b, t0] = curve(soda, lime);
  return t0 + b / (logEta - a);
}

/** What is left of the lump's height, as a share. */
const sunk = (k: number) => (k > 1e-9 ? Math.log1p(k) / k : 1);

/** The lump's side, slice by slice from its top to its foot. */
function outlineOf(k: number): [number, number][] {
  return Array.from({ length: SLICES + 1 }, (_, i) => {
    const above = i / SLICES;
    const up = k > 1e-9 ? Math.log((1 + k) / (1 + k * above)) / k : 1 - above;
    return [HEIGHT_M * up, RADIUS_M * Math.sqrt(1 + k * above)];
  });
}

/** The K at which the lump is half as high: ln(1 + K) = K/2, by repeating it. */
function halfK(): number {
  let k = 2.5;
  for (let i = 0; i < 60; i += 1) k = 2 * Math.log1p(k);
  return k;
}

/** Everything the page shows, `share` of the time gone. */
export function figures(setup: Setup, share = 1): GlassFigures {
  check(setup);
  if (!(share >= 0 && share <= 1)) throw new Error("the share of the time is 0 to 1");
  const [soda, lime] = shares(setup);
  const silica = 100 - soda - lime;
  const logEta = logViscosity(soda, lime, setup.temperature_c);
  // What one second adds to K, 1/s.
  const pace = ((soda ? GLASS_KG_M3 : SILICA_KG_M3) * G_M_S2 * HEIGHT_M) / (3 * 10 ** logEta);
  const grains = soda === 0 && setup.temperature_c < SAND_MELTS_C;
  const stands = grains || logEta > STIFF_LOG;
  const k = stands ? 0 : pace * SPANS_S[setup.span] * share;
  const pool = k >= TRAY ** 2 - 1;
  const flowing = pool ? "pool" : "lump";
  const standing = grains ? "grains" : "stiff";
  return {
    state: stands ? standing : flowing,
    log_viscosity: logEta,
    softens_c: temperatureAt(soda, lime, SOFTENING_LOG),
    works_c: temperatureAt(soda, lime, WORKING_LOG),
    melts_c: temperatureAt(soda, lime, MELTING_LOG),
    broken_share: (soda + lime) / (2 * silica),
    co2_g_per_kg: (1000 * (soda + lime) * CO2_G) / (silica * SIO2_G + soda * NA2O_G + lime * CAO_G),
    height_m: pool ? HEIGHT_M / TRAY ** 2 : HEIGHT_M * sunk(k),
    // Nothing sinks faster than it falls.
    half_s: stands ? null : Math.max(halfK() / pace, Math.sqrt(HEIGHT_M / G_M_S2)),
    outline: pool ? [] : outlineOf(k),
  };
}
