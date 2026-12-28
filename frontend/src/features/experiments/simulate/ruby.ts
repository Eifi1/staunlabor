/**
 * Why the ruby is red, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/crystal_colour.py` — where chromium's
 * two bands stand in a crystal, how much of each wavelength comes through, the
 * colour of that light, its name and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the stone changes its colour under the reader's hand. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

import { WAVELENGTHS_NM, lamp, linearRgb, onScreen, seen, tristimulus, type Rgb } from "./colour";

export const HC_EV_NM = 1239.841984;
const RACAH_B_EV = 0.08;
const CROSS_SECTION_CM2 = 1.62e-19;
const FIRST_HALF_EV: readonly [number, number] = [0.108, 0.187];
const SECOND_HALF_EV: readonly [number, number] = [0.155, 0.244];
export const HOST_FIELD_EV: Readonly<Record<Host, number>> = { corundum: 2.23, beryl: 2.05 };
const PLACES_CM3: Readonly<Record<Host, number>> = { corundum: 4.712e22, beryl: 6.18e21 };
const LAMPS_K: Readonly<Record<Light, number>> = { daylight: 6500.0, bulb: 2856.0 };
const RED_FROM_NM = 580;
const TONES: readonly (readonly [number, string])[] = [
  [20.0, "red"],
  [170.0, "green"],
  [195.0, "teal"],
  [228.0, "blue"],
  [285.0, "violet"],
  [320.0, "purple"],
  [345.0, "crimson"],
];
const FAINT = 0.08;
const DARK_PCT = 1.0;
export const FIELD_EV: readonly [number, number] = [1.95, 2.35];
export const PER_THOUSAND: readonly [number, number] = [0.0, 20.0];
export const THICK_MM: readonly [number, number] = [1.0, 10.0];

export type Host = "corundum" | "beryl";
export type Light = "daylight" | "bulb";
export const HOSTS: readonly Host[] = ["corundum", "beryl"];
export const LIGHTS: readonly Light[] = ["daylight", "bulb"];

/** The engine's `Stone`: the crystal, the field round its chromium, eV, how many of a thousand aluminium places hold chromium, the way
 *  through it, mm, and the lamp. */
export interface Stone {
  host: Host;
  field_ev: number;
  per_thousand: number;
  thick_mm: number;
  light: Light;
}

/** The engine's `StoneFigures`. */
export interface StoneFigures {
  first_nm: number;
  second_nm: number;
  window_nm: number;
  depth: number;
  bright_pct: number;
  red_pct: number;
  lamp_red_pct: number;
  tone: string;
}

/** The engine's `Stone.__post_init__`: the same bounds, the same refusals. */
function checkStone(s: Stone): void {
  if (!HOSTS.includes(s.host)) throw new Error("the crystal is corundum or beryl");
  if (!LIGHTS.includes(s.light)) throw new Error("the light is daylight or a bulb");
  const within = (value: number, [low, high]: readonly [number, number], what: string) => {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  };
  within(s.field_ev, FIELD_EV, "the field is 1.95 to 2.35 eV");
  within(s.per_thousand, PER_THOUSAND, "chromium holds 0 to 20 of a thousand places");
  within(s.thick_mm, THICK_MM, "the crystal is 1 to 10 mm thick");
}

/** Where the two bands stand, eV. */
function bandsEv(fieldEv: number): [number, number] {
  const b = RACAH_B_EV;
  const root = Math.sqrt(225 * b * b + fieldEv * fieldEv - 18 * b * fieldEv);
  return [fieldEv, 7.5 * b + 1.5 * fieldEv - root / 2];
}

function bell(energy: number, peak: number, halves: readonly [number, number]): number {
  const off = (energy - peak) / (energy < peak ? halves[0] : halves[1]);
  return Math.exp(-Math.log(2) * off * off);
}

/** How strongly chromium takes light of `nm`, as a share of a band's peak. */
export function taking(nm: number, fieldEv: number): number {
  const energy = HC_EV_NM / nm;
  const [first, second] = bandsEv(fieldEv);
  return bell(energy, first, FIRST_HALF_EV) + bell(energy, second, SECOND_HALF_EV);
}

/** How many times the light falls to 1/e at a band's peak. */
function depth(s: Stone): number {
  const ionsCm3 = (PLACES_CM3[s.host] * s.per_thousand) / 1000;
  return ionsCm3 * (s.thick_mm / 10) * CROSS_SECTION_CM2;
}

function passing(fieldEv: number, thick: number): number[] {
  return WAVELENGTHS_NM.map((nm) => Math.exp(-thick * taking(nm, fieldEv)));
}

/** Each lamp's spectrum and white, once: the same numbers the engine works out each time. */
const SOURCES: Readonly<Record<Light, number[]>> = { daylight: lamp(LAMPS_K.daylight), bulb: lamp(LAMPS_K.bulb) };
const WHITES: Readonly<Record<Light, Rgb>> = {
  daylight: linearRgb(tristimulus(SOURCES.daylight)),
  bulb: linearRgb(tristimulus(SOURCES.bulb)),
};

/** The light through the crystal as linear red, green and blue, 1 each for the lamp itself. */
export function colour(fieldEv: number, thick: number, light: Light): Rgb {
  return seen(SOURCES[light], passing(fieldEv, thick), WHITES[light]);
}

/** The name of the crystal's colour as the screen shows it, by its hue. */
function tone(fieldEv: number, thick: number, light: Light, brightPct: number): string {
  if (brightPct < DARK_PCT) return "dark";
  const rgb = onScreen(colour(fieldEv, thick, light));
  const low = Math.min(...rgb);
  const high = Math.max(...rgb);
  if (high - low < FAINT * high) return "clear";
  const top = rgb.indexOf(high);
  const turn = 60 * (2 * top + (rgb[(top + 1) % 3] - rgb[(top + 2) % 3]) / (high - low));
  const hue = (turn + 360) % 360;
  return TONES.find(([to]) => hue < to)?.[1] ?? "red";
}

const bright = (power: readonly number[]) => tristimulus(power)[1];

function redPct(power: readonly number[]): number {
  return (100 * bright(power.map((p, k) => (WAVELENGTHS_NM[k] >= RED_FROM_NM ? p : 0.0)))) / bright(power);
}

export function figures(s: Stone): StoneFigures {
  checkStone(s);
  const [first, second] = bandsEv(s.field_ev).map((energy) => HC_EV_NM / energy);
  const source = SOURCES[s.light];
  const thick = depth(s);
  const through = passing(s.field_ev, thick).map((share, k) => source[k] * share);
  let window = Math.ceil(second);
  for (let nm = window; nm <= Math.floor(first); nm += 1) {
    if (taking(nm, s.field_ev) < taking(window, s.field_ev)) window = nm;
  }
  const brightPct = (100 * bright(through)) / bright(source);
  return {
    first_nm: first,
    second_nm: second,
    window_nm: window,
    depth: thick,
    bright_pct: brightPct,
    red_pct: redPct(through),
    lamp_red_pct: redPct(source),
    tone: tone(s.field_ev, thick, s.light, brightPct),
  };
}
