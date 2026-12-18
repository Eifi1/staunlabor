/**
 * The talking tubes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/vowel_tubes.py` — the speed of sound,
 * the page's tubes (straight, Arai's plates, Story's MRI tract), the tube's
 * chain of lossless sections with the open end's plug of air, its formants by
 * a scan and halving, Klatt's source, resonances and radiation, the buzz's
 * harmonics after the tube, the narrowed tube of the trick and Hillenbrand's
 * vowel chart — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the tube's sections, its length, the air's
 * temperature and the buzz's pitch, and the formants, the spectrum and the
 * sound follow at once. Closed forms and a scan, no time loop. There is no
 * route; a change is made in Python first. Not ported: the page's start (the
 * tube, the air, the pitch, the end), which comes with the defaults.
 */

export const SOUND_0C_M_S = 331.3;
export const KELVIN_0C = 273.15;
export const END_SHARE = 0.6133;
export const TOP_HZ = 5000.0;
export const SCAN_HZ = 5.0;
export const BANDWIDTHS_HZ = [50.0, 70.0, 110.0, 250.0, 200.0, 1000.0];
export const SOURCE_WIDTH_HZ = 100.0;

export const VOWELS = ["a", "e", "i", "o", "u"] as const;
export const KINDS = ["straight", "plates", "mri"] as const;
export const GROUPS = ["men", "women", "children"] as const;
export type Vowel = (typeof VOWELS)[number];
export type Kind = (typeof KINDS)[number];
export type Group = (typeof GROUPS)[number];

export const STRAIGHT_LENGTH_M = 0.175;
export const STRAIGHT_DIAMETER_MM = 20.0;
export const STRAIGHT_SECTIONS = 16;

/** Arai (2007), Table 1: the holes' diameters in mm, numbered from the lips. */
export const PLATES_MM: Record<Vowel, number[]> = {
  i: [24, 14, 12, 10, 10, 10, 16, 24, 32, 32, 32, 32, 32, 32, 12, 12],
  e: [24, 22, 22, 20, 18, 16, 16, 18, 24, 28, 30, 30, 30, 30, 12, 12],
  a: [32, 28, 30, 34, 38, 38, 34, 30, 26, 20, 14, 12, 16, 26, 12, 12],
  o: [14, 22, 26, 32, 38, 38, 34, 28, 22, 16, 14, 16, 22, 30, 12, 12],
  u: [16, 14, 20, 22, 24, 26, 22, 14, 18, 26, 30, 30, 30, 30, 12, 12],
};
export const PLATE_M = 0.01;

/** Story (2008), Table I: 44 areas in cm², glottis to lips. */
export const MRI_CM2: Record<Vowel, number[]> = {
  a: [
    0.56, 0.62, 0.66, 0.78, 0.97, 1.16, 1.12, 0.82, 0.55, 0.45, 0.37, 0.29, 0.21, 0.15, 0.16, 0.25, 0.34, 0.43, 0.54,
    0.61, 0.67, 0.98, 1.76, 2.75, 3.52, 4.08, 4.74, 5.61, 6.6, 7.61, 8.48, 9.06, 9.29, 9.26, 9.06, 8.64, 7.91, 6.98,
    6.02, 5.13, 4.55, 4.52, 4.71, 4.72,
  ],
  e: [
    0.29, 0.26, 0.3, 0.4, 0.55, 0.74, 0.99, 1.09, 0.9, 0.69, 0.77, 1.31, 2.13, 2.74, 3.03, 3.23, 3.33, 3.27, 3.09, 2.84,
    2.66, 2.46, 2.14, 1.79, 1.44, 1.17, 1, 0.88, 0.8, 0.81, 0.85, 0.84, 0.86, 0.96, 1.18, 1.35, 1.48, 1.62, 1.49, 1.29,
    1.24, 1.17, 1.04, 0.95,
  ],
  i: [
    0.51, 0.59, 0.62, 0.72, 1.24, 2.3, 3.3, 3.59, 3.22, 2.86, 3, 3.61, 4.39, 4.95, 5.17, 5.16, 5.18, 5.26, 5.2, 5.02,
    4.71, 4.13, 3.43, 2.83, 2.32, 1.83, 1.46, 1.23, 1.08, 0.94, 0.8, 0.67, 0.55, 0.46, 0.4, 0.36, 0.35, 0.35, 0.38,
    0.51, 0.74, 0.92, 0.96, 0.91,
  ],
  o: [
    0.38, 0.45, 0.57, 0.77, 1.31, 1.92, 1.74, 1.11, 0.75, 0.59, 0.57, 0.68, 0.73, 0.67, 0.58, 0.49, 0.44, 0.42, 0.49,
    0.53, 0.38, 0.3, 0.45, 0.61, 0.71, 0.79, 0.86, 1.01, 1.41, 2.09, 3, 4.1, 5.16, 6.22, 7.34, 8.15, 8.61, 8.37, 6.76,
    4.37, 2.3, 1.06, 0.58, 0.47,
  ],
  u: [
    0.54, 0.61, 0.66, 0.75, 1.13, 1.99, 2.83, 2.9, 2.52, 2.4, 2.83, 3.56, 3.99, 3.89, 3.5, 3.04, 2.64, 2.44, 2.31, 2.07,
    1.8, 1.52, 1.14, 0.74, 0.42, 0.22, 0.14, 0.2, 0.47, 0.89, 1.15, 1.42, 2.17, 3.04, 3.69, 4.7, 5.74, 5.41, 3.82, 2.34,
    1.35, 0.65, 0.29, 0.16,
  ],
};
export const MRI_LENGTH_CM: Record<Vowel, number> = { a: 17.09, e: 16.98, i: 16.9, o: 18.33, u: 19.59 };

