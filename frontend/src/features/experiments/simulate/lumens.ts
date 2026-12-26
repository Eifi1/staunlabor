/**
 * Bright on little power, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/luminous_efficacy.py` — a glowing wire, a light-emitting diode and one single colour,
 * where a watt goes in each and how many lumens the eye gets — held to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the lamp, its spectrum and its figures at once. Sums and closed forms, no time loop. The
 * glowing body is `glow.ts`, the eye `colour.ts`, as in the engine. A change to the model is made in Python first.
 */

import { linearRgb, matching, onScreen, tristimulus, WAVELENGTHS_NM, type Rgb } from "./colour";
import * as glow from "./glow";
import { belowShare, exitanceWM2, peakM, spectralRadiance } from "./thermal";

export type Kind = "wire" | "led" | "line";

export const WIRE_K: readonly [number, number] = [1500, 8000];
export const LIGHT_SHARE: readonly [number, number] = [0.05, 1];
export const LINE_NM: readonly [number, number] = [420, 680];
/** Tungsten melts here, K. */
export const MELTS_K = 3695.0;
const WANTED_LM = 800.0;
const MOST_LM_W = 683.002;
/** The spectra's step, as `colour.ts` has it. */
const STEP_NM = 5.0;

/** The CIE's typical warm white diode, LED-B1, 380 to 780 nm every 5 nm. */
const LED_B1: readonly number[] = [
  0.0, 0.01, 0.01, 0.02, 0.04, 0.07, 0.15, 0.28, 0.53, 0.92, 1.54, 2.52, 4.16, 6.39, 7.89, 7.57, 6.25, 5.16, 4.37, 3.84,
  3.7, 3.88, 4.26, 4.79, 5.41, 6.05, 6.7, 7.34, 7.98, 8.64, 9.31, 10.02, 10.76, 11.53, 12.38, 13.28, 14.23, 15.2, 16.2,
  17.19, 18.14, 19.02, 19.78, 20.38, 20.8, 21.0, 20.97, 20.71, 20.23, 19.56, 18.76, 17.82, 16.78, 15.66, 14.49, 13.31,
  12.15, 11.02, 9.95, 8.93, 7.98, 7.1, 6.3, 5.57, 4.89, 4.26, 3.72, 3.25, 2.83, 2.47, 2.15, 1.87, 1.63, 1.42, 1.25, 1.1,
  0.97, 0.86, 0.76, 0.68, 0.61,
];
const total = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);
const LED_SUM = total(LED_B1);
const LED_SEEN = total(LED_B1.slice(0, WAVELENGTHS_NM.indexOf(glow.VISIBLE_TO_NM) + 1));

/** The engine's `Lamp`: its kind, how hot the wire is, the share a diode turns into light, the single colour's wavelength. */
export interface Lamp {
  kind: Kind;
  temperature_k: number;
  light_share: number;
  wavelength_nm: number;
}

/** The engine's `LampFigures`. */
export interface LampFigures {
  lm_w: number;
  of_most: number;
  lm_sent_w: number;
  infrared: number;
  visible: number;
  ultraviolet: number;
  kept: number;
  watts: number;
  peak_nm: number | null;
  melts: boolean;
  red: number;
  green: number;
  blue: number;
}

const within = (value: number, [least, most]: readonly [number, number]) => value >= least && value <= most;

/** The engine's `Lamp.__post_init__`: the same bounds, the same refusals. */
function checkLamp(lamp: Lamp): void {
  if (!["wire", "led", "line"].includes(lamp.kind)) throw new Error("the lamp is a wire, a diode or one colour");
  if (!within(lamp.temperature_k, WIRE_K)) throw new Error("the wire is 1500 to 8000 K hot");
  if (!within(lamp.light_share, LIGHT_SHARE)) throw new Error("the diode turns 0.05 to 1 of its power into light");
  if (!within(lamp.wavelength_nm, LINE_NM)) throw new Error("the colour is 420 to 680 nm");
}

/** What the lamp sends at `nm` for each watt it takes, W per nm; a single colour has no width, so none is given. */
export function spectrum(lamp: Lamp, nm: number): number {
  if (lamp.kind === "wire") {
    const tK = lamp.temperature_k;
    return (Math.PI * spectralRadiance(nm * 1e-9, tK) * 1e-9) / exitanceWM2(tK);
  }
  if (lamp.kind === "led") {
    const at = (nm - WAVELENGTHS_NM[0]) / STEP_NM;
    if (!(at >= 0 && at <= LED_B1.length - 1)) return 0;
    const low = Math.min(Math.trunc(at), LED_B1.length - 2);
    const value = LED_B1[low] + (at - low) * (LED_B1[low + 1] - LED_B1[low]);
    return (lamp.light_share * value) / (LED_SUM * STEP_NM);
  }
  return 0;
}

/** The lumens for a watt the lamp takes, and its light's colour, the strongest channel full. */
function eyeAndColour(lamp: Lamp): [number, Rgb] {
  const xyz =
    lamp.kind === "line" ? matching(lamp.wavelength_nm) : tristimulus(WAVELENGTHS_NM.map((nm) => spectrum(lamp, nm)));
  const rgb = linearRgb(xyz);
  const top = Math.max(...rgb);
  return [MOST_LM_W * xyz[1], onScreen(rgb.map((c) => c / top))];
}

/** What the lamp sends out for a watt it takes: infrared, visible, ultraviolet. */
function split(lamp: Lamp): [number, number, number] {
  if (lamp.kind === "line") return [0, 1, 0];
  if (lamp.kind === "led") {
    const seen = (lamp.light_share * LED_SEEN) / LED_SUM;
    return [lamp.light_share - seen, seen, 0];
  }
  const tK = lamp.temperature_k;
  const ultraviolet = belowShare(glow.VISIBLE_FROM_NM * 1e-9, tK);
  const visible = belowShare(glow.VISIBLE_TO_NM * 1e-9, tK) - ultraviolet;
  return [1 - visible - ultraviolet, visible, ultraviolet];
}

export function figures(lamp: Lamp): LampFigures {
  checkLamp(lamp);
  const [lmW, [red, green, blue]] = eyeAndColour(lamp);
  const [infrared, visible, ultraviolet] = split(lamp);
  const sent = lamp.kind === "led" ? lamp.light_share : 1;
  const wire = lamp.kind === "wire";
  return {
    lm_w: lmW,
    of_most: lmW / MOST_LM_W,
    lm_sent_w: lmW / sent,
    infrared,
    visible,
    ultraviolet,
    kept: 1 - sent,
    watts: WANTED_LM / lmW,
    peak_nm: wire ? peakM(lamp.temperature_k) * 1e9 : null,
    melts: wire && lamp.temperature_k >= MELTS_K,
    red,
    green,
    blue,
  };
}
