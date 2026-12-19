/**
 * The bottle organ, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/helmholtz.py` — Helmholtz's formula
 * with the neck's end corrections, the page's tone with the neck as a pipe
 * closed by the body's air (`x·tan x = A·L′/V`), the water for a tone and for
 * the scale's eight bottles by halving, where the formula fails, the notes and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader fills a bottle, picks another or reshapes all eight, and
 * the tones, the scale's levels, the chart and the sound follow at once. Closed
 * forms and halvings, no time loop. Not ported: the page's start, which the
 * page takes from the defaults. A change to the model is made in Python first.
 */

export const SOUND_0C_M_S = 331.3;
export const KELVIN = 273.15;
export const END_RADII = 1.5;
export const A4_HZ = 440.0;
export const A4_NUMBER = 69;
export const SEMITONES = 12;
export const SCALE: readonly number[] = [0, 2, 4, 5, 7, 9, 11, 12];
export const FAILS = 0.05;
export const BEAT_S = 0.4;
export const START_AIR_C = 20.0;

export type BottleName = "wine" | "tea" | "soda";
/** The bottles on the page: name, the body across, the air in it up to the neck, the neck across and long. */
export const BOTTLES: readonly (readonly [BottleName, number, number, number, number])[] = [
  ["wine", 0.07, 750e-6, 0.0185, 0.09],
  ["tea", 0.065, 435e-6, 0.029, 0.07],
  ["soda", 0.104, 2e-3, 0.875 * 0.0254, 1.2 * 0.0254],
];

export type MelodyName = "scale" | "twinkle" | "joy";
/** Each note a step of `SCALE` (0 the empty bottle, 7 the octave) and its length in beats. */
// prettier-ignore
export const MELODIES: Record<MelodyName, readonly (readonly [number, number])[]> = {
  scale: [0, 1, 2, 3, 4, 5, 6, 7].map((step) => [step, 1.0] as const),
  twinkle: [
    [0, 1.0], [0, 1.0], [4, 1.0], [4, 1.0], [5, 1.0], [5, 1.0], [4, 2.0],
    [3, 1.0], [3, 1.0], [2, 1.0], [2, 1.0], [1, 1.0], [1, 1.0], [0, 2.0],
  ],
  joy: [
    [2, 1.0], [2, 1.0], [3, 1.0], [4, 1.0], [4, 1.0], [3, 1.0], [2, 1.0], [1, 1.0],
    [0, 1.0], [0, 1.0], [1, 1.0], [2, 1.0], [2, 1.5], [1, 0.5], [1, 2.0],
  ],
};

/** The engine's `Bottle`: the body across and its air, the neck across and long, m and m³; the air, °C. */
export interface Bottle {
  body_d_m: number;
  volume_m3: number;
  neck_d_m: number;
  neck_l_m: number;
  air_c: number;
}

/** The engine's `Note`: 0 for C to 11 for B, its octave, the cents above it. */
export interface Note {
  key: number;
  octave: number;
  cents: number;
}

