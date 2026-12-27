/**
 * Wires that sing in the wind, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/aeolian_tone.py` — the tone the
 * vortices behind a wire give, and which of the wire's own notes lies next to
 * it — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing, the chart and the trick ask for many wires at once
 * while a slider moves. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

const RAYLEIGH_ST = 0.195;
const RAYLEIGH_A = 20.1;
const PLAIN_ST = 0.185;
const ONSET_RE = 47;
const AIR_M2_S = 1.516e-5;
/** A quarter tone, as a share. */
export const NEAR = 2 ** (1 / 24) - 1;
export const DIAMETERS_MM: readonly [number, number] = [0.1, 40];
export const WINDS_MS: readonly [number, number] = [0, 15];
export const LENGTHS_M: readonly [number, number] = [0.3, 400];
export const WAVES_MS: readonly [number, number] = [50, 400];

/** The engine's `Wire`: its thickness, the wind across it, its length and the speed of a wave along it. */
export interface Wire {
  diameter_mm: number;
  wind_ms: number;
  length_m: number;
  wave_ms: number;
}

/** The engine's `WireFigures`; what needs vortices is null without them. */
export interface WireFigures {
  reynolds: number;
  onset_ms: number;
  own_hz: number;
  strouhal: number | null;
  hz: number | null;
  plain_hz: number | null;
  path_mm: number | null;
  note: number | null;
  note_hz: number | null;
  off: number | null;
  meets: boolean;
  note_wind_ms: number | null;
}

function check(wire: Wire): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the wire's diameter, mm,", wire.diameter_mm, DIAMETERS_MM],
    ["the wind, m/s,", wire.wind_ms, WINDS_MS],
    ["the wire's length, m,", wire.length_m, LENGTHS_M],
    ["the wave's speed, m/s,", wire.wave_ms, WAVES_MS],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

/** The law solved for the wind. */
function noteWindMs(hz: number, diameter: number): number | null {
  const wind = (hz * diameter) / RAYLEIGH_ST + (RAYLEIGH_A * AIR_M2_S) / diameter;
  const sheds = (wind * diameter) / AIR_M2_S >= ONSET_RE;
  return sheds && wind <= WINDS_MS[1] ? wind : null;
}

/** The engine's `figures`: everything the page shows of one wire in one wind. */
export function figures(wire: Wire): WireFigures {
  check(wire);
  const diameter = wire.diameter_mm / 1000;
  const reynolds = (wire.wind_ms * diameter) / AIR_M2_S;
  const onset = (ONSET_RE * AIR_M2_S) / diameter;
  const own = wire.wave_ms / (2 * wire.length_m);
  if (reynolds < ONSET_RE) {
    return {
      reynolds,
      onset_ms: onset,
      own_hz: own,
      strouhal: null,
      hz: null,
      plain_hz: null,
      path_mm: null,
      note: null,
      note_hz: null,
      off: null,
      meets: false,
      note_wind_ms: null,
    };
  }
  const strouhal = RAYLEIGH_ST * (1 - RAYLEIGH_A / reynolds);
  const hz = (strouhal * wire.wind_ms) / diameter;
  const note = Math.max(1, Math.floor(hz / own + 0.5));
  const noteHz = note * own;
  return {
    reynolds,
    onset_ms: onset,
    own_hz: own,
    strouhal,
    hz,
    plain_hz: (PLAIN_ST * wire.wind_ms) / diameter,
    path_mm: (wire.wind_ms / hz) * 1000,
    note,
    note_hz: noteHz,
    off: hz / noteHz - 1,
    meets: Math.max(hz / noteHz, noteHz / hz) <= 1 + NEAR,
    note_wind_ms: noteWindMs(noteHz, diameter),
  };
}
