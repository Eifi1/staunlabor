/**
 * The heat pad with the click, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/heat_pack.py` — the share that
 * crystallises at the click, the plateau at the melting point, Newton's
 * cooling after it, the heat in a kilogram, the times and heats the page
 * states — held to it by `simulate.test.ts`.
 *
 * Why here: the pad's clock runs frame by frame and the reader moves the
 * sliders while it does. Closed forms, no time loop. Not ported: the page's
 * pad, which comes with the defaults. A change to the model is made in Python
 * first.
 */

export const MELT_C = 58.0;
export const LATENT_J_KG = 264_000.0;
export const LIQUID_J_KG_K = 2800.0;
export const SOLID_J_KG_K = 1900.0;
export const AREA_M2 = 2 * 0.1 * 0.15;
export const AIR_W_M2_K = 10.0;
export const WOOL_W_M_K = 0.0623;
export const BOIL_C = 100.0;
export const WARM_C = 40.0;
export const SETTLED_K = 1.0;
export const MASS_KG = [0.02, 1.0] as const;
export const START_C = [-15.0, 100.0] as const;
export const AIR_C = [-15.0, 35.0] as const;
export const WRAP_MM = [0.0, 20.0] as const;

/** The engine's `Pad`: the filling, the liquid at the click and the air, the wool round it. */
export interface Pad {
  mass_kg: number;
  start_c: number;
  air_c: number;
  wrap_mm: number;
}

/** The engine's `Moment`: the pad's temperature and its solid share. */
export interface Moment {
  temp_c: number;
  solid: number;
}

/** The engine's `HeatPackFigures`. */
export interface HeatPackFigures {
  crystallises: boolean;
  share: number;
  peak_c: number;
  loss_w_k: number;
  loss_w: number;
  plateau_s: number;
  tau_s: number;
  warm_s: number;
  settled_s: number;
  below_melt_s: number;
  at_click_j: number;
  heat_out_j: number;
  recharge_j: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Pad.__post_init__`: the same bounds, the same refusals. */
function checkPad(pad: Pad): void {
  if (!within(pad.mass_kg, MASS_KG)) throw new Error("the filling is 20 g to 1 kg");
  if (!within(pad.start_c, START_C)) throw new Error("the pad is −15 to 100 °C at the click");
  if (!within(pad.air_c, AIR_C)) throw new Error("the air is −15 to 35 °C");
  if (!within(pad.wrap_mm, WRAP_MM)) throw new Error("the wrapping is naught to 20 mm of wool felt");
}

/** Whether a click sets the pad off: only below the melting point. */
function crystallises(pad: Pad): boolean {
  return pad.start_c < MELT_C;
}

/** `UA = A/(1/h + d/k)`. */
function lossWK(pad: Pad): number {
  return AREA_M2 / (1 / AIR_W_M2_K + pad.wrap_mm / 1000 / WOOL_W_M_K);
}

/** `f = c_l·(T_m − T₀)/L`; naught at or above the melting point. */
function shareAtClick(pad: Pad): number {
  return crystallises(pad) ? (LIQUID_J_KG_K * (MELT_C - pad.start_c)) / LATENT_J_KG : 0.0;
}

function peakC(pad: Pad): number {
  return crystallises(pad) ? MELT_C : pad.start_c;
}

/** `t_p = (1 − f)·m·L/(UA·(T_m − T_a))`. */
function plateauS(pad: Pad): number {
  if (!crystallises(pad)) return 0.0;
  const leftJ = (1 - shareAtClick(pad)) * pad.mass_kg * LATENT_J_KG;
  return leftJ / (lossWK(pad) * (MELT_C - pad.air_c));
}

/** `τ = m·c/UA`: the solid's, or the liquid's where nothing crystallises. */
function tauS(pad: Pad): number {
  const heat = crystallises(pad) ? SOLID_J_KG_K : LIQUID_J_KG_K;
  return (pad.mass_kg * heat) / lossWK(pad);
}

/** The pad `tS` seconds after the click: the plateau, then Newton's cooling. */
export function moment(pad: Pad, tS: number): Moment {
  checkPad(pad);
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("a moment is naught or more seconds after the click");
  const plateau = plateauS(pad);
  if (crystallises(pad) && tS < plateau) {
    const grown = (lossWK(pad) * (MELT_C - pad.air_c) * tS) / (pad.mass_kg * LATENT_J_KG);
    return { temp_c: MELT_C, solid: shareAtClick(pad) + grown };
  }
  const excess = (peakC(pad) - pad.air_c) * Math.exp(-(tS - plateau) / tauS(pad));
  return { temp_c: pad.air_c + excess, solid: crystallises(pad) ? 1.0 : 0.0 };
}

function timeTo(pad: Pad, excessK: number): number {
  return plateauS(pad) + tauS(pad) * Math.log((peakC(pad) - pad.air_c) / excessK);
}

function belowMeltS(pad: Pad): number {
  if (crystallises(pad)) return 0.0;
  return tauS(pad) * Math.log((pad.start_c - pad.air_c) / (MELT_C - pad.air_c));
}

/** The heat in a kilogram at `tempC` with `solid` of it crystals, from the solid at the melting point. */
export function enthalpyJKg(tempC: number, solid: number): number {
  if (!(Number.isFinite(tempC) && Number.isFinite(solid) && solid >= 0 && solid <= 1)) {
    throw new Error("a share of crystals is naught to one");
  }
  const above = tempC - MELT_C;
  return solid * SOLID_J_KG_K * above + (1 - solid) * (LATENT_J_KG + LIQUID_J_KG_K * above);
}

function atClickJ(pad: Pad): number {
  if (!crystallises(pad)) return 0.0;
  return pad.mass_kg * (enthalpyJKg(MELT_C, 0.0) - enthalpyJKg(pad.start_c, 0.0));
}

function heatOutJ(pad: Pad): number {
  const end = crystallises(pad) ? 1.0 : 0.0;
  return pad.mass_kg * (enthalpyJKg(pad.start_c, 0.0) - enthalpyJKg(pad.air_c, end));
}

function rechargeJ(pad: Pad): number {
  return pad.mass_kg * (enthalpyJKg(BOIL_C, 0.0) - enthalpyJKg(pad.air_c, 1.0));
}

/** The page's numbers for a click on `pad`. */
export function figures(pad: Pad): HeatPackFigures {
  checkPad(pad);
  return {
    crystallises: crystallises(pad),
    share: shareAtClick(pad),
    peak_c: peakC(pad),
    loss_w_k: lossWK(pad),
    loss_w: lossWK(pad) * (peakC(pad) - pad.air_c),
    plateau_s: plateauS(pad),
    tau_s: tauS(pad),
    warm_s: timeTo(pad, WARM_C - pad.air_c),
    settled_s: timeTo(pad, SETTLED_K),
    below_melt_s: belowMeltS(pad),
    at_click_j: atClickJ(pad),
    heat_out_j: heatOutJ(pad),
    recharge_j: rechargeJ(pad),
  };
}
