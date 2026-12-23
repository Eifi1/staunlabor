/**
 * Why glowing things turn red and then white, in the browser: a line-for-line port
 * of `backend/staunlabor/domain/experiments/blackbody_glow.py` — the light a hot body
 * sends by Planck's law and by the old account, one portion counted in `kT`, how red,
 * green and blue stand to each other, the colour on the screen and the page's figures
 * — held to it by `simulate.test.ts`.
 *
 * Why here: the body heats up while the reader watches, and its colour, its light
 * behind the prism and its curve follow at once. Sums and closed forms, no time loop.
 * Planck's law, its shares and Wien's peak are the heat picture's port (`thermal.ts`),
 * the step to a colour is `colour.ts`, as in the engine. A change to the model is made
 * in Python first.
 */

import { linearRgb, onScreen, tristimulus, WAVELENGTHS_NM, type Rgb } from "./colour";
import { belowShare, BOLTZMANN_K, C2, exitanceWM2, LIGHT_C, peakM, spectralRadiance } from "./thermal";

/** The page's three lights, nm. */
export const RED_NM = 650.0;
export const GREEN_NM = 550.0;
export const BLUE_NM = 450.0;
/** What counts as visible, nm. */
export const VISIBLE_FROM_NM = 380.0;
export const VISIBLE_TO_NM = 750.0;
/** Almost all solids glow visibly from here on, K. */
export const DRAPER_K = 798.0;
const MOST_LM_W = 683.002;

/** The page's bodies, K. */
export const BODIES = { you: 307.15, steel: 1100.0, bulb: 2700.0, sun: 5772.0, sirius: 9845.0 } as const;

const LEAST_K = 250.0;
const MOST_K = 20_000.0;
const WHITE_FROM = 0.8;
const RED_FROM = 300.0;

type Law = "planck" | "old";
type Stage = "old" | "cold" | "red" | "warm" | "white" | "blue";

/** The engine's `Glow`: the body's temperature, K, and the account of its light. */
export interface Glow {
  temperature_k: number;
  law: Law;
}

/** The engine's `GlowFigures`. */
export interface GlowFigures {
  stage: Stage;
  peak_nm: number | null;
  red: number;
  green: number;
  blue: number;
  red_portion: number;
  blue_portion: number;
  exitance_w_m2: number | null;
  visible_share: number | null;
  efficacy_lm_w: number | null;
  of_the_sun: number;
  luminance_cd_m2: number;
  x: number;
  y: number;
}

/** The engine's `Glow.__post_init__`: the same bounds, the same refusals. */
function checkGlow(glow: Glow): void {
  if (!(glow.temperature_k >= LEAST_K && glow.temperature_k <= MOST_K)) {
    throw new Error(`the body is ${LEAST_K} to ${MOST_K} K hot`);
  }
  if (glow.law !== "planck" && glow.law !== "old") {
    throw new Error("the light follows Planck's law or the old one");
  }
}

/** Rayleigh and Jeans' light, `2ckT/λ⁴`, W/(m²·sr·m). */
function oldRadiance(wavelengthM: number, tK: number): number {
  return (2 * LIGHT_C * BOLTZMANN_K * tK) / wavelengthM ** 4;
}

/** One portion of this light, `x = h·c/(λkT)`, counted in `k·T`. */
function portion(nm: number, tK: number): number {
  return C2 / (nm * 1e-9 * tK);
}

/** The light at `nm` by the law set, W/(m²·sr·m). */
export function radiance(glow: Glow, nm: number): number {
  const account = glow.law === "planck" ? spectralRadiance : oldRadiance;
  return account(nm * 1e-9, glow.temperature_k);
}

/** Red, green and blue light, the strongest of the three taken as 1. */
export function levels(glow: Glow): [number, number, number] {
  const three = [RED_NM, GREEN_NM, BLUE_NM].map((nm) => radiance(glow, nm));
  const top = Math.max(...three);
  return [three[0] / top, three[1] / top, three[2] / top];
}

/** `X, Y, Z` of the light, summed over 380 to 780 nm, W/(m²·sr). */
function tristimulusOf(glow: Glow): Rgb {
  return tristimulus(WAVELENGTHS_NM.map((nm) => radiance(glow, nm) * 1e-9));
}

/** The colour on the screen, its strongest channel full, 0 to 1 and encoded. */
export function screen(glow: Glow): Rgb {
  const rgb = linearRgb(tristimulusOf(glow));
  const top = Math.max(...rgb);
  return onScreen(rgb.map((c) => c / top));
}

function visibleShare(tK: number): number {
  return belowShare(VISIBLE_TO_NM * 1e-9, tK) - belowShare(VISIBLE_FROM_NM * 1e-9, tK);
}

/** The visible light a square metre sends straight ahead, W/(m²·sr). */
function visibleW(glow: Glow): number {
  const tK = glow.temperature_k;
  if (glow.law === "planck") return (visibleShare(tK) * exitanceWM2(tK)) / Math.PI;
  const ends = (VISIBLE_FROM_NM * 1e-9) ** -3 - (VISIBLE_TO_NM * 1e-9) ** -3;
  return ((2 * LIGHT_C * BOLTZMANN_K * tK) / 3) * ends;
}

function stageOf(glow: Glow): Stage {
  if (glow.law === "old") return "old";
  if (glow.temperature_k < DRAPER_K) return "cold";
  const [red, green, blue] = levels(glow);
  if (Math.min(red, green, blue) >= WHITE_FROM) return "white";
  if (blue > red) return "blue";
  return red / blue >= RED_FROM ? "red" : "warm";
}

export function figures(glow: Glow): GlowFigures {
  checkGlow(glow);
  const tK = glow.temperature_k;
  const [red, green, blue] = levels(glow);
  const [x, y, z] = tristimulusOf(glow);
  const old = glow.law === "old";
  const sent = exitanceWM2(tK);
  return {
    stage: stageOf(glow),
    peak_nm: old ? null : peakM(tK) * 1e9,
    red,
    green,
    blue,
    red_portion: portion(RED_NM, tK),
    blue_portion: portion(BLUE_NM, tK),
    exitance_w_m2: old ? null : sent,
    visible_share: old ? null : visibleShare(tK),
    efficacy_lm_w: old ? null : (MOST_LM_W * y * Math.PI) / sent,
    of_the_sun: visibleW(glow) / visibleW({ temperature_k: BODIES.sun, law: "planck" }),
    luminance_cd_m2: MOST_LM_W * y,
    x: x / (x + y + z),
    y: y / (x + y + z),
  };
}
