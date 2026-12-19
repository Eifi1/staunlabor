/**
 * Bubbles in thick oil, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/slow_bubbles.py` — the oil's density
 * from the maker's grades, a bubble's speed with a clean surface (Hadamard and
 * Rybczynski) or a rigid one (Stokes), its drag and how fast it gets going, its
 * Reynolds and Weber numbers, Taylor and Acrivos's flattening and slower speed,
 * the catch of the second bubble and the merged one, the heights at a moment and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the bubbles rise frame by frame and the reader moves the sliders
 * while they do. Closed forms, no time loop: each bubble's height is a straight
 * line in time. Not ported: the exhibit's bubbles, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */

export const G = 9.80665;
export const AIR_K = 298.15;
export const AIR_PA = 101_325.0;
export const GAS_J_MOL_K = 8.31446261815324;
export const AIR_KG_MOL = 0.0289652;
export const AIR_KG_M3 = (AIR_PA * AIR_KG_MOL) / (GAS_J_MOL_K * AIR_K);
export const AIR_PA_S = 2.791e-7 * AIR_K ** 0.7355;
export const GRADES: readonly (readonly [number, number])[] = [
  [100.0, 0.965],
  [200.0, 0.97],
  [5_000.0, 0.975],
  [30_000.0, 0.976],
  [100_000.0, 0.977],
  [500_000.0, 0.978],
];
export const WATER_KG_M3 = 1000.0;
export const SURFACE_N_M = 0.021;
export const ADDED = 0.5;
export const COLUMN_M = 1.0;
export const VISCOSITY_MM2_S = [100.0, 1_000_000.0] as const;
export const DIAMETER_M = [2e-4, 0.01] as const;
export const DELAY_S = [0.0, 600.0] as const;
export const SURFACES = ["mobile", "rigid"] as const;

export type Surface = (typeof SURFACES)[number];

/** The engine's `Bubbles`: the oil's viscosity in mm²/s, the two bubbles across, the delay, the surface. */
export interface Bubbles {
  viscosity_mm2_s: number;
  first_m: number;
  second_m: number;
  delay_s: number;
  surface: Surface;
}

/** The engine's `Moment`: the centres' heights, null where a bubble is not (or no longer) in the column. */
export interface Moment {
  first_m: number | null;
  second_m: number | null;
  merged_m: number | null;
}