/** Hillenbrand et al. (1995), `vowdata.ds`: F1's mean and standard deviation,
 *  then F2's, Hz. */
export const CHART: Record<Vowel, Record<Group, [number, number, number, number]>> = {
  a: {
    men: [756.489, 62.285, 1308.933, 111.015],
    women: [921.125, 96.743, 1525.83, 124.963],
    children: [991.913, 129.108, 1688.932, 163.325],
  },
  e: {
    men: [476.089, 40.962, 2089.867, 139.597],
    women: [535.479, 62.951, 2525.625, 154.479],
    children: [565.043, 60.245, 2649.37, 163.362],
  },
  i: {
    men: [342.689, 28.231, 2322.778, 136.311],
    women: [437.25, 40.621, 2761.313, 147.44],
    children: [452.152, 44.813, 3081.674, 191.268],
  },
  o: {
    men: [497.733, 42.636, 910.356, 98.147],
    women: [555.458, 80.599, 1035.521, 122.557],
    children: [598.913, 65.35, 1139.955, 158.288],
  },
  u: {
    men: [379.667, 33.261, 992.244, 113.286],
    women: [459.667, 38.679, 1105.521, 205.257],
    children: [492.674, 44.85, 1403.933, 334.608],
  },
};

export const NARROW_SECTIONS = 35;
export const NARROW_CM2 = 0.3;
export const NARROW_SPAN = 6;
export const NARROW_CENTRES_CM = Array.from({ length: 30 }, (_, i) => 1.5 + 0.5 * i);

export const MOST_SECTIONS = 64;
export const AREA_CM2 = [0.05, 20.0];
export const LENGTH_M = [0.05, 0.3];
export const CELSIUS = [-30.0, 60.0];
export const PITCH = [50.0, 500.0];
export const TEMPERATURE_C = 20.0;

/** The engine's `Tube`: the cross-sections, the reed's first, and the length. */
export interface Tube {
  areas_cm2: number[];
  length_m: number;
}

/** The engine's `VowelFigures`. */
export interface VowelFigures {
  speed_m_s: number;
  length_m: number;
  end_m: number;
  quarter_hz: number;
  formants_hz: number[];
}

/** A tube, refused as the engine's `Tube` refuses it. */
export function makeTube(areas_cm2: number[], length_m: number): Tube {
  if (areas_cm2.length < 1 || areas_cm2.length > MOST_SECTIONS) {
    throw new Error(`a tube has 1 to ${MOST_SECTIONS} sections`);
  }
  if (!areas_cm2.every((a) => Number.isFinite(a) && a >= AREA_CM2[0] && a <= AREA_CM2[1])) {
    throw new Error("each section is 0.05 to 20 cm² across");
  }
  if (!(Number.isFinite(length_m) && length_m >= LENGTH_M[0] && length_m <= LENGTH_M[1])) {
    throw new Error("a tube is 5 to 30 cm long");
  }
  return { areas_cm2: [...areas_cm2], length_m };
}

