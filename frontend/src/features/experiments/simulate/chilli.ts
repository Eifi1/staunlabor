/**
 * Chilli opens the heat sensor of the mouth, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/chilli_heat.py` — the share of the TRPV1 channels that stand open by warmth, voltage and
 * capsaicin, by Voets and others' gate with two states, and the temperature capsaicin stands for — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the channels and the chart follow at once. A change to the model is made in
 * Python first.
 */

const A_OPEN = 1.61e37;
const B_CLOSE = 9.67e5;
const E_OPEN = 208_000;
const E_CLOSE = 23_200;
const Z = 0.71;
const GAS = 8.31;
const FARADAY = 9.65e4;
const SHIFT_MV = 200;
const HALF_NM = 28.5;
const KELVIN = 273.15;

export const MOUTH_C = 37;
export const TEMPERATURE_C: [number, number] = [17, 45];
export const CAPSAICIN_NM: [number, number] = [0, 100];
export const VOLTAGE_MV: [number, number] = [-100, 0];

/** The engine's `Mouth`: °C, nmol/L at the channel, mV inside against outside. */
export interface Mouth {
  temperature_c: number;
  capsaicin_nm: number;
  voltage_mv: number;
}

/** The engine's `Figures`: shares from 0 to 1, temperatures in °C, voltages in mV. */
export interface ChilliFigures {
  open: number;
  open_without: number;
  open_mouth: number;
  shift_mv: number;
  middle_mv: number;
  like_c: number;
  half_c: number;
  cool_c: number;
}

function checkMouth(mouth: Mouth): void {
  const bounds: [keyof Mouth, [number, number]][] = [
    ["temperature_c", TEMPERATURE_C],
    ["capsaicin_nm", CAPSAICIN_NM],
    ["voltage_mv", VOLTAGE_MV],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = mouth[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** By how many mV capsaicin shifts the channel's curve to lower voltages. */
const shiftMv = (capsaicinNm: number) => (SHIFT_MV * capsaicinNm) / (capsaicinNm + HALF_NM);

/** What the warmth must bring to open the gate at this voltage, J/mol. */
const energy = (voltageMv: number) => E_OPEN - E_CLOSE - (Z * FARADAY * voltageMv) / 1000;

/** The share of the channels that stand open. */
export function openShare(temperatureC: number, voltageMv: number, capsaicinNm: number): number {
  const eased = energy(voltageMv + shiftMv(capsaicinNm));
  const x = Math.log(A_OPEN / B_CLOSE) - eased / (GAS * (temperatureC + KELVIN));
  return 1 / (1 + Math.exp(-x));
}

/** The temperature at which as many channels stand open without capsaicin. */
export function likeC(temperatureC: number, voltageMv: number, capsaicinNm: number): number {
  const ease = energy(voltageMv + shiftMv(capsaicinNm)) / energy(voltageMv);
  return (temperatureC + KELVIN) / ease - KELVIN;
}

/** Everything the page shows of this mouth. */
export function figures(mouth: Mouth): ChilliFigures {
  checkMouth(mouth);
  const { temperature_c: t, voltage_mv: volt, capsaicin_nm: capsaicin } = mouth;
  const shift = shiftMv(capsaicin);
  const eased = energy(volt + shift);
  const factors = Math.log(A_OPEN / B_CLOSE);
  const charge = (Z * FARADAY) / 1000;
  return {
    open: openShare(t, volt, capsaicin),
    open_without: openShare(t, volt, 0),
    open_mouth: openShare(MOUTH_C, volt, 0),
    shift_mv: shift,
    middle_mv: (E_OPEN - E_CLOSE - GAS * (t + KELVIN) * factors) / charge - shift,
    like_c: likeC(t, volt, capsaicin),
    half_c: eased / (GAS * factors) - KELVIN,
    cool_c: ((MOUTH_C + KELVIN) * eased) / energy(volt) - KELVIN,
  };
}
