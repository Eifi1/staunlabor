/**
 * The organ pipes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/organ_pipes.py` — the air column's
 * resonances, open and stopped, with the end corrections at the mouth and the
 * top; the jet's speed from the bellows' pressure; the window of pressures in
 * which each resonance fits the jet, and the one that sounds; the standing
 * wave along the pipe; a tone's nearest note — held to it by `simulate.test.ts`.
 *
 * Why here: the reader lengthens the pipe, caps it or presses the bellows
 * harder, and the tone, the drawing and the sound follow at once. Closed forms,
 * no time loop: the drawn wave swings with the frame clock, and a change to the
 * model is made in Python first. Not ported: Töpfer's scale and the four tin
 * pipes it sizes, and the start's pressure, which the page takes from the
 * defaults.
 */

export const SOUND_0C_M_S = 331.3;
export const KELVIN = 273.15;
export const GAS_J_KG_K = 287.05;
export const ATMOSPHERE_PA = 101325.0;
export const OPEN_END = 0.6133;
export const MOUTH = 0.6;
export const MOUTH_WIDTH = 0.25;
export const CUT_UP = 0.25;
export const JET_WAVE = 0.5;
export const FEWEST_WAVES = 0.25;
export const MOST_WAVES = 0.75;
export const MODES = 8;
export const WATER_CM_PA = 98.0665;
export const SHORTEST_M = 0.1;
export const LONGEST_M = 1.2;
export const NARROWEST_M = 0.01;
export const WIDEST_M = 0.08;
export const SLENDER = 4.0;
export const LOWEST_CUT_UP = 0.15;
export const HIGHEST_CUT_UP = 0.45;
export const COLDEST_C = -10.0;
export const WARMEST_C = 40.0;
export const MOST_PA = 3000.0;
export const A4_HZ = 440.0;
export const SEMITONES = 12;
export const A4_NUMBER = 69;

/** The engine's `Pipe`: its length from the mouth to the top, its diameter,
 *  capped or open, the cut-up as a share of the mouth's width, the air. */
export interface Pipe {
  length_m: number;
  diameter_m: number;
  stopped: boolean;
  cut_up: number;
  air_c: number;
}

/** The engine's `Note`: 0 for C to 11 for B, its octave, the cents above it. */
export interface Note {
  key: number;
  octave: number;
  cents: number;
}

/** The engine's `PipeFigures`. */
export interface PipeFigures {
  sound_m_s: number;
  density_kg_m3: number;
  mouth_width_m: number;
  cut_up_m: number;
  mouth_end_m: number;
  open_end_m: number;
  acoustic_m: number;
  lowest_hz: number;
  lowest_from_pa: number;
  lowest_to_pa: number;
  water_cm: number;
  jet_m_s: number;
  lowest_waves: number;
  mode: number | null;
  partial: number | null;
  tone_hz: number | null;
  note: Note | null;
  too_little: boolean;
}

/** The engine's `Pipe(...)`: its checks, the same words. */
export function makePipe(p: Pipe): Pipe {
  if (!(p.length_m >= SHORTEST_M && p.length_m <= LONGEST_M)) {
    throw new Error(`an organ pipe here is ${SHORTEST_M} to ${LONGEST_M} m long`);
  }
  if (!(p.diameter_m >= NARROWEST_M && p.diameter_m <= WIDEST_M)) {
    throw new Error(`an organ pipe here is ${NARROWEST_M * 100} to ${WIDEST_M * 100} cm across`);
  }
  if (p.length_m < SLENDER * p.diameter_m) {
    throw new Error("the pipe is at least four times as long as it is wide, so its sound runs along it");
  }
  if (typeof p.stopped !== "boolean") throw new Error("a pipe is stopped or open");
  if (!(p.cut_up >= LOWEST_CUT_UP && p.cut_up <= HIGHEST_CUT_UP)) {
    throw new Error(`the cut-up is ${LOWEST_CUT_UP} to ${HIGHEST_CUT_UP} of the mouth's width`);
  }
  if (!(p.air_c >= COLDEST_C && p.air_c <= WARMEST_C)) throw new Error(`the air is ${COLDEST_C} to ${WARMEST_C} °C`);
  return p;
}

function pressureOk(pressurePa: number): void {
  if (!(Number.isFinite(pressurePa) && pressurePa > 0 && pressurePa <= MOST_PA)) {
    throw new Error(`the bellows blows at more than nothing, at most ${MOST_PA} Pa`);
  }
}

function modeOk(mode: number): void {
  if (!Number.isInteger(mode) || mode < 1 || mode > MODES) {
    throw new Error(`a pipe's resonances are counted 1 to ${MODES}`);
  }
}

export function soundMS(celsius: number): number {
  if (celsius <= -KELVIN) throw new Error("no air is colder than absolute zero");
  return SOUND_0C_M_S * Math.sqrt(1 + celsius / KELVIN);
}

export function densityKgM3(celsius: number): number {
  if (celsius <= -KELVIN) throw new Error("no air is colder than absolute zero");
  return ATMOSPHERE_PA / (GAS_J_KG_K * (celsius + KELVIN));
}

