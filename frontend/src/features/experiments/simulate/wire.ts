/**
 * The wire through the ice, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/regelation.py` — the Clapeyron slope,
 * the load over the wire's shadow and over half its circumference, how far the
 * melting point drops at its foot, Nye's speed with the wire's and the ice's
 * conductivity, the heat that crosses, the time through the block, the depth
 * after a time, the load at Drake and Shreve's 1 bar and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader changes the wires and the load and the race runs at
 * once, frame by frame. Closed forms, no time loop: the depth is the speed
 * times the time. Not ported: the page's start, which comes with the defaults.
 * A change to the model is made in Python first.
 */

export const MELTING_K = 273.15;
export const WATER_KG_M3 = 999.84;
export const ICE_KG_M3 = 916.7;
export const FUSION_J_KG = 333_550.0;
export const ICE_W_M_K = 2.22;
export const G = 9.80665;
export const TRANSITION_PA = 1e5;
export const BLOCK_M = 0.1;
export const LEAST_DIAMETER_M = 5e-5;
export const MOST_DIAMETER_M = 5e-3;
export const LEAST_LOAD_KG = 0.01;
export const MOST_LOAD_KG = 100.0;
export const LEAST_WIDTH_M = 0.005;
export const MOST_WIDTH_M = 1.0;

/** The wires the page offers, in the engine's order, and their conductivity, W/(m·K). */
export const MATERIALS = [
  ["copper", 401.0],
  ["aluminium", 236.0],
  ["steel", 54.0],
  ["stainless", 14.4],
  ["nylon", 0.25],
] as const;

export type Material = (typeof MATERIALS)[number][0];

/** The engine's `Wire`: its material, diameter, the mass hanging from it and the block's thickness along it. */
export interface Wire {
  material: Material;
  diameter_m: number;
  load_kg: number;
  width_m: number;
}

/** The engine's `WireFigures`. */
export interface WireFigures {
  force_n: number;
  pressure_pa: number;
  stress_pa: number;
  drop_k: number;
  conductivity_w_m_k: number;
  effective_w_m_k: number;
  speed_m_s: number;
  through_s: number;
  heat_w: number;
  transition_kg: number;
  fast: boolean;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `conductivity`: a wire's thermal conductivity by its material. */
export function conductivity(material: string): number {
  const found = MATERIALS.find(([name]) => name === material);
  if (!found) throw new Error(`no wire of '${material}'`);
  return found[1];
}

/** The engine's `Wire.__post_init__`: the same bounds, the same refusals. */
export function checkWire(w: Wire): void {
  conductivity(w.material);
  if (!(finite(w.diameter_m) && w.diameter_m >= LEAST_DIAMETER_M && w.diameter_m <= MOST_DIAMETER_M)) {
    throw new Error("the wire is 0.05 to 5 mm across");
  }
  if (!(finite(w.load_kg) && w.load_kg >= LEAST_LOAD_KG && w.load_kg <= MOST_LOAD_KG)) {
    throw new Error("the wire carries 10 g to 100 kg");
  }
  if (!(finite(w.width_m) && w.width_m >= LEAST_WIDTH_M && w.width_m <= MOST_WIDTH_M)) {
    throw new Error("the block is 5 mm to 1 m thick along the wire");
  }
}

/** `C = T_m·(ρ_w − ρ_i)/(ρ_i·ρ_w·L)`, K/Pa. */
export function clapeyronKPa(): number {
  return (MELTING_K * (WATER_KG_M3 - ICE_KG_M3)) / (ICE_KG_M3 * WATER_KG_M3 * FUSION_J_KG);
}

/** `F = m·g`. */
export function forceN(w: Wire): number {
  checkWire(w);
  return w.load_kg * G;
}

/** `p = F/(d·ℓ)`: the load over the wire's shadow. */
export function pressurePa(w: Wire): number {
  return forceN(w) / (w.diameter_m * w.width_m);
}

/** `τ = F/(π·r·ℓ)`: the load per length over half the wire's circumference. */
export function stressPa(w: Wire): number {
  return forceN(w) / (((Math.PI * w.diameter_m) / 2) * w.width_m);
}

/** `ΔT = C·τ`. */
export function dropK(w: Wire): number {
  return clapeyronKPa() * stressPa(w);
}

/** `k = (k_wire + k_ice)/2`. */
export function effectiveWMK(material: string): number {
  return (conductivity(material) + ICE_W_M_K) / 2;
}

/** `v = 2k·ΔT/(ρ_i·L·r)`: Nye's speed. */
export function speedMS(w: Wire): number {
  return (2 * effectiveWMK(w.material) * dropK(w)) / ((ICE_KG_M3 * FUSION_J_KG * w.diameter_m) / 2);
}

/** `ρ_i·L·v·d·ℓ`: the heat crossing each second. */
export function heatW(w: Wire): number {
  return ICE_KG_M3 * FUSION_J_KG * speedMS(w) * w.diameter_m * w.width_m;
}

/** `t = H/v`. */
export function throughS(w: Wire, heightM: number = BLOCK_M): number {
  if (!(finite(heightM) && heightM > 0)) throw new Error("a block is more than naught high");
  return heightM / speedMS(w);
}

/** `y = v·t` up to the block's foot. */
export function depthM(w: Wire, tS: number, heightM: number = BLOCK_M): number {
  if (!(finite(tS) && tS >= 0)) throw new Error("a time is naught or more");
  return Math.min(heightM, speedMS(w) * tS);
}

/** The mass whose weight makes the driving stress 1 bar. */
export function transitionKg(w: Wire): number {
  checkWire(w);
  return (((TRANSITION_PA * Math.PI * w.diameter_m) / 2) * w.width_m) / G;
}

/** How many times as fast `left` sinks as `right`. */
export function ratio(left: Wire, right: Wire): number {
  return speedMS(left) / speedMS(right);
}

/** The page's numbers for one wire. */
export function figures(w: Wire): WireFigures {
  return {
    force_n: forceN(w),
    pressure_pa: pressurePa(w),
    stress_pa: stressPa(w),
    drop_k: dropK(w),
    conductivity_w_m_k: conductivity(w.material),
    effective_w_m_k: effectiveWMK(w.material),
    speed_m_s: speedMS(w),
    through_s: throughS(w),
    heat_w: heatW(w),
    transition_kg: transitionKg(w),
    fast: stressPa(w) > TRANSITION_PA,
  };
}
