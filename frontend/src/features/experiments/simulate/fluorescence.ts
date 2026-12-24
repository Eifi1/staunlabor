/**
 * The shirt that shines brighter than white (the page `fluorescence`), in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/fluorescent_light.py` — four dyes' measured spectra, what they
 * swallow of a lamp's light, what they send out for it, and a brightened shirt in daylight — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the lamp's colour runs through the spectrum, or the reader pulls it, and everything in the dark
 * room lights up or goes out at once. Closed forms, no time loop: how fast the lamp runs is the picture's.
 * Not ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const THINGS = ["shirt", "tonic", "yellow", "pink"] as const;
export type Thing = (typeof THINGS)[number];

const PLANCK_J_S = 6.62607015e-34;
const LIGHT_M_S = 299_792_458.0;
const CHARGE_C = 1.602176634e-19;

export const LAMP_FROM_NM = 300.0;
export const LAMP_TO_NM = 650.0;
/** The step of the tables, nm. */
export const STEP_NM = 5.0;
/** The page's amount of dye: the absorbance at the colour a dye swallows best. */
const STRENGTH = 3.0;
const GLOWS_FROM = 0.05;

interface Dye {
  /** Quanta sent out for one swallowed. */
  yield_share: number;
  /** How strongly it swallows light, every 5 nm from 300 nm, the greatest as 1; past the end nothing. */
  absorbs: readonly number[];
  /** The quanta it sends out, every 5 nm from there on, the most as 1. */
  emits_from_nm: number;
  emits: readonly number[];
}

const table = (text: string): readonly number[] => text.trim().split(/\s+/).map(Number);

export const DYES: Record<Thing, Dye> = {
  shirt: {
    yield_share: 0.73,
    absorbs: table(`
      0.087 0.103 0.116 0.131 0.129 0.158 0.218 0.297 0.398 0.512 0.633 0.756 0.865 0.942 0.987 1 0.968 0.869
      0.699 0.494 0.311 0.179 0.091 0.041 0.013 0.001`),
    emits_from_nm: 390,
    emits: table(`
      0.008 0.02 0.045 0.097 0.192 0.327 0.483 0.645 0.796 0.911 0.974 1 0.992 0.951 0.885 0.813 0.737 0.656
      0.57 0.488 0.419 0.357 0.303 0.252 0.209 0.175 0.146 0.122 0.1 0.082 0.069 0.057 0.048 0.039 0.033 0.027
      0.023 0.019 0.016 0.014 0.012 0.01 0.009`),
  },
  tonic: {
    yield_share: 0.546,
    absorbs: table(`
      0.54 0.654 0.743 0.801 0.804 0.783 0.813 0.883 0.957 1 0.994 0.926 0.808 0.653 0.484 0.338 0.215 0.128
      0.072 0.038 0.019 0.01 0.005 0.002 0.001`),
    emits_from_nm: 380,
    emits: table(`
      0.019 0.042 0.083 0.14 0.215 0.31 0.426 0.539 0.646 0.747 0.838 0.909 0.956 0.987 1 0.993 0.969 0.937
      0.898 0.851 0.791 0.731 0.675 0.619 0.563 0.505 0.453 0.407 0.364 0.323 0.285 0.251 0.222 0.196 0.172
      0.15 0.132 0.116 0.102 0.089 0.078 0.069 0.06 0.053 0.048`),
  },
  yellow: {
    yield_share: 0.97,
    absorbs: table(`
      0.115 0.092 0.077 0.076 0.089 0.096 0.08 0.058 0.041 0.03 0.025 0.023 0.022 0.021 0.021 0.022 0.021
      0.019 0.017 0.016 0.016 0.015 0.016 0.018 0.023 0.03 0.041 0.056 0.071 0.09 0.119 0.163 0.225 0.288
      0.333 0.37 0.435 0.555 0.732 0.912 1 0.895 0.631 0.354 0.166 0.074 0.032 0.014 0.008 0.005 0.004 0.004
      0.003 0.003 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002 0.002
      0.001 0.001`),
    emits_from_nm: 490,
    emits: table(`
      0.001 0.002 0.004 0.011 0.03 0.082 0.197 0.408 0.686 0.911 1 0.955 0.829 0.677 0.547 0.447 0.378 0.334
      0.303 0.278 0.247 0.214 0.179 0.146 0.118 0.096 0.079 0.065 0.055 0.048 0.041 0.036 0.031 0.026 0.022
      0.018 0.015 0.012 0.01 0.008 0.007 0.005 0.005`),
  },
  pink: {
    yield_share: 0.7,
    absorbs: table(`
      0.135 0.143 0.119 0.069 0.035 0.022 0.017 0.024 0.038 0.049 0.066 0.08 0.073 0.053 0.034 0.022 0.018
      0.019 0.021 0.022 0.021 0.02 0.019 0.017 0.014 0.009 0.004 0.001 0 0.001 0.004 0.01 0.018 0.03 0.042
      0.058 0.078 0.105 0.145 0.195 0.252 0.304 0.346 0.393 0.466 0.578 0.73 0.886 1 0.999 0.862 0.632 0.401
      0.224 0.107 0.046 0.014 0.001`),
    emits_from_nm: 520,
    emits: table(`
      0.023 0.035 0.065 0.12 0.218 0.372 0.581 0.803 0.956 1 0.945 0.823 0.679 0.553 0.449 0.376 0.327 0.295
      0.272 0.248 0.223 0.193 0.162 0.135 0.11 0.09 0.074 0.061 0.052 0.045 0.039 0.035 0.03 0.027 0.023 0.02
      0.017 0.015 0.012 0.01 0.009`),
  },
};

