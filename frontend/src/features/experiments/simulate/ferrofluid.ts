/**
 * The spikes in the ferrofluid, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ferrofluid.py` — the Langevin law and
 * its straight line, the fluid's field under the applied induction, the pull
 * against gravity and surface tension, the onset, the band of growing
 * ripples, their growth with and without viscosity, the fastest one, and the
 * spikes' drawn rise — held to it by `simulate.test.ts`.
 *
 * Why here: the field slider answers at every notch and the spikes rise frame
 * by frame; every figure is a closed form or a halving. There is no route; a
 * change to the physics is made in Python first. Not ported: the engine's
 * refusal of a fluid too weakly magnetic to spike (the page's three are the
 * engine's own).
 */
import { G } from "./constants";

/** The magnetic constant, N/A² (CODATA 2022). */
export const MU0 = 1.25663706127e-6;

export type Law = "curve" | "line";
export const LAWS: readonly Law[] = ["curve", "line"];

/** The engine's `Fluid`: as its source measured it. */
export interface Fluid {
  density_kg_m3: number;
  tension_n_m: number;
  viscosity_pa_s: number;
  susceptibility: number;
  saturation_a_m: number;
  measured_mt: number;
}

export type FluidName = "thick" | "medium" | "thin";
export const FLUID_NAMES: readonly FluidName[] = ["thick", "medium", "thin"];

const fluid = (
  density_kg_m3: number,
  tension_n_m: number,
  viscosity_pa_s: number,
  susceptibility: number,
  saturation_a_m: number,
  measured_mt: number,
): Fluid => ({ density_kg_m3, tension_n_m, viscosity_pa_s, susceptibility, saturation_a_m, measured_mt });

export const FLUIDS: Record<FluidName, Fluid> = {
  thick: fluid(1236.0, 0.03057, 0.12, 1.172, 14590.0, 16.747),
  medium: fluid(1097.0, 0.0289, 0.0519, 0.91, 12120.0, 21.7),
  thin: fluid(1005.0, 0.024, 0.0042, 0.65, 10920.0, 25.7),
};

/** Water at 25 °C: density kg/m³, surface tension N/m. */
export const WATER_DENSITY_KG_M3 = 997.04702;
export const WATER_TENSION_N_M = 0.07199;

/** The page's field, mT. */
export const FIELD_MAX_MT = 40.0;
/** The ripple always there, as a share of the drawn height. */
export const SEED = 1e-3;
/** How fast the spikes sink back below the onset, 1/s: drawn. */
export const SINK_PER_S = 4.0;

const HALVINGS = 64;
const SERIES_BELOW = 0.1;

/** The engine's `Dish`: which fluid, and the applied field in mT. */
export interface Dish {
  fluid: FluidName;
  field_mt: number;
}

function checkedLaw(law: Law): void {
  if (!LAWS.includes(law)) throw new Error("the law is the curve or the line");
}

/** `3L(x)/x`: `M/(χ₀H)`. */
export function chord(x: number): number {
  if (x < 0) throw new Error("x of naught or more");
  if (x < SERIES_BELOW) {
    const y = x * x;
    return 1 - y / 15 + (2 * y * y) / 315 - (y * y * y) / 1575;
  }
  const e = Math.exp(-2 * x);
  return (3 * ((1 + e) / -Math.expm1(-2 * x) - 1 / x)) / x;
}

/** `3L′(x)`: `(dM/dH)/χ₀`. */
export function tangent(x: number): number {
  if (x < 0) throw new Error("x of naught or more");
  if (x < SERIES_BELOW) {
    const y = x * x;
    return 1 - y / 5 + (2 * y * y) / 63 - (y * y * y) / 225;
  }
  const e = Math.exp(-2 * x);
  return 3 * (1 / (x * x) - (4 * e) / Math.expm1(-2 * x) ** 2);
}

function shares(f: Fluid, hAM: number, law: Law): [number, number] {
  checkedLaw(law);
  if (hAM < 0) throw new Error("a field of naught or more");
  if (law === "line") return [1.0, 1.0];
  const x = (3 * f.susceptibility * hAM) / f.saturation_a_m;
  return [chord(x), tangent(x)];
}

