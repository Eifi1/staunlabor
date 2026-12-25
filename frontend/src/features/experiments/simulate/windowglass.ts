/**
 * The old pane with the thick foot, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/glass_transition.py` — the viscosity
 * of glass from the melt down to a room, and what a pane's own weight does to
 * its foot in an hour or in the age of the universe — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawing and the chart follow a slider at once. Closed forms,
 * and one sum over the pane's slices; no time loop. A change to the model is
 * made in Python first.
 */

import { ZERO_C } from "./thermal";

const VFT_A = -1.5835;
const VFT_B_C = 4331.63;
const VFT_C_C = 247.639;
export const SETTLED_C = 537.5;
const DENSITY_KG_M3 = 2485;
const ROOM_LOG = 24;
const ROOM_C = 20;
const G_M_S2 = 9.81;

/** An hour, a year, 800 and a billion years, the age of the universe. */
export type Span = "hour" | "year" | "cathedral" | "billion" | "universe";
/** Evenly thick, thicker at the foot or thicker at the head. */
export type Cut = "even" | "foot" | "head";

export const YEAR_S = 31_557_600;
export const SPANS_S: Record<Span, number> = {
  hour: 3600,
  year: YEAR_S,
  cathedral: 800 * YEAR_S,
  billion: 1e9 * YEAR_S,
  universe: 13.8e9 * YEAR_S,
};
/** The pane as it was cut: its thickness at the head and at the foot, mm. */
export const CUTS_MM: Record<Cut, readonly [number, number]> = { even: [4, 4], foot: [3, 5], head: [5, 3] };
export const TEMPERATURES_C: readonly [number, number] = [20, 800];
export const HEIGHTS_M: readonly [number, number] = [0.2, 3];
export const NOTICED = 0.1;
const RUN_DOWN = 1;
const SLICES = 200;
const DRAWN = 10;

/** The engine's `Pane`: how warm it is, how long it stands, how tall it is and how it was cut. */
export interface Pane {
  temperature_c: number;
  span: Span;
  height_m: number;
  cut: Cut;
}

/** The engine's `PaneFigures`. */
export interface PaneFigures {
  log_viscosity: number;
  frozen: boolean;
  pressure_pa: number;
  gain_m: number | null;
  lost_m: number | null;
  noticed_s: number;
  noticed_c: number;
  /** From the head down: the height above the foot, m, and the thickness, mm. */
  outline: [number, number][];
}

function check(pane: Pane): void {
  const spans = Object.keys(SPANS_S);
  if (!spans.includes(pane.span)) throw new RangeError(`the time is one of ${spans.join(", ")}`);
  const cuts = Object.keys(CUTS_MM);
  if (!cuts.includes(pane.cut)) throw new RangeError(`the cut is one of ${cuts.join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the temperature, °C,", pane.temperature_c, TEMPERATURES_C],
    ["the height, m,", pane.height_m, HEIGHTS_M],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

/** The engine's `liquid_log`: the power of ten of the liquid's viscosity in Pa·s, above 247.639 °C. */
export function liquidLog(temperatureC: number): number {
  return VFT_A - 1 + VFT_B_C / (temperatureC - VFT_C_C);
}

/** The engine's `_barrier_k`: the frozen glass's line, powers of ten for each 1/K. */
function barrierK(): number {
  return (ROOM_LOG - liquidLog(SETTLED_C)) / (1 / (ROOM_C + ZERO_C) - 1 / (SETTLED_C + ZERO_C));
}

/** The engine's `log_viscosity`: the liquid's equation, and the frozen glass's line below 537.5 °C. */
export function logViscosity(temperatureC: number): number {
  if (temperatureC >= SETTLED_C) return liquidLog(temperatureC);
  const colder = 1 / (temperatureC + ZERO_C) - 1 / (SETTLED_C + ZERO_C);
  return liquidLog(SETTLED_C) + barrierK() * colder;
}

/** The engine's `_temperature_at`: where the viscosity has this power of ten, °C. */
function temperatureAt(logEta: number): number {
  const settled = liquidLog(SETTLED_C);
  if (logEta <= settled) return VFT_C_C + VFT_B_C / (logEta - VFT_A + 1);
  return 1 / ((logEta - settled) / barrierK() + 1 / (SETTLED_C + ZERO_C)) - ZERO_C;
}

/** The engine's `pressure_pa`: what presses on the slice `depthM` below the head. */
function pressurePa(cut: Cut, heightM: number, depthM: number): number {
  const [head, foot] = CUTS_MM[cut];
  const slope = (foot - head) / heightM;
  const above = head * depthM + (slope * depthM * depthM) / 2;
  return (DENSITY_KG_M3 * G_M_S2 * above) / (head + slope * depthM);
}

/** The engine's `_slices`: how much lower the pane has got, m, and its side view from the head down. */
function slices(pane: Pane, perPa: number): [number, [number, number][]] {
  const [head, foot] = CUTS_MM[pane.cut];
  const sliceM = pane.height_m / SLICES;
  let lost = 0;
  const edges: [number, number, number][] = [];
  for (let i = 0; i <= SLICES; i++) {
    const depth = i * sliceM;
    if (i % DRAWN === 0) {
      const k = pressurePa(pane.cut, pane.height_m, depth) * perPa;
      edges.push([depth, lost, (head + ((foot - head) * i) / SLICES) * Math.sqrt(1 + k)]);
    }
    if (i < SLICES) {
      const k = pressurePa(pane.cut, pane.height_m, depth + sliceM / 2) * perPa;
      lost += (sliceM * k) / (1 + k);
    }
  }
  const standing = pane.height_m - lost;
  return [lost, edges.map(([depth, above, thick]) => [standing - depth + above, thick])];
}

/** The engine's `figures`: everything the page shows of one pane after its time. */
export function figures(pane: Pane): PaneFigures {
  check(pane);
  const logEta = logViscosity(pane.temperature_c);
  const span = SPANS_S[pane.span];
  const tough = 3 * 10 ** logEta;
  const foot = pressurePa(pane.cut, pane.height_m, pane.height_m);
  const grown = Math.expm1(Math.log1p((foot * span) / tough) / 2);
  const noticed = (1 + NOTICED) ** 2 - 1;
  const [lost, outline] = grown < RUN_DOWN ? slices(pane, span / tough) : [null, []];
  return {
    log_viscosity: logEta,
    frozen: pane.temperature_c < SETTLED_C,
    pressure_pa: foot,
    gain_m: grown < RUN_DOWN ? (grown * CUTS_MM[pane.cut][1]) / 1000 : null,
    lost_m: lost,
    noticed_s: (noticed * tough) / foot,
    noticed_c: temperatureAt(Math.log10((foot * span) / (3 * noticed))),
    outline,
  };
}