export function mouthWidthM(pipe: Pipe): number {
  return MOUTH_WIDTH * Math.PI * pipe.diameter_m;
}

export function cutUpM(pipe: Pipe): number {
  return pipe.cut_up * mouthWidthM(pipe);
}

export function mouthEndM(pipe: Pipe): number {
  return (MOUTH * pipe.diameter_m ** 2) / Math.sqrt(mouthWidthM(pipe) * cutUpM(pipe));
}

export function openEndM(pipe: Pipe): number {
  return pipe.stopped ? 0.0 : (OPEN_END * pipe.diameter_m) / 2;
}

export function acousticM(pipe: Pipe): number {
  return pipe.length_m + mouthEndM(pipe) + openEndM(pipe);
}

export function partial(pipe: Pipe, mode: number): number {
  modeOk(mode);
  return pipe.stopped ? 2 * mode - 1 : mode;
}

export function modeHz(pipe: Pipe, mode: number): number {
  const c = soundMS(pipe.air_c);
  if (pipe.stopped) return (partial(pipe, mode) * c) / (4 * acousticM(pipe));
  return (partial(pipe, mode) * c) / (2 * acousticM(pipe));
}

export function jetMS(pressurePa: number, celsius: number): number {
  pressureOk(pressurePa);
  return Math.sqrt((2 * pressurePa) / densityKgM3(celsius));
}

export function waves(pipe: Pipe, mode: number, pressurePa: number): number {
  return (cutUpM(pipe) * modeHz(pipe, mode)) / (JET_WAVE * jetMS(pressurePa, pipe.air_c));
}

export function windowPa(pipe: Pipe, mode: number): [number, number] {
  const reach = (cutUpM(pipe) * modeHz(pipe, mode)) / JET_WAVE;
  const halfRho = densityKgM3(pipe.air_c) / 2;
  return [halfRho * (reach / MOST_WAVES) ** 2, halfRho * (reach / FEWEST_WAVES) ** 2];
}

export function speaking(pipe: Pipe, pressurePa: number): number | null {
  for (let mode = 1; mode <= MODES; mode++) {
    const n = waves(pipe, mode, pressurePa);
    if (FEWEST_WAVES <= n && n <= MOST_WAVES) return mode;
  }
  return null;
}

function placeOk(pipe: Pipe, xM: number): void {
  if (!(-mouthEndM(pipe) <= xM && xM <= pipe.length_m + openEndM(pipe))) {
    throw new Error("a place in the sound's column, from beyond the mouth to beyond the top");
  }
}

export function pressureShare(pipe: Pipe, mode: number, xM: number): number {
  placeOk(pipe, xM);
  const k = (2 * Math.PI * modeHz(pipe, mode)) / soundMS(pipe.air_c);
  return Math.sin(k * (xM + mouthEndM(pipe)));
}

export function motionShare(pipe: Pipe, mode: number, xM: number): number {
  placeOk(pipe, xM);
  const k = (2 * Math.PI * modeHz(pipe, mode)) / soundMS(pipe.air_c);
  return Math.cos(k * (xM + mouthEndM(pipe)));
}

/** Python's `%` on integers. */
const intMod = (a: number, b: number) => ((a % b) + b) % b;

export function note(hz: number): Note {
  if (!(Number.isFinite(hz) && hz > 0)) throw new Error("a tone has a frequency above nothing");
  const number = A4_NUMBER + SEMITONES * Math.log2(hz / A4_HZ);
  const nearest = Math.floor(number + 0.5);
  return {
    key: intMod(nearest, SEMITONES),
    octave: Math.floor(nearest / SEMITONES) - 1,
    cents: 100 * (number - nearest),
  };
}

export function cents(lowHz: number, highHz: number): number {
  if (!(lowHz > 0 && highHz > 0)) throw new Error("an interval is between two tones above nothing");
  return 1200 * Math.log2(highHz / lowHz);
}

export function figures(pipe: Pipe, pressurePa: number): PipeFigures {
  const mode = speaking(pipe, pressurePa);
  const tone = mode === null ? null : modeHz(pipe, mode);
  const [lowestFrom, lowestTo] = windowPa(pipe, 1);
  const first = waves(pipe, 1, pressurePa);
  return {
    sound_m_s: soundMS(pipe.air_c),
    density_kg_m3: densityKgM3(pipe.air_c),
    mouth_width_m: mouthWidthM(pipe),
    cut_up_m: cutUpM(pipe),
    mouth_end_m: mouthEndM(pipe),
    open_end_m: openEndM(pipe),
    acoustic_m: acousticM(pipe),
    lowest_hz: modeHz(pipe, 1),
    lowest_from_pa: lowestFrom,
    lowest_to_pa: lowestTo,
    water_cm: pressurePa / WATER_CM_PA,
    jet_m_s: jetMS(pressurePa, pipe.air_c),
    lowest_waves: first,
    mode,
    partial: mode === null ? null : partial(pipe, mode),
    tone_hz: tone,
    note: tone === null ? null : note(tone),
    too_little: mode === null && first > MOST_WAVES,
  };
}
