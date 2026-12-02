/**
 * Cold or warm?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/contact.py` — the fingertip's
 * temperature on a block, the heat through a surface held at a temperature,
 * the ice melted from below — held to it by `simulate.test.ts`.
 *
 * Why here: the reader picks a block or a hand's warmth and the thermometer
 * answers at once, and the ice cubes melt frame by frame on the page's clock.
 * There is no route; a change to the physics is made in Python first. Not
 * ported: the exhibit's table, its blocks and the skin, which come with the
 * defaults the page fetches; the figures of every block at once and the flux
 * (the page shows a block's own numbers, and the flux as an equation).
 */

export const ICE_C = 0.0;
export const ICE_DENSITY = 917.0;
export const ICE_FUSION_J_KG = 333_550.0;
export const ICE_SPAN_S = 600.0;

/** The engine's `Material`: conductivity k (W/(m·K)), density ρ (kg/m³), heat capacity c (J/(kg·K)). */
export interface Material {
  conductivity: number;
  density: number;
  heat_capacity: number;
}

export type MaterialName = "aluminium" | "steel" | "glass" | "plastic" | "wood" | "foam";

/** The exhibit's blocks, coldest to the hand first: the engine's `MATERIALS`, in its order. */
export const MATERIAL_NAMES: readonly MaterialName[] = ["aluminium", "steel", "glass", "plastic", "wood", "foam"];

/** The engine's `Table`: the room's temperature (the blocks'), the hand's, the cube's edge, the skin. */
export interface Table {
  room_c: number;
  hand_c: number;
  cube_m: number;
  skin: Material;
}

/** `e = √(k·ρ·c)`, W·s½/(m²·K). */
export function effusivity(m: Material): number {
  return Math.sqrt(m.conductivity * m.density * m.heat_capacity);
}

/** `α = k/(ρ·c)`, m²/s. */
export function diffusivity(m: Material): number {
  return m.conductivity / (m.density * m.heat_capacity);
}

/** Where two half-spaces touch, °C: their temperatures weighed by their effusivities. */
export function contactC(first: Material, firstC: number, second: Material, secondC: number): number {
  const e1 = effusivity(first);
  const e2 = effusivity(second);
  return (e1 * firstC + e2 * secondC) / (e1 + e2);
}

/** The heat come through that surface by `tS`, J/m²: `2·e·ΔT·√(t/π)`. */
export function heatJM2(m: Material, blockC: number, surfaceC: number, tS: number): number {
  return 2 * effusivity(m) * (blockC - surfaceC) * Math.sqrt(tS / Math.PI);
}

/** The penetration depth `δ ≈ 2·√(α·t)`, m. */
export function depthM(m: Material, tS: number): number {
  return 2 * Math.sqrt(diffusivity(m) * tS);
}

export function fingerC(m: Material, table: Table): number {
  return contactC(table.skin, table.hand_c, m, table.room_c);
}

export function fingerHeatJM2(m: Material, table: Table, tS: number): number {
  return heatJM2(table.skin, table.hand_c, fingerC(m, table), tS);
}

/** The layer of the cube melted from below by `tS`, m; the whole cube at most. */
export function meltedM(m: Material, table: Table, tS: number): number {
  const layer = heatJM2(m, table.room_c, ICE_C, tS) / (ICE_DENSITY * ICE_FUSION_J_KG);
  return Math.min(table.cube_m, layer);
}

export function meltedShare(m: Material, table: Table, tS: number): number {
  return meltedM(m, table, tS) / table.cube_m;
}

/** How long the block takes to melt `layerM` of the cube (all of it, unless said), s. */
export function meltTimeS(m: Material, table: Table, layerM: number | null = null): number {
  const layer = layerM === null ? table.cube_m : layerM;
  const perRoot = (2 * effusivity(m) * (table.room_c - ICE_C)) / (ICE_DENSITY * ICE_FUSION_J_KG);
  return Math.PI * (layer / perRoot) ** 2;
}
