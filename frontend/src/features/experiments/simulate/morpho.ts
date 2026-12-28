/**
 * Blue without a dye, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/morpho_blue.py` — the light a stack of
 * chitin layers sends back, the brown pigment behind it, the wing's colour from
 * the front and against the light, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the wing changes its colour while a slider moves. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

import { WAVELENGTHS_NM, lamp, linearRgb, seen, tristimulus, type Rgb } from "./colour";

const CHITIN = 1.56;
export const LAYER_NM = 54.0;
/** What fills the gaps, by its refractive index. */
export const FILLINGS: readonly (readonly [string, number])[] = [
  ["air", 1.0],
  ["nitrogen", 1.2],
  ["methanol", 1.326],
  ["oil", 1.515],
];
const PIGMENT_NM = 160.0;
const PIGMENT_K = 2.5;
const PIGMENT_FALL_NM = 270.0;
const BACK = 0.3;
const DAYLIGHT_K = 5778.0;
export const INDEX: readonly [number, number] = [1.0, 1.56];
export const GAP_NM: readonly [number, number] = [80.0, 200.0];
export const TILT_DEG: readonly [number, number] = [0.0, 60.0];
export const LAYERS: readonly [number, number] = [1, 12];
const BANDS: readonly (readonly [string, number])[] = [
  ["ultraviolet", 380.0],
  ["violet", 435.0],
  ["blue", 490.0],
  ["green", 560.0],
  ["yellow", 590.0],
  ["orange", 620.0],
  ["red", Infinity],
];

/** The engine's `Wing`: the index between the layers, the gap, nm, the light's slant in the air, degrees, how many layers. */
export interface Wing {
  index: number;
  gap_nm: number;
  tilt_deg: number;
  layers: number;
}

/** The engine's `WingFigures`. */
export interface WingFigures {
  layer_way_nm: number;
  gap_way_nm: number;
  centre_nm: number;
  band: string;
  centre_pct: number;
  front: Rgb;
  against: Rgb;
}

/** The engine's `Wing.__post_init__`: the same bounds, the same refusals. */
function checkWing(w: Wing): void {
  const within = (value: number, [low, high]: readonly [number, number], what: string) => {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  };
  within(w.index, INDEX, "the gaps' index lies between air's and chitin's");
  within(w.gap_nm, GAP_NM, "a gap is 80 to 200 nm wide");
  within(w.tilt_deg, TILT_DEG, "the light comes at 0 to 60 degrees");
  within(w.layers, LAYERS, "there are 1 to 12 layers");
  if (!Number.isInteger(w.layers)) throw new Error("layers are counted whole");
}

/** cos θ in a stuff of `index` for light that came at `tiltDeg` through the air. */
function insideCos(tiltDeg: number, index: number): number {
  return Math.sqrt(1 - (Math.sin((tiltDeg * Math.PI) / 180) / index) ** 2);
}

/** The way there and back through one layer and through one gap, as the light counts it, nm. */
function waysNm(w: Wing): [number, number] {
  return [
    2 * CHITIN * LAYER_NM * insideCos(w.tilt_deg, CHITIN),
    2 * w.index * w.gap_nm * insideCos(w.tilt_deg, w.index),
  ];
}

function oneWay(nm: number, w: Wing, layer: number, gap: number): number {
  const [through, between] = waysNm(w).map((way) => (Math.PI * way) / nm);
  const chitin = [Math.cos(through), Math.sin(through) / layer, layer * Math.sin(through)];
  const filling = [Math.cos(between), Math.sin(between) / gap, gap * Math.sin(between)];
  // The matrix ((a, ib), (ic, d)) of all layers so far.
  let [a, b, c, d] = [1, 0, 0, 1];
  for (let k = 0; k < 2 * w.layers - 1; k += 1) {
    const [same, up, down] = k % 2 ? filling : chitin;
    [a, b, c, d] = [a * same - b * down, a * up + b * same, c * same + d * down, d * same - c * up];
  }
  const back = (gap * (a - d)) ** 2 + (gap * gap * b - c) ** 2;
  return back / ((gap * (a + d)) ** 2 + (gap * gap * b + c) ** 2);
}

/** The share of the light of wavelength `nm` that the stack sends back, the mean of both polarisations. */
function share(nm: number, w: Wing): number {
  const layer = insideCos(w.tilt_deg, CHITIN);
  const gap = insideCos(w.tilt_deg, w.index);
  return (oneWay(nm, w, CHITIN * layer, w.index * gap) + oneWay(nm, w, CHITIN / layer, w.index / gap)) / 2;
}

function pigment(nm: number): number {
  return Math.exp((-4 * Math.PI * PIGMENT_K * Math.exp(-nm / PIGMENT_FALL_NM) * PIGMENT_NM) / nm);
}

/** The share sent back at each of the site's wavelengths. */
export function spectrum(w: Wing): number[] {
  checkWing(w);
  return WAVELENGTHS_NM.map((nm) => share(nm, w));
}

/** Daylight, its white and what the pigment lets through, once: the same numbers the engine works out each time. */
const DAYLIGHT = lamp(DAYLIGHT_K);
const WHITE = linearRgb(tristimulus(DAYLIGHT));
const PIGMENT = WAVELENGTHS_NM.map(pigment);

export function figures(w: Wing): WingFigures {
  const sentBack = spectrum(w);
  const [layer, gap] = waysNm(w);
  const centre = layer + gap;
  const front = sentBack.map((r, k) => r + BACK * ((1 - r) * PIGMENT[k]) ** 2);
  const against = sentBack.map((r, k) => (1 - r) * PIGMENT[k]);
  return {
    layer_way_nm: layer,
    gap_way_nm: gap,
    centre_nm: centre,
    band: (BANDS.find(([, end]) => centre < end) ?? BANDS[BANDS.length - 1])[0],
    centre_pct: 100 * share(centre, w),
    front: seen(DAYLIGHT, front, WHITE),
    against: seen(DAYLIGHT, against, WHITE),
  };
}
