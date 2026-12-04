/**
 * The dancing drop, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/leidenfrost.py` — the vapour film
 * under a floating drop, the drop's radius stepped by Runge–Kutta in `r²` as
 * the plate's knob is turned, the touching drop's steady fall, the lifetime by
 * quadrature — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the plate's temperature while a drop lives, and
 * the drop must answer within the frame; the chart of the lifetime over the
 * plate's temperature is a few hundred quadratures, redrawn as the build
 * changes. There is no route; a change to the physics is made in Python
 * first. Not ported: the engine's `run`, which the test replays through the
 * page's own frame stepping (`advance`).
 */

import { G } from "./constants";

export const SATURATION_C = 100.0;
export const WATER_DENSITY = 958.37;
export const LATENT_J_KG = 2_256_440.0;
export const SURFACE_TENSION = 0.058917;
/** NIST's vapour at 1 atm: temperature (K), density, viscosity, conductivity. */
export const VAPOUR: readonly (readonly [number, number, number, number])[] = [
  [373.15, 0.59761, 1.2232e-5, 0.02457],
  [398.15, 0.55766, 1.3204e-5, 0.026672],
  [423.15, 0.52326, 1.4192e-5, 0.028848],
  [448.15, 0.49313, 1.5192e-5, 0.031104],
  [473.15, 0.46645, 1.6204e-5, 0.033439],
  [498.15, 0.4426, 1.7223e-5, 0.035854],
  [523.15, 0.42113, 1.8249e-5, 0.038343],
  [548.15, 0.40169, 1.9279e-5, 0.040903],
  [573.15, 0.38399, 2.0313e-5, 0.043532],
];
export const KELVIN = 273.15;
export const SPREAD = 3.0;
export const CONTACT_HTC = 40_000.0;
export const STEP_S = 0.01;
export const QUADRATURE_PIECES = 256;
export const PLATE_LOWEST_C = 101.0;
export const PLATE_HIGHEST_C = 500.0;

/** The engine's `Hotplate`: the plate's Leidenfrost point, °C, and the drops' radius, m. */
export interface Hotplate {
  leidenfrost_c: number;
  radius_m: number;
}

/** The engine's `Vapour`, at the film's mean temperature. */
export interface Vapour {
  density: number;
  viscosity: number;
  conductivity: number;
}

function checkPlate(plateC: number): void {
  if (!(plateC >= PLATE_LOWEST_C && plateC <= PLATE_HIGHEST_C))
    throw new RangeError(`a plate from ${PLATE_LOWEST_C} to ${PLATE_HIGHEST_C} °C`);
}

/** The film's mean temperature, °C. */
export function filmC(plateC: number): number {
  checkPlate(plateC);
  return (plateC + SATURATION_C) / 2;
}

/** The vapour's properties at the film's mean temperature, linear between NIST's rows. */
export function vapour(plateC: number): Vapour {
  const kelvin = filmC(plateC) + KELVIN;
  for (let i = 0; i + 1 < VAPOUR.length; i++) {
    const lo = VAPOUR[i];
    const hi = VAPOUR[i + 1];
    if (lo[0] <= kelvin && kelvin <= hi[0]) {
      const f = (kelvin - lo[0]) / (hi[0] - lo[0]);
      return {
        density: lo[1] + f * (hi[1] - lo[1]),
        viscosity: lo[2] + f * (hi[2] - lo[2]),
        conductivity: lo[3] + f * (hi[3] - lo[3]),
      };
    }
  }
  throw new RangeError("the film's temperature lies outside the vapour table");
}

/** `ℓ_c = √(γ/(ρ_w·g))`. */
export function capillaryLengthM(): number {
  return Math.sqrt(SURFACE_TENSION / (WATER_DENSITY * G));
}

/** Sobac et al.'s `E = k·μ·ΔT/(γ·ρ_v·ℓ_c·L)`. */
export function evaporationNumber(plateC: number): number {
  const v = vapour(plateC);
  return (
    (v.conductivity * v.viscosity * (plateC - SATURATION_C)) /
    (SURFACE_TENSION * v.density * capillaryLengthM() * LATENT_J_KG)
  );
}

/** `β = ((9/8)·E·ℓ_c³)^(1/4)`. */
function filmScale(plateC: number): number {
  return ((9 / 8) * evaporationNumber(plateC) * capillaryLengthM() ** 3) ** 0.25;
}

/** The vapour film under a floating drop, m: `((9/8)·E·ℓ_c³·r)^(1/4)`. */
export function filmM(plateC: number, radiusM: number): number {
  return filmScale(plateC) * radiusM ** 0.25;
}

/** Whether a drop floats on the plate: at or above its point. */
export function floats(hotplate: Hotplate, plateC: number): boolean {
  checkPlate(plateC);
  return plateC >= hotplate.leidenfrost_c;
}

/** A touching drop's radius falls at `s²·h·ΔT/(4·ρ_w·L)`, m/s. */
export function contactSpeedMS(plateC: number): number {
  checkPlate(plateC);
  return (SPREAD ** 2 * CONTACT_HTC * (plateC - SATURATION_C)) / (4 * WATER_DENSITY * LATENT_J_KG);
}

/** `k·ΔT/(ρ_w·L)`, m²/s. */
function filmRate(plateC: number): number {
  return (vapour(plateC).conductivity * (plateC - SATURATION_C)) / (WATER_DENSITY * LATENT_J_KG);
}