/** `M(H)`, A/m. */
export function magnetisationAM(f: Fluid, hAM: number, law: Law = "curve"): number {
  return f.susceptibility * hAM * shares(f, hAM, law)[0];
}

/** `r₀ = √(μ_c·μ_t)/μ₀`. */
export function permeabilityRatio(f: Fluid, hAM: number, law: Law = "curve"): number {
  const [share, slope] = shares(f, hAM, law);
  return Math.sqrt((1 + f.susceptibility * share) * (1 + f.susceptibility * slope));
}

/** The fluid's `H` under the applied induction `B`, A/m. */
export function insideAM(f: Fluid, bT: number, law: Law = "curve"): number {
  if (bT < 0) throw new Error("a field of naught or more");
  let low = bT / (MU0 * (1 + f.susceptibility));
  let high = bT / MU0;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (MU0 * (mid + magnetisationAM(f, mid, law)) < bT) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** The pull `C = μ₀M²·r₀/(1 + r₀)` at the fluid's `H`, Pa. */
export function pullAtH(f: Fluid, hAM: number, law: Law = "curve"): number {
  const m = magnetisationAM(f, hAM, law);
  const r0 = permeabilityRatio(f, hAM, law);
  return (MU0 * m * m * r0) / (1 + r0);
}

/** The pull under the applied induction, Pa. */
export function pullPa(f: Fluid, bT: number, law: Law = "curve"): number {
  return pullAtH(f, insideAM(f, bT, law), law);
}

/** `C_c = 2√(ρgσ)`, Pa. */
export function criticalPullPa(f: Fluid): number {
  return 2 * Math.sqrt(f.density_kg_m3 * G * f.tension_n_m);
}

/** `λ = 2π√(σ/(ρg))`, m. */
export function slowestRippleM(densityKgM3: number, tensionNM: number): number {
  if (densityKgM3 <= 0 || tensionNM <= 0) throw new Error("a liquid of some density and surface tension");
  return 2 * Math.PI * Math.sqrt(tensionNM / (densityKgM3 * G));
}

/** `√(σ/(ρg))`, m. */
export function capillaryLengthM(densityKgM3: number, tensionNM: number): number {
  return slowestRippleM(densityKgM3, tensionNM) / (2 * Math.PI);
}

/** Neighbouring spikes of a hexagonal pattern: `2λ/√3`, m. */
export function spikeDistanceM(wavelengthM: number): number {
  if (wavelengthM <= 0) throw new Error("a wavelength above naught");
  return (2 * wavelengthM) / Math.sqrt(3);
}

/** The applied induction at which the first ripple grows, T. */
export function onsetT(f: Fluid, law: Law = "curve"): number {
  checkedLaw(law);
  const target = criticalPullPa(f);
  let high = 1000.0;
  while (pullAtH(f, high, law) < target) high *= 2;
  let low = 0.0;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (pullAtH(f, mid, law) < target) low = mid;
    else high = mid;
  }
  const h = (low + high) / 2;
  return MU0 * (h + magnetisationAM(f, h, law));
}

/** `ρgk + σk³ − C·k²`. */
export function restoring(f: Fluid, pull: number, k: number): number {
  if (k <= 0) throw new Error("a wavenumber above naught");
  return f.density_kg_m3 * G * k + f.tension_n_m * k ** 3 - pull * k * k;
}

function spread(f: Fluid, k: number): number {
  const nu = f.viscosity_pa_s / f.density_kg_m3;
  return 4 * f.density_kg_m3 * nu * nu * k ** 4;
}