const circleCm2 = (diameterMm: number) => Math.PI * (diameterMm / 20) ** 2;

/** The page's tubes: straight, Arai's plates or Story's MRI tract for `vowel`. */
export function preset(kind: Kind, vowel: Vowel): Tube {
  if (!KINDS.includes(kind)) throw new Error("a tube is straight, plates or mri");
  if (!VOWELS.includes(vowel)) throw new Error("a vowel is a, e, i, o or u");
  if (kind === "straight") {
    return makeTube(new Array<number>(STRAIGHT_SECTIONS).fill(circleCm2(STRAIGHT_DIAMETER_MM)), STRAIGHT_LENGTH_M);
  }
  if (kind === "plates") {
    const holes = PLATES_MM[vowel];
    return makeTube([...holes].reverse().map(circleCm2), PLATE_M * holes.length);
  }
  return makeTube(MRI_CM2[vowel], MRI_LENGTH_CM[vowel] / 100);
}

/** `331.3·√(1 + θ/273.15)`. */
export function speedOfSoundMS(celsius: number): number {
  if (!(Number.isFinite(celsius) && celsius >= CELSIUS[0] && celsius <= CELSIUS[1])) {
    throw new Error("the air is −30 to 60 °C");
  }
  return SOUND_0C_M_S * Math.sqrt(1 + celsius / KELVIN_0C);
}

/** `δ = 0.6133·r` of the open end. */
export function endCorrectionM(tube: Tube): number {
  return END_SHARE * Math.sqrt((tube.areas_cm2[tube.areas_cm2.length - 1] * 1e-4) / Math.PI);
}

function soundOk(soundMS: number): void {
  if (!(Number.isFinite(soundMS) && soundMS >= 100 && soundMS <= 1000)) {
    throw new Error("sound runs at 100 to 1000 m/s");
  }
}

/** `D = M₂₂ + M₂₁·Z`: the reed's volume velocity over the lips'. */
export function denominator(tube: Tube, frequencyHz: number, soundMS: number, corrected: boolean): number {
  soundOk(soundMS);
  if (!(Number.isFinite(frequencyHz) && frequencyHz >= 0)) throw new Error("a frequency is naught or more");
  const k = (2 * Math.PI * frequencyHz) / soundMS;
  const turn = (k * tube.length_m) / tube.areas_cm2.length;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  let a = 1.0;
  let b = 0.0;
  let c = 0.0;
  let d = 1.0;
  for (const area of tube.areas_cm2) {
    [a, b, c, d] = [
      a * cos - b * area * sin,
      (a * sin) / area + b * cos,
      c * cos + d * area * sin,
      d * cos - (c * sin) / area,
    ];
  }
  const ends = tube.areas_cm2;
  const load = corrected ? (k * endCorrectionM(tube)) / ends[ends.length - 1] : 0.0;
  return d - c * load;
}

function halved(tube: Tube, soundMS: number, corrected: boolean, lo: number, hi: number, atLo: number): number {
  for (;;) {
    const mid = 0.5 * (lo + hi);
    if (mid <= lo || mid >= hi) return mid;
    const value = denominator(tube, mid, soundMS, corrected);
    if (value === 0) return mid;
    if (value > 0 === atLo > 0) {
      lo = mid;
      atLo = value;
    } else {
      hi = mid;
    }
  }
}

/** Every zero of `denominator` up to `TOP_HZ`, lowest first. */
export function formantsHz(tube: Tube, soundMS: number, corrected: boolean): number[] {
  const found: number[] = [];
  let before = 1.0;
  const steps = Math.floor(TOP_HZ / SCAN_HZ);
  for (let step = 1; step <= steps; step++) {
    const f = step * SCAN_HZ;
    const after = denominator(tube, f, soundMS, corrected);
    if (after > 0 !== before > 0) found.push(halved(tube, soundMS, corrected, f - SCAN_HZ, f, before));
    before = after;
  }
  return found;
}

