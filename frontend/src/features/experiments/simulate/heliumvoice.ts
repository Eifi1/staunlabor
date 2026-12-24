/**
 * The voice in helium, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/voice_helium.py` — the speed of sound
 * in a breath mixed of air and helium or sulphur hexafluoride, the tract's
 * resonances multiplied by it, the lowest with walls that give, the folds'
 * harmonics after the tract and the drawn pulse — held to it by
 * `simulate.test.ts`. The tract, its chain and the sound's level are the
 * talking tubes' (`vowels.ts`).
 *
 * Why here: the reader moves the gas's share, the vowel and the pitch, and
 * the drawing, the spectrum and the sound follow at once. No route; a change
 * is made in Python first.
 */

import { VOWELS, denominator, level, preset, type Vowel } from "./vowels";

export const R_J_MOL_K = 8.314462618;
export const BODY_K = 310.15;
export const MOLAR_KG = { air: 0.0289652, helium: 0.004002602, sf6: 0.146055 };
export const HEAT_J_MOL_K = { air: 3.5 * R_J_MOL_K, helium: 2.5 * R_J_MOL_K, sf6: 99.81 };
export const GASES = ["helium", "sf6"] as const;
export type Gas = (typeof GASES)[number];

export const WALL_HZ = 180.0;
export const FADE_HZ = 50.0;
export const TOP_HZ = 8000.0;
export const AIR_TOP_HZ = 21000.0;
export const SCAN_HZ = 10.0;
export const PITCH_HZ = [60.0, 300.0] as const;

/** The engine's `Setup`: the gas in the breath and its share, the vowel, the folds' beat. */
export interface Setup {
  gas: Gas;
  share_pct: number;
  vowel: Vowel;
  pitch_hz: number;
}

/** The engine's `VoiceFigures`. */
export interface VoiceFigures {
  air_m_s: number;
  speed_m_s: number;
  ratio: number;
  air_hz: number[];
  breath_hz: number[];
  air_walls_hz: number;
  breath_walls_hz: number;
  length_cm: number;
  acts_cm: number;
  air_loudest: number;
  breath_loudest: number;
}

function check({ gas, share_pct, vowel, pitch_hz }: Setup): void {
  if (!GASES.includes(gas)) throw new Error("the gas is helium or sf6");
  if (!(share_pct >= 0 && share_pct <= 100)) throw new Error("the gas's share is 0 to 100 percent");
  if (!VOWELS.includes(vowel)) throw new Error("a vowel is a, e, i, o or u");
  if (!(pitch_hz >= PITCH_HZ[0] && pitch_hz <= PITCH_HZ[1])) {
    throw new Error("the folds beat 60 to 300 times a second");
  }
}

const mixed = (of: Record<Gas | "air", number>, gas: Gas, share: number) => (1 - share) * of.air + share * of[gas];

/** `C_p/(C_p − R)` of air with the share `share` (0 to 1) of `gas`. */
function gamma(gas: Gas, share: number): number {
  const heat = mixed(HEAT_J_MOL_K, gas, share);
  return heat / (heat - R_J_MOL_K);
}

/** `√(γRT/M)` of the mixture at body temperature. */
function speedMS(gas: Gas, share: number): number {
  return Math.sqrt((gamma(gas, share) * R_J_MOL_K * BODY_K) / mixed(MOLAR_KG, gas, share));
}

/** `c/c_air`: what the gas multiplies every resonance by. */
export function ratio(gas: Gas, share: number): number {
  return speedMS(gas, share) / speedMS(gas, 0);
}

function sought(vowel: Vowel): number[] {
  const tube = preset("mri", vowel);
  const sound = speedMS("helium", 0);
  const above = (f: number) => denominator(tube, f, sound, true) > 0;
  const found: number[] = [];
  let before = true;
  const steps = Math.floor(AIR_TOP_HZ / SCAN_HZ);
  for (let step = 1; step <= steps; step++) {
    const after = above(step * SCAN_HZ);
    if (after !== before) {
      let lo = (step - 1) * SCAN_HZ;
      let hi = step * SCAN_HZ;
      for (let mid = 0.5 * (lo + hi); lo < mid && mid < hi; mid = 0.5 * (lo + hi)) {
        if (above(mid) === before) lo = mid;
        else hi = mid;
      }
      found.push(hi);
    }
    before = after;
  }
  return found;
}

const KEPT = new Map<Vowel, number[]>();

/** The tract's resonances for `vowel` in air at 37 °C, sought once a vowel. */
function resonancesHz(vowel: Vowel): number[] {
  const known = KEPT.get(vowel) ?? sought(vowel);
  KEPT.set(vowel, known);
  return known;
}

/** The resonances multiplied by `by` (`ratio`), up to `TOP_HZ`. */
export function formantsHz(vowel: Vowel, by: number): number[] {
  return resonancesHz(vowel)
    .map((f) => f * by)
    .filter((f) => f <= TOP_HZ);
}

function withWallsHz(airHz: number, gas: Gas, share: number): number {
  const stiff = gamma(gas, share) / gamma(gas, 0);
  return Math.sqrt((ratio(gas, share) * airHz) ** 2 + stiff * WALL_HZ ** 2);
}

/** The harmonics up to `TOP_HZ` after the tract, each over the loudest. */
export function harmonics(pitchHz: number, formants: readonly number[]): number[] {
  const count = Math.floor(TOP_HZ / pitchHz);
  const levels = Array.from({ length: count }, (_, i) => level((i + 1) * pitchHz, formants));
  const loudest = Math.max(...levels);
  return levels.map((v) => v / loudest);
}

/** Where the crest of the folds' last beat is (0 the folds, 1 the lips), and how strong it still is. */
export function pulse(clockS: number, pitchHz: number, lengthM: number, soundMS: number): [number, number] {
  const since = clockS % (1 / pitchHz);
  const crossed = (since * soundMS) / lengthM;
  const trip = Math.floor(crossed);
  const part = crossed - trip;
  return [trip % 2 === 0 ? part : 1 - part, Math.exp(-Math.PI * FADE_HZ * since)];
}

/** The page's numbers. */
export function figures(setup: Setup): VoiceFigures {
  check(setup);
  const { gas, vowel } = setup;
  const share = setup.share_pct / 100;
  const by = ratio(gas, share);
  const lowest = resonancesHz(vowel).slice(0, 3);
  const length_cm = preset("mri", vowel).length_m * 100;
  const loudest = (at: number) => harmonics(setup.pitch_hz, formantsHz(vowel, at)).indexOf(1) + 1;
  return {
    air_m_s: speedMS(gas, 0),
    speed_m_s: speedMS(gas, share),
    ratio: by,
    air_hz: lowest,
    breath_hz: lowest.map((f) => f * by),
    air_walls_hz: withWallsHz(lowest[0], gas, 0),
    breath_walls_hz: withWallsHz(lowest[0], gas, share),
    length_cm,
    acts_cm: length_cm / by,
    air_loudest: loudest(1),
    breath_loudest: loudest(by),
  };
}
