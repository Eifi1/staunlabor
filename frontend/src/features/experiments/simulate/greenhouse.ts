/**
 * Why the earth does not freeze, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/greenhouse.py` — the sunlight kept,
 * the ground under one layer of air, the CO₂'s step in the layer's share, the
 * arrows of the drawing, and the ocean's mixed layer stepped by Runge–Kutta
 * every 0.05 years towards its balance — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sun, the albedo, the air and the CO₂ while the
 * years run, and the course starts again from the temperature the ground has
 * then; a course is at most a thousand steps, well within a frame. Not
 * ported: the page's earth, which comes with the defaults. A change to the
 * model is made in Python first.
 */

export const SIGMA_W_M2_K4 = 5.670374419e-8;
export const KELVIN = 273.15;
export const SOLAR_W_M2 = 1361.0;
export const ALBEDO = 0.3;
export const ABSORBED = 0.78;
export const CO2_REF_PPM = 278.0;
export const MYHRE_W_M2 = 5.35;
export const VAPOUR_FACTOR = 2.0;
export const OCEAN_SHARE = 0.7;
export const SEAWATER_KG_M3 = 1025.0;
export const SEAWATER_J_KG_K = 4186.0;
export const MIXED_M = 70.0;
export const CAPACITY_J_M2_K = OCEAN_SHARE * SEAWATER_KG_M3 * SEAWATER_J_KG_K * MIXED_M;
export const YEAR_S = 365.25 * 86400.0;
export const STEP_Y = 0.05;
export const SAMPLE_EVERY = 2;
export const SPAN_TAUS = 5.0;
export const SPAN_ROUND_Y = 5.0;
export const SPAN_Y = [10.0, 50.0] as const;
export const SETTLED_K = 0.05;
export const SOLAR_RANGE = [500.0, 3000.0] as const;
export const ALBEDO_RANGE = [0.0, 0.9] as const;
export const ABSORBED_RANGE = [0.0, 1.0] as const;
export const CO2_RANGE = [100.0, 2000.0] as const;
export const START_RANGE = [100.0, 450.0] as const;

/** The engine's `Planet`: the sun, the albedo, the air's share at 278 ppm, the CO₂, the water vapour. */
export interface Planet {
  solar_w_m2: number;
  albedo: number;
  absorbed: number;
  co2_ppm: number;
  vapour: boolean;
}

/** The engine's `Flows`, W/m². */
export interface Flows {
  sun: number;
  reflected: number;
  absorbed: number;
  ground: number;
  window: number;
  taken: number;
  air: number;
  out: number;
}

/** The engine's `Course`: years since the change, the ground in kelvins, where it goes, the time constant there. */
export interface Course {
  year: number[];
  surface_k: number[];
  target_k: number;
  tau_y: number;
}

/** The engine's `GreenhouseFigures`. */
export interface GreenhouseFigures {
  absorbed_w_m2: number;
  bare_k: number;
  surface_k: number;
  air_k: number;
  greenhouse_k: number;
  forcing_w_m2: number;
  window_step: number;
  emissivity: number;
  capped: boolean;
  warming_k: number;
  effect_w_m2: number;
  effect_share: number;
  planck_w_m2_k: number;
  time_constant_y: number;
}

function within(value: number, [low, high]: readonly [number, number], message: string): void {
  if (!(typeof value === "number" && Number.isFinite(value) && value >= low && value <= high)) throw new Error(message);
}

/** The engine's `Planet.__post_init__`: the same bounds, the same refusals. */
export function checkPlanet(p: Planet): void {
  within(p.solar_w_m2, SOLAR_RANGE, "the sun gives 500 to 3000 W/m²");
  within(p.albedo, ALBEDO_RANGE, "the albedo is naught to 0.9");
  within(p.absorbed, ABSORBED_RANGE, "the air absorbs a share from naught to one");
  within(p.co2_ppm, CO2_RANGE, "the CO₂ is 100 to 2000 ppm");
  if (typeof p.vapour !== "boolean") throw new Error("the water vapour is left alone or doubles the CO₂'s step");
}

/** `Q = S·(1 − α)/4`. */
export function absorbedWM2(p: Planet): number {
  return (p.solar_w_m2 * (1 - p.albedo)) / 4;
}

/** `T_e = (Q/σ)^(1/4)`. */
export function bareK(p: Planet): number {
  return (absorbedWM2(p) / SIGMA_W_M2_K4) ** 0.25;
}

/** `ΔF = 5.35·ln(C/C₀)`. */
export function forcingWM2(p: Planet): number {
  return MYHRE_W_M2 * Math.log(p.co2_ppm / CO2_REF_PPM);
}

/** `Δε = w·ΔF·(2 − ε)/Q`. */
export function windowStep(p: Planet): number {
  const weight = p.vapour ? VAPOUR_FACTOR : 1.0;
  return (weight * forcingWM2(p) * (2 - p.absorbed)) / absorbedWM2(p);
}

