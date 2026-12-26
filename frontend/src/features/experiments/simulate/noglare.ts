/**
 * Glasses without a glare, in the browser: a port of `backend/staunlabor/domain/experiments/antireflection.py`: all the light a layered
 * glass throws back at one wavelength, and the page's figures with the reflection's brightness and colour in daylight, held to it by
 * `simulate.test.ts`.
 *
 * Why here: the mirrored window follows the layer as it grows. Closed forms, no time loop. A change to the model is made in Python first.
 */

import { WAVELENGTHS_NM, lamp, linearRgb, seen, tristimulus, type Rgb } from "./colour";

const DAYLIGHT_K = 5778;
export const LAYER_N = [1.1, 2.4] as const;
export const GLASS_N = [1.5, 1.9] as const;
export const THICKNESS_NM = [0, 400] as const;
export const WAVE_NM = [400, 700] as const;
const LEAST = 1e-4;

export type Does = "bare" | "gone" | "same" | "less" | "more";

/** The engine's `Setup`: the layer's index and thickness, the glass's index, and the light followed. */
export interface Setup {
  layer_n: number;
  thickness_nm: number;
  glass_n: number;
  wave_nm: number;
}

/** The engine's `NoglareFigures`. */
export interface NoglareFigures {
  first: number;
  second_re: number;
  second_im: number;
  behind: number;
  share: number;
  bare: number;
  visible: number;
  mean: number;
  rgb: Rgb;
  quarter_nm: number;
  ideal_n: number;
  does: Does;
}

const DAYLIGHT = lamp(DAYLIGHT_K);
const DAYLIGHT_XYZ = tristimulus(DAYLIGHT);
const WHITE = linearRgb(DAYLIGHT_XYZ);

function within(name: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(low <= value && value <= high)) throw new RangeError(`${name} is from ${low} to ${high}`);
}

function checkSetup(s: Setup): void {
  within("the layer's index", s.layer_n, LAYER_N);
  within("the glass's index", s.glass_n, GLASS_N);
  within("the thickness", s.thickness_nm, THICKNESS_NM);
  within("the wavelength", s.wave_nm, WAVE_NM);
}

/** All the light of `nm` thrown back, its height and lag as a complex number: `[re, im]`. */
function reflected(s: Setup, nm: number): [number, number] {
  const a = (1 - s.layer_n) / (1 + s.layer_n);
  const b = (s.layer_n - s.glass_n) / (s.layer_n + s.glass_n);
  const turn = (4 * Math.PI * s.layer_n * s.thickness_nm) / nm;
  const [re, im] = [b * Math.cos(turn), b * Math.sin(turn)];
  const [topRe, lowRe, lowIm] = [a + re, 1 + a * re, a * im];
  const low = lowRe * lowRe + lowIm * lowIm;
  return [(topRe * lowRe + im * lowIm) / low, (im * lowRe - topRe * lowIm) / low];
}

/** The share of the light of `nm` thrown back. */
export function shareAt(s: Setup, nm: number): number {
  const [re, im] = reflected(s, nm);
  return re * re + im * im;
}

function doesTo(s: Setup, share: number, bare: number): Does {
  if (s.thickness_nm === 0) return "bare";
  if (share < LEAST) return "gone";
  if (Math.abs(share - bare) < LEAST) return "same";
  return share < bare ? "less" : "more";
}

export function figures(s: Setup): NoglareFigures {
  checkSetup(s);
  const first = (1 - s.layer_n) / (1 + s.layer_n);
  const [re, im] = reflected(s, s.wave_nm);
  const share = re * re + im * im;
  const bare = ((1 - s.glass_n) / (1 + s.glass_n)) ** 2;
  const shares = WAVELENGTHS_NM.map((nm) => shareAt(s, nm));
  const back = DAYLIGHT.map((light, k) => light * shares[k]);
  const middle = shares.filter((_, k) => WAVELENGTHS_NM[k] >= WAVE_NM[0] && WAVELENGTHS_NM[k] <= WAVE_NM[1]);
  return {
    first,
    second_re: re - first,
    second_im: im,
    behind: (2 * s.layer_n * s.thickness_nm) / s.wave_nm,
    share,
    bare,
    visible: tristimulus(back)[1] / DAYLIGHT_XYZ[1],
    mean: middle.reduce((sum, part) => sum + part, 0) / middle.length,
    rgb: seen(DAYLIGHT, shares, WHITE),
    quarter_nm: s.wave_nm / (4 * s.layer_n),
    ideal_n: Math.sqrt(s.glass_n),
    does: doesTo(s, share, bare),
  };
}