/** The engine's `BubbleFigures`. */
export interface BubbleFigures {
  density_kg_m3: number;
  dynamic_pa_s: number;
  first_m_s: number;
  second_m_s: number;
  ratio: number;
  first_re: number;
  second_re: number;
  first_aspect: number | null;
  second_aspect: number | null;
  first_inertia_m_s: number | null;
  second_inertia_m_s: number | null;
  first_tau_s: number;
  second_tau_s: number;
  gap_m: number;
  catch_s: number | null;
  catch_m: number | null;
  merged_m: number;
  merged_m_s: number;
  first_top_s: number;
  second_top_s: number;
  end_s: number;
  gap_top_m: number | null;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

function checkViscosity(viscosityMm2S: number): void {
  if (!within(viscosityMm2S, VISCOSITY_MM2_S)) throw new Error("the oil's viscosity is 100 to 1,000,000 mm²/s");
}

function checkDiameter(dM: number): void {
  // Any size, not only the bounds of one bubble: two merged ones are up to 2^(1/3) times the largest.
  if (!(Number.isFinite(dM) && dM > 0)) throw new Error("a bubble's size is a positive length");
}

function checkSurface(surface: string): void {
  if (!(SURFACES as readonly string[]).includes(surface)) throw new Error("a bubble's surface is mobile or rigid");
}

/** The engine's `Bubbles.__post_init__`: the same bounds, the same refusals. */
export function checkBubbles(b: Bubbles): void {
  checkViscosity(b.viscosity_mm2_s);
  if (!(within(b.first_m, DIAMETER_M) && within(b.second_m, DIAMETER_M))) {
    throw new Error("a bubble is 0.2 to 10 mm across");
  }
  if (!within(b.delay_s, DELAY_S)) throw new Error("the second follows naught to 600 s after the first");
  checkSurface(b.surface);
}

/** `ρ`: the catalogue's specific gravity of the grade at or below the viscosity, as kg/m³. */
export function densityKgM3(viscosityMm2S: number): number {
  checkViscosity(viscosityMm2S);
  let gravity = 0;
  for (const [grade, sg] of GRADES) if (grade <= viscosityMm2S) gravity = Math.max(gravity, sg);
  return gravity * WATER_KG_M3;
}

/** `μ = ρ·ν`: the oil's dynamic viscosity. */
export function dynamicPaS(viscosityMm2S: number): number {
  return densityKgM3(viscosityMm2S) * viscosityMm2S * 1e-6;
}

/** A bubble's rise speed: Hadamard and Rybczynski's for a clean one, Stokes' for a rigid one. */
export function speedMS(viscosityMm2S: number, dM: number, surface: Surface): number {
  checkDiameter(dM);
  checkSurface(surface);
  const rho = densityKgM3(viscosityMm2S);
  const mu = dynamicPaS(viscosityMm2S);
  const r = dM / 2;
  // In the engine's order, left to right: (2/9)·(ρ − ρ_b)·g·R²/μ, and (2/3)·R²·g·(ρ − ρ_b)/μ · (μ + μ_b)/(2μ + 3μ_b).
  if (surface === "rigid") return ((2 / 9) * (rho - AIR_KG_M3) * G * r * r) / mu;
  return ((((2 / 3) * r * r * G * (rho - AIR_KG_M3)) / mu) * (mu + AIR_PA_S)) / (2 * mu + 3 * AIR_PA_S);
}

/** The drag a unit of speed: `2πμR·(2μ + 3μ_b)/(μ + μ_b)` for a clean bubble, `6πμR` for a rigid one. */
export function dragNSM(viscosityMm2S: number, dM: number, surface: Surface): number {
  checkDiameter(dM);
  checkSurface(surface);
  const mu = dynamicPaS(viscosityMm2S);
  const r = dM / 2;
  if (surface === "rigid") return 6 * Math.PI * mu * r;
  return (2 * Math.PI * mu * r * (2 * mu + 3 * AIR_PA_S)) / (mu + AIR_PA_S);
}

/** `τ`: the air's mass and the oil's added mass over the drag a unit of speed. */
export function relaxationS(viscosityMm2S: number, dM: number, surface: Surface): number {
  const volume = (Math.PI * dM ** 3) / 6;
  const mass = (AIR_KG_M3 + ADDED * densityKgM3(viscosityMm2S)) * volume;
  return mass / dragNSM(viscosityMm2S, dM, surface);
}

/** `Re = u·d/ν`. */
export function reynolds(viscosityMm2S: number, dM: number, uMS: number): number {
  return (uMS * dM) / (viscosityMm2S * 1e-6);
}

/** `We = ρ·u²·d/σ`. */
export function weber(viscosityMm2S: number, dM: number, uMS: number): number {
  return (densityKgM3(viscosityMm2S) * uMS ** 2 * dM) / SURFACE_N_M;
}

/** `χ = 1 + (5/32)·We`: a clean bubble's width over its height. */
export function aspect(viscosityMm2S: number, dM: number, uMS: number): number {
  return 1 + (5 / 32) * weber(viscosityMm2S, dM, uMS);
}

/** A clean bubble's speed with Taylor and Acrivos's drag: Newton's method from the speed without inertia. */
export function inertiaSpeedMS(viscosityMm2S: number, dM: number): number {
  const u0 = speedMS(viscosityMm2S, dM, "mobile");
  const a = dM / (8 * viscosityMm2S * 1e-6);
  const b = (densityKgM3(viscosityMm2S) * dM) / (12 * SURFACE_N_M);
  let u = u0;
  for (let i = 0; i < 100; i++) {
    const step = (u * (1 + a * u + b * u * u) - u0) / (1 + 2 * a * u + 3 * b * u * u);
    u -= step;
    if (Math.abs(step) <= 1e-15 * u) break;
  }
  return u;
}

/** `d = (d₁³ + d₂³)^(1/3)`: the one bubble of both volumes. */
export function mergedM(b: Bubbles): number {
  return (b.first_m ** 3 + b.second_m ** 3) ** (1 / 3);
}

/** Between the surfaces as the second leaves the nozzle; naught or less, they touch. */
export function gapM(b: Bubbles): number {
  return speedMS(b.viscosity_mm2_s, b.first_m, b.surface) * b.delay_s - (b.first_m + b.second_m) / 2;
}

/** The engine's `catch`: when the second touches the first, and where their volumes' centre is then. */
export function catchOf(b: Bubbles): { t_s: number; height_m: number } | null {
  const u1 = speedMS(b.viscosity_mm2_s, b.first_m, b.surface);
  const u2 = speedMS(b.viscosity_mm2_s, b.second_m, b.surface);
  const gap = gapM(b);
  let t: number;
  if (gap <= 0) t = b.delay_s;
  else if (u2 > u1) t = b.delay_s + gap / (u2 - u1);
  else return null;
  const z1 = u1 * t;
  const z2 = u2 * (t - b.delay_s);
  if (z1 > COLUMN_M) return null;
  const v1 = b.first_m ** 3;
  const v2 = b.second_m ** 3;
  return { t_s: t, height_m: (v1 * z1 + v2 * z2) / (v1 + v2) };
}

/** Where the bubbles are `tS` after the first leaves the nozzle. */
export function moment(b: Bubbles, tS: number): Moment {
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("a moment is naught or more seconds after the start");
  const u1 = speedMS(b.viscosity_mm2_s, b.first_m, b.surface);
  const u2 = speedMS(b.viscosity_mm2_s, b.second_m, b.surface);
  const met = catchOf(b);
  const risen = (z: number) => (z < COLUMN_M ? z : null);
  if (met !== null && tS >= met.t_s) {
    const u3 = speedMS(b.viscosity_mm2_s, mergedM(b), b.surface);
    return { first_m: null, second_m: null, merged_m: risen(met.height_m + u3 * (tS - met.t_s)) };
  }
  const second = tS >= b.delay_s ? risen(u2 * (tS - b.delay_s)) : null;
  return { first_m: risen(u1 * tS), second_m: second, merged_m: null };
}

/** The page's numbers for the two bubbles `b`. */
export function figures(b: Bubbles): BubbleFigures {
  checkBubbles(b);
  const nu = b.viscosity_mm2_s;
  const u1 = speedMS(nu, b.first_m, b.surface);
  const u2 = speedMS(nu, b.second_m, b.surface);
  const clean = b.surface === "mobile";
  const d3 = mergedM(b);
  const u3 = speedMS(nu, d3, b.surface);
  const met = catchOf(b);
  const firstTop = COLUMN_M / u1;
  const secondTop = b.delay_s + COLUMN_M / u2;
  const end = met === null ? Math.max(firstTop, secondTop) : met.t_s + (COLUMN_M - met.height_m) / u3;
  // The second's height as the first reaches the top: naught while it waits at the nozzle.
  const below = u2 * Math.max(0.0, firstTop - b.delay_s);
  return {
    density_kg_m3: densityKgM3(nu),
    dynamic_pa_s: dynamicPaS(nu),
    first_m_s: u1,
    second_m_s: u2,
    ratio: u2 / u1,
    first_re: reynolds(nu, b.first_m, u1),
    second_re: reynolds(nu, b.second_m, u2),
    first_aspect: clean ? aspect(nu, b.first_m, u1) : null,
    second_aspect: clean ? aspect(nu, b.second_m, u2) : null,
    first_inertia_m_s: clean ? inertiaSpeedMS(nu, b.first_m) : null,
    second_inertia_m_s: clean ? inertiaSpeedMS(nu, b.second_m) : null,
    first_tau_s: relaxationS(nu, b.first_m, b.surface),
    second_tau_s: relaxationS(nu, b.second_m, b.surface),
    gap_m: gapM(b),
    catch_s: met === null ? null : met.t_s,
    catch_m: met === null ? null : met.height_m,
    merged_m: d3,
    merged_m_s: u3,
    first_top_s: firstTop,
    second_top_s: secondTop,
    end_s: end,
    gap_top_m: met !== null ? null : COLUMN_M - below - (b.first_m + b.second_m) / 2,
  };
}
