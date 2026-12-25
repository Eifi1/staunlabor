/**
 * Curls that hate water, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/hair_bonds.py` — what
 * a curl set with water and a perm keep of the rod's curvature, in air and in water — held to it by `simulate.test.ts`.
 *
 * Why here: the hairs open as the clock runs and the sliders move. No time loop, every moment is a closed form. A change to
 * the model is made in Python first.
 */

export const AIR_PCT = [15.0, 33.0, 45.0, 65.0, 74.0, 82.0] as const;
export const WATER_PCT = [4.0, 7.8, 9.5, 13.0, 15.1, 17.3] as const;
export const STIFFNESS = [5.9, 6.2, 6.2, 4.7, 3.3, 2.4] as const;
export const LOG_TAU = [0.53, 0.15, 0.22, 0.031, -0.13, -0.01] as const;
export const SHAPE = 0.28;
export const SOAKED_PCT = 25.0;
export const ROD_MM = 10.0;
export const PERM_SHARE = 0.63;
export const DRY_HAIR_K = 417.15;
export const WATER_K = 136.0;
export const ZERO_C_K = 273.15;
export const RH_PCT = [15.0, 82.0] as const;
export const HELD_S = [600.0, 86_400.0] as const;
export const TIME_S = [10.0, 1.0e8] as const;

/** The engine's `Curl`: the air's humidity, %, the time on the rod and the time since, s, and whether the hairs are in water. */
export interface Curl {
  rh_pct: number;
  held_s: number;
  time_s: number;
  wet: boolean;
}

/** The engine's `CurlFigures`. */
export interface CurlFigures {
  water_pct: number;
  soft_c: number;
  wave: number;
  perm: number;
  wave_mm: number | null;
  perm_mm: number;
  half_s: number | null;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Curl.__post_init__`: the same bounds, the same refusals. */
function checkCurl(curl: Curl): void {
  if (!within(curl.rh_pct, RH_PCT)) throw new Error("the air has 15 to 82 % humidity");
  if (!within(curl.held_s, HELD_S)) throw new Error("the hair lies on the rod for 10 min to 1 day");
  if (!within(curl.time_s, TIME_S)) throw new Error("the curl hangs for 10 s to 100 million s");
}

/** A column of the table at `rh`, by straight lines between the measured humidities. */
function between(values: readonly number[], rh: number): number {
  let i = 1;
  while (AIR_PCT[i] < rh) i++;
  const share = (rh - AIR_PCT[i - 1]) / (AIR_PCT[i] - AIR_PCT[i - 1]);
  return values[i - 1] + share * (values[i] - values[i - 1]);
}

/** Where the hair's matrix turns from glass to soft, °C, by Fox's equation. */
function softC(waterPct: number): number {
  const w = waterPct / 100;
  return 1 / (w / WATER_K + (1 - w) / DRY_HAIR_K) - ZERO_C_K;
}

/** The matrix's stiffness in filaments' after `waited` = t/t_A times as long as the hair lay on the rod. */
function frozen(rh: number, waited: number): number {
  const reduced = Math.log1p(waited) / 10 ** between(LOG_TAU, rh);
  return between(STIFFNESS, rh) * Math.exp(-(reduced ** SHAPE));
}

/** The share of the rod's curvature the hair keeps; `share` is what its filaments have taken on. */
const kept = (stiffness: number, share: number) => (stiffness + share) / (stiffness + 1);

/** When the water's curl is down to half, s; null: after the clock's end. */
function halfS(rh: number, heldS: number): number | null {
  const reduced = Math.log(between(STIFFNESS, rh)) ** (1 / SHAPE);
  const seconds = heldS * Math.expm1(reduced * 10 ** between(LOG_TAU, rh));
  return seconds <= TIME_S[1] ? seconds : null;
}

export function figures(curl: Curl): CurlFigures {
  checkCurl(curl);
  const water = curl.wet ? SOAKED_PCT : between(WATER_PCT, curl.rh_pct);
  const stiffness = curl.wet ? 0 : frozen(curl.rh_pct, curl.time_s / curl.held_s);
  const wave = kept(stiffness, 0);
  const perm = kept(stiffness, PERM_SHARE);
  return {
    water_pct: water,
    soft_c: softC(water),
    wave,
    perm,
    wave_mm: wave > 0 ? ROD_MM / wave : null,
    perm_mm: ROD_MM / perm,
    half_s: halfS(curl.rh_pct, curl.held_s),
  };
}
