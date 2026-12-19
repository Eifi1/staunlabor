/**
 * The rings under the lens, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/newton_rings.py` — the gap under a
 * lens or a flat with its hollow, Fresnel's two reflections added as the Airy
 * distribution, the light from above or below, the sodium lamp's two lines, one
 * colour or daylight through the colour port, the fringes' contrast, the dark
 * rings and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the picture is the light at every point of the view, redrawn as
 * the reader moves a slider. Closed forms, no time loop. Not ported: the
 * exhibit's start, which the page takes from the defaults. A change to the
 * model is made in Python first.
 */

import { lamp, linearRgb, matching, seen, tristimulus, WAVELENGTHS_NM, type Rgb } from "./colour";

export const D2_NM = 588.995;
export const D1_NM = 589.592;
export const D2_WEIGHT = 1000.0;
export const D1_WEIGHT = 500.0;
export const HENE_NM = 632.8;
export const DAYLIGHT_K = 5778.0;
export const INDEX = { air: 1.0, water: 1.333, oil: 1.538, crown: 1.52, flint: 1.61 } as const;
export const LENS_GLASS = "crown";
export const FLAT_EDGE_M = 0.02;
export const HOLLOW_AT_M = 0.002;
export const HOLLOW_WIDTH_M = 0.001;
export const TENTH = 10;
export const LIGHTS = ["sodium", "mono", "white"] as const;
export const GLASSES = ["lens", "flat"] as const;
export const GAPS = ["air", "water", "oil"] as const;
export const PLATES = ["crown", "flint"] as const;
export const SIDES = ["above", "below"] as const;
/** Daylight's steps, nm (the colour port's). */
const STEP_NM = 5.0;

export type Light = (typeof LIGHTS)[number];
export type Glass = (typeof GLASSES)[number];
export type Gap = (typeof GAPS)[number];
export type Plate = (typeof PLATES)[number];
export type Side = (typeof SIDES)[number];

/** The engine's `Rings`. */
export interface Rings {
  light: Light;
  mono_nm: number;
  glass: Glass;
  radius_m: number;
  wedge_um_cm: number;
  gap: Gap;
  plate: Plate;
  hollow_um: number;
  seen: Side;
  field_mm: number;
}

/** The engine's `RingsFigures`. */
export interface RingsFigures {
  centre_dark: boolean;
  centre_pct: number;
  low_pct: number;
  high_pct: number;
  contrast: number;
  edge_contrast: number;
  mean_nm: number | null;
  step_nm: number | null;
  first_mm: number | null;
  tenth_mm: number | null;
  rings_in_view: number | null;
  edge_gap_um: number;
  spacing_mm: number | null;
  hollow_rings: number | null;
  washout_rings: number | null;
  beat_rings: number | null;
  washout_mm: number | null;
}

/** Daylight's spectrum, its own white, and each step's weight in the eye's brightness, once. */
const DAYLIGHT = lamp(DAYLIGHT_K);
const DAYLIGHT_WHITE: Rgb = linearRgb(tristimulus(DAYLIGHT));
const DAYLIGHT_LINES: [number, number][] = WAVELENGTHS_NM.map((nm, k) => [nm, DAYLIGHT[k] * matching(nm)[1]]);

const finite = (x: number) => Number.isFinite(x);

function choice(value: string, allowed: readonly string[], what: string): void {
  if (!allowed.includes(value)) throw new Error(`${what} is one of ${allowed.join(", ")}`);
}

function within(value: number, lo: number, hi: number, message: string): void {
  if (!(finite(value) && value >= lo && value <= hi)) throw new Error(message);
}

/** The engine's `Rings.__post_init__`: the same bounds, the same refusals. */
export function checkRings(r: Rings): void {
  choice(r.light, LIGHTS, "the light");
  choice(r.glass, GLASSES, "the glass on the plate");
  choice(r.gap, GAPS, "the gap's filling");
  choice(r.plate, PLATES, "the plate's glass");
  choice(r.seen, SIDES, "the side seen from");
  within(r.mono_nm, 380, 780, "one colour's light is 380 to 780 nm");
  within(r.radius_m, 0.1, 100, "the lens's radius is 0.1 to 100 m");
  within(r.wedge_um_cm, 0, 100, "the flat's wedge rises naught to 100 µm a centimetre");
  within(r.hollow_um, 0, 10, "the hollow is naught to 10 µm deep");
  within(r.field_mm, 0.1, 50, "the view reaches 0.1 to 50 mm from the middle");
}

