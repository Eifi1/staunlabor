/**
 * The tube that shines unseen, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/fluorescent_tube.py` — what the coat sends out, where the electric power ends and which
 * way one quantum goes — held to it by `simulate.test.ts`.
 *
 * Why here: the reader makes the coat thicker and thinner, and tube, quanta and bars follow at once. Closed forms, no time
 * loop. The page's start comes with the defaults. A change to the model is made in Python first.
 */

import { linearRgb, matching, onScreen, WAVELENGTHS_NM, type Rgb } from "./colour";

export type Coat = "warm" | "neutral" | "cool" | "red" | "green" | "blue";
export const COATS: readonly Coat[] = ["warm", "neutral", "cool", "red", "green", "blue"];

const EV_NM = ((6.62607015e-34 * 299792458) / 1.602176634e-19) * 1e9;
const MOST_LM_W = 683.002;
export const UV: readonly (readonly [number, number])[] = [
  [253.7, 2 / 3],
  [184.45, 0.15],
];
const OWN_NM: readonly number[] = [435.8, 546.1];
const OWN_SHARE = 0.01;
export const ALONE_NM = { red: 611, green: 543, blue: 450 } as const;
const GREEN_FROM_NM = 500;
const RED_FROM_NM = 590;
const YIELD = 0.87;
export const BEST_LAYERS = 4;
const BACK_PER_LAYER = 1 / Math.expm1(BEST_LAYERS);
const BULB_LM_W = 15;
export const POWER_W: readonly [number, number] = [10, 60];
export const LAYERS: readonly [number, number] = [0, 12];

/** The CIE's FL12, FL11 and FL10 (CIE 015:2018, CC BY-SA 4.0), power at `WAVELENGTHS_NM`. */
const WHITE = {
  warm: [
    0.96, 0.64, 0.4, 0.33, 1.19, 12.48, 1.12, 0.94, 1.08, 1.37, 1.78, 29.05, 7.9, 2.65, 2.71, 2.65, 2.49, 2.33, 2.1,
    1.91, 3.01, 10.83, 11.88, 6.88, 3.43, 1.49, 0.92, 0.71, 0.6, 0.63, 1.1, 4.56, 34.4, 65.4, 29.48, 7.16, 3.08, 2.47,
    2.27, 5.09, 11.96, 15.32, 14.27, 11.86, 9.28, 12.31, 68.53, 53.02, 14.67, 14.38, 14.71, 6.46, 2.57, 2.75, 4.18,
    3.44, 2.81, 2.42, 1.64, 1.36, 1.49, 2.14, 2.34, 1.42, 1.61, 5.04, 6.98, 3.19, 0.71, 0.3, 0.26, 0.23, 0.28, 0.28,
    0.21, 0.17, 0.21, 0.19, 0.15, 0.1, 0.05,
  ],
  neutral: [
    0.91, 0.63, 0.46, 0.37, 1.29, 12.68, 1.59, 1.79, 2.46, 3.33, 4.49, 33.94, 12.13, 6.95, 7.19, 7.12, 6.72, 6.13, 5.46,
    4.79, 5.66, 14.29, 14.96, 8.97, 4.72, 2.33, 1.47, 1.1, 0.89, 0.83, 1.18, 4.9, 39.59, 72.84, 32.61, 7.52, 2.83, 1.96,
    1.67, 4.43, 11.28, 14.76, 12.73, 9.74, 7.33, 9.72, 55.27, 42.58, 13.18, 13.16, 12.26, 5.11, 2.07, 2.34, 3.58, 3.01,
    2.48, 2.14, 1.54, 1.33, 1.46, 1.94, 2, 1.2, 1.35, 4.1, 5.58, 2.51, 0.57, 0.27, 0.23, 0.21, 0.24, 0.24, 0.2, 0.24,
    0.32, 0.26, 0.16, 0.12, 0.09,
  ],
  cool: [
    1.11, 0.8, 0.62, 0.57, 1.48, 12.16, 2.12, 2.7, 3.74, 5.14, 6.75, 34.39, 14.86, 10.4, 10.76, 10.67, 10.11, 9.27,
    8.29, 7.29, 7.91, 16.64, 16.73, 10.44, 5.94, 3.34, 2.35, 1.88, 1.59, 1.47, 1.8, 5.71, 40.98, 73.69, 33.61, 8.24,
    3.38, 2.47, 2.14, 4.86, 11.45, 14.79, 12.16, 8.97, 6.52, 8.31, 44.12, 34.55, 12.09, 12.15, 10.52, 4.43, 1.95, 2.19,
    3.19, 2.77, 2.29, 2, 1.52, 1.35, 1.47, 1.79, 1.74, 1.02, 1.14, 3.32, 4.49, 2.05, 0.49, 0.24, 0.21, 0.21, 0.24, 0.24,
    0.21, 0.17, 0.21, 0.22, 0.17, 0.12, 0.09,
  ],
};

