/**
 * The narrower, the wider, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/slit_uncertainty.py` — the wave behind a slit at any
 * distance by Fresnel's integrals, the strip half of everything lands in, and the slit with the
 * narrowest spot — held to it by `simulate.test.ts`.
 *
 * Why here: the beam follows the slit as the reader closes it. A change to the model is made in
 * Python first.
 */

import { ELECTRON_KG, H_J_S, wavelengthPm } from "./electrons";

export const LIGHT_M = 650e-9;
export const ELECTRON_V = 600;
export const AMU_KG = 1.66053906892e-27;
export const C70_AMU = 840;
export const C70_M_S = 200;

/** What flies through the slit. */
export type Traveller = "light" | "electron" | "c70";

/** What flies: its wavelength, m; its mass, kg (light has none); the slit's least and most, µm. */
export const TRAVELLERS: Record<Traveller, readonly [wave: number, mass: number, least: number, most: number]> = {
  light: [LIGHT_M, 0, 100, 5000],
  electron: [wavelengthPm(ELECTRON_V) * 1e-12, ELECTRON_KG, 0.6, 30],
  c70: [H_J_S / (C70_AMU * AMU_KG * C70_M_S), C70_AMU * AMU_KG, 0.07, 12],
};

export const LEAST_SCREEN_M = 0.5;
export const MOST_SCREEN_M = 3;
export const TURN = 3.5;
export const TERMS = 7;
export const STEPS = 60;
export const SHADOW_FRESNEL = 150;
export const FAR_HALF = 0.541;
export const BEST_FRESNEL = 1.9;

/** The engine's `Setup`: what flies, the slit's width, µm, the screen's distance behind it, m. */
export interface Setup {
  traveller: Traveller;
  slit_um: number;
  screen_m: number;
}

/** The engine's `SlitFigures`; widths in µm on the screen. */
export interface SlitFigures {
  wave_m: number;
  fresnel: number;
  half_um: number;
  shadow_um: number;
  dark_um: number;
  angle_rad: number;
  best_slit_um: number;
  best_half_um: number;
  sideways_m_s: number | null;
}

/** Whether a word names one of the travellers. */
export const isTraveller = (word: string): word is Traveller => Object.hasOwn(TRAVELLERS, word);

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!isTraveller(s.traveller)) throw new RangeError(`through the slit fly ${Object.keys(TRAVELLERS).join(", ")}`);
  const [, , least, most] = TRAVELLERS[s.traveller];
  if (!(s.slit_um >= least && s.slit_um <= most))
    throw new RangeError(`the slit for ${s.traveller} is ${least} to ${most} µm wide`);
  if (!(s.screen_m >= LEAST_SCREEN_M && s.screen_m <= MOST_SCREEN_M))
    throw new RangeError(`the screen stands ${LEAST_SCREEN_M} to ${MOST_SCREEN_M} m behind the slit`);
}

/** `C(x)` and `S(x)`: the integrals of `cos` and `sin` of `πt²/2` from naught to `x`. */
export function fresnel(x: number): readonly [number, number] {
  const size = Math.abs(x);
  const halfTurns = (Math.PI * size * size) / 2;
  let c = 0;
  let s = 0;
  if (size < TURN) {
    let term = size;
    for (let n = 0; term > 1e-17;) {
      const part = (term / (2 * n + 1)) * (n % 4 < 2 ? 1 : -1);
      if (n % 2 === 0) c += part;
      else s += part;
      n += 1;
      term *= halfTurns / n;
    }
  } else {
    const z = 2 * halfTurns;
    let [f, g, fTerm, gTerm] = [0, 0, 1, 1 / z];
    for (let k = 0; k < TERMS; k++) {
      f += fTerm;
      g += gTerm;
      fTerm *= (-(4 * k + 1) * (4 * k + 3)) / z ** 2;
      gTerm *= (-(4 * k + 3) * (4 * k + 5)) / z ** 2;
    }
    const [sin, cos, scale] = [Math.sin(halfTurns), Math.cos(halfTurns), Math.PI * size];
    c = 0.5 + (f * sin - g * cos) / scale;
    s = 0.5 - (f * cos + g * sin) / scale;
  }
  return x >= 0 ? [c, s] : [-c, -s];
}

/** How much lands at `u` slit widths from the middle; 1 is the light that falls on the slit. */
export function brightness(number: number, u: number): number {
  const root = Math.sqrt(2 * number);
  const [c1, s1] = fresnel(root * (u - 0.5));
  const [c2, s2] = fresnel(root * (u + 0.5));
  return ((c2 - c1) ** 2 + (s2 - s1) ** 2) / 2;
}

/** The strip round the middle in which half of everything lands, in slit widths. */
export function halfStrip(number: number): number {
  if (number > SHADOW_FRESNEL) return 0.5;
  const step = Math.max(0.5, FAR_HALF / number) / 2 / STEPS;
  let landed = 0;
  let u = 0;
  let here = brightness(number, 0);
  for (;;) {
    const there = brightness(number, u + step);
    // Simpson over the step, both sides of the middle.
    const more = ((here + 4 * brightness(number, u + step / 2) + there) / 3) * step;
    if (landed + more >= 0.5) return 2 * (u + (step * (0.5 - landed)) / more);
    landed += more;
    u += step;
    here = there;
  }
}

/** `a²/(λ·z)` at `awayM` behind the slit. */
const fresnelNumber = (s: Setup, awayM: number) => (s.slit_um * 1e-6) ** 2 / (TRAVELLERS[s.traveller][0] * awayM);

/** How much lands `xUm` from the screen's middle; 1 is the light that falls on the slit. */
export const lands = (s: Setup, xUm: number) => brightness(fresnelNumber(s, s.screen_m), xUm / s.slit_um);

/** The half strip, µm, at the slit and at `parts` even steps from it to the screen. */
export function beam(s: Setup, parts: number): number[] {
  if (!(parts >= 1)) throw new RangeError("the beam is drawn in one part or more");
  return Array.from(
    { length: parts + 1 },
    (_, k) => s.slit_um * (k === 0 ? 0.5 : halfStrip(fresnelNumber(s, (s.screen_m * k) / parts))),
  );
}

/** The page's numbers for one slit. */
export function figures(s: Setup): SlitFigures {
  checkSetup(s);
  const [wave, mass] = TRAVELLERS[s.traveller];
  const number = fresnelNumber(s, s.screen_m);
  const best = Math.sqrt(BEST_FRESNEL * wave * s.screen_m) * 1e6;
  const slitM = s.slit_um * 1e-6;
  return {
    wave_m: wave,
    fresnel: number,
    half_um: s.slit_um * halfStrip(number),
    shadow_um: s.slit_um / 2,
    dark_um: ((wave * s.screen_m) / slitM) * 1e6,
    angle_rad: wave / slitM,
    best_slit_um: best,
    best_half_um: best * halfStrip(BEST_FRESNEL),
    sideways_m_s: mass ? H_J_S / (slitM * mass) : null,
  };
}
