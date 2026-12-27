/**
 * The aerial in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/dipole_antenna.py` (what a rod in a
 * radio wave sets against its current, what reaches the receiver, with and without a coil, and the page's figures), held to it
 * by `simulate.test.ts`.
 *
 * Why here: the drawing and the curve follow the reader's slider at once. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

const C_M_S = 299_792_458;
const ZETA_OHM = 376.730313668;
/** The rod's thickness over the wavelength, and the coil's reactance over its resistance. */
const THICK = 0.001;
const COIL_Q = 100;
/** The radio's frequency, MHz, and the rod's length in wavelengths, as the engine's bounds. */
export const FREQUENCY_MHZ: [number, number] = [30, 3000];
export const WAVES: [number, number] = [0.04, 1.5];

/** The engine's `Setup`: the frequency, the whole rod tip to tip, and whether a coil sits in the middle. */
export interface Setup {
  frequency_mhz: number;
  length_m: number;
  coil: boolean;
}

/** The engine's `AntennaFigures`. */
export interface AntennaFigures {
  wavelength_m: number;
  waves: number;
  half_m: number;
  resonant_m: number;
  radiation_ohm: number | null;
  reactance_ohm: number | null;
  loaded: boolean;
  share: number;
  heat: number;
  current: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  const [low, high] = FREQUENCY_MHZ;
  const f = setup.frequency_mhz;
  if (!(Number.isFinite(f) && f >= low && f <= high)) throw new Error(`the frequency is ${low} to ${high} MHz`);
  const waves = setup.length_m / wavelengthM(f);
  if (!(Number.isFinite(waves) && waves >= WAVES[0] - 1e-9 && waves <= WAVES[1] + 1e-9)) {
    throw new Error(`the rod is ${WAVES[0]} to ${WAVES[1]} wavelengths long`);
  }
}

export const wavelengthM = (frequencyMhz: number) => C_M_S / (frequencyMhz * 1e6);

/** The power series of the sine integral from its first term, and of Cin, ∫(1 − cos t)/t dt, from its own. */
function series(x: number, first: number, order: number): number {
  let term = first;
  let total = first / order;
  let n = order;
  while (Math.abs(term) > 1e-17 * Math.abs(total)) {
    term *= (-x * x) / ((n + 1) * (n + 2));
    n += 2;
    total += term / n;
  }
  return total;
}
const si = (x: number) => series(x, x, 1);
const cin = (x: number) => series(x, (x * x) / 2, 2);

/** Resistance and reactance as the current's peak meets them, Ω: finite at every length. */
function atThePeak(waves: number): [number, number] {
  const x = 2 * Math.PI * waves;
  const thin = (Math.PI * THICK * THICK) / waves;
  const [si1, si2, cin1, cin2] = [si(x), si(2 * x), cin(x), cin(2 * x)];
  const unit = ZETA_OHM / (2 * Math.PI);
  const real = cin1 + 0.5 * Math.sin(x) * (si2 - 2 * si1) + 0.5 * Math.cos(x) * (2 * cin1 - cin2);
  const slim = Math.log(waves / THICK);
  const other = si1 + Math.cos(x) * (si1 - 0.5 * si2) - Math.sin(x) * (slim - cin1 + 0.5 * cin2 + 0.5 * cin(thin));
  return [unit * real, unit * other];
}

const HALF_OHM = (ZETA_OHM / (4 * Math.PI)) * cin(2 * Math.PI);

function resonantWaves(): number {
  let [low, high] = [0.4, 0.5];
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2;
    if (atThePeak(middle)[1] < 0) low = middle;
    else high = middle;
  }
  return high;
}

/** The length that resonates, in wavelengths. */
export const RESONANT_WAVES = resonantWaves();

/** What the bare rod hands to the receiver, over what a fitted half wave would. */
export function share(waves: number): number {
  const [real, other] = atThePeak(waves);
  const half = Math.PI * waves;
  const s = Math.sin(half);
  const reach = 1 - Math.cos(half);
  const met = (real + HALF_OHM * s * s) ** 2 + other ** 2;
  return (2 * HALF_OHM * reach * s) ** 2 / met;
}

/** The same with a coil and a fitted receiver, for a rod shorter than the resonant one, and what of the power heats the coil. */
export function coilShare(waves: number): [number, number] {
  const [real, other] = atThePeak(waves);
  const wire = Math.max(0, -other) / COIL_Q;
  const reach = 1 - Math.cos(Math.PI * waves);
  return [(HALF_OHM * reach * reach) / (real + wire), wire / (real + wire)];
}

function peakCurrent(waves: number, loaded: boolean): number {
  const [real, other] = atThePeak(waves);
  const half = Math.PI * waves;
  const s = Math.sin(half);
  const reach = 1 - Math.cos(half);
  if (loaded) return reach / (2 * (real + Math.max(0, -other) / COIL_Q));
  return reach / Math.hypot(real + HALF_OHM * s * s, other);
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): AntennaFigures {
  checkSetup(setup);
  const wave = wavelengthM(setup.frequency_mhz);
  const waves = setup.length_m / wave;
  const loaded = setup.coil && waves < RESONANT_WAVES - 1e-9;
  const [real, other] = atThePeak(waves);
  const middle = Math.sin(Math.PI * waves) ** 2;
  const dead = Math.abs(waves - 1) < 0.05;
  const [got, heat] = loaded ? coilShare(waves) : [share(waves), 0];
  return {
    wavelength_m: wave,
    waves,
    half_m: wave / 2,
    resonant_m: RESONANT_WAVES * wave,
    radiation_ohm: dead ? null : real / middle,
    reactance_ohm: dead ? null : other / middle,
    loaded,
    share: got,
    heat,
    current: peakCurrent(waves, loaded) / peakCurrent(RESONANT_WAVES, false),
  };
}
