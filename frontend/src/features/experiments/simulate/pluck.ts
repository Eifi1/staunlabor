/**
 * The plucked string, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/plucked_string.py` — the tone on the
 * sounding length, each harmonic's swing and pull on the bridge, the missing
 * ones, the string's exact shape by d'Alembert's two waves and its corners,
 * the shares the speaker plays and their assumed ring-down — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader drags the pluck point, moves the fret and lets go, and
 * the drawing, the bars and the sound follow at once. Closed forms, no time
 * loop: the string in the drawing is its shape at the frame's time, and a
 * change to the model is made in Python first. Not ported: the exhibit's
 * string and its first pluck's height, which the page takes from the defaults.
 */

export const AT = 0.2;
export const HARMONICS = 12;
export const PLAYED = 16;
export const DECAY_S = 2.0;
export const SHORTEST_STOP = 0.25;
export const NEAREST_END = 0.05;
export const HIGHEST_M = 0.01;
export const STEEPEST = 0.1;
const WHOLE = 1e-9;

/** The engine's `PluckedString`: the open length, nut to bridge, its tension and mass per metre. */
export interface PluckedString {
  length_m: number;
  tension_n: number;
  density_kg_m: number;
}

/** The engine's `Pluck`: where (a share of the sounding length from the bridge),
 *  how high (signed) and how much of the string the fret leaves sounding. */
export interface Pluck {
  at: number;
  height_m: number;
  stop: number;
}

/** The engine's `PluckFigures`. */
export interface PluckFigures {
  sounding_m: number;
  wave_speed_m_s: number;
  fundamental_hz: number;
  ratio: number;
  cents: number;
  swings_m: number[];
  pulls_n: number[];
  missing: number[];
}

/** CPython's `%` on floats, to the bit: `fmod`, moved to the divisor's sign. */
function floatMod(a: number, b: number): number {
  const r = a % b;
  if (r === 0) return b < 0 ? -0 : 0;
  return r < 0 !== b < 0 ? r + b : r;
}

export function soundingM(string: PluckedString, pluck: Pluck): number {
  const length = pluck.stop * string.length_m;
  if (Math.abs(pluck.height_m) > STEEPEST * Math.min(pluck.at, 1 - pluck.at) * length) {
    throw new Error(`a pluck so high so near an end bends the string steeper than ${STEEPEST}`);
  }
  return length;
}

export function waveSpeedMS(string: PluckedString): number {
  return Math.sqrt(string.tension_n / string.density_kg_m);
}

export function fundamentalHz(string: PluckedString, pluck: Pluck): number {
  return waveSpeedMS(string) / (2 * soundingM(string, pluck));
}

function harmonicOk(n: number): void {
  if (!Number.isInteger(n) || n < 1) throw new Error("a harmonic has a whole number, at least 1");
}

/** `sin(πx)` from the nearest whole number of half-turns, as the engine's `_sin_pi`. */
function sinPi(x: number): number {
  const k = Math.floor(x + 0.5);
  const s = Math.sin(Math.PI * (x - k));
  return (Math.abs(k % 2) === 1 ? -s : s) + 0.0;
}

export function swingM(pluck: Pluck, n: number): number {
  harmonicOk(n);
  const beta = pluck.at;
  return ((2 * pluck.height_m) / (n * n * Math.PI ** 2 * beta * (1 - beta))) * sinPi(n * beta);
}

export function pullN(string: PluckedString, pluck: Pluck, n: number): number {
  return ((string.tension_n * n * Math.PI) / soundingM(string, pluck)) * swingM(pluck, n);
}

export function missing(pluck: Pluck, count: number = HARMONICS): number[] {
  harmonicOk(count);
  const out: number[] = [];
  for (let n = 1; n <= count; n++) {
    if (Math.abs(n * pluck.at - Math.floor(n * pluck.at + 0.5)) < WHOLE) out.push(n);
  }
  return out;
}

export function heard(string: PluckedString, pluck: Pluck, count: number = PLAYED): number[] {
  harmonicOk(count);
  const pulls = Array.from({ length: count }, (_, i) => Math.abs(pullN(string, pluck, i + 1)));
  const strongest = Math.max(...pulls);
  return pulls.map((p) => p / strongest);
}

export function ringDown(n: number, sinceS: number): number {
  harmonicOk(n);
  if (!(Number.isFinite(sinceS) && sinceS >= 0)) throw new Error("a ring-down is counted from the pluck on");
  return Math.exp((-n * sinceS) / DECAY_S);
}

function initial(pluck: Pluck, u: number): number {
  const beta = pluck.at;
  const h = pluck.height_m;
  return u <= beta ? (h * u) / beta : (h * (1 - u)) / (1 - beta);
}

function continued(pluck: Pluck, u: number): number {
  const w = floatMod(u, 2.0);
  return w <= 1 ? initial(pluck, w) : -initial(pluck, 2 - w);
}

function shiftOf(cycles: number): number {
  if (!Number.isFinite(cycles)) throw new Error("the string has swung a finite number of times");
  return 2 * floatMod(cycles, 1.0);
}

export function placeM(pluck: Pluck, xi: number, cycles: number): number {
  if (!(xi >= 0 && xi <= 1)) throw new Error("a place on the string lies between the bridge (0) and the fret (1)");
  const shift = shiftOf(cycles);
  if (xi === 0 || xi === 1) return 0.0;
  return 0.5 * (continued(pluck, xi - shift) + continued(pluck, xi + shift));
}

export function corners(pluck: Pluck, cycles: number): [number, number][] {
  const shift = shiftOf(cycles);
  const found = new Set<number>([0.0, 1.0]);
  for (const s of [shift, -shift]) {
    for (const c of [pluck.at, -pluck.at]) {
      const xi = floatMod(c + s, 2.0);
      if (xi <= 1) found.add(xi);
    }
  }
  return [...found].sort((a, b) => a - b).map((xi) => [xi, placeM(pluck, xi, cycles)]);
}

export function figures(string: PluckedString, pluck: Pluck): PluckFigures {
  const harmonics = Array.from({ length: HARMONICS }, (_, i) => i + 1);
  return {
    sounding_m: soundingM(string, pluck),
    wave_speed_m_s: waveSpeedMS(string),
    fundamental_hz: fundamentalHz(string, pluck),
    ratio: 1 / pluck.stop,
    cents: 1200 * Math.log2(1 / pluck.stop),
    swings_m: harmonics.map((n) => swingM(pluck, n)),
    pulls_n: harmonics.map((n) => pullN(string, pluck, n)),
    missing: missing(pluck),
  };
}
