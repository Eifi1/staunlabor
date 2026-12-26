/**
 * The smog that needs the Sun, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/ozone_smog.py`, held
 * to it by `simulate.test.ts`.
 *
 * Why here: the day runs while the reader watches and changes the exhaust, the region's air and the clouds. No time loop: the
 * balance at any hour is the root of a quadratic. Not ported: the page's start, which the page takes from the defaults. A change
 * to the model is made in Python first.
 */

const RATE_CM3_S = 1.4e-12;
const RATE_K = 1310.0;
const AIR_K = 298.15;
const AIR_PA = 101_325.0;
const BOLTZMANN_J_K = 1.380649e-23;
const SPLIT_B1 = 1.47e-5;
const SPLIT_B2 = -4.84e-9;
const CLEAR_W_M2 = 1098.0;
const CLEAR_HAZE = 0.059;
const LATITUDE_DEG = 47.0;
const DECLINATION_DEG = 23.44;
const LOCAL_SHARE = 0.1;
/** The NOx in the park, ppb. */
export const PARK_NOX_PPB = 5.0;
const HOUR: readonly [number, number] = [0.0, 24.0];
const NOX_PPB: readonly [number, number] = [0.0, 1000.0];
const OX_PPB: readonly [number, number] = [1.0, 300.0];
const SUN: readonly [number, number] = [0.0, 1.0];

const RATE_PPB_S = ((RATE_CM3_S * Math.exp(-RATE_K / AIR_K) * AIR_PA) / (BOLTZMANN_J_K * AIR_K)) * 1e-6 * 1e-9;

/** The engine's `Smog`: the solar time, h, the street's NOx and the oxidant that comes with the region's air, ppb, and the share
 *  of a clear sky's sunshine that gets through. */
export interface Smog {
  hour: number;
  nox_ppb: number;
  ox_ppb: number;
  sun: number;
}

/** The engine's `Air`, ppb. */
export interface Air {
  ozone: number;
  no2: number;
  no: number;
  oxidant: number;
}

/** The engine's `SmogFigures`. */
export interface SmogFigures {
  height_deg: number;
  splits_per_h: number;
  park: Air;
  street: Air;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

function check(name: string, value: number, [least, most]: readonly [number, number]): void {
  if (!(value >= least && value <= most)) throw new RangeError(`${name} is ${least} to ${most}`);
}

/** The sine of the Sun's height at that solar time. */
function heightSine(hour: number): number {
  const latitude = radians(LATITUDE_DEG);
  const declination = radians(DECLINATION_DEG);
  const turned = radians(15 * (hour - 12));
  const across = Math.cos(latitude) * Math.cos(declination) * Math.cos(turned);
  return Math.sin(latitude) * Math.sin(declination) + across;
}

/** The share of the nitrogen dioxide that the light splits in a second. */
function splitting(sine: number, sun: number): number {
  if (sine <= 0) return 0;
  const sunshine = sun * CLEAR_W_M2 * sine * Math.exp(-CLEAR_HAZE / sine);
  return SPLIT_B1 * sunshine + SPLIT_B2 * sunshine ** 2;
}

/** The balance of the two reactions, both sums kept. */
function airOf(nox: number, region: number, split: number): Air {
  const oxidant = region + LOCAL_SHARE * nox;
  const a = split / RATE_PPB_S;
  const b = nox - oxidant + a;
  const root = Math.sqrt(b * b + 4 * a * oxidant);
  // The other way to write the root, where the first would take two nearly equal numbers from each other.
  const ozone = b > 0 ? (2 * a * oxidant) / (b + root) : (root - b) / 2;
  const no2 = oxidant - ozone;
  // Without light one of the two is naught, and rounding must not leave it below.
  return { ozone, no2, no: Math.max(0, nox - no2), oxidant };
}

/** The two places at that hour, in closed form. */
export function figures(smog: Smog): SmogFigures {
  check("hour", smog.hour, HOUR);
  check("nox_ppb", smog.nox_ppb, NOX_PPB);
  check("ox_ppb", smog.ox_ppb, OX_PPB);
  check("sun", smog.sun, SUN);
  const sine = heightSine(smog.hour);
  const split = splitting(sine, smog.sun);
  return {
    height_deg: (Math.asin(sine) * 180) / Math.PI,
    splits_per_h: 3600 * split,
    park: airOf(PARK_NOX_PPB, smog.ox_ppb, split),
    street: airOf(smog.nox_ppb, smog.ox_ppb, split),
  };
}
