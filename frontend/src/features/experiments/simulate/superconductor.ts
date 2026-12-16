/**
 * The floating superconductor, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/superconductor.py` — the magnet's
 * moment, Kordyuk's two images (the mirror image's push, the frozen image's
 * pull), the stiffness, the strongest pull, the balance floating and hanging by
 * halving, the bounce after a push and the fall once warm — held to it by
 * `simulate.test.ts`.
 *
 * Why here: every slider answers at once and the disc bounces and falls frame
 * by frame; every figure is a closed form or a halving. There is no route; a
 * change to the physics is made in Python first.
 */
import { G } from "./constants";

/** The magnetic constant, N/A² (CODATA 2022). */
export const MU0 = 1.25663706127e-6;

/** YBCO's critical temperature and liquid nitrogen's boiling point, K. */
export const CRITICAL_K = 93.0;
export const NITROGEN_K = 77.0;

/** The magnet: remanence T, diameter and height m (assumed). */
export const REMANENCE_T = 1.3;
export const MAGNET_DIAMETER_M = 0.015;
export const MAGNET_HEIGHT_M = 0.01;

export type Side = "above" | "below";
export const SIDES: readonly Side[] = ["above", "below"];

/** The page's ranges: the gap at the cooling, m; the disc's mass, kg; its
 *  temperature from the bath up, K. */
export const COOLING_MIN_M = 0.002;
export const COOLING_MAX_M = 0.02;
export const MASS_MIN_KG = 0.005;
export const MASS_MAX_KG = 0.1;
export const WARMEST_K = 100.0;

/** `2^{4/5} − 1`: the strongest pull stands at `z₀` over this. */
export const STRONGEST = 2 ** 0.8 - 1;
/** Halvings of a bracket. */
export const HALVINGS = 64;
/** How far a push moves the disc at first, m; the bounce's damping ratio, drawn. */
export const PUSH_M = 0.001;
export const DAMPING = 0.02;
/** How far a disc that falls off below the magnet is followed, m. */
export const DROP_M = 0.08;

/** The engine's `Setup`: the gap at the cooling, m; the disc's mass, kg;
 *  floating above or hanging below; its temperature, K. */
export interface Setup {
  cooling_gap_m: number;
  mass_kg: number;
  side: Side;
  temperature_k: number;
}

/** `μ = B_r·V/μ₀`: a cylinder magnetised along its axis, A·m². */
export function momentAM2(remanenceT: number, diameterM: number, heightM: number): number {
  if (Math.min(remanenceT, diameterM, heightM) <= 0) throw new Error("a magnet of some remanence and size");
  return (((remanenceT * Math.PI * diameterM * diameterM) / 4) * heightM) / MU0;
}

/** The page's magnet, A·m²; from its middle to its face, m. */
export const MOMENT_A_M2 = momentAM2(REMANENCE_T, MAGNET_DIAMETER_M, MAGNET_HEIGHT_M);
export const HALF_HEIGHT_M = MAGNET_HEIGHT_M / 2;

function strength(moment: number): number {
  if (moment <= 0) throw new Error("a magnet of some moment");
  return (3 * MU0 * moment * moment) / (2 * Math.PI);
}

function fourth(x: number): number {
  const y = x * x;
  return y * y;
}

function checked(distanceM: number, cooledM: number): void {
  if (distanceM <= 0 || cooledM <= 0) throw new Error("the disc some way from the magnet's middle, then and now");
}

/** The mirror image's push, N. */
export function mirrorPushN(moment: number, distanceM: number): number {
  checked(distanceM, distanceM);
  return strength(moment) / fourth(2 * distanceM);
}

/** The frozen image's pull, N. */
export function frozenPullN(moment: number, distanceM: number, cooledM: number): number {
  checked(distanceM, cooledM);
  return strength(moment) / fourth(distanceM + cooledM);
}

/** Kordyuk's eq. 6: push less pull, N, positive apart. */
export function forceN(moment: number, distanceM: number, cooledM: number): number {
  return mirrorPushN(moment, distanceM) - frozenPullN(moment, distanceM, cooledM);
}

/** `k = −dF/dz`, N/m. */
export function stiffnessNM(moment: number, distanceM: number, cooledM: number): number {
  checked(distanceM, cooledM);
  const near = 2 * distanceM;
  const far = distanceM + cooledM;
  return 4 * strength(moment) * (2 / (fourth(near) * near) - 1 / (fourth(far) * far));
}

