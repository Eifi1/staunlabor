/**
 * The star that becomes a top, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/collapsing_star.py` — the turn of a
 * core that shrinks and keeps its angular momentum, the radius at which it
 * turns too fast to shrink on, the Crab pulsar's brake and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the core shrinks sixty times a second under the reader's eyes, and
 * its sliders draw the chart anew. Closed forms, no time steps. Not ported: the
 * birth period by another braking index, which the page only quotes. A change to
 * the model is made in Python first.
 */

export const GM_SUN = 1.32712440018e20;
export const MASS_SUNS = 1.4;
export const CORE_KM = 1350.0;
export const STAR_KM = 12.0;
export const CORE_S = [1.0, 1000.0] as const;
export const MOST_AGE_A = 5000.0;
export const YEAR_S = 365.25 * 86400;
export const CRAB_PER_S = 29.946923;
export const CRAB_SLOWER = 3.77535e-10;
export const CRAB_AGE_A = 937.0;
export const BRAKE_S = CRAB_SLOWER / CRAB_PER_S ** 3;
export const CRAB_CORE_S = 213.2;

/** The engine's `Setup`: one turn of the core before its fall, how far it has shrunk, the star's age. */
export interface Setup {
  core_s: number;
  radius_km: number;
  age_a: number;
}

type State = "core" | "shrinking" | "hung" | "star" | "braked";

/** The engine's `Figures`. */
export interface PulsarFigures {
  state: State;
  radius_km: number;
  period_s: number;
  per_s: number;
  times: number;
  edge_km_s: number;
  pull_share: number;
  breakup_per_s: number;
  hang_km: number;
  longer_ns_d: number | null;
  brake_age_a: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ core_s, radius_km, age_a }: Setup): void {
  if (!(core_s >= CORE_S[0] && core_s <= CORE_S[1])) {
    throw new Error(`the core turns once in ${CORE_S[0]} to ${CORE_S[1]} s`);
  }
  if (!(radius_km >= STAR_KM && radius_km <= CORE_KM)) {
    throw new Error(`the core shrinks from ${CORE_KM} to ${STAR_KM} km`);
  }
  if (!(age_a >= 0 && age_a <= MOST_AGE_A)) throw new Error(`the star is naught to ${MOST_AGE_A} years old`);
  if (age_a > 0 && radius_km > STAR_KM) throw new Error("the star ages once it has formed");
}

const gm = () => GM_SUN * MASS_SUNS;

/** The turns a second at which nothing holds the equator any more. */
export function breakupPerS(radiusKm: number): number {
  return Math.sqrt(gm() / (radiusKm * 1000) ** 3) / (2 * Math.PI);
}

/** The radius, km, at which the turning carries the equator. */
function hangKm(coreS: number): number {
  return (4 * Math.PI ** 2 * (CORE_KM * 1000) ** 4) / (gm() * coreS ** 2) / 1000;
}

function periodS(s: Setup): number {
  const hung = hangKm(s.core_s);
  const born = s.core_s * (Math.max(s.radius_km, hung) / CORE_KM) ** 2;
  if (hung >= STAR_KM || s.age_a === 0) return born;
  return Math.sqrt(born ** 2 + 2 * BRAKE_S * s.age_a * YEAR_S);
}

function stateOf(s: Setup): State {
  if (s.radius_km <= hangKm(s.core_s)) return "hung";
  if (s.radius_km > STAR_KM) return s.radius_km === CORE_KM ? "core" : "shrinking";
  return s.age_a === 0 ? "star" : "braked";
}

/** The page's numbers at `s`. */
export function figures(s: Setup): PulsarFigures {
  checkSetup(s);
  const state = stateOf(s);
  const hung = hangKm(s.core_s);
  const radius = Math.max(s.radius_km, hung);
  const period = periodS(s);
  const limit = breakupPerS(radius);
  const formed = state === "star" || state === "braked";
  return {
    state,
    radius_km: radius,
    period_s: period,
    per_s: 1 / period,
    times: s.core_s / period,
    edge_km_s: (2 * Math.PI * radius) / period,
    pull_share: (1 / period / limit) ** 2,
    breakup_per_s: limit,
    hang_km: hung,
    longer_ns_d: formed ? (BRAKE_S / period) * 86400 * 1e9 : null,
    brake_age_a: formed ? period ** 2 / (2 * BRAKE_S) / YEAR_S : null,
  };
}
