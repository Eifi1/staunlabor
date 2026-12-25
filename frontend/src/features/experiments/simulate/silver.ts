/**
 * The silver spoon on kitchen foil, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/silver_tarnish.py` — what a black layer weighs and holds, the charge that turns it
 * back, the silver and sulphur set free, the aluminium used, the pores left and the layer's colour — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the layer goes while the reader watches and moves the sliders. A change to the model is made in Python first.
 */

const FARADAY_C_MOL = 96_485.33212331;
const SILVER_G_MOL = 107.87;
const SULPHUR_G_MOL = 32.06;
const ALUMINIUM_G_MOL = 26.982;
const SULPHIDE_G_CM3 = 7.234;
const SILVER_G_CM3 = 10.503;
const ALUMINIUM_G_CM3 = 2.699;
const TAKES = 2;
const GIVES = 3;
const SULPHIDE_V = -0.69;
const ALUMINIUM_V = -2.31;
const COLOURS_NM: readonly number[] = [10, 40, 70, 100];
const COAT_NM = 10_000;

export type Way = "foil" | "apart" | "polish";
export type Look = "silver" | "yellow" | "brown" | "blue" | "black";

/** The engine's `Spoon`: how it is cleaned, the black layer, nm, its area, cm², and the minutes until it is gone. */
export interface Spoon {
  way: Way;
  layer_nm: number;
  area_cm2: number;
  minutes: number;
}

/** The engine's `Spoon()`: the page's start. */
export const SPOON: Spoon = { way: "foil", layer_nm: 200, area_cm2: 100, minutes: 5 };

/** The engine's `SilverFigures`. */
export interface SilverFigures {
  part: number;
  left_nm: number;
  look: Look;
  tarnish_mg: number;
  bound_mg: number;
  silver_mg: number;
  lost_mg: number;
  sulphur_mg: number;
  aluminium_mg: number;
  charge_c: number;
  current_ma: number;
  volts: number;
  solid_nm: number;
  pores: number;
  foil_nm: number;
  coat_times: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Spoon.__post_init__`: the same bounds, the same refusals. */
function checkSpoon(spoon: Spoon): void {
  if (!["foil", "apart", "polish"].includes(spoon.way)) {
    throw new Error("the foil touches, lies apart, or a cloth polishes");
  }
  if (!within(spoon.layer_nm, 10, 400)) throw new Error("the layer is 10 to 400 nm thick");
  if (!within(spoon.area_cm2, 10, 1000)) throw new Error("the surface is 10 to 1000 cm²");
  if (!within(spoon.minutes, 1, 30)) throw new Error("it takes 1 to 30 minutes");
}

function look(layerNm: number): Look {
  const [yellow, brown, blue, black] = COLOURS_NM;
  if (layerNm < yellow) return "silver";
  if (layerNm < brown) return "yellow";
  if (layerNm < blue) return "brown";
  return layerNm <= black ? "blue" : "black";
}

export function figures(spoon: Spoon, minute: number): SilverFigures {
  checkSpoon(spoon);
  if (!within(minute, 0, spoon.minutes)) throw new Error("a moment between the start and the end");
  const part = spoon.way === "apart" ? 0 : minute / spoon.minutes;
  const foil = spoon.way === "foil" ? part : 0;
  const molar = 2 * SILVER_G_MOL + SULPHUR_G_MOL;
  const tarnishMg = SULPHIDE_G_CM3 * spoon.layer_nm * 1e-7 * spoon.area_cm2 * 1000;
  const mmol = tarnishMg / molar;
  const boundMg = 2 * mmol * SILVER_G_MOL;
  const chargeC = (TAKES * FARADAY_C_MOL * mmol) / 1000;
  const aluminiumMg = (TAKES / GIVES) * mmol * ALUMINIUM_G_MOL;
  const solidNm = (boundMg / 1000 / SILVER_G_CM3 / spoon.area_cm2) * 1e7;
  const leftNm = spoon.layer_nm * (1 - part);
  return {
    part,
    left_nm: leftNm,
    look: look(leftNm),
    tarnish_mg: tarnishMg,
    bound_mg: boundMg,
    silver_mg: boundMg * foil,
    lost_mg: spoon.way === "polish" ? boundMg * part : 0,
    sulphur_mg: mmol * SULPHUR_G_MOL * foil,
    aluminium_mg: aluminiumMg * foil,
    charge_c: chargeC * foil,
    current_ma: spoon.way === "foil" ? (chargeC / (spoon.minutes * 60)) * 1000 : 0,
    volts: SULPHIDE_V - ALUMINIUM_V,
    solid_nm: solidNm,
    pores: 1 - solidNm / spoon.layer_nm,
    foil_nm: (aluminiumMg / 1000 / ALUMINIUM_G_CM3 / spoon.area_cm2) * 1e7,
    coat_times: COAT_NM / solidNm,
  };
}
