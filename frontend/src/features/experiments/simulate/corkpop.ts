/**
 * The pop of the cork, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/cork_pop.py`: the pressure under a
 * champagne cork, how cold the gas gets as it leaves, how long it leaves at the speed of sound, how fast the cork flies and the tone of the
 * neck; held to it by `simulate.test.ts`.
 *
 * Why here: the page runs through the first millisecond frame by frame. Closed forms, no time loop. A change to the model is made in Python
 * first.
 */

const GAS = 8.314462618;
const MOLAR_KG = 0.044;
const GAMMA = 1.3;
const AIR_PA = 1e5;
const CO2_MOL = 0.2;
const WINE_M3 = 7.5e-4;
const MOUTH_M2 = 2.5e-4;
export const MOUTH_M = 0.018;
export const WIDENS = 0.0391;
const HENRY_298 = (1.21 / 44) * 1e-2;
const DISSOLUTION_J = 24_800;
const ANTOINE = [6.81228, 1301.679, -3.494] as const;
const CORK_KG = 0.01;
const CORK_SHARE = 0.05;
const ZERO_K = 273.15;

export const TEMPERATURE_C: readonly [number, number] = [4, 30];
export const HEADSPACE_ML: readonly [number, number] = [15, 35];
const TIME_MS: readonly [number, number] = [0, 2];

const CRITICAL = ((GAMMA + 1) / 2) ** (GAMMA / (GAMMA - 1));

/** The engine's `Setup`. */
export interface Setup {
  temperature_c: number;
  headspace_ml: number;
  time_ms: number;
}

/** The engine's `CorkFigures`. */
export interface CorkFigures {
  pressure_bar: number;
  gas_c: number;
  frost: number;
  frost_c: number;
  mach: number;
  jet_m_s: number;
  end_ms: number;
  work_j: number;
  cork_j: number;
  cork_m_s: number;
  neck_m: number;
  tone_hz: number;
  warm_hz: number;
}

/** The engine's `Moment`. */
export interface Moment {
  pressure_bar: number;
  neck_c: number;
  gone: number;
  cork_cm: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the temperature, °C,", s.temperature_c, TEMPERATURE_C],
    ["the gas, mL,", s.headspace_ml, HEADSPACE_ML],
    ["the time, ms,", s.time_ms, TIME_MS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

function pressurePa(kelvin: number, headspaceM3: number): number {
  const henry = HENRY_298 * Math.exp((DISSOLUTION_J / GAS) * (1 / kelvin - 1 / 298));
  const dissolved = henry * GAS * kelvin * WINE_M3;
  return (CO2_MOL * henry * (GAS * kelvin) ** 2 * WINE_M3) / (headspaceM3 + dissolved) ** 2;
}

function soundMS(kelvin: number): number {
  return Math.sqrt((GAMMA * GAS * kelvin) / MOLAR_KG);
}

function emptyingPerS(kelvin: number, headspaceM3: number): number {
  const narrowing = (2 / (GAMMA + 1)) ** ((GAMMA + 1) / (2 * (GAMMA - 1)));
  return (((GAMMA - 1) / 2) * narrowing * soundMS(kelvin) * MOUTH_M2) / headspaceM3;
}

export function figures(setup: Setup): CorkFigures {
  checkSetup(setup);
  const kelvin = setup.temperature_c + ZERO_K;
  const headspace = setup.headspace_ml * 1e-6;
  const ratio = pressurePa(kelvin, headspace) / AIR_PA;
  const cold = kelvin * ratio ** ((1 - GAMMA) / GAMMA);
  const [a, b, c] = ANTOINE;
  const mach = Math.sqrt((2 / (GAMMA - 1)) * (kelvin / cold - 1));
  const end = ((CRITICAL / ratio) ** ((1 - GAMMA) / (2 * GAMMA)) - 1) / emptyingPerS(kelvin, headspace);
  const work = ((ratio * AIR_PA * headspace) / (GAMMA - 1)) * (1 - cold / kelvin);
  const mouth = MOUTH_M / 2;
  const neck = ((mouth ** 3 + (3 * WIDENS * headspace) / Math.PI) ** (1 / 3) - mouth) / WIDENS;
  const wave = 4 * (neck + 0.3 * MOUTH_M);
  return {
    pressure_bar: ratio,
    gas_c: cold - ZERO_K,
    frost: 10 ** (b / (cold + c) - a),
    frost_c: b / a - c - ZERO_K,
    mach,
    jet_m_s: mach * soundMS(cold),
    end_ms: 1000 * end,
    work_j: work,
    cork_j: CORK_SHARE * work,
    cork_m_s: Math.sqrt((2 * CORK_SHARE * work) / CORK_KG),
    neck_m: neck,
    tone_hz: soundMS(cold) / wave,
    warm_hz: soundMS(kelvin) / wave,
  };
}

export function moment(setup: Setup): Moment {
  const whole = figures(setup);
  const kelvin = setup.temperature_c + ZERO_K;
  const ms = Math.min(setup.time_ms, whole.end_ms);
  const left = 1 / (1 + (emptyingPerS(kelvin, setup.headspace_ml * 1e-6) * ms) / 1000);
  return {
    pressure_bar: whole.pressure_bar * left ** ((2 * GAMMA) / (GAMMA - 1)),
    neck_c: kelvin * left ** 2 - ZERO_K,
    gone: 1 - left ** (2 / (GAMMA - 1)),
    cork_cm: (whole.cork_m_s * ms) / 10,
  };
}