/** `(2n − 1)·c/(4L)`: a straight tube's resonances, its end ideal. */
export function quarterWaveHz(lengthM: number, soundMS: number, n = 1): number {
  soundOk(soundMS);
  if (!Number.isInteger(n) || n < 1) throw new Error("a resonance is counted from 1");
  return ((2 * n - 1) * soundMS) / (4 * lengthM);
}

function frequencyOk(f: number): void {
  if (!(Number.isFinite(f) && f >= 0 && f <= 2 * TOP_HZ)) throw new Error(`a frequency is 0 to ${2 * TOP_HZ} Hz here`);
}

/** Klatt's voicing source, `1/(1 + (2f/B_G)²)`. */
export function sourceLevel(f: number): number {
  frequencyOk(f);
  return 1 / (1 + ((2 * f) / SOURCE_WIDTH_HZ) ** 2);
}

/** The `n`-th formant's width, Klatt's default. */
export function bandwidthHz(n: number): number {
  if (!Number.isInteger(n) || n < 1) throw new Error("a formant is counted from 1");
  return BANDWIDTHS_HZ[Math.min(n, BANDWIDTHS_HZ.length) - 1];
}

/** `|T(f)|`, Klatt's eq. (6a): 1 at 0 Hz. */
export function transfer(f: number, formants: readonly number[]): number {
  frequencyOk(f);
  const w = 2 * Math.PI * f;
  let out = 1.0;
  formants.forEach((formant, i) => {
    if (!(Number.isFinite(formant) && formant > 0)) throw new Error("a formant lies above naught");
    const sigma = Math.PI * bandwidthHz(i + 1);
    const wn = 2 * Math.PI * formant;
    out *= (sigma * sigma + wn * wn) / (Math.hypot(sigma, w + wn) * Math.hypot(sigma, w - wn));
  });
  return out;
}

/** `S(f)·T(f)·R(f)`, `R = f/1 kHz`. */
export function level(f: number, formants: readonly number[]): number {
  return (sourceLevel(f) * transfer(f, formants) * f) / 1000;
}

/** The buzz's harmonics up to `TOP_HZ` after the tube, each over the loudest. */
export function harmonics(pitchHz: number, formants: readonly number[]): number[] {
  if (!(Number.isFinite(pitchHz) && pitchHz >= PITCH[0] && pitchHz <= PITCH[1])) {
    throw new Error("the buzz is 50 to 500 Hz");
  }
  const count = Math.floor(TOP_HZ / pitchHz);
  const levels = Array.from({ length: count }, (_, i) => level((i + 1) * pitchHz, formants));
  const loudest = Math.max(...levels);
  return levels.map((v) => v / loudest);
}

/** The trick's tube: the straight one with 3 cm round `centreCm` narrowed. */
export function narrowed(centreCm: number): Tube {
  const pieceCm = (STRAIGHT_LENGTH_M * 100) / NARROW_SECTIONS;
  const half = (NARROW_SPAN * pieceCm) / 2;
  if (!(Number.isFinite(centreCm) && centreCm >= half && centreCm <= STRAIGHT_LENGTH_M * 100 - half)) {
    throw new Error("the narrow part lies within the tube");
  }
  const wide = circleCm2(STRAIGHT_DIAMETER_MM);
  const areas = Array.from({ length: NARROW_SECTIONS }, (_, i) =>
    Math.abs((i + 0.5) * pieceCm - centreCm) < half ? NARROW_CM2 : wide,
  );
  return makeTube(areas, STRAIGHT_LENGTH_M);
}

/** At each of `NARROW_CENTRES_CM`, the narrowed tube's lowest three formants. */
export function nomogram(): [number, number, number, number][] {
  const c = speedOfSoundMS(TEMPERATURE_C);
  return NARROW_CENTRES_CM.map((centre) => {
    const [f1, f2, f3] = formantsHz(narrowed(centre), c, true);
    return [centre, f1, f2, f3];
  });
}

/** The page's numbers for `tube` in air at `celsius`. */
export function figures(tube: Tube, celsius: number, corrected: boolean): VowelFigures {
  const c = speedOfSoundMS(celsius);
  return {
    speed_m_s: c,
    length_m: tube.length_m,
    end_m: corrected ? endCorrectionM(tube) : 0.0,
    quarter_hz: quarterWaveHz(tube.length_m, c),
    formants_hz: formantsHz(tube, c, corrected),
  };
}
