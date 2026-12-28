/**
 * A football that is a wave, in the browser: a port of `backend/staunlabor/domain/experiments/molecule_interference.py` — the wavelength of
 * a molecule, where the grating sends it, the chance of a dot in each cell of the film, how clearly the stripes stand out, and where the
 * molecules land — held to it by `simulate.test.ts`.
 *
 * Why here: the film fills by the hundred a second, and the sliders expose it anew. Where the molecules land is one flat list, across and up in
 * turn, instead of the engine's pairs. A change to the model is made in Python first.
 */

const H_J_S = 6.62607015e-34;
const DALTON_KG = 1.66053906892e-27;
/** What flies, in atomic mass units. */
export const MASS_DA = { c60: 720, c70: 840, dye: 1298, giant: 25_000, clump: 172_000 };
export type Thing = keyof typeof MASS_DA;
const PERIOD_NM = 100;
const SLIT_NM = 35;
const FIRST_UM = 7;
const SECOND_UM = 5;
const BEFORE_M = 1.13;
const FILM_M = 1.2;
const READ_UM = 6;
export const HALF_UM = 200;
export const CELLS = 400;
const ORDERS = 20;
const SPEEDS = 120;
export const SLOWEST = 80;
export const FASTEST = 250;
export const WIDEST = 0.6;

const FWHM = 2 * Math.sqrt(2 * Math.log(2));
const STEP = 0x6d2b79f5;

/** The engine's `Setup`: what flies, how fast, m/s, and the speeds' spread as a share of it. */
export interface Setup {
  thing: Thing;
  speed_m_s: number;
  spread: number;
}

/** The engine's `BuckywaveFigures`; a `coherence_pm` of naught stands for "without end". */
export interface BuckywaveFigures {
  wavelength_pm: number;
  stripe_um: number;
  beam_um: number;
  coherence_pm: number;
  first: number;
  second: number;
}

function checkSetup({ thing, speed_m_s, spread }: Setup): void {
  if (!Object.hasOwn(MASS_DA, thing)) throw new Error(`no such thing: ${thing}`);
  if (!(speed_m_s >= SLOWEST && speed_m_s <= FASTEST)) throw new Error(`the speed is ${SLOWEST} to ${FASTEST} m/s`);
  if (!(spread >= 0 && spread <= WIDEST)) throw new Error(`the speeds' spread is 0 to ${WIDEST}`);
}

/** `λ = h/(m·v)`, in pm. */
const wavelengthPm = (massDa: number, speed: number) => (H_J_S / (massDa * DALTON_KG * speed)) * 1e12;

/** `λL/d`: from the middle to the first stripe, µm, for a mass in atomic units. */
export const stripeUm = (massDa: number, speed: number) => ((wavelengthPm(massDa, speed) * FILM_M) / PERIOD_NM) * 1000;

/** The beam's own standard deviation on the film: two boxes and a bell curve, their variances added. */
function beamSigmaUm(): number {
  const far = FILM_M / BEFORE_M;
  return Math.sqrt(((FIRST_UM * far) ** 2 + (SECOND_UM * (1 + far)) ** 2) / 12 + (READ_UM / FWHM) ** 2);
}

/** The beam's own width at half its height. */
export const beamUm = () => beamSigmaUm() * FWHM;

/** How much stripe `n` gets beside the middle one: `sinc²(n·a/d)`. */
function share(n: number): number {
  const turn = (Math.PI * n * SLIT_NM) / PERIOD_NM;
  return n === 0 ? 1 : (Math.sin(turn) / turn) ** 2;
}

/** The middle of the film's cell `j`. */
const cellUm = (j: number) => HALF_UM * ((2 * j + 1) / CELLS - 1);

/** The chance of a dot in each cell, for one that lands on the film shown. */
export function chances(setup: Setup): Float64Array {
  checkSetup(setup);
  const sigma = beamSigmaUm();
  const apart = stripeUm(MASS_DA[setup.thing], setup.speed_m_s);
  const size = (2 * HALF_UM) / CELLS;
  const reach = 6 * sigma;
  const found = new Float64Array(CELLS);
  const speeds = setup.spread > 0 ? Array.from({ length: SPEEDS + 1 }, (_, k) => (6 * k) / SPEEDS - 3) : [0];
  for (const z of speeds) {
    const weight = Math.exp((-z * z) / 2);
    const slower = 1 / (1 + (setup.spread / FWHM) * z);
    for (let n = -ORDERS; n <= ORDERS; n++) {
      const x = n * apart * slower;
      if (Math.abs(x) > HALF_UM + reach) continue;
      const part = weight * share(n);
      const last = Math.min(CELLS - 1, Math.floor((x + reach + HALF_UM) / size));
      for (let j = Math.max(0, Math.floor((x - reach + HALF_UM) / size)); j <= last; j++) {
        const off = (cellUm(j) - x) / sigma;
        found[j] += part * Math.exp((-off * off) / 2);
      }
    }
  }
  const total = found.reduce((sum, p) => sum + p, 0);
  return found.map((p) => p / total);
}

/** How clearly stripe `n` stands out from the darkest place between it and the one before. */
function contrast(found: Float64Array, apart: number, n: number): number {
  const cell = (x: number) => Math.min(CELLS - 1, Math.floor(((x / HALF_UM + 1) * CELLS) / 2));
  const peak = found[cell(n * apart)];
  const dark = Math.min(...found.subarray(cell((n - 1) * apart), cell(n * apart) + 1));
  return (peak - dark) / (peak + dark);
}

/** What the page shows for a setup, from its `chances`. */
export function figures(setup: Setup, found: Float64Array): BuckywaveFigures {
  checkSetup(setup);
  const wave = wavelengthPm(MASS_DA[setup.thing], setup.speed_m_s);
  const apart = stripeUm(MASS_DA[setup.thing], setup.speed_m_s);
  return {
    wavelength_pm: wave,
    stripe_um: apart,
    beam_um: beamUm(),
    coherence_pm: setup.spread > 0 ? wave / setup.spread : 0,
    first: contrast(found, apart, 1),
    second: contrast(found, apart, 2),
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Where `count` of them land, from the `first`-th on: across the film in µm from the middle and up it from 0 to 1, in turn. */
export function land(found: Float64Array, seed: number, first: number, count: number): Float64Array {
  if (!(seed >= 0 && seed <= 0xffffffff && first >= 0 && count >= 0))
    throw new Error("a seed of 32 bits, and naught or more dots");
  const sums = new Float64Array(CELLS);
  let sum = 0;
  for (let j = 0; j < CELLS; j++) sums[j] = sum += found[j];
  const dots = new Float64Array(2 * count);
  for (let i = 0; i < count; i++) {
    const aim = draw(seed, 2 * (first + i)) * sum;
    let [low, high] = [0, CELLS - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (sums[middle] > aim) high = middle;
      else low = middle + 1;
    }
    dots[2 * i] = cellUm(low);
    dots[2 * i + 1] = draw(seed, 2 * (first + i) + 1);
  }
  return dots;
}