/** The engine's `BottleFigures`. */
export interface BottleFigures {
  share: number;
  water_m: number;
  water_m3: number;
  air_m3: number;
  sound_m_s: number;
  neck_area_m2: number;
  end_m: number;
  effective_m: number;
  body_h_m: number;
  tone_hz: number;
  x: number;
  wavelength_m: number;
  formula_hz: number | null;
  excess: number | null;
  empty_hz: number;
  cents_over_empty: number;
  neck_hz: number;
  scale: (number | null)[];
  octave_share: number | null;
  formula_octave_share: number;
  fails_share: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Bottle.__post_init__`: the same bounds, the same refusals. */
export function checkBottle(b: Bottle): void {
  if (!(finite(b.body_d_m) && b.body_d_m >= 0.02 && b.body_d_m <= 0.3)) {
    throw new Error("the body is 2 to 30 cm across");
  }
  if (!(finite(b.volume_m3) && b.volume_m3 >= 20e-6 && b.volume_m3 <= 10e-3)) {
    throw new Error("the body holds 20 mL to 10 L");
  }
  if (!(finite(b.neck_d_m) && b.neck_d_m >= 0.005 && b.neck_d_m <= 0.06 && b.neck_d_m < b.body_d_m)) {
    throw new Error("the neck is 5 mm to 6 cm across, narrower than the body");
  }
  if (!(finite(b.neck_l_m) && b.neck_l_m >= 0 && b.neck_l_m <= 0.3)) {
    throw new Error("the neck is naught to 30 cm long");
  }
  if (!(finite(b.air_c) && b.air_c >= -30 && b.air_c <= 60)) {
    throw new Error("the air is −30 to 60 °C");
  }
}

function checkShare(share: number): void {
  if (!(finite(share) && share >= 0 && share <= 1)) throw new Error("the water fills naught to all of the body");
}

/** The page's `name` (wine, tea, soda) in air at `airC`. */
export function bottle(name: BottleName, airC: number = START_AIR_C): Bottle {
  const found = BOTTLES.find(([known]) => known === name);
  if (!found) throw new Error(`no bottle '${String(name)}'`);
  const [, body_d_m, volume_m3, neck_d_m, neck_l_m] = found;
  const b = { body_d_m, volume_m3, neck_d_m, neck_l_m, air_c: airC };
  checkBottle(b);
  return b;
}

/** `331.3·√(1 + θ/273.15)`: dry air at `airC`. */
export function soundMS(airC: number): number {
  return SOUND_0C_M_S * Math.sqrt(1 + airC / KELVIN);
}

/** `A = π·d²/4`. */
export function neckAreaM2(b: Bottle): number {
  return (Math.PI * b.neck_d_m * b.neck_d_m) / 4;
}

/** The neck's two end corrections, `1.5·r`. */
export function endM(b: Bottle): number {
  return (END_RADII * b.neck_d_m) / 2;
}

/** `L′ = L + 1.5·r`. */
export function effectiveM(b: Bottle): number {
  return b.neck_l_m + endM(b);
}

/** The body's height up to the neck's foot. */
export function bodyHM(b: Bottle): number {
  return b.volume_m3 / ((Math.PI * b.body_d_m * b.body_d_m) / 4);
}

/** The air left with `share` of the body filled. */
export function airM3(b: Bottle, share: number): number {
  checkShare(share);
  return b.volume_m3 * (1 - share);
}

/** Helmholtz's `f = (c/2π)·√(A/(V·L′))`; refused with no air left. */
export function formulaHz(b: Bottle, share: number): number {
  const air = airM3(b, share);
  if (air === 0) throw new Error("with no air left the formula has no tone");
  return (soundMS(b.air_c) / (2 * Math.PI)) * Math.sqrt(neckAreaM2(b) / (air * effectiveM(b)));
}

/** The root of `x·tan x = q` in `[0, π/2]`, by halving on `x·sin x − q·cos x`; `π/2` for `q = ∞`. */
export function neckX(q: number): number {
  if (Number.isNaN(q) || q < 0) throw new Error("q is naught or more");
  if (q === Number.POSITIVE_INFINITY) return Math.PI / 2;
  let lo = 0.0;
  let hi = Math.PI / 2;
  for (;;) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) return lo;
    if (mid * Math.sin(mid) < q * Math.cos(mid)) lo = mid;
    else hi = mid;
  }
}

function xOf(b: Bottle, share: number): number {
  const air = airM3(b, share);
  return neckX(air === 0 ? Number.POSITIVE_INFINITY : (neckAreaM2(b) * effectiveM(b)) / air);
}

/** The page's tone: the neck a pipe closed by the body's air. */
export function toneHz(b: Bottle, share: number): number {
  return (xOf(b, share) * soundMS(b.air_c)) / (2 * Math.PI * effectiveM(b));
}

/** Full to the neck: the neck alone a pipe closed by the water, `c/(4·L′)`. */
export function neckHz(b: Bottle): number {
  return soundMS(b.air_c) / (4 * effectiveM(b));
}

/** The least share in `(0, 1]` where `reached` holds, by halving to the last bit. */
function halve(reached: (share: number) => boolean): number {
  let lo = 0.0;
  let hi = 1.0;
  for (;;) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) return hi;
    if (reached(mid)) hi = mid;
    else lo = mid;
  }
}

/** The water for the page's tone to reach `hz`; none below the empty bottle's or above the neck's. */
export function shareForHz(b: Bottle, hz: number): number | null {
  if (!(finite(hz) && hz > 0)) throw new Error("a tone has a frequency above nothing");
  const empty = toneHz(b, 0.0);
  if (hz === empty) return 0.0;
  if (hz < empty || hz > neckHz(b)) return null;
  return halve((s) => toneHz(b, s) >= hz);
}

/** The water for the eight bottles of the major scale over the empty one's tone. */
export function scaleShares(b: Bottle): (number | null)[] {
  const empty = toneHz(b, 0.0);
  return SCALE.map((step) => (step === 0 ? 0.0 : shareForHz(b, empty * 2 ** (step / SEMITONES))));
}

/** By the formula, the water for `step` semitones: `1 − 2^(−s/6)`, the same for every bottle. */
export function formulaShare(step: number): number {
  if (!(step >= 0 && step <= 2 * SEMITONES)) throw new Error("a step is naught to two octaves");
  return 1 - 2 ** (-step / (SEMITONES / 2));
}

/** `x` where the formula lies `FAILS` above the page's tone, by halving between 0.1 and 1.5. */
export function failsX(): number {
  let lo = 0.1;
  let hi = 1.5;
  for (;;) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) return hi;
    if (Math.tan(mid) / mid < (1 + FAILS) ** 2) lo = mid;
    else hi = mid;
  }
}

/** From how much water on the formula is 5 % high; naught if already at the start. */
export function failsShare(b: Bottle): number {
  const x = failsX();
  const air = (neckAreaM2(b) * effectiveM(b)) / (x * Math.tan(x));
  return Math.max(0.0, 1 - air / b.volume_m3);
}

/** The nearest equal-tempered note, A4 at 440 Hz, and the cents above it. */
export function note(hz: number): Note {
  if (!(finite(hz) && hz > 0)) throw new Error("a tone has a frequency above nothing");
  const number = A4_NUMBER + SEMITONES * Math.log2(hz / A4_HZ);
  const nearest = Math.floor(number + 0.5);
  return {
    key: ((nearest % SEMITONES) + SEMITONES) % SEMITONES,
    octave: Math.floor(nearest / SEMITONES) - 1,
    cents: 100 * (number - nearest),
  };
}

/** `1200·log₂(f₂/f₁)`. */
export function cents(lowHz: number, highHz: number): number {
  if (!(lowHz > 0 && highHz > 0)) throw new Error("an interval is between two tones above nothing");
  return 1200 * Math.log2(highHz / lowHz);
}

/** The page's numbers for `b` filled to `share`. */
export function figures(b: Bottle, share: number): BottleFigures {
  checkBottle(b);
  const air = airM3(b, share);
  const tone = toneHz(b, share);
  const empty = toneHz(b, 0.0);
  const formula = air > 0 ? formulaHz(b, share) : null;
  const c = soundMS(b.air_c);
  const scale = scaleShares(b);
  return {
    share,
    water_m: share * bodyHM(b),
    water_m3: b.volume_m3 - air,
    air_m3: air,
    sound_m_s: c,
    neck_area_m2: neckAreaM2(b),
    end_m: endM(b),
    effective_m: effectiveM(b),
    body_h_m: bodyHM(b),
    tone_hz: tone,
    x: xOf(b, share),
    wavelength_m: c / tone,
    formula_hz: formula,
    excess: formula === null ? null : formula / tone - 1,
    empty_hz: empty,
    cents_over_empty: cents(empty, tone),
    neck_hz: neckHz(b),
    scale,
    octave_share: scale[scale.length - 1],
    formula_octave_share: formulaShare(SEMITONES),
    fails_share: failsShare(b),
  };
}