/** White cloth: the share of light it throws back at every wavelength. */
export const CLOTH = 0.888;
/** The CIE's standard daylight D65, its power every 5 nm from 300 to 700 nm. */
const DAYLIGHT = table(`
  0.0341 1.6643 3.2945 11.7652 20.236 28.6447 37.0535 38.5011 39.9488 42.4302 44.9117 45.775 46.6383 49.3637
  52.0891 51.0323 49.9755 52.3118 54.6482 68.7015 82.7549 87.1204 91.486 92.4589 93.4318 90.057 86.6823
  95.7736 104.865 110.936 117.008 117.41 117.812 116.336 114.861 115.392 115.923 112.367 108.811 109.082
  109.354 108.578 107.802 106.296 104.79 106.239 107.689 106.047 104.405 104.225 104.046 102.023 100.0
  98.1671 96.3342 96.0611 95.788 92.2368 88.6856 89.3459 90.0062 89.8026 89.5991 88.6489 87.6987 85.4936
  83.2886 83.4939 83.6992 81.863 80.0268 80.1207 80.2146 81.2462 82.2778 80.281 78.2842 74.0027 69.7213
  70.6652 71.6091`);
/** The amounts of brightener the shirt is drawn with, as absorbances. */
export const BRIGHTENERS = [0.0, 0.3, 1.0] as const;
export const SHIRT_FROM_NM = 380;
export const SHIRT_TO_NM = 700;

/** The engine's `Setup`: the thing looked at and the lamp's one wavelength, nm. */
export interface Setup {
  thing: Thing;
  lamp_nm: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!THINGS.includes(setup.thing)) throw new Error(`the thing is one of ${THINGS.join(", ")}`);
  if (!(setup.lamp_nm >= LAMP_FROM_NM && setup.lamp_nm <= LAMP_TO_NM)) {
    throw new Error(`the lamp shines at ${LAMP_FROM_NM} to ${LAMP_TO_NM} nm`);
  }
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** The energy of one quantum of light, eV. */
function quantumEv(nm: number): number {
  return (PLANCK_J_S * LIGHT_M_S) / (nm * 1e-9) / CHARGE_C;
}

