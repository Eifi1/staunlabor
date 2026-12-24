/**
 * Seeing without light, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/electron_wave_microscope.py` — the finest detail of the light
 * microscope and of the electron microscope, the electron lens's two discs and its best opening, and
 * what is seen of seven things — held to it by `simulate.test.ts`.
 *
 * Why here: both pictures and the row of sizes follow the sliders at once. Closed forms, no route; a
 * change to the model is made in Python first. The electrons' wave is the single electrons' (`./electrons`).
 */

import { wavelengthPm } from "./electrons";

export type SpecimenKey = "hair" | "blood" | "bacterium" | "flu" | "mosaic" | "dna" | "atoms";
export type LensKey = "round" | "corrected";
export type Seen = "hidden" | "blurred" | "shape";

/** The engine's `Specimen`: what one wants to see and how much the drawn field spans, nm. */
interface Specimen {
  size_nm: number;
  field_nm: number;
}

export const RAYLEIGH = 0.61;
export const LIGHT_OPENING = 1.4;
export const LENSES: Record<LensKey, number> = { round: 1.2, corrected: 0.005 };
export const SMEAR = 0.35;
export const SHAPE = 3;
export const LIGHT_NM: readonly [number, number] = [380, 750];
export const KILOVOLTS: readonly [number, number] = [20, 400];
export const OPENING_MRAD: readonly [number, number] = [1, 40];

const thing = (size_nm: number, field_nm: number): Specimen => ({ size_nm, field_nm });

export const SPECIMENS: Record<SpecimenKey, Specimen> = {
  hair: thing(80_000, 160_000),
  blood: thing(7_200, 16_000),
  bacterium: thing(2_000, 4_000),
  flu: thing(100, 200),
  mosaic: thing(18, 150),
  dna: thing(2, 8),
  atoms: thing(0.142, 0.9),
};

/** The engine's `Look`: the thing, the light's colour, the voltage, the lens's opening and the lens. */
export interface Look {
  specimen: SpecimenKey;
  light_nm: number;
  kilovolts: number;
  opening_mrad: number;
  lens: LensKey;
}

/** The engine's `Image`. */
export interface Image {
  detail_nm: number;
  smear_nm: number;
  seen: Seen;
}

/** The engine's `LookFigures`. */
export interface LookFigures {
  light: Image;
  electrons: Image;
  wave_pm: number;
  shorter: number;
  spread_nm: number;
  error_nm: number;
  best_mrad: number;
  best_nm: number;
  finer: number;
}

export const isSpecimen = (key: string): key is SpecimenKey => Object.hasOwn(SPECIMENS, key);
export const isLens = (key: string): key is LensKey => Object.hasOwn(LENSES, key);

const within = (v: number, [lo, hi]: readonly [number, number]) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function checkLook(look: Look): void {
  if (!isSpecimen(look.specimen)) throw new Error(`the specimen is one of ${Object.keys(SPECIMENS).join(", ")}`);
  if (!isLens(look.lens)) throw new Error(`the lens is one of ${Object.keys(LENSES).join(", ")}`);
  if (!within(look.light_nm, LIGHT_NM)) throw new Error("visible light has 380 to 750 nm");
  if (!within(look.kilovolts, KILOVOLTS)) throw new Error("the voltage is 20 to 400 kV");
  if (!within(look.opening_mrad, OPENING_MRAD)) throw new Error("the lens is open 1 to 40 mrad");
}

function lightDetailNm(lightNm: number): number {
  return (RAYLEIGH * lightNm) / LIGHT_OPENING;
}

export function spreadNm(kilovolts: number, openingMrad: number): number {
  return (RAYLEIGH * wavelengthPm(1000 * kilovolts)) / openingMrad;
}

export function errorNm(lens: LensKey, openingMrad: number): number {
  return (LENSES[lens] * openingMrad ** 3) / 1000;
}

function detailNm(kilovolts: number, lens: LensKey, openingMrad: number): number {
  return Math.max(spreadNm(kilovolts, openingMrad), errorNm(lens, openingMrad));
}

export function bestMrad(kilovolts: number, lens: LensKey): number {
  return ((1000 * RAYLEIGH * wavelengthPm(1000 * kilovolts)) / LENSES[lens]) ** 0.25;
}

export function bestNm(kilovolts: number, lens: LensKey): number {
  return spreadNm(kilovolts, bestMrad(kilovolts, lens));
}

function seen(sizeNm: number, detail: number): Seen {
  const across = sizeNm / detail;
  return across < 1 ? "hidden" : across < SHAPE ? "blurred" : "shape";
}

const image = (sizeNm: number, detail: number): Image => ({
  detail_nm: detail,
  smear_nm: SMEAR * detail,
  seen: seen(sizeNm, detail),
});

export function figures(look: Look): LookFigures {
  checkLook(look);
  const size = SPECIMENS[look.specimen].size_nm;
  const light = lightDetailNm(look.light_nm);
  const electrons = detailNm(look.kilovolts, look.lens, look.opening_mrad);
  const wave = wavelengthPm(1000 * look.kilovolts);
  return {
    light: image(size, light),
    electrons: image(size, electrons),
    wave_pm: wave,
    shorter: (1000 * look.light_nm) / wave,
    spread_nm: spreadNm(look.kilovolts, look.opening_mrad),
    error_nm: errorNm(look.lens, look.opening_mrad),
    best_mrad: bestMrad(look.kilovolts, look.lens),
    best_nm: bestNm(look.kilovolts, look.lens),
    finer: light / electrons,
  };
}
