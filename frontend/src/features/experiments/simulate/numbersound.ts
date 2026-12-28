/**
 * Steps that turn into music, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/resistor_ladder.py` — the
 * ladder's voltage for every number, the tone's numbers, how far the tone stands above the rest and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns switches and moves sliders, and the drawing, the curve and the sound follow at once. No time loop. Not
 * ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const TONE_HZ = 440;
export const RATE_HZ = 11_025;
const REPEAT = 2205;
const SLACK = 1e-9;
export const BITS: readonly [number, number] = [1, 8];
export const REFERENCE_V: readonly [number, number] = [1, 5];
export const OFF_PCT: readonly [number, number] = [-5, 5];

/** The engine's `Setup`: the number on the switches, how many switches, the voltage of a 1, V, the top resistor's error, per cent. */
export interface Setup {
  number: number;
  bits: number;
  reference_v: number;
  off_pct: number;
}

/** The engine's `LadderFigures`. */
export interface LadderFigures {
  voltage_v: number;
  levels: number;
  step_v: number;
  jump_v: number;
  tone_db: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Number.isInteger(s.bits)) throw new Error("bits must be a whole number");
  if (!Number.isInteger(s.number)) throw new Error("number must be a whole number");
  if (!within(s.bits, BITS)) throw new Error("bits must be 1 to 8");
  if (s.number < 0 || s.number >= 2 ** s.bits) {
    throw new Error("number must be 0 or more and below 2 to the power of bits");
  }
  if (!within(s.reference_v, REFERENCE_V)) throw new Error("reference_v must be 1 to 5");
  if (!within(s.off_pct, OFF_PCT)) throw new Error("off_pct must be -5 to 5");
}

/** The ladder's voltage for `number`, folded up from the far end, resistances in units of `R`. */
function outputV(s: Setup, number: number): number {
  let volts = 0;
  let behind = 2;
  for (let digit = 0; digit < s.bits; digit += 1) {
    const top = digit === s.bits - 1;
    const rung = top ? 2 * (1 + s.off_pct / 100) : 2;
    const switched = (number >> digit) & 1 ? s.reference_v : 0;
    volts = (volts * rung + switched * behind) / (behind + rung);
    behind = (behind * rung) / (behind + rung);
    if (!top) behind += 1;
  }
  return volts;
}

/** The voltage of every number the switches can show, from 0 on. */
export function levelsV(s: Setup): number[] {
  checkSetup(s);
  return Array.from({ length: 2 ** s.bits }, (_, number) => outputV(s, number));
}

/** How far round the tone's cycle its `k`-th number is, radians; whole cycles are taken off exactly. */
const turn = (k: number) => 2 * Math.PI * (((TONE_HZ * k) % RATE_HZ) / RATE_HZ);

/** The number for a sine wave at `angle`: which of the `2ⁿ` steps from trough to crest it is in. */
export function numberAt(bits: number, angle: number): number {
  const height = (1 + Math.sin(angle)) / 2;
  return Math.min(2 ** bits - 1, Math.floor(height * 2 ** bits + SLACK));
}

/** The tone's `k`-th number. */
export function toneNumber(bits: number, k: number): number {
  return numberAt(bits, turn(k));
}

/** How far the tone stands above everything else in its numbers' voltages, dB. */
function toneDb(bits: number, levels: readonly number[]): number {
  const turns = Array.from({ length: REPEAT }, (_, k) => turn(k));
  const volts = turns.map((_, k) => levels[toneNumber(bits, k)]);
  const sum = (term: (volt: number, angle: number) => number) =>
    volts.reduce((total, volt, k) => total + term(volt, turns[k]), 0);
  const mean = sum((v) => v) / REPEAT;
  const sine = (2 * sum((v, a) => v * Math.sin(a))) / REPEAT;
  const cosine = (2 * sum((v, a) => v * Math.cos(a))) / REPEAT;
  const rest = sum((v, a) => (v - mean - sine * Math.sin(a) - cosine * Math.cos(a)) ** 2);
  return 10 * Math.log10((sine ** 2 + cosine ** 2) / 2 / (rest / REPEAT));
}

/** The page's numbers for `s`. */
export function figures(s: Setup): LadderFigures {
  const levels = levelsV(s);
  const half = 2 ** (s.bits - 1);
  return {
    voltage_v: levels[s.number],
    levels: levels.length,
    step_v: s.reference_v / levels.length,
    jump_v: levels[half] - levels[half - 1],
    tone_db: toneDb(s.bits, levels),
  };
}
