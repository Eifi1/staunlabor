/**
 * The fire whirl, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/fire_whirl.py` — the slats'
 * circulation `Γ = 2πR·u·tan α`, the Rankine vortex round a core as wide as
 * the burner, the inflow's logarithmic spiral, the plain flame by Heskestad's
 * correlation and the whirl by Hartl, Blackburn and Smits' `H = 3.4·D·√Γ*` —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the slats and the fire and every figure follows
 * at once; all of it is closed forms, so there is no route. A change to the
 * physics is made in Python first. Not ported, as the page has no use for
 * them: the engine's start (the defaults bring it), the pool fires' growth
 * (prose), and Rayleigh's discriminant (the page states it in words; the
 * port's test rebuilds it from the vortex). The flame's flicker is the
 * drawing's, not the model's, and is not here.
 */

import { degrees, radians } from "./python";

/** Standard gravity, m/s². */
const G = 9.80665;

export const HESKESTAD_Q = 0.235;
export const HESKESTAD_D = 1.02;

export const WHIRL_K = 3.4;
export const FIT_LOW = 6.6;
export const FIT_HIGH = 20.3;
export const FIT_MOST_KW = 1.9;

export const BURNER_M = 0.04;
export const RING_M = 0.15;
export const TOWER_M = 0.9;
export const CORE_M = BURNER_M / 2;
export const INFLOW_M_S = 0.25;
export const SLATS = 16;

export const ANGLE_MAX_DEG = 70.0;
export const POWER_MIN_KW = 0.4;
export const POWER_MAX_KW = FIT_MOST_KW;

/** The engine's `Whirl`: the slats' angle from the radius, degrees, and the
 *  fire's heat release, kW. */
export interface Whirl {
  angle_deg: number;
  power_kw: number;
}

function checkAngle(angleDeg: number): void {
  if (!(angleDeg >= 0 && angleDeg <= ANGLE_MAX_DEG)) throw new Error("slats turned 0 to 70° from the radius");
}

/** `Γ = 2πR·u·tan α`, m²/s. */
export function circulationM2S(angleDeg: number): number {
  checkAngle(angleDeg);
  return 2 * Math.PI * RING_M * INFLOW_M_S * Math.tan(radians(angleDeg));
}

/** `D·√(gD)`, m²/s: the circulation Hartl et al. scale by. */
export function circulationScaleM2S(diameterM: number = BURNER_M): number {
  if (!(diameterM > 0)) throw new Error("a burner wider than naught");
  return diameterM * Math.sqrt(G * diameterM);
}

/** `Γ* = Γ/(D·√(gD))`. */
export function circulationStar(circulation: number): number {
  return circulation / circulationScaleM2S();
}

/** The slats' angle that gives the dimensionless circulation `star`, degrees. */
export function angleDeg(star: number): number {
  if (!(star >= 0)) throw new Error("a circulation of naught or more");
  const tan = (star * circulationScaleM2S()) / (2 * Math.PI * RING_M * INFLOW_M_S);
  return degrees(Math.atan(tan));
}

/** Heskestad's mean flame height without swirl, `L = 0.235·Q^(2/5) − 1.02·D`, m. */
export function plainHeightM(powerKw: number, diameterM: number = BURNER_M): number {
  if (!(powerKw > 0 && diameterM > 0)) throw new Error("a fire of more than naught, on a burner wider than naught");
  const height = HESKESTAD_Q * powerKw ** 0.4 - HESKESTAD_D * diameterM;
  if (!(height > 0)) throw new Error("a fire too wide for its power: no flame height");
  return height;
}

/** Hartl et al.'s whirl, `H = 3.4·D·√Γ*`, m. */
export function whirlLawM(circulation: number): number {
  if (!(circulation >= 0)) throw new Error("a circulation of naught or more");
  return WHIRL_K * BURNER_M * Math.sqrt(circulationStar(circulation));
}

/** Whether the circulation lies among the measurements the law was fit to. */
export function inFit(circulation: number): boolean {
  const star = circulationStar(circulation);
  return FIT_LOW <= star && star <= FIT_HIGH;
}

/** The flame's height, m: the whirl's law, or the plain flame where the swirl
 *  is too weak to make it taller. */
export function flameHeightM(whirl: Whirl): number {
  return Math.max(plainHeightM(whirl.power_kw), whirlLawM(circulationM2S(whirl.angle_deg)));
}

/** The Rankine vortex's swirl at the radius `r`, m/s. */
export function swirlMS(circulation: number, r: number): number {
  if (!(r >= 0)) throw new Error("a radius of naught or more");
  if (r <= CORE_M) return (circulation * r) / (2 * Math.PI * CORE_M ** 2);
  return circulation / (2 * Math.PI * r);
}

/** The centrifugal pull at the core's edge, `v²/a`, in multiples of gravity. */
export function corePullG(circulation: number): number {
  return swirlMS(circulation, CORE_M) ** 2 / CORE_M / G;
}

/** How far the air has turned from the slats to the radius `r`, rad:
 *  `φ = tan α·ln(R/r)`. */
export function inflowTurnRad(angleDeg: number, r: number): number {
  if (!(r > 0 && r <= RING_M)) throw new Error("a radius inside the ring");
  checkAngle(angleDeg);
  return Math.tan(radians(angleDeg)) * Math.log(RING_M / r);
}

/** What the page states of a whirl, as the engine's `WhirlFigures`. */
export interface WhirlFigures {
  circulation_m2_s: number;
  circulation_star: number;
  in_fit: boolean;
  plain_m: number;
  law_m: number;
  flame_m: number;
  ratio: number;
  core_swirl_m_s: number;
  core_pull_g: number;
}

export function figures(whirl: Whirl): WhirlFigures {
  const circulation = circulationM2S(whirl.angle_deg);
  const plain = plainHeightM(whirl.power_kw);
  const flame = flameHeightM(whirl);
  return {
    circulation_m2_s: circulation,
    circulation_star: circulationStar(circulation),
    in_fit: inFit(circulation),
    plain_m: plain,
    law_m: whirlLawM(circulation),
    flame_m: flame,
    ratio: flame / plain,
    core_swirl_m_s: swirlMS(circulation, CORE_M),
    core_pull_g: corePullG(circulation),
  };
}