/** The engine's `Tube`: the coat, its layers of grains, the electric power, W. */
export interface Tube {
  coat: Coat;
  layers: number;
  power_w: number;
}

/** The engine's `TubeFigures`. */
export interface TubeFigures {
  lumens: number;
  lumens_w: number;
  bulb_w: number;
  quanta_out: number;
  uv_ev: number;
  visible_ev: number;
  light: number;
  coat_heat: number;
  glass: number;
  gas_heat: number;
  rgb: Rgb;
}

/** The engine's `Tube.__post_init__`: the same bounds, the same refusals. */
function checkTube(tube: Tube): void {
  if (!COATS.includes(tube.coat)) throw new Error(`the coat is one of ${COATS.join(", ")}`);
  const bounds: [number, readonly [number, number], string][] = [
    [tube.layers, LAYERS, "the coat has 0 to 12 layers"],
    [tube.power_w, POWER_W, "the tube takes 10 to 60 W"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(message);
  }
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** The energy of one quantum of light, eV. */
export function quantumEv(nm: number): number {
  return EV_NM / nm;
}

/** The share of the ultraviolet that meets a grain. */
export function caught(layers: number): number {
  return 1 - Math.exp(-layers);
}

/** The share of the visible light that gets out through the coat. */
function passed(layers: number): number {
  return Math.exp(-BACK_PER_LAYER * layers);
}

/** The visible quanta a coat sends out: each wavelength, nm, with its share of them. */
function spectrum(coat: Coat): [number, number][] {
  if (coat === "red" || coat === "green" || coat === "blue") return [[ALONE_NM[coat], 1]];
  const quanta = WAVELENGTHS_NM.map((nm, k): [number, number] => [nm, WHITE[coat][k] * nm]);
  const whole = sum(quanta.map(([, part]) => part));
  return quanta.map(([nm, part]) => [nm, part / whole]);
}

/** The light that leaves the tube: each wavelength, nm, with its share of the electric power. */
function lines(tube: Tube): [number, number][] {
  const out = passed(tube.layers);
  const quanta = sum(UV.map(([nm, share]) => share / quantumEv(nm))) * caught(tube.layers) * YIELD * out;
  return [
    ...spectrum(tube.coat).map(([nm, part]): [number, number] => [nm, quanta * part * quantumEv(nm)]),
    ...OWN_NM.map((nm): [number, number] => [nm, (OWN_SHARE / OWN_NM.length) * out]),
  ];
}

export function figures(tube: Tube): TubeFigures {
  checkTube(tube);
  const leaves = lines(tube);
  const light = sum(leaves.map(([, share]) => share));
  const xyz = [0, 1, 2].map((k) => sum(leaves.map(([nm, share]) => share * matching(nm)[k])));
  const uv = sum(UV.map(([, share]) => share));
  const glass = uv * (1 - caught(tube.layers));
  const channels = linearRgb(xyz).map((channel) => Math.max(0, channel));
  const top = Math.max(...channels);
  const lumensW = MOST_LM_W * xyz[1];
  return {
    lumens: lumensW * tube.power_w,
    lumens_w: lumensW,
    bulb_w: (lumensW * tube.power_w) / BULB_LM_W,
    quanta_out: caught(tube.layers) * YIELD * passed(tube.layers),
    uv_ev: uv / sum(UV.map(([nm, share]) => share / quantumEv(nm))),
    visible_ev: sum(spectrum(tube.coat).map(([nm, part]) => part * quantumEv(nm))),
    light,
    coat_heat: uv - glass + OWN_SHARE - light,
    glass,
    gas_heat: 1 - uv - OWN_SHARE,
    rgb: onScreen(channels.map((channel) => channel / top)),
  };
}

export type Fate = "glass" | "none" | "kept" | "red" | "green" | "blue";

/** The way of one ultraviolet quantum, by two numbers from 0 to 1: how far it comes, and with which colour it leaves. */
export function fate(tube: Tube, [way, hue]: readonly [number, number]): Fate {
  checkTube(tube);
  if (!(way >= 0 && way < 1 && hue >= 0 && hue < 1)) throw new Error("a draw is from 0 to under 1");
  const stopped = caught(tube.layers);
  if (way >= stopped) return "glass";
  if (way >= stopped * YIELD) return "none";
  if (way >= stopped * YIELD * passed(tube.layers)) return "kept";
  const parts = spectrum(tube.coat);
  const blue = sum(parts.filter(([nm]) => nm < GREEN_FROM_NM).map(([, part]) => part));
  const red = sum(parts.filter(([nm]) => nm >= RED_FROM_NM).map(([, part]) => part));
  return hue < blue ? "blue" : hue >= 1 - red ? "red" : "green";
}
