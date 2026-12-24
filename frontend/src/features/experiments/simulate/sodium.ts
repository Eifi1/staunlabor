/**
 * Under one yellow lamp a red shirt is grey, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sodium_lamp.py` — the lamps' light, what each thing
 * throws back of it, its place in CIELAB, the colour on the screen and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the whole picture is recoloured while the reader moves his own lamp's band.
 * Sums only, no time loop; the observer and the step to a screen's colour are `colour.ts`,
 * as in the engine. A change to the model is made in Python first.
 */

import { lamp as glowing, linearRgb, matching, onScreen, WAVELENGTHS_NM, type Rgb } from "./colour";

export const LAMPS = ["sodium", "day", "led", "candle", "twin", "own"] as const;
export type Lamp = (typeof LAMPS)[number];
export type Eye = "camera" | "used";

/** A light: each wavelength, nm, with its strength. */
export type Light = readonly (readonly [number, number])[];

const SODIUM_LINES: Light = [
  [588.995, 2.0],
  [589.592, 1.0],
];
const TWIN_GREEN_NM = 550.0;
const TWIN_RED_NM = 640.0;
const CANDLE_K = 1850.0;
/** The visitor's own lamp: where its band may stand and how wide it may be, nm. */
export const CENTRE_FROM_NM = 450.0;
export const CENTRE_TO_NM = 640.0;
export const WIDTH_FROM_NM = 1.0;
export const WIDTH_TO_NM = 100.0;
const BAND_STEPS = 41;
const WHITE: Rgb = [0.95047, 1.0, 1.08883];
const LAB_DELTA = 6 / 29;
const STEP_NM = 5.0;

const table = (text: string): readonly number[] => text.trim().split(/\s+/).map(Number);

const DAYLIGHT = table(`
  0.499755 0.523118 0.546482 0.687015 0.827549 0.871204 0.91486 0.924589 0.934318 0.90057 0.866823 0.957736
  1.04865 1.10936 1.17008 1.1741 1.17812 1.16336 1.14861 1.15392 1.15923 1.12367 1.08811 1.09082 1.09354
  1.08578 1.07802 1.06296 1.0479 1.06239 1.07689 1.06047 1.04405 1.04225 1.04046 1.02023 1 0.981671 0.963342
  0.960611 0.95788 0.922368 0.886856 0.893459 0.900062 0.898026 0.895991 0.886489 0.876987 0.854936 0.832886
  0.834939 0.836992 0.81863 0.800268 0.801207 0.802146 0.812462 0.822778 0.80281 0.782842 0.740027 0.697213
  0.706652 0.716091 0.72979 0.74349 0.679765 0.61604 0.657448 0.698856 0.724863 0.75087 0.693398 0.635927
  0.550054 0.464182 0.566118 0.668054 0.650941 0.633828
`);
const WHITE_LED = table(`
  0 0 0.01 0.02 0.05 0.11 0.25 0.56 1.2 2.37 4.24 7.17 12.11 17.7 18.87 14.58 9.9 7.53 6.02 5.11 5.17 5.82
  6.77 7.88 8.94 9.82 10.52 11.06 11.51 11.93 12.37 12.83 13.31 13.79 14.26 14.68 15.08 15.42 15.72 15.97
  16.18 16.37 16.5 16.55 16.5 16.32 16 15.54 14.96 14.27 13.48 12.62 11.71 10.78 9.85 8.93 8.04 7.2 6.42 5.69
  5.02 4.42 3.88 3.39 2.95 2.56 2.22 1.92 1.65 1.43 1.23 1.06 0.91 0.78 0.68 0.58 0.5 0.43 0.37 0.32 0.28
`);

/** The share of the light each thing throws back at `WAVELENGTHS_NM`: seven fields of a
 *  colour chart, measured by Ohta (1997). */
