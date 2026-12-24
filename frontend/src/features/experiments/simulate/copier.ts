/**
 * Pictures made of dust, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/xerography.py` — the drum's voltage after some light, the light down to a
 * voltage, the photons' yield, the toner that makes up a voltage, a tone of the original on its way to the paper, the
 * grain's pull and weight, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the sliders and every tone of the pictures ask it at once. Closed forms, no time loop. Not ported: the
 * page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const EPS0_F_M = 8.8541878128e-12;
export const CHARGE_C = 1.602176634e-19;
export const PLANCK_J_S = 6.62607015e-34;
export const LIGHT_M_S = 299_792_458.0;
export const GRAVITY_M_S2 = 9.81;

/** US 5,173,384, table 1: the layer (µm) the model is set by and the light that takes its 700 V to half (mJ/m²). */
export const SET_UM = 25.0;
export const SET_MJ = 2.6;
export const SET_V = 700.0;
export const FIELD_POWER = 0.4;
export const WAVE_NM = 550.0;

export const DRUM_PERMITTIVITY = 3.3;
export const TONER_PERMITTIVITY = 2.5;
export const TONER_UM_M2_G = 8.04 / 5.0;
export const MOST_TONER_G_M2 = 8.0;

export const GRAIN_CHARGES = 20_000;
export const GRAIN_KG = 2e-13;
export const GRAIN_UM = 7.0;

export const BLACK = 0.05;
export const DARK_GREY = 0.4;
export const LIGHT_GREY = 0.7;

export const MOST_CHARGE_V = 900.0;
export const MOST_LIGHT_MJ = 20.0;
export const MOST_BIAS_V = 400.0;
export const THINNEST_UM = 10.0;
export const THICKEST_UM = 40.0;

/** The engine's `Machine`: the drum's charge (V), the light under white paper (mJ/m²), the bias (V), the layer (µm). */
export interface Machine {
  charge_v: number;
  light_mj: number;
  bias_v: number;
  layer_um: number;
}

/** The engine's `Patch`: one tone of the original on its way to the paper. */
export interface Patch {
  light_mj: number;
  potential_v: number;
  contrast_v: number;
  toner_g_m2: number;
  grains_mm2: number;
  covered: number;
}

/** The engine's `CopierFigures`. */
export interface CopierFigures {
  black: Patch;
  dark: Patch;
  pale: Patch;
  white: Patch;
  clean_mj: number;
  clear_mj: number;
  field_v_um: number;
  yield_share: number;
  full_v: number;
}

/** The engine's `Grain`. */
export interface Grain {
  pull_n: number;
  weight_n: number;
  times: number;
}

/** The engine's `Machine.__post_init__`: the same bounds, the same refusals. */
export function checkMachine(m: Machine): void {
  const bounds: [number, number, number, string][] = [
    [m.charge_v, 0, MOST_CHARGE_V, "the drum is charged to 0 to 900 V"],
    [m.light_mj, 0, MOST_LIGHT_MJ, "the light is 0 to 20 mJ/m²"],
    [m.bias_v, 0, MOST_BIAS_V, "the bias is 0 to 400 V"],
    [m.layer_um, THINNEST_UM, THICKEST_UM, "the layer is 10 to 40 µm thick"],
  ];
  for (const [value, low, high, words] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(words);
  }
}

function fallRate(layerUm: number): number {
  const left = 1 - FIELD_POWER;
  return ((SET_V ** left * (1 - 0.5 ** left)) / SET_MJ) * (layerUm / SET_UM) ** left;
}

export function potentialV(m: Machine, lightMj: number): number {
  const left = 1 - FIELD_POWER;
  const rest = m.charge_v ** left - fallRate(m.layer_um) * lightMj;
  return rest > 0 ? rest ** (1 / left) : 0;
}

export function lightTo(m: Machine, volts: number): number {
  const left = 1 - FIELD_POWER;
  return Math.max(0, m.charge_v ** left - volts ** left) / fallRate(m.layer_um);
}

function yieldShare(m: Machine): number {
  if (m.charge_v === 0) return 0;
  const left = 1 - FIELD_POWER;
  const voltsPerJ = (1000 * fallRate(m.layer_um) * m.charge_v ** FIELD_POWER) / left;
  const capacity = (EPS0_F_M * DRUM_PERMITTIVITY) / (m.layer_um * 1e-6);
  const photonJ = (PLANCK_J_S * LIGHT_M_S) / (WAVE_NM * 1e-9);
  return (capacity * voltsPerJ * photonJ) / CHARGE_C;
}

function layerTerms(layerUm: number): [number, number] {
  const chargeCG = (GRAIN_CHARGES * CHARGE_C) / (GRAIN_KG * 1000);
  const a = (chargeCG * TONER_UM_M2_G * 1e-6) / (2 * EPS0_F_M * TONER_PERMITTIVITY);
  const b = (chargeCG * layerUm * 1e-6) / (EPS0_F_M * DRUM_PERMITTIVITY);
  return [a, b];
}

function tonerGM2(contrastV: number, layerUm: number): number {
  if (contrastV <= 0) return 0;
  const [a, b] = layerTerms(layerUm);
  return Math.min(MOST_TONER_G_M2, (2 * contrastV) / (b + Math.sqrt(b * b + 4 * a * contrastV)));
}

export function patch(m: Machine, reflects: number): Patch {
  if (!(Number.isFinite(reflects) && reflects >= 0 && reflects <= 1)) {
    throw new Error("a tone throws back 0 to 1 of the light");
  }
  const light = m.light_mj * reflects;
  const volts = potentialV(m, light);
  const contrast = Math.max(0, volts - m.bias_v);
  const toner = tonerGM2(contrast, m.layer_um);
  const grains = toner / (GRAIN_KG * 1000);
  return {
    light_mj: light,
    potential_v: volts,
    contrast_v: contrast,
    toner_g_m2: toner,
    grains_mm2: grains * 1e-6,
    covered: 1 - Math.exp(-grains * Math.PI * ((GRAIN_UM * 1e-6) / 2) ** 2),
  };
}

export function grain(): Grain {
  const pull = (GRAIN_CHARGES * CHARGE_C) ** 2 / (4 * Math.PI * EPS0_F_M * (GRAIN_UM * 1e-6) ** 2);
  const weight = GRAIN_KG * GRAVITY_M_S2;
  return { pull_n: pull, weight_n: weight, times: pull / weight };
}

export function figures(m: Machine): CopierFigures {
  checkMachine(m);
  const [a, b] = layerTerms(m.layer_um);
  return {
    black: patch(m, BLACK),
    dark: patch(m, DARK_GREY),
    pale: patch(m, LIGHT_GREY),
    white: patch(m, 1),
    clean_mj: lightTo(m, m.bias_v),
    clear_mj: lightTo(m, 0),
    field_v_um: m.charge_v / m.layer_um,
    yield_share: yieldShare(m),
    full_v: a * MOST_TONER_G_M2 ** 2 + b * MOST_TONER_G_M2,
  };
}