/** Where the pull is strongest, m. */
export function strongestPullM(cooledM: number): number {
  checked(cooledM, cooledM);
  return cooledM / STRONGEST;
}

/** The strongest pull back, N. */
export function strongestPullN(moment: number, cooledM: number): number {
  return -forceN(moment, strongestPullM(cooledM), cooledM);
}

/** Where the disc rests, m from the magnet's middle, or null: `F = m·g`
 *  floating, `F = −m·g` hanging, halved. */
export function balanceM(moment: number, cooledM: number, weightN: number, side: Side): number | null {
  if (!SIDES.includes(side)) throw new Error("the disc floats above or hangs below");
  if (weightN <= 0) throw new Error("a disc of some weight");
  const above = side === "above";
  const target = above ? weightN : -weightN;
  let low = above ? HALF_HEIGHT_M : cooledM;
  let high = above ? cooledM : strongestPullM(cooledM);
  if (forceN(moment, low, cooledM) < target || forceN(moment, high, cooledM) > target) return null;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (forceN(moment, mid, cooledM) > target) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** `√(k/m)/2π`, Hz. */
export function bounceHz(stiffness: number, massKg: number): number {
  if (stiffness <= 0 || massKg <= 0) throw new Error("a spring of some stiffness and a disc of some mass");
  return Math.sqrt(stiffness / massKg) / (2 * Math.PI);
}

/** How far a push has moved the disc towards the magnet after `tS`, m. */
export function bounceM(frequencyHz: number, tS: number): number {
  if (frequencyHz <= 0 || tS < 0) throw new Error("a bounce of some frequency, from naught on");
  const omega = 2 * Math.PI * frequencyHz;
  return PUSH_M * Math.exp(-DAMPING * omega * tS) * Math.sin(omega * Math.sqrt(1 - DAMPING * DAMPING) * tS);
}

/** The gap `tS` after the disc lets go, m. */
export function fallenGapM(startGapM: number, side: Side, tS: number): number {
  if (!SIDES.includes(side)) throw new Error("the disc floats above or hangs below");
  if (startGapM < 0 || tS < 0) throw new Error("a gap and a time from naught on");
  const fallen = (G * tS * tS) / 2;
  return side === "above" ? Math.max(0, startGapM - fallen) : Math.min(DROP_M, startGapM + fallen);
}

/** The heaviest disc the page's magnet holds hanging, kg. */
export function heaviestKg(cooledGapM: number): number {
  return strongestPullN(MOMENT_A_M2, cooledGapM + HALF_HEIGHT_M) / G;
}

export interface SuperconductorFigures {
  superconducting: boolean;
  holds: boolean;
  gap_m: number | null;
  sag_m: number | null;
  push_n: number | null;
  pull_n: number | null;
  net_n: number | null;
  stiffness_n_m: number | null;
  frequency_hz: number | null;
  weight_n: number;
  heaviest_kg: number;
  margin_k: number;
}

export function figures(setup: Setup): SuperconductorFigures {
  const cooled = setup.cooling_gap_m + HALF_HEIGHT_M;
  const weight = setup.mass_kg * G;
  const superconducting = setup.temperature_k < CRITICAL_K;
  const at = superconducting ? balanceM(MOMENT_A_M2, cooled, weight, setup.side) : null;
  const k = at === null ? null : stiffnessNM(MOMENT_A_M2, at, cooled);
  return {
    superconducting,
    holds: at !== null,
    gap_m: at === null ? null : at - HALF_HEIGHT_M,
    sag_m: at === null ? null : Math.abs(at - cooled),
    push_n: at === null ? null : mirrorPushN(MOMENT_A_M2, at),
    pull_n: at === null ? null : frozenPullN(MOMENT_A_M2, at, cooled),
    net_n: at === null ? null : forceN(MOMENT_A_M2, at, cooled),
    stiffness_n_m: k,
    frequency_hz: k === null ? null : bounceHz(k, setup.mass_kg),
    weight_n: weight,
    heaviest_kg: heaviestKg(setup.cooling_gap_m),
    margin_k: CRITICAL_K - setup.temperature_k,
  };
}
