/**
 * How often must one listen?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tone_sampling.py` — the tone that
 * comes back, the samples before and after rounding, the tone made from them
 * and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the tone sweeps and the sliders move while the curves, the numbers
 * and the sound follow at once. Closed forms and short sums, no time loop. A
 * change to the model is made in Python first.
 */

export const PHONE_HZ = 8_000;
export const CD_HZ = 44_100;
export const TONES_HZ = [500, 12_000] as const;
export const RATES_HZ = [4_000, CD_HZ] as const;
export const BITS = [1, 16] as const;
export const REACH = 16;
export const SLACK = 1e-9;

/** The engine's `Setup`: the tone and the samples a second, whole hertz, the bits of a value, the filter. */
export interface Setup {
  tone_hz: number;
  rate_hz: number;
  bits: number;
  filtered: boolean;
}

type Kind = "same" | "edge" | "alias" | "still" | "removed";

/** The engine's `SamplingFigures`. */
export interface SamplingFigures {
  kind: Kind;
  returned_hz: number;
  limit_hz: number;
  per_cycle: number;
  levels: number;
  error_db: number | null;
  bits_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds = [
    ["the tone in hertz", s.tone_hz, TONES_HZ],
    ["the samples a second", s.rate_hz, RATES_HZ],
    ["the bits of a value", s.bits, BITS],
  ] as const;
  for (const [name, value, [low, high]] of bounds) {
    if (!Number.isInteger(value) || value < low || value > high) {
      throw new Error(`${name}: a whole number from ${low} to ${high}`);
    }
  }
}

export function returnedHz(toneHz: number, rateHz: number): number {
  // Python's remainder is never negative; the sample before the first one is.
  const over = ((toneHz % rateHz) + rateHz) % rateHz;
  return Math.min(over, rateHz - over);
}

function removed(s: Setup): boolean {
  return s.filtered && 2 * s.tone_hz >= s.rate_hz;
}

export function wave(s: Setup, n: number): number {
  if (removed(s)) return 0;
  return Math.cos((2 * Math.PI * returnedHz(s.tone_hz * n, s.rate_hz)) / s.rate_hz);
}

export function code(s: Setup, n: number): number {
  const half = 2 ** (s.bits - 1);
  return Math.max(-half, Math.min(half - 1, Math.floor(wave(s, n) * half + SLACK)));
}

export function rounding(s: Setup, n: number): number {
  return (code(s, n) + 0.5) / 2 ** (s.bits - 1) - wave(s, n);
}

/** The engine's `rebuilt`; a caller with many moments to work out hands over the samples' roundings it keeps. */
export function rebuilt(s: Setup, tS: number, roundingOf: (n: number) => number = (n) => rounding(s, n)): number {
  if (removed(s)) return 0;
  const u = tS * s.rate_hz;
  const first = Math.floor(u) - REACH + 1;
  let total = Math.cos(2 * Math.PI * returnedHz(s.tone_hz, s.rate_hz) * tS);
  for (let n = first; n < first + 2 * REACH; n += 1) {
    const d = u - n;
    const sinc = Math.abs(d) < 1e-9 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
    total += roundingOf(n) * sinc * Math.cos((Math.PI * d) / (2 * REACH)) ** 2;
  }
  return total;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function errorDb(s: Setup): number {
  const count = s.rate_hz / gcd(s.tone_hz, s.rate_hz);
  let tone = 0;
  let error = 0;
  for (let n = 0; n < count; n += 1) {
    tone += wave(s, n) ** 2;
    error += rounding(s, n) ** 2;
  }
  return 10 * Math.log10(tone / error);
}

function kindOf(s: Setup): Kind {
  if (removed(s)) return "removed";
  if (2 * s.tone_hz < s.rate_hz) return "same";
  if (2 * s.tone_hz === s.rate_hz) return "edge";
  return s.tone_hz % s.rate_hz ? "alias" : "still";
}

export function figures(s: Setup): SamplingFigures {
  checkSetup(s);
  const kind = kindOf(s);
  const sounds = kind !== "removed" && kind !== "still";
  return {
    kind,
    returned_hz: sounds ? returnedHz(s.tone_hz, s.rate_hz) : 0,
    limit_hz: s.rate_hz / 2,
    per_cycle: s.rate_hz / s.tone_hz,
    levels: 2 ** s.bits,
    error_db: sounds ? errorDb(s) : null,
    bits_s: s.rate_hz * s.bits,
  };
}
