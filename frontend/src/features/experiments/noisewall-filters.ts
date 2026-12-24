import { BANDS_HZ } from "./simulate/noisewall";

/**
 * How the wall's noise is shaped (`noisewall-sound.ts`): each octave its own even noise through `FILTERS_PER_OCTAVE`
 * bandpasses of the browser's in a row, and how far each is turned up so that every octave comes out as strong as
 * computed.
 *
 * One gentle bandpass an octave let the strong deep octaves through into the weak high ones: behind the wall the
 * hiss was played some 20 dB too strong, the very thing the page says the wall takes. What still gets through is
 * counted in here (`octaveGains`).
 */

/** Three in a row fall by 18 dB an octave on either side; two left the highest octave 4 dB too strong. */
export const FILTERS_PER_OCTAVE = 3;
/** Each filter's quality: alone it would be one octave wide. */
export const OCTAVE_Q = Math.SQRT2;
/** Even noise between −1 and 1 has a third of the full swing squared as its power. */
const EVEN_POWER = 1 / 3;
/** The parts an octave is cut into to add its power up, and the rounds in which the gains settle. */
const PARTS = 32;
const ROUNDS = 30;

/** What one of the browser's bandpasses at `centre` lets through of the power at `hz`, a share (Web Audio's formula). */
function passed(centre: number, hz: number, rate: number): number {
  const w0 = (2 * Math.PI * centre) / rate;
  const w = (2 * Math.PI * hz) / rate;
  const alpha = Math.sin(w0) / (2 * OCTAVE_Q);
  // |H|² of α(1 − z⁻²) over (1 + α) − 2cos(w0)z⁻¹ + (1 − α)z⁻², both divided by z⁻¹.
  const across = 2 * alpha * Math.sin(w);
  const along = 2 * (Math.cos(w) - Math.cos(w0));
  return across ** 2 / (along ** 2 + across ** 2);
}

/** The power in octave `octave` that even noise sent through the filters at `centre` leaves there. */
function powerIn(octave: number, centre: number, rate: number): number {
  let power = 0;
  for (let k = 0; k < PARTS; k += 1) {
    const from = octave * 2 ** (k / PARTS - 0.5);
    const to = octave * 2 ** ((k + 1) / PARTS - 0.5);
    const hz = Math.sqrt(from * to);
    if (hz < rate / 2) power += passed(centre, hz, rate) ** FILTERS_PER_OCTAVE * (to - from);
  }
  return (EVEN_POWER * power) / (rate / 2);
}

/**
 * How far each octave's filtered noise is turned up so that the octaves have `levels`, dB, at `rate` samples a second,
 * where `loud`, dB, is played at the strength `master`. The eight noises are independent, so their powers add; what the
 * neighbours leave in an octave is taken off its own share, round by round. An octave the device cannot play is silent.
 */
export function octaveGains(levels: readonly number[], loud: number, rate: number, master: number): number[] {
  const wanted = levels.map((level) => master ** 2 * 10 ** ((level - loud) / 10));
  const playable = BANDS_HZ.map((hz) => hz < rate / 2);
  const reaches = BANDS_HZ.map((octave) =>
    BANDS_HZ.map((centre, i) => (playable[i] ? powerIn(octave, centre, rate) : 0)),
  );
  let squares = wanted.map((power, i) => (playable[i] ? power / reaches[i][i] : 0));
  for (let round = 0; round < ROUNDS; round += 1) {
    const heard = reaches.map((row) => row.reduce((sum, reach, i) => sum + reach * squares[i], 0));
    squares = squares.map((square, i) => (playable[i] ? (square * wanted[i]) / heard[i] : 0));
  }
  return squares.map(Math.sqrt);
}