/** How fast the drop's radius falls, m/s (`−dr/dt`). */
export function shrinkMS(hotplate: Hotplate, plateC: number, radiusM: number): number {
  if (!floats(hotplate, plateC)) return contactSpeedMS(plateC);
  return filmRate(plateC) * (1 / (4 * filmM(plateC, radiusM)) + 1 / radiusM);
}

/** The heat flux into the drop's underside, W/m²: `k·ΔT/e` floating, `h·ΔT` touching. */
export function undersideFluxWM2(hotplate: Hotplate, plateC: number, radiusM: number): number {
  if (!floats(hotplate, plateC)) return CONTACT_HTC * (plateC - SATURATION_C);
  return (vapour(plateC).conductivity * (plateC - SATURATION_C)) / filmM(plateC, radiusM);
}

/** The share of a floating drop's heat that comes through the film, `r/(r + 4e)`. */
export function filmShare(plateC: number, radiusM: number): number {
  return radiusM / (radiusM + 4 * filmM(plateC, radiusM));
}

/** The drop `dtS` later: its radius, and the share of the step after which it
 *  was gone (`null` while it is there). Floating, one Runge–Kutta step in `r²`;
 *  touching, the steady fall, exactly. */
export function step(hotplate: Hotplate, plateC: number, radiusM: number, dtS: number): [number, number | null] {
  if (radiusM <= 0) return [0.0, null];
  if (!floats(hotplate, plateC)) {
    const speed = contactSpeedMS(plateC);
    const after = radiusM - speed * dtS;
    if (after <= 0) return [0.0, radiusM / (speed * dtS)];
    return [after, null];
  }
  const b = 2 * filmRate(plateC);
  const a = b / (4 * filmScale(plateC));
  const rate = (area: number) => -(a * Math.max(area, 0.0) ** 0.375 + b);
  const area = radiusM * radiusM;
  const k1 = rate(area);
  const k2 = rate(area + (dtS / 2) * k1);
  const k3 = rate(area + (dtS / 2) * k2);
  const k4 = rate(area + dtS * k3);
  const after = area + (dtS / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  if (after <= 0) return [0.0, area / (area - after)];
  return [Math.sqrt(after), null];
}

/** How long a drop of `radiusM` (the build's, unless said) lives on the plate
 *  held at `plateC`, s: by Simpson's rule in `r^(1/4)` when it floats. */
export function lifetimeS(hotplate: Hotplate, plateC: number, radiusM: number | null = null): number {
  const r0 = radiusM === null ? hotplate.radius_m : radiusM;
  if (!floats(hotplate, plateC)) return r0 / contactSpeedMS(plateC);
  const beta = filmScale(plateC);
  const n = QUADRATURE_PIECES;
  const top = r0 ** 0.25;
  const h = top / n;
  const f = (s: number) => (16 * beta * s ** 7) / (s ** 3 + 4 * beta);
  let inner = 0;
  for (let j = 1; j < n; j++) inner += (j % 2 ? 4 : 2) * f(j * h);
  const total = f(0.0) + f(top) + inner;
  return (total * h) / 3 / filmRate(plateC);
}

/** The engine's `LeidenfrostFigures`. */
export interface LeidenfrostFigures {
  floats: boolean;
  lifetime_s: number;
  peak_s: number;
  touching_s: number;
  shrink_m_s: number;
  flux_w_m2: number;
  film_m: number | null;
  film_share: number | null;
  evaporation_number: number;
}

export function figures(hotplate: Hotplate, plateC: number): LeidenfrostFigures {
  const above = floats(hotplate, plateC);
  const r0 = hotplate.radius_m;
  const point = hotplate.leidenfrost_c;
  return {
    floats: above,
    lifetime_s: lifetimeS(hotplate, plateC),
    peak_s: lifetimeS(hotplate, point),
    touching_s: r0 / contactSpeedMS(point),
    shrink_m_s: shrinkMS(hotplate, plateC, r0),
    flux_w_m2: undersideFluxWM2(hotplate, plateC, r0),
    film_m: above ? filmM(plateC, r0) : null,
    film_share: above ? filmShare(plateC, r0) : null,
    evaporation_number: evaporationNumber(plateC),
  };
}

/**
 * The page's clock, frame by frame: whole steps of `STEP_S` counted from the
 * drop's fall, as the engine's `run` takes them, up to `toS`; the plate's
 * temperature as the knob stands, acting on the next step, as a hand's turn in
 * `run` at that step's moment. `simulate.test.ts` replays the engine's runs
 * through it.
 */
export interface Falling {
  steps: number;
  radius_m: number;
  /** When the drop was gone, s; `null` while it is there. */
  gone_s: number | null;
}

export function dropped(hotplate: Hotplate): Falling {
  return { steps: 0, radius_m: hotplate.radius_m, gone_s: null };
}

export function advance(hotplate: Hotplate, state: Falling, plateC: number, toS: number, stepS = STEP_S): Falling {
  let { steps, radius_m: radius, gone_s: gone } = state;
  while ((steps + 1) * stepS <= toS + 1e-12) {
    if (gone === null) {
      const [after, ended] = step(hotplate, plateC, radius, stepS);
      radius = after;
      if (ended !== null) gone = steps * stepS + ended * stepS;
    }
    steps += 1;
  }
  return { steps, radius_m: radius, gone_s: gone };
}
