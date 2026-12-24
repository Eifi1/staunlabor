/**
 * Red cabbage, blue cabbage, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/natural_indicator.py` (the four forms'
 * shares, what they swallow, the glass's colour and its word, the liquids'
 * pH), held to it by `simulate.test.ts`.
 *
 * Why here: the colour follows the slider and the run frame by frame, and the
 * charts draw the shares and the light at a hundred places. A change to the
 * model is made in Python first.
 */

import { WAVELENGTHS_NM, lamp, onScreen, seen, type Rgb } from "./colour";

/** The engine's `Form`: a band's place, height and half widths to the red and the blue side. */
export interface Form {
  peak_nm: number;
  height: number;
  to_red: number;
  to_blue: number;
}

export const FORM_NAMES = ["red", "purple", "blue", "yellow"] as const;
export type FormName = (typeof FORM_NAMES)[number];
/** The names of the glass's colours. */
export type ColourWord = "red" | "yellow" | "green" | "turquoise" | "blue" | "purple";

export const PKAS = [4.0, 7.15, 10.7] as const;
export const FORMS: Record<FormName, Form> = {
  red: { peak_nm: 520.0, height: 20_000.0, to_red: 1500.0, to_blue: 3500.0 },
  purple: { peak_nm: 545.0, height: 13_000.0, to_red: 1800.0, to_blue: 2500.0 },
  blue: { peak_nm: 608.0, height: 42_000.0, to_red: 1800.0, to_blue: 1800.0 },
  yellow: { peak_nm: 378.0, height: 15_000.0, to_red: 3500.0, to_blue: 3500.0 },
};
export const GLASS_CM = 5.0;
export const LAMP_K = 6500.0;
export const KW = 1e-14;
export const CARBONIC = [4.3e-7, 4.7e-11] as const;
export const WASHING_G_L = 10.0;
export const WASHING_G_MOL = 105.99;
export const PHS = [0.0, 14.0] as const;
export const STRENGTHS = [5.0, 40.0] as const;
export const TOLD_NM = [430.0, 530.0, 620.0] as const;
export const VISIBLE_NM = [380, 700] as const;
export const WORDS: readonly (readonly [number, ColourWord])[] = [
  [30.0, "red"],
  [75.0, "yellow"],
  [165.0, "green"],
  [200.0, "turquoise"],
  [255.0, "blue"],
  [325.0, "purple"],
  [360.0, "red"],
];

function bakingSodaPh(): number {
  return -Math.log10(CARBONIC[0] * CARBONIC[1]) / 2;
}

function washingSodaPh(): number {
  const kb = KW / CARBONIC[1];
  const c = WASHING_G_L / WASHING_G_MOL;
  const x = (Math.sqrt(kb * kb + 4 * kb * c) - kb) / 2;
  return -Math.log10(KW / x);
}

export const LIQUIDS = {
  lemon: 2.2,
  vinegar: 2.5,
  water: 7.0,
  sea: 7.95,
  baking: bakingSodaPh(),
  ammonia: 11.25,
  washing: washingSodaPh(),
  lye: 14.0,
};

/** The engine's `Setup`: the glass's pH, and the dye in it, µmol/L. */
export interface Setup {
  ph: number;
  strength_umol_l: number;
}

/** The engine's `CabbageFigures`. */
export interface CabbageFigures {
  shares: number[];
  colour: Rgb;
  hue_deg: number;
  word: ColourWord;
  most_nm: number;
  passes: number[];
}

const between = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!between(s.ph, PHS)) throw new Error(`the pH is ${PHS[0]} to ${PHS[1]}`);
  if (!between(s.strength_umol_l, STRENGTHS)) {
    throw new Error(`the glass holds ${STRENGTHS[0]} to ${STRENGTHS[1]} µmol/L of dye`);
  }
}

/** Every form's share at `ph`, in the order of `FORM_NAMES`. */
export function shares(ph: number): number[] {
  const amounts = [1.0];
  for (const pka of PKAS) amounts.push(amounts[amounts.length - 1] * 10 ** (ph - pka));
  const whole = amounts.reduce((sum, amount) => sum + amount, 0);
  return amounts.map((amount) => amount / whole);
}

function swallows(form: Form, nm: number): number {
  const away = 1e7 / nm - 1e7 / form.peak_nm;
  return form.height * 2 ** -((away / (away > 0 ? form.to_blue : form.to_red)) ** 2);
}

/** The powers of ten by which a glass with so much of each form weakens light of `nm`. */
export function absorbance(parts: readonly number[], strength: number, nm: number): number {
  const mixed = FORM_NAMES.reduce((sum, name, i) => sum + parts[i] * swallows(FORMS[name], nm), 0);
  return strength * 1e-6 * GLASS_CM * mixed;
}

const DAYLIGHT = lamp(LAMP_K);

/** Daylight's colour on the screen behind a glass with so much of each form in it. */
export function colour(parts: readonly number[], strength: number): Rgb {
  const passed = WAVELENGTHS_NM.map((nm) => 10 ** -absorbance(parts, strength, nm));
  return onScreen(seen(DAYLIGHT, passed));
}

/** A screen colour's place on the colour circle, in degrees (Python's `colorsys.rgb_to_hls`). */
function hueDeg([r, g, b]: Rgb): number {
  const most = Math.max(r, g, b);
  const span = most - Math.min(r, g, b);
  if (span === 0) return 0;
  const sixth = most === r ? (g - b) / span : most === g ? 2 + (b - r) / span : 4 + (r - g) / span;
  return 60 * ((sixth + 6) % 6);
}

function word(hue: number): ColourWord {
  return (WORDS.find(([end]) => hue <= end) ?? WORDS[WORDS.length - 1])[1];
}

function mostSwallowed(parts: readonly number[]): number {
  let best = VISIBLE_NM[0] as number;
  for (let nm = best + 1; nm <= VISIBLE_NM[1]; nm++) {
    if (absorbance(parts, 1.0, nm) > absorbance(parts, 1.0, best)) best = nm;
  }
  return best;
}

/** Everything the page says about one glass. */
export function figures(setup: Setup): CabbageFigures {
  checkSetup(setup);
  const parts = shares(setup.ph);
  const shown = colour(parts, setup.strength_umol_l);
  const hue = hueDeg(shown);
  return {
    shares: parts,
    colour: shown,
    hue_deg: hue,
    word: word(hue),
    most_nm: mostSwallowed(parts),
    passes: TOLD_NM.map((nm) => 10 ** -absorbance(parts, setup.strength_umol_l, nm)),
  };
}