const REFLECTANCE = {
  red: table(`
    0.052 0.052 0.052 0.052 0.051 0.051 0.05 0.05 0.049 0.049 0.049 0.049 0.049 0.049 0.049 0.048 0.048 0.047
    0.047 0.046 0.045 0.045 0.044 0.044 0.044 0.044 0.044 0.044 0.044 0.044 0.044 0.044 0.045 0.046 0.047 0.048
    0.05 0.053 0.057 0.063 0.072 0.086 0.109 0.143 0.192 0.256 0.332 0.413 0.486 0.55 0.598 0.631 0.654 0.672
    0.686 0.694 0.7 0.704 0.707 0.712 0.718 0.721 0.724 0.727 0.729 0.73 0.73 0.729 0.727 0.728 0.729 0.729
    0.727 0.723 0.721 0.724 0.728 0.727 0.702 0.68 0.664
  `),
  green: table(`
    0.055 0.056 0.057 0.058 0.058 0.058 0.059 0.059 0.059 0.06 0.062 0.063 0.065 0.067 0.07 0.074 0.078 0.084
    0.091 0.101 0.113 0.125 0.14 0.157 0.18 0.208 0.244 0.286 0.324 0.351 0.363 0.363 0.355 0.342 0.323 0.303
    0.281 0.26 0.238 0.217 0.196 0.177 0.158 0.14 0.124 0.111 0.101 0.094 0.089 0.086 0.084 0.082 0.08 0.078
    0.077 0.076 0.075 0.075 0.075 0.077 0.078 0.08 0.082 0.085 0.088 0.089 0.089 0.09 0.09 0.09 0.089 0.092
    0.094 0.097 0.102 0.106 0.11 0.111 0.112 0.112 0.112
  `),
  blue: table(`
    0.069 0.081 0.096 0.114 0.136 0.156 0.175 0.193 0.208 0.224 0.244 0.265 0.29 0.316 0.335 0.342 0.338 0.324
    0.302 0.273 0.239 0.205 0.172 0.144 0.12 0.101 0.086 0.074 0.066 0.059 0.054 0.051 0.048 0.046 0.045 0.044
    0.043 0.042 0.041 0.041 0.04 0.04 0.04 0.04 0.039 0.039 0.04 0.04 0.04 0.04 0.041 0.041 0.042 0.042 0.042
    0.043 0.043 0.043 0.044 0.044 0.044 0.044 0.045 0.046 0.048 0.05 0.051 0.053 0.056 0.06 0.064 0.07 0.079
    0.091 0.104 0.12 0.138 0.154 0.168 0.186 0.204
  `),
  yellow: table(`
    0.054 0.053 0.054 0.053 0.053 0.053 0.053 0.052 0.052 0.052 0.053 0.053 0.053 0.054 0.055 0.056 0.059 0.065
    0.075 0.093 0.121 0.157 0.202 0.252 0.303 0.351 0.394 0.436 0.475 0.512 0.544 0.572 0.597 0.615 0.63 0.645
    0.66 0.673 0.686 0.698 0.708 0.718 0.726 0.732 0.737 0.742 0.746 0.749 0.753 0.757 0.761 0.765 0.768 0.772
    0.777 0.779 0.78 0.78 0.781 0.782 0.785 0.785 0.787 0.789 0.792 0.792 0.793 0.792 0.79 0.792 0.792 0.79
    0.787 0.782 0.778 0.78 0.782 0.781 0.752 0.728 0.71
  `),
  orange: table(`
    0.053 0.054 0.054 0.054 0.054 0.054 0.053 0.053 0.052 0.052 0.052 0.052 0.052 0.052 0.052 0.052 0.052 0.052
    0.053 0.054 0.055 0.056 0.057 0.059 0.061 0.064 0.068 0.076 0.086 0.101 0.12 0.143 0.17 0.198 0.228 0.26
    0.297 0.338 0.38 0.418 0.452 0.481 0.503 0.52 0.532 0.543 0.552 0.56 0.566 0.572 0.578 0.583 0.587 0.593
    0.599 0.602 0.604 0.606 0.608 0.611 0.615 0.619 0.622 0.625 0.628 0.63 0.633 0.633 0.633 0.636 0.637 0.639
    0.638 0.633 0.633 0.636 0.641 0.639 0.616 0.598 0.582
  `),
  purple: table(`
    0.101 0.115 0.135 0.157 0.177 0.191 0.199 0.203 0.206 0.198 0.19 0.179 0.168 0.156 0.144 0.132 0.12 0.11
    0.101 0.093 0.086 0.08 0.075 0.07 0.067 0.063 0.061 0.059 0.058 0.056 0.054 0.053 0.052 0.052 0.053 0.054
    0.055 0.055 0.054 0.053 0.052 0.052 0.053 0.055 0.059 0.065 0.074 0.086 0.099 0.113 0.126 0.138 0.149 0.161
    0.172 0.182 0.193 0.205 0.217 0.232 0.248 0.266 0.282 0.301 0.319 0.338 0.355 0.371 0.388 0.406 0.422 0.436
    0.451 0.46 0.471 0.481 0.492 0.495 0.482 0.471 0.467
  `),
  white: table(`
    0.153 0.189 0.245 0.319 0.409 0.536 0.671 0.772 0.84 0.868 0.878 0.882 0.883 0.885 0.886 0.886 0.887 0.888
    0.888 0.888 0.888 0.888 0.888 0.888 0.887 0.887 0.887 0.887 0.887 0.887 0.887 0.887 0.887 0.886 0.886 0.887
    0.887 0.887 0.888 0.888 0.887 0.886 0.886 0.886 0.887 0.888 0.889 0.89 0.891 0.891 0.891 0.891 0.89 0.889
    0.889 0.889 0.889 0.889 0.888 0.888 0.888 0.888 0.888 0.888 0.888 0.887 0.886 0.886 0.886 0.885 0.885 0.885
    0.884 0.884 0.883 0.882 0.882 0.881 0.88 0.88 0.879
  `),
} as const;
export type Thing = keyof typeof REFLECTANCE;
export const THINGS = Object.keys(REFLECTANCE) as Thing[];
const COLOURED = THINGS.filter((name) => name !== "white");