function viscousX(d: number): number {
  let low = 0.0;
  let high = 2 * Math.sqrt(d);
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if ((1 + mid / 2) ** 2 - Math.sqrt(1 + mid) < d) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** How fast a ripple of `k` grows, 1/s. */
export function growthPerS(f: Fluid, pull: number, k: number, viscous = true): number {
  const flat = restoring(f, pull, k);
  if (flat >= 0) return 0.0;
  if (!viscous) return Math.sqrt(-flat / f.density_kg_m3);
  const nu = f.viscosity_pa_s / f.density_kg_m3;
  return viscousX(-flat / spread(f, k)) * nu * k * k;
}

/** The wavenumbers that grow, 1/m, or null. */
export function band(f: Fluid, pull: number): [number, number] | null {
  const rhoG = f.density_kg_m3 * G;
  const sigma = f.tension_n_m;
  const disc = pull * pull - 4 * rhoG * sigma;
  if (disc <= 0) return null;
  const q = (pull + Math.sqrt(disc)) / 2;
  return [rhoG / q, q / sigma];
}

function rising(f: Fluid, pull: number, k: number): boolean {
  const flat = restoring(f, pull, k);
  const x = viscousX(-flat / spread(f, k));
  const slope = f.density_kg_m3 * G + 3 * f.tension_n_m * k * k - 2 * pull * k;
  const kDd = -(slope * k - 4 * flat) / spread(f, k);
  return 2 * x * (1 + x / 2 - 1 / (2 * Math.sqrt(1 + x))) + kDd > 0;
}

/** The fastest ripple and its rate, `[k, s]`, or null. */
export function fastest(f: Fluid, pull: number, viscous = true): [number, number] | null {
  const edges = band(f, pull);
  if (edges === null) return null;
  if (!viscous) {
    const sigma = f.tension_n_m;
    const k = (pull + Math.sqrt(pull * pull - 3 * f.density_kg_m3 * G * sigma)) / (3 * sigma);
    return [k, growthPerS(f, pull, k, false)];
  }
  let [low, high] = edges;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (rising(f, pull, mid)) low = mid;
    else high = mid;
  }
  const k = (low + high) / 2;
  return [k, growthPerS(f, pull, k)];
}

/** The spikes' drawn height after `dtS`, as a share of the drawn height. */
export function rise(amplitude: number, ratePerS: number, dtS: number): number {
  if (!(amplitude > 0 && amplitude <= 1)) throw new Error("an amplitude between naught and the full height");
  if (dtS < 0) throw new Error("a time from naught on");
  const e = Math.exp(Math.min(ratePerS * dtS, 700.0));
  return Math.max(SEED, (amplitude * e) / (1 + amplitude * (e - 1)));
}

/** The engine's `FerrofluidFigures`. */
export interface FerrofluidFigures {
  onset_mt: number;
  line_onset_mt: number;
  measured_mt: number;
  critical_ka_m: number;
  wavelength_mm: number;
  spike_mm: number;
  capillary_mm: number;
  inside_ka_m: number;
  magnetisation_ka_m: number;
  ratio: number;
  pull_share: number;
  band_mm: [number, number] | null;
  fastest_mm: number | null;
  rate_per_s: number;
  ideal_fastest_mm: number | null;
  ideal_rate_per_s: number;
}

const mm = (k: number) => ((2 * Math.PI) / k) * 1000;

export function figures(dish: Dish): FerrofluidFigures {
  const f = FLUIDS[dish.fluid];
  const b = dish.field_mt / 1000;
  const onset = onsetT(f);
  const h = insideAM(f, b);
  const pull = pullAtH(f, h);
  const edges = band(f, pull);
  const viscous = fastest(f, pull);
  const ideal = fastest(f, pull, false);
  const wavelength = slowestRippleM(f.density_kg_m3, f.tension_n_m);
  const hC = insideAM(f, onset);
  return {
    onset_mt: onset * 1000,
    line_onset_mt: onsetT(f, "line") * 1000,
    measured_mt: f.measured_mt,
    critical_ka_m: magnetisationAM(f, hC) / 1000,
    wavelength_mm: wavelength * 1000,
    spike_mm: spikeDistanceM(wavelength) * 1000,
    capillary_mm: capillaryLengthM(f.density_kg_m3, f.tension_n_m) * 1000,
    inside_ka_m: h / 1000,
    magnetisation_ka_m: magnetisationAM(f, h) / 1000,
    ratio: permeabilityRatio(f, h),
    pull_share: pull / criticalPullPa(f),
    band_mm: edges === null ? null : [mm(edges[1]), mm(edges[0])],
    fastest_mm: viscous === null ? null : mm(viscous[0]),
    rate_per_s: viscous === null ? 0.0 : viscous[1],
    ideal_fastest_mm: ideal === null ? null : mm(ideal[0]),
    ideal_rate_per_s: ideal === null ? 0.0 : ideal[1],
  };
}
