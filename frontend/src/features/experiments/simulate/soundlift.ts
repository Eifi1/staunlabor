/**
 * The tone that carries a drop, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sound_drop.py` — the spheroid's skin and
 * the air it carries along, the measure of sound in which it is at rest, how flat
 * a drop is in a given sound, how well it is carried, the softest and the loudest
 * level, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the level and the drop follows at once. Closed forms
 * and halvings, no time loop. The air and the levels are the page `acoustic`'s
 * (`acoustic.ts`), as in the engine. A change to the model is made in Python first.
 */

import { airKgM3, amplitudePa, G0, levelDb, speedMS } from "./acoustic";

export const TONE_HZ = 40_000.0;
export const AIR_C = 20.0;
export type Liquid = "water" | "ethanol" | "mercury";
/** Density, kg/m³, and surface tension, N/m. */
export const LIQUIDS: Record<Liquid, readonly [number, number]> = {
  water: [1000.0, 0.0728],
  ethanol: [789.45, 0.02227],
  mercury: [13_546.0, 0.4865],
};
export const MEASURED_BONDS = [2.6, 3.6] as const;
export const MEASURED_SIZES = [0.25, 0.74] as const;
export const SMALL_SHARE = 0.1;
export const W_BURST = 0.9277416558378634;
export const SMALLEST_M = 1e-4;
export const LARGEST_M = 0.004;
export const QUIETEST_DB = 140.0;
export const LOUDEST_DB = 190.0;
export const SERIES_W = 0.2;
export const TERMS = 26;
export const HALVINGS = 60;

/** The engine's `Setup`: the liquid, the drop across when round, m, and the level, dB. */
export interface Setup {
  liquid: Liquid;
  diameter_m: number;
  level_db: number;
}

/** The engine's `SoundDropFigures`. */
export interface SoundDropFigures {
  amplitude_pa: number;
  wind_m_s: number;
  bond: number;
  state: "falls" | "floats" | "bursts";
  aspect: number | null;
  width_m: number | null;
  height_m: number | null;
  carry: number | null;
  sag_m: number | null;
  least_db: number;
  most_db: number;
  measured_db: [number, number] | null;
  small: boolean;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(LIQUIDS, s.liquid)) throw new Error("a drop is water, ethanol or mercury");
  if (!(s.diameter_m >= SMALLEST_M && s.diameter_m <= LARGEST_M)) throw new Error("a drop is 0.1 mm to 4 mm across");
  if (!(s.level_db >= QUIETEST_DB && s.level_db <= LOUDEST_DB)) throw new Error("the level is 140 dB to 190 dB");
}

/** `α`, its slope, `artanh(e)/e` and its slope, all in `w = e²`. */
function arcs(w: number): [number, number, number, number] {
  if (w < SERIES_W) {
    let [alpha, slope, skin, skinSlope] = [0, 0, 0, 0];
    let [coefficient, power, before] = [2 / 3, 1, 0];
    for (let n = 0; n < TERMS; n++) {
      alpha += coefficient * power;
      slope += n * coefficient * before;
      skin += power / (2 * n + 1);
      skinSlope += (n * before) / (2 * n + 1);
      coefficient *= (2 * n + 2) / (2 * n + 5);
      [before, power] = [power, power * w];
    }
    return [alpha, slope, skin, skinSlope];
  }
  const e = Math.sqrt(w);
  const q = Math.sqrt(1 - w);
  const arc = Math.asin(e) / e;
  const alpha = (2 * (1 - q * arc)) / w;
  const skin = Math.atanh(e) / e;
  return [alpha, (arc / q - 1.5 * alpha) / w, skin, (1 / (1 - w) - skin) / (2 * w)];
}

export function aspect(w: number): number {
  return 1 / Math.sqrt(1 - w);
}

function addedMass(w: number): number {
  const alpha = arcs(w)[0];
  return alpha / (2 - alpha);
}

export function bondAt(w: number): number {
  if (w === 0) return 0;
  const q2 = 1 - w;
  const [alpha, slope, t, tSlope] = arcs(w);
  const grows = (q2 ** (-4 / 3) / 3 - (2 * q2 ** (-1 / 3) * t) / 3 + q2 ** (2 / 3) * tSlope) / 2;
  return (12 * grows * (2 - alpha) ** 2) / (2 * slope);
}

export const BOND_BURST = bondAt(W_BURST);

function contrast(w: number): number {
  return (2 + addedMass(w)) / 3;
}

function halve(rises: (w: number) => number, goal: number): number {
  let [low, high] = [0, W_BURST];
  for (let n = 0; n < HALVINGS; n++) {
    const middle = (low + high) / 2;
    if (rises(middle) < goal) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function flatness(bondNumber: number): number | null {
  if (!(Number.isFinite(bondNumber) && bondNumber >= 0)) {
    throw new Error("the measure of the sound is naught or more");
  }
  return bondNumber > BOND_BURST ? null : halve(bondAt, bondNumber);
}

function scale(s: Setup): number {
  const stiff = airKgM3(AIR_C) * speedMS(AIR_C) ** 2;
  return (LIQUIDS[s.liquid][1] * stiff) / (s.diameter_m / 2);
}

function bond(s: Setup): number {
  return amplitudePa(s.level_db) ** 2 / scale(s);
}

export function levelAt(s: Setup, bondNumber: number): number {
  return levelDb(Math.sqrt(bondNumber * scale(s)));
}

export function wavenumber(): number {
  return (2 * Math.PI * TONE_HZ) / speedMS(AIR_C);
}

function carry(s: Setup, w: number, bondNumber: number): number {
  const [density, tension] = LIQUIDS[s.liquid];
  return (contrast(w) * bondNumber * 3 * wavenumber() * tension) / ((4 * density * G0 * s.diameter_m) / 2);
}

function leastBond(s: Setup): number {
  return bondAt(halve((w) => carry(s, w, bondAt(w)), 1));
}

function measuredDb(s: Setup): [number, number] | null {
  const [least, most] = MEASURED_SIZES;
  const size = (wavenumber() * s.diameter_m) / 2;
  if (s.liquid !== "water" || size < least || size > most) return null;
  return [levelAt(s, MEASURED_BONDS[0]), levelAt(s, MEASURED_BONDS[1])];
}

export function figures(s: Setup): SoundDropFigures {
  checkSetup(s);
  const amplitude = amplitudePa(s.level_db);
  const measure = bond(s);
  const w = flatness(measure);
  const carried = w === null ? null : carry(s, w, measure);
  const ratio = w === null ? null : aspect(w);
  const k = wavenumber();
  return {
    amplitude_pa: amplitude,
    wind_m_s: amplitude / (airKgM3(AIR_C) * speedMS(AIR_C)),
    bond: measure,
    state: carried === null ? "bursts" : carried >= 1 ? "floats" : "falls",
    aspect: ratio,
    width_m: ratio === null ? null : s.diameter_m * ratio ** (1 / 3),
    height_m: ratio === null ? null : s.diameter_m * ratio ** (-2 / 3),
    carry: carried,
    sag_m: carried !== null && carried >= 1 ? Math.asin(1 / carried) / (2 * k) : null,
    least_db: levelAt(s, leastBond(s)),
    most_db: levelAt(s, BOND_BURST),
    measured_db: measuredDb(s),
    small: s.diameter_m / 2 <= (SMALL_SHARE * 2 * Math.PI) / k,
  };
}