/** The engine's `Look`. */
export interface Look {
  lamp: Lamp;
  centre_nm: number;
  width_nm: number;
  thing: Thing;
}

/** The engine's `Seen`: how bright, `L*` and `C*`. */
export interface Seen {
  bright: number;
  lightness: number;
  chroma: number;
}

/** The engine's `SodiumFigures`. */
export interface SodiumFigures {
  colour_left: number;
  red: Seen;
  green: Seen;
  thing: Seen;
  lamp_x: number;
  lamp_y: number;
}

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function checkLook(look: Look): void {
  if (!LAMPS.includes(look.lamp)) throw new Error("no such lamp");
  if (!(look.centre_nm >= CENTRE_FROM_NM && look.centre_nm <= CENTRE_TO_NM)) {
    throw new Error(`the band's middle is at ${CENTRE_FROM_NM} to ${CENTRE_TO_NM} nm`);
  }
  if (!(look.width_nm >= WIDTH_FROM_NM && look.width_nm <= WIDTH_TO_NM)) {
    throw new Error(`the band is ${WIDTH_FROM_NM} to ${WIDTH_TO_NM} nm wide`);
  }
  if (!(look.thing in REFLECTANCE)) throw new Error("no such thing");
}

/** The share of light at `nm` that `thing` throws back, straight between the table's steps. */
export function reflectance(thing: Thing, nm: number): number {
  const at = REFLECTANCE[thing];
  const first = WAVELENGTHS_NM[0];
  const last = WAVELENGTHS_NM[WAVELENGTHS_NM.length - 1];
  if (!(nm >= first && nm <= last)) throw new Error(`the things were measured from ${first} to ${last} nm`);
  const pos = (nm - first) / STEP_NM;
  const k = Math.min(Math.trunc(pos), at.length - 2);
  return at[k] + (pos - k) * (at[k + 1] - at[k]);
}