export function gapIndex(r: Rings): number {
  return INDEX[r.gap];
}

export function amplitudes(r: Rings): [number, number] {
  const lens = INDEX[LENS_GLASS];
  const gap = gapIndex(r);
  const plate = INDEX[r.plate];
  return [(lens - gap) / (lens + gap), (gap - plate) / (gap + plate)];
}

export function reflectance(r1: number, r2: number, phase: number, fade = 1.0): number {
  const c = 2 * r1 * r2 * Math.cos(phase) * fade;
  return (r1 * r1 + r2 * r2 + c) / (1 + r1 * r1 * r2 * r2 + c);
}

export function bandNm(r: Rings): number {
  return r.light === "white" ? STEP_NM : 0.0;
}

export function fading(r: Rings, gapM: number, nm: number): number {
  const half = (2 * Math.PI * gapIndex(r) * gapM * bandNm(r) * 1e-9) / (nm * 1e-9) ** 2;
  return half === 0 ? 1.0 : Math.sin(half) / half;
}

export function share(r: Rings, gapM: number, nm: number): number {
  if (!(finite(gapM) && gapM >= 0)) throw new Error("a gap is naught or more");
  const [r1, r2] = amplitudes(r);
  const phase = (4 * Math.PI * gapIndex(r) * gapM) / (nm * 1e-9);
  const back = reflectance(r1, r2, phase, fading(r, gapM, nm));
  return r.seen === "above" ? back : 1 - back;
}

export function extremes(r: Rings): [number, number] {
  const [r1, r2] = amplitudes(r);
  let ends = [reflectance(r1, r2, 0.0), reflectance(r1, r2, Math.PI)];
  if (r.seen === "below") ends = [1 - ends[0], 1 - ends[1]];
  return [Math.min(...ends), Math.max(...ends)];
}

export function centreDark(r: Rings): boolean {
  const [low, high] = extremes(r);
  return share(r, 0.0, D2_NM) < (low + high) / 2;
}

export function lines(r: Rings): [number, number][] {
  if (r.light === "sodium") {
    return [
      [D2_NM, D2_WEIGHT],
      [D1_NM, D1_WEIGHT],
    ];
  }
  if (r.light === "mono") return [[r.mono_nm, 1.0]];
  return DAYLIGHT_LINES;
}

export function meanNm(r: Rings): number | null {
  if (r.light === "white") return null;
  if (r.light === "sodium") return (D2_NM + D1_NM) / 2;
  return r.mono_nm;
}

export function stepNm(r: Rings): number | null {
  const nm = meanNm(r);
  return nm === null ? null : nm / (2 * gapIndex(r));
}

export function hollowM(r: Rings, xM: number, yM: number): number {
  const d2 = ((xM - HOLLOW_AT_M) ** 2 + yM * yM) / HOLLOW_WIDTH_M ** 2;
  return r.hollow_um * 1e-6 * Math.exp(-d2);
}

export function gapM(r: Rings, xM: number, yM: number): number {
  const upper =
    r.glass === "lens"
      ? (xM * xM + yM * yM) / (2 * r.radius_m)
      : r.wedge_um_cm * 1e-4 * Math.max(0.0, xM + FLAT_EDGE_M);
  return upper + hollowM(r, xM, yM);
}

export function darkGapM(r: Rings, m: number): number {
  const step = stepNm(r);
  if (step === null) throw new Error("white light's rings are coloured, not dark");
  if (!Number.isInteger(m) || m < 0) throw new Error("a ring is counted naught or more");
  const order = centreDark(r) ? m : m - 0.5;
  if (order < 0) throw new Error("a bright middle has no naught-th dark ring");
  return order * step * 1e-9;
}

export function ringRadiusM(r: Rings, m: number): number {
  if (r.glass !== "lens") throw new Error("only a lens makes rings");
  return Math.sqrt(2 * r.radius_m * darkGapM(r, m));
}