/** How strongly a dye swallows light of `nm`, 1 at its best: straight between the table's steps. */
export function absorbs(thing: Thing, nm: number): number {
  const steps = DYES[thing].absorbs;
  const place = (nm - LAMP_FROM_NM) / STEP_NM;
  const k = Math.floor(place);
  const [here, next] = [steps[k] ?? 0, steps[k + 1] ?? 0];
  return here + (place - k) * (next - here);
}

/** The share of the light of `nm` that the dye swallows. */
function swallowed(thing: Thing, nm: number, strength: number = STRENGTH): number {
  return 1 - 10 ** (-strength * absorbs(thing, nm));
}

/** How many quanta the thing sends out for one the lamp throws on it. */
export function returned(thing: Thing, nm: number): number {
  return DYES[thing].yield_share * swallowed(thing, nm);
}

/** What a quantum has that the dye sends out, on average, eV. */
function lightEv(thing: Thing): number {
  const { emits, emits_from_nm } = DYES[thing];
  return sum(emits.map((part, k) => part * quantumEv(emits_from_nm + STEP_NM * k))) / sum(emits);
}

/** The share of the quanta sent out that are bluer than `nm`, each step standing for the 5 nm round it. */
function bluerThan(thing: Thing, nm: number): number {
  const { emits, emits_from_nm } = DYES[thing];
  const below = emits.map((part, k) => {
    const start = emits_from_nm + STEP_NM * (k - 0.5);
    return part * Math.min(1, Math.max(0, (nm - start) / STEP_NM));
  });
  return sum(below) / sum(emits);
}

/** The engine's `FluorescenceFigures`. */
export interface FluorescenceFigures {
  swallowed: number;
  glows: boolean;
  returned: number;
  lamp_ev: number;
  light_ev: number;
  loss_ev: number;
  heat: number;
  bluer: number;
  peak_nm: number;
}

export function figures(setup: Setup): FluorescenceFigures {
  checkSetup(setup);
  const { thing, lamp_nm } = setup;
  const dye = DYES[thing];
  const taken = swallowed(thing, lamp_nm);
  const [lamp, light] = [quantumEv(lamp_nm), lightEv(thing)];
  return {
    swallowed: taken,
    glows: taken >= GLOWS_FROM,
    returned: returned(thing, lamp_nm),
    lamp_ev: lamp,
    light_ev: light,
    loss_ev: lamp - light,
    heat: 1 - (dye.yield_share * light) / lamp,
    bluer: bluerThan(thing, lamp_nm),
    peak_nm: dye.emits_from_nm + STEP_NM * dye.emits.indexOf(Math.max(...dye.emits)),
  };
}

/** The engine's `ShirtByDay`: quanta leaving the cloth over those falling on it, every 5 nm from 380 to 700. */
export interface ShirtByDay {
  factors: number[];
  peak: number;
  peak_nm: number;
}

/** A white shirt with so much brightener, in daylight. */
export function byDay(strength: number): ShirtByDay {
  if (!(strength >= 0 && strength <= STRENGTH)) throw new Error(`the brightener's absorbance is 0 to ${STRENGTH}`);
  const dye = DYES.shirt;
  const at = (k: number) => LAMP_FROM_NM + STEP_NM * k;
  const falls = DAYLIGHT.map((power, k) => power * at(k));
  const taken = sum(falls.map((fall, k) => fall * swallowed("shirt", at(k), strength)));
  const all = sum(dye.emits);
  const factors: number[] = [];
  for (let nm = SHIRT_FROM_NM; nm <= SHIRT_TO_NM; nm += STEP_NM) {
    const own = (dye.emits[Math.round((nm - dye.emits_from_nm) / STEP_NM)] ?? 0) / all;
    const fall = falls[Math.round((nm - LAMP_FROM_NM) / STEP_NM)];
    factors.push(CLOTH * (1 - swallowed("shirt", nm, strength)) + (dye.yield_share * taken * own) / fall);
  }
  const peak = Math.max(...factors);
  return { factors, peak, peak_nm: SHIRT_FROM_NM + STEP_NM * factors.indexOf(peak) };
}