function sums(light: Light): Rgb {
  let x = 0.0;
  let y = 0.0;
  let z = 0.0;
  for (const [nm, strength] of light) {
    const [mx, my, mz] = matching(nm);
    x += strength * mx;
    y += strength * my;
    z += strength * mz;
  }
  return [x, y, z];
}

const total = (three: Rgb) => three[0] + three[1] + three[2];

/** Green at strength 1 and red so strong that the mixture's `x` is the sodium lamp's. */
function twinLines(): Light {
  const sodium = sums(SODIUM_LINES);
  const target = sodium[0] / total(sodium);
  const green = matching(TWIN_GREEN_NM);
  const red = matching(TWIN_RED_NM);
  const q = (target * total(green) - green[0]) / (red[0] - target * total(red));
  return [
    [TWIN_GREEN_NM, 1.0],
    [TWIN_RED_NM, q],
  ];
}

const POWERS = { day: DAYLIGHT, led: WHITE_LED, candle: glowing(CANDLE_K) };

/** The lamp's light: each wavelength, nm, with its strength. */
export function lines(look: Look): Light {
  checkLook(look);
  if (look.lamp === "sodium") return SODIUM_LINES;
  if (look.lamp === "twin") return twinLines();
  if (look.lamp === "own") {
    const start = look.centre_nm - look.width_nm / 2;
    const step = look.width_nm / BAND_STEPS;
    return Array.from({ length: BAND_STEPS }, (_, k) => [start + (k + 0.5) * step, 1.0] as const);
  }
  const power = POWERS[look.lamp];
  return WAVELENGTHS_NM.map((nm, k) => [nm, power[k]] as const);
}

function tristimulusOf(light: Light, thing: Thing): Rgb {
  return sums(light.map(([nm, strength]) => [nm, strength * reflectance(thing, nm)] as const));
}

function bent(t: number): number {
  return t > LAB_DELTA ** 3 ? t ** (1 / 3) : t / (3 * LAB_DELTA ** 2) + 4 / 29;
}

/** `thing` in CIELAB, the lamp's own light as white. */
function seen(light: Light, thing: Thing): Seen {
  const white = sums(light);
  const [x, y, z] = tristimulusOf(light, thing).map((part, k) => part / white[k]);
  const [fx, fy, fz] = [bent(x), bent(y), bent(z)];
  return { bright: y, lightness: 116 * fy - 16, chroma: Math.hypot(500 * (fx - fy), 200 * (fy - fz)) };
}

function meanChroma(light: Light): number {
  return COLOURED.reduce((sum, thing) => sum + seen(light, thing).chroma, 0) / COLOURED.length;
}

const BY_DAY = meanChroma(lines({ lamp: "day", centre_nm: 589, width_nm: 1, thing: "red" }));

/** `thing` on the screen, 0 to 1 and encoded: under the lamp's colour (`camera`), or with
 *  the lamp's light drawn white (`used`). */
export function screen(light: Light, thing: Thing, eye: Eye): Rgb {
  const white = sums(light);
  const there = tristimulusOf(light, thing);
  if (eye === "used") return onScreen(linearRgb(WHITE.map((w, k) => (w * there[k]) / white[k])));
  const top = Math.max(...linearRgb(white));
  return onScreen(linearRgb(there).map((channel) => channel / top));
}

export function figures(look: Look): SodiumFigures {
  const light = lines(look);
  const own = sums(light);
  return {
    colour_left: meanChroma(light) / BY_DAY,
    red: seen(light, "red"),
    green: seen(light, "green"),
    thing: seen(light, look.thing),
    lamp_x: own[0] / total(own),
    lamp_y: own[1] / total(own),
  };
}
