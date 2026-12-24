/**
 * The clip on the finger, in the browser: the engine's oximeter (`pulse_oximetry.py`), ported
 * function for function and held to it by `engine-cases.json` (`simulate.test.ts`). The page asks
 * this file, not a route. What the model is and what it leaves out stands in the engine's docstring.
 */

/** Haemoglobin's molar extinction coefficients, 1/(cm·mol/l): wavelength in nm, with oxygen, without. */
export const SPECTRUM: readonly (readonly [number, number, number])[] = [
  [620, 942, 6509.6],
  [640, 442, 4345.2],
  [660, 319.6, 3226.56],
  [680, 277.6, 2407.92],
  [700, 290, 1794.28],
  [720, 348, 1325.88],
  [740, 446, 1115.88],
  [760, 586, 1548.52],
  [780, 710, 1075.44],
  [800, 816, 761.72],
  [820, 916, 693.76],
  [840, 1022, 692.36],
  [860, 1092, 694.32],
  [880, 1154, 726.44],
  [900, 1198, 761.84],
  [920, 1224, 777.36],
  [940, 1214, 693.44],
  [960, 1186, 525.56],
  [980, 1128, 359.656],
  [1000, 1024, 206.784],
];
/** The clip's two colours, nm. */
export const RED_NM = 660;
export const INFRARED_NM = 940;
/** Whole blood's haemoglobin, g/l, and its molar mass, g/mol. */
const HB_G_L = 150;
const HB_G_MOL = 64_500;

/** The infrared light's way through the beating blood over the red light's. */
const PATHS = 0.65;
/** The calibration's straight line: the reading at R = 0 and what it loses for each 1 of R. */
const CALIBRATION = [1.1, 0.25] as const;
/** The share of the infrared light that comes through the finger between two beats. */
export const INFRARED_THROUGH = 0.05;
/** How much less loaded the veins' blood is than the arteries'. */
const VEINS_LESS = 0.25;
/** The share of a beat in which the arteries widen. */
const RISE = 0.2;

/** The bounds: the arteries' saturation, the beat's layer in mm, the red light that comes through, the veins' share. */
export const SATURATION = [0.7, 1] as const;
export const LAYER_MM = [0.02, 0.3] as const;
export const RED_THROUGH = [0.0001, 0.1] as const;
export const VEINS = [0, 0.5] as const;

export interface Finger {
  /** How much of the arteries' haemoglobin carries oxygen. */
  saturation: number;
  /** How much more blood the light passes at the height of a beat, mm on the red light's way. */
  layer_mm: number;
  /** The share of the red light that comes through between two beats. */
  red_through: number;
  /** The share of the beating blood that is the veins'. */
  veins: number;
}

export interface OximeterFigures {
  beating: number;
  red_swing: number;
  infrared_swing: number;
  ratio: number;
  calibrated: number;
  law: number;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => Number.isFinite(v) && v >= lo && v <= hi;

/** Throws what the engine's `Finger` refuses. */
function check(f: Finger): void {
  if (!within(f.saturation, SATURATION)) throw new RangeError("the arteries' blood is 70 to 100 % loaded");
  if (!within(f.layer_mm, LAYER_MM)) throw new RangeError("a beat brings 0.02 to 0.3 mm of blood");
  if (!within(f.red_through, RED_THROUGH)) throw new RangeError("0.01 to 10 % of the red light comes through");
  if (!within(f.veins, VEINS)) throw new RangeError("the veins have at most half of the beat");
}

/** Blood's extinction between loaded and empty at one of the table's wavelengths. */
export function extinction(nm: number, saturation: number): number {
  const row = SPECTRUM.find(([wavelength]) => wavelength === nm);
  if (!row) throw new RangeError("the table has every 20 nm from 620 to 1000");
  return saturation * row[1] + (1 - saturation) * row[2];
}

/** The saturation of the blood that beats: the arteries', mixed with the veins' share of it. */
const beating = (f: Finger) => f.saturation - f.veins * VEINS_LESS;

/** How much of the beat's layer is there, 0 to 1, over one beat from 0 to 1. */
export function beat(phase: number): number {
  const p = phase % 1;
  if (p < RISE) return (1 - Math.cos((Math.PI * p) / RISE)) / 2;
  return (1 + Math.cos((Math.PI * (p - RISE)) / (1 - RISE))) / 2;
}

/** The share of a lamp's light that reaches the detector with `filled` of the beat's layer there. */
export function light(f: Finger, nm: number, filled: number): number {
  check(f);
  if (nm !== RED_NM && nm !== INFRARED_NM) throw new RangeError("the clip has 660 and 940 nm");
  if (!within(filled, [0, 1])) throw new RangeError("the layer is there from none to all of it");
  const red = nm === RED_NM;
  const through = red ? f.red_through : INFRARED_THROUGH;
  const wayCm = (f.layer_mm / 10) * (red ? 1 : PATHS) * filled;
  return through * 10 ** (-((extinction(nm, beating(f)) * HB_G_L) / HB_G_MOL) * wayCm);
}

/** How far the beat dims this colour, `ln(I₀/I)`. */
const swing = (f: Finger, nm: number) => Math.log(light(f, nm, 0) / light(f, nm, 1));

/** The saturation a calibrated device reads from `R`. */
export const byCalibration = (r: number) => CALIBRATION[0] - CALIBRATION[1] * r;

/** The law solved for the saturation, `paths` the infrared light's way over the red light's. */
export function byLaw(r: number, paths = 1): number {
  const [redLoaded, redEmpty] = [extinction(RED_NM, 1), extinction(RED_NM, 0)];
  const [irLoaded, irEmpty] = [extinction(INFRARED_NM, 1), extinction(INFRARED_NM, 0)];
  return (redEmpty - r * paths * irEmpty) / (redEmpty - redLoaded + r * paths * (irLoaded - irEmpty));
}

/** The page's numbers for one finger. */
export function figures(f: Finger): OximeterFigures {
  const [red, infrared] = [swing(f, RED_NM), swing(f, INFRARED_NM)];
  const ratio = red / infrared;
  return {
    beating: beating(f),
    red_swing: red,
    infrared_swing: infrared,
    ratio,
    calibrated: byCalibration(ratio),
    law: byLaw(ratio),
  };
}