export function visibility(r: Rings, pathM: number): number {
  if (!(finite(pathM) && pathM >= 0)) throw new Error("a path difference is naught or more");
  const [low, high] = extremes(r);
  const gap = pathM / (2 * gapIndex(r));
  let re = 0;
  let im = 0;
  let total = 0;
  for (const [nm, w] of lines(r)) {
    const a = (2 * Math.PI * pathM) / (nm * 1e-9);
    const f = w * fading(r, gap, nm);
    re += f * Math.cos(a);
    im += f * Math.sin(a);
    total += w;
  }
  return (((high - low) / (high + low)) * Math.hypot(re, im)) / total;
}

export function beatRings(): number {
  return (D1_NM + D2_NM) / 2 / (D1_NM - D2_NM);
}

export function washoutPathM(): number {
  return 1 / (2 * (1 / (D2_NM * 1e-9) - 1 / (D1_NM * 1e-9)));
}

export function lineColour(nm: number): Rgb {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return [rgb[0] / top, rgb[1] / top, rgb[2] / top];
}

export function colour(r: Rings, gap: number): Rgb {
  const [, high] = extremes(r);
  if (r.light === "white") {
    return seen(
      DAYLIGHT,
      WAVELENGTHS_NM.map((nm) => share(r, gap, nm) / high),
      DAYLIGHT_WHITE,
    );
  }
  let light = 0;
  let total = 0;
  for (const [nm, w] of lines(r)) {
    light += w * share(r, gap, nm);
    total += w;
  }
  const shade = light / (high * total);
  const [cr, cg, cb] = lineColour(meanNm(r) ?? D2_NM);
  return [cr * shade, cg * shade, cb * shade];
}

/** The least and greatest gap across the view, the hollow left out. */
export function spanM(r: Rings): [number, number] {
  const field = r.field_mm * 1e-3;
  if (r.glass === "lens") return [0.0, (field * field) / (2 * r.radius_m)];
  const rise = r.wedge_um_cm * 1e-4;
  return [rise * Math.max(0.0, FLAT_EDGE_M - field), rise * (FLAT_EDGE_M + field)];
}

export function darkRingsBetween(r: Rings, lowM: number, highM: number): number {
  const step = stepNm(r);
  if (step === null) throw new Error("white light's rings are coloured, not dark");
  if (!(finite(lowM) && finite(highM) && lowM >= 0 && lowM <= highM)) {
    throw new Error("a span of gaps runs up from naught");
  }
  const shift = centreDark(r) ? 0.0 : 0.5;
  const unit = step * 1e-9;
  return Math.floor(highM / unit + shift) - Math.floor(lowM / unit + shift);
}

function lensFigures(r: Rings): [number | null, number | null, number | null] {
  if (r.glass !== "lens" || r.light === "white") return [null, null, null];
  let washout: number | null = null;
  if (r.light === "sodium") {
    washout = Math.sqrt((2 * r.radius_m * washoutPathM()) / (2 * gapIndex(r))) * 1e3;
  }
  return [ringRadiusM(r, 1) * 1e3, ringRadiusM(r, TENTH) * 1e3, washout];
}

export function figures(r: Rings): RingsFigures {
  checkRings(r);
  const [low, high] = extremes(r);
  const step = stepNm(r);
  const span = spanM(r);
  const [first, tenth, washout] = lensFigures(r);
  const rise = r.wedge_um_cm * 1e-4;
  const sodium = r.light === "sodium";
  return {
    centre_dark: centreDark(r),
    centre_pct: 100 * share(r, 0.0, D2_NM),
    low_pct: 100 * low,
    high_pct: 100 * high,
    contrast: (high - low) / (high + low),
    edge_contrast: visibility(r, 2 * gapIndex(r) * span[1]),
    mean_nm: meanNm(r),
    step_nm: step,
    first_mm: first,
    tenth_mm: tenth,
    rings_in_view: step === null ? null : darkRingsBetween(r, span[0], span[1]),
    edge_gap_um: span[1] * 1e6,
    spacing_mm: step !== null && r.glass === "flat" && rise > 0 ? (step * 1e-6) / rise : null,
    hollow_rings: step === null ? null : (r.hollow_um * 1e3) / step,
    washout_rings: sodium ? washoutPathM() / (((D2_NM + D1_NM) / 2) * 1e-9) : null,
    beat_rings: sodium ? beatRings() : null,
    washout_mm: washout,
  };
}