/** `ε + Δε`, held to naught to one. */
export function emissivity(p: Planet): number {
  return Math.min(1.0, Math.max(0.0, p.absorbed + windowStep(p)));
}

/** Whether `ε + Δε` passes naught or one. */
export function capped(p: Planet): boolean {
  const e = p.absorbed + windowStep(p);
  return !(e >= 0.0 && e <= 1.0);
}

/** `T_s = T_e/(1 − ε/2)^(1/4)`. */
export function surfaceK(p: Planet): number {
  return bareK(p) / (1 - emissivity(p) / 2) ** 0.25;
}

/** `T_a = T_s/2^(1/4)`. */
export function airK(surface: number): number {
  return surface / 2 ** 0.25;
}

/** `λ = 4·(1 − ε/2)·σT_s³`. */
export function planckWM2K(p: Planet, surface: number): number {
  return 4 * (1 - emissivity(p) / 2) * SIGMA_W_M2_K4 * surface ** 3;
}

/** `τ = C/λ` at the balance, years. */
export function timeConstantY(p: Planet): number {
  return CAPACITY_J_M2_K / planckWM2K(p, surfaceK(p)) / YEAR_S;
}

/** Whether a ground at `surface` is within 0.05 K of its balance. */
export function settled(p: Planet, surface: number): boolean {
  return Math.abs(surface - surfaceK(p)) < SETTLED_K;
}

/** Five time constants, rounded up to whole five years, 10 to 50. */
export function spanY(p: Planet): number {
  const whole = SPAN_ROUND_Y * Math.ceil((SPAN_TAUS * timeConstantY(p)) / SPAN_ROUND_Y - 1e-9);
  return Math.min(SPAN_Y[1], Math.max(SPAN_Y[0], whole));
}

/** The arrows of the drawing for a ground at `surface` kelvins. */
export function flows(p: Planet, surface: number): Flows {
  within(surface, START_RANGE, "the ground is 100 to 450 K");
  const eps = emissivity(p);
  const ground = SIGMA_W_M2_K4 * surface ** 4;
  const air = eps * SIGMA_W_M2_K4 * airK(surface) ** 4;
  const window = (1 - eps) * ground;
  return {
    sun: p.solar_w_m2 / 4,
    reflected: (p.solar_w_m2 * p.albedo) / 4,
    absorbed: absorbedWM2(p),
    ground,
    window,
    taken: eps * ground,
    air,
    out: window + air,
  };
}

/** `dT_s/dt = (Q − (1 − ε/2)·σT_s⁴)/C`, kelvins a year. */
export function slopeKY(p: Planet, surface: number): number {
  return ((absorbedWM2(p) - (1 - emissivity(p) / 2) * SIGMA_W_M2_K4 * surface ** 4) * YEAR_S) / CAPACITY_J_M2_K;
}

/** One classical Runge–Kutta step of `h` years. */
export function advance(p: Planet, surface: number, h: number = STEP_Y): number {
  if (!(Number.isFinite(h) && h > 0 && h <= STEP_Y))
    throw new Error("a step is more than naught and at most 0.05 years");
  const a = slopeKY(p, surface);
  const b = slopeKY(p, surface + (h / 2) * a);
  const c = slopeKY(p, surface + (h / 2) * b);
  const d = slopeKY(p, surface + h * c);
  return surface + (h / 6) * (a + 2 * b + 2 * c + d);
}

/** The ground from `startK` towards its balance under `p`, for `spanY(p)` years. */
export function course(p: Planet, startK: number): Course {
  checkPlanet(p);
  within(startK, START_RANGE, "the ground starts at 100 to 450 K");
  const steps = Math.round(spanY(p) / STEP_Y);
  const years = [0.0];
  const temps = [startK];
  let surface = startK;
  for (let i = 1; i <= steps; i++) {
    surface = advance(p, surface);
    if (i % SAMPLE_EVERY === 0) {
      years.push(i * STEP_Y);
      temps.push(surface);
    }
  }
  return { year: years, surface_k: temps, target_k: surfaceK(p), tau_y: timeConstantY(p) };
}

/** The page's numbers for `p` in balance. */
export function figures(p: Planet): GreenhouseFigures {
  checkPlanet(p);
  const surface = surfaceK(p);
  const ground = SIGMA_W_M2_K4 * surface ** 4;
  const before = { ...p, co2_ppm: CO2_REF_PPM };
  return {
    absorbed_w_m2: absorbedWM2(p),
    bare_k: bareK(p),
    surface_k: surface,
    air_k: airK(surface),
    greenhouse_k: surface - bareK(p),
    forcing_w_m2: forcingWM2(p),
    window_step: windowStep(p),
    emissivity: emissivity(p),
    capped: capped(p),
    warming_k: surface - surfaceK(before),
    effect_w_m2: ground - absorbedWM2(p),
    effect_share: 1 - absorbedWM2(p) / ground,
    planck_w_m2_k: planckWM2K(p, surface),
    time_constant_y: timeConstantY(p),
  };
}
