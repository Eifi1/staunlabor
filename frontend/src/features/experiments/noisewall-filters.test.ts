/**
 * The noise wall's sound, measured: noise is sent through the filters as a browser's Web Audio would, sample by
 * sample, and every octave of what comes out is held to the level asked for.
 */
import { describe, expect, it } from "vitest";
import { FILTERS_PER_OCTAVE, OCTAVE_Q, octaveGains } from "./noisewall-filters";
import { BANDS_HZ, figures, type Setup } from "./simulate/noisewall";

const RATE = 48_000;
const MASTER = 0.12;
const LORRY: Setup = { vehicle: "lorry", speed_kmh: 80, wall_m: 3, road_m: 8, behind_m: 20, ear_m: 1.6 };

/** A single click through the filters at `centre`: what they answer, sample by sample. */
function answer(centre: number, length: number): Float64Array {
  let signal = new Float64Array(length);
  signal[0] = 1;
  const w = (2 * Math.PI * centre) / RATE;
  const alpha = Math.sin(w) / (2 * OCTAVE_Q);
  for (let k = 0; k < FILTERS_PER_OCTAVE; k += 1) {
    const out = new Float64Array(length);
    for (let n = 0; n < length; n += 1) {
      const driven = alpha * (signal[n] - (signal[n - 2] ?? 0));
      const kept = 2 * Math.cos(w) * (out[n - 1] ?? 0) - (1 - alpha) * (out[n - 2] ?? 0);
      out[n] = (driven + kept) / (1 + alpha);
    }
    signal = out;
  }
  return signal;
}

/** The share of the power at `hz` that a filter with this answer lets through: its Fourier sum, squared. */
function through(response: Float64Array, hz: number): number {
  let x = 0;
  let y = 0;
  response.forEach((value, n) => {
    x += value * Math.cos((2 * Math.PI * hz * n) / RATE);
    y += value * Math.sin((2 * Math.PI * hz * n) / RATE);
  });
  return x * x + y * y;
}

const PLACES = 12;
/** For every octave, what each of the eight filtered noises leaves in it before it is turned up. */
const LEFT = (() => {
  const answers = BANDS_HZ.map((hz) => answer(hz, Math.ceil((RATE / hz) * 12)));
  return BANDS_HZ.map((octave) =>
    answers.map((response) => {
      let power = 0;
      for (let k = 0; k < PLACES; k += 1) {
        const [from, to] = [octave * 2 ** (k / PLACES - 0.5), octave * 2 ** ((k + 1) / PLACES - 0.5)];
        power += through(response, (from + to) / 2) * (to - from);
      }
      return power / (RATE / 2) / 3;
    }),
  );
})();

/** How far each octave played is from the level asked for, dB. */
function errors(levels: readonly number[], loud: number): number[] {
  const gains = octaveGains(levels, loud, RATE, MASTER);
  return LEFT.map((row, i) => {
    const heard = row.reduce((sum, left, j) => sum + left * gains[j] ** 2, 0);
    return 10 * Math.log10(heard / MASTER ** 2) + loud - levels[i];
  });
}

describe("the noise wall's filters", () => {
  it.each(["lorry", "car"] as const)("play every octave of the %s as strong as computed, wall or none", (vehicle) => {
    for (const ear_m of [1.6, 6]) {
      const shown = figures({ ...LORRY, vehicle, ear_m });
      const loud = 10 * Math.log10(shown.source_db.reduce((sum, level) => sum + 10 ** (level / 10), 0));
      const behind = shown.source_db.map((level, i) => level - shown.losses_db[i]);
      for (const levels of [shown.source_db, behind]) {
        errors(levels, loud).forEach((error) => expect(Math.abs(error)).toBeLessThan(0.5));
      }
    }
  });

  it("keep silent the octaves a device with few samples a second cannot play", () => {
    const gains = octaveGains(
      BANDS_HZ.map(() => 60),
      69,
      8000,
      MASTER,
    );
    expect(gains.map((gain) => gain > 0)).toEqual([true, true, true, true, true, true, false, false]);
    expect(gains.every(Number.isFinite)).toBe(true);
  });
});
