/**
 * The jacket that does not warm, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/down_insulation.py` — one layer of down round a person and round a lump of ice, what it
 * lets through and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the drawing at once, and the ice melts at 60 frames a second. Closed forms, no time loop. The
 * page's start comes with the defaults. A change to the model is made in Python first.
 */

export type Filling = "dry" | "wet";

export const WET_W_MK = 0.055;
export const DRY_W_MK = WET_W_MK / 1.168;
export const WET_LEFT = 0.2;
export const AIR_M2K_W = 0.12;
export const CLO_M2K_W = 0.155;
export const REST_W_M2 = 58.2;
export const SKIN_M2 = 1.8;
export const BREATH = 0.08;
export const SKIN_C = 31.5;
export const WARM_SKIN_C = 35.5;
export const ICE_KG = 0.5;
export const ICE_KG_M3 = 916.7;
export const MELT_J_KG = 333_550;
export const ICE_M = Math.cbrt((3 * ICE_KG) / (4 * Math.PI * ICE_KG_M3));
export const AIR_C: readonly [number, number] = [-30, 30];
export const THICKNESS_CM: readonly [number, number] = [0, 6];

/** The engine's `Setup`: the air around all of them, how thick the filling is when dry, and whether it is wet. */
export interface Setup {
  air_c: number;
  thickness_cm: number;
  filling: Filling;
}

/** The engine's `Layer`: the filling now, what it holds back, and the shares of the heat that still pass. */
export interface Layer {
  thick_cm: number;
  resistance: number;
  person: number;
  ice: number;
}

/** The engine's `JacketFigures`. */
export interface JacketFigures {
  thick_cm: number;
  clo: number;
  loss_w: number;
  bare_loss_w: number;
  spare_w: number;
  holds_c: number;
  warm_c: number;
  ice_w: number;
  bare_ice_w: number;
  melt_h: number | null;
  bare_melt_h: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (setup.filling !== "dry" && setup.filling !== "wet") throw new Error("the filling is dry or wet");
  const bounds: [number, readonly [number, number], string][] = [
    [setup.air_c, AIR_C, "the air is -30 to 30 °C"],
    [setup.thickness_cm, THICKNESS_CM, "the filling is 0 to 6 cm thick"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** The jacket, whatever the air: the same for heat going out and for heat coming in. */
export function layer(thicknessCm: number, filling: Filling): Layer {
  const wet = filling === "wet";
  const thick = (thicknessCm / 100) * (wet ? WET_LEFT : 1);
  const conductivity = wet ? WET_W_MK : DRY_W_MK;
  const resistance = thick / conductivity;
  const outer = ICE_M + thick;
  const shell = thick / (conductivity * ICE_M * outer) + AIR_M2K_W / (outer * outer);
  return {
    thick_cm: 100 * thick,
    resistance,
    person: AIR_M2K_W / (resistance + AIR_M2K_W),
    ice: AIR_M2K_W / (ICE_M * ICE_M) / shell,
  };
}

/** The page's numbers for one jacket in one air. */
export function figures(setup: Setup): JacketFigures {
  checkSetup(setup);
  const jacket = layer(setup.thickness_cm, setup.filling);
  const bareLoss = (SKIN_M2 * (SKIN_C - setup.air_c)) / AIR_M2K_W;
  const spare = (1 - BREATH) * REST_W_M2 * SKIN_M2;
  const bareIce = (4 * Math.PI * ICE_M * ICE_M * Math.max(0, setup.air_c)) / AIR_M2K_W;
  const ice = bareIce * jacket.ice;
  const ahead = (spare / SKIN_M2) * (jacket.resistance + AIR_M2K_W);
  const hours = (ICE_KG * MELT_J_KG) / 3600;
  return {
    thick_cm: jacket.thick_cm,
    clo: jacket.resistance / CLO_M2K_W,
    loss_w: bareLoss * jacket.person,
    bare_loss_w: bareLoss,
    spare_w: spare,
    holds_c: SKIN_C - ahead,
    warm_c: WARM_SKIN_C - ahead,
    ice_w: ice,
    bare_ice_w: bareIce,
    melt_h: ice > 0 ? hours / ice : null,
    bare_melt_h: bareIce > 0 ? hours / bareIce : null,
  };
}
