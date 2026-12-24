/**
 * The wind that makes the day longer, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/earth_spin.py` — the air's and the
 * ground's one store of spin, the one wind that stands for all, the day's
 * course over the year and the clock it makes late — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the year runs as the reader watches and the wind follows the
 * slider. Closed forms, no time loop. A change to the model is made in Python
 * first.
 */

export const AIR_KG = 5.148e18;
export const RADIUS_M = 6.371e6;
export const SHELL_KG_M2 = 7.04e37;
export const OMEGA = 7.292115e-5;
export const DAY_S = 86_400;
export const GROUND_M_S = 465.2;
export const MEAN_KG_M2_S = 1.4e26;
export const YEAR_D = 365;
export const ANNUAL_MS = 0.34;
export const ANNUAL_DAY = 34;
export const HALF_MS = 0.29;
export const HALF_DAY = 128;
export const STRENGTH: readonly [number, number] = [0, 2];
export const NINO_DAY = 6;
export const NINO_STRENGTH = 1.32;

/** What else changes the day, µs, each its source's figure. */
export const CAUSES: readonly (readonly [string, number])[] = [
  ["nino", 810],
  ["tides", 23],
  ["melt", 13.3],
  ["quake", -2.68],
  ["dam", 0.06],
];

/** The engine's `Setup`: the day of the year, 1 on 1 January, and the winds' strength against an ordinary year's. */
export interface Setup {
  day: number;
  strength: number;
}

/** The engine's `DaylengthFigures`. */
export interface DaylengthFigures {
  wind_m_s: number;
  momentum_e26: number;
  day_ms: number;
  mean_ms: number;
  longer_ms: number;
  behind_m: number;
  clock_ms: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(Number.isFinite(s.day) && s.day >= 1 && s.day < YEAR_D + 1)) {
    throw new Error(`the day is one of the year's ${YEAR_D}`);
  }
  if (!(Number.isFinite(s.strength) && s.strength >= STRENGTH[0] && s.strength <= STRENGTH[1])) {
    throw new Error(`the winds are ${STRENGTH[0]} to ${STRENGTH[1]} times an ordinary year's`);
  }
}

function perMomentumMs(): number {
  return (1000 * DAY_S) / (SHELL_KG_M2 * OMEGA);
}

function windMS(momentum: number): number {
  return momentum / ((2 / 3) * AIR_KG * RADIUS_M);
}

function seasonMs(day: number): number {
  const turn = (2 * Math.PI) / YEAR_D;
  return ANNUAL_MS * Math.cos(turn * (day - ANNUAL_DAY)) + HALF_MS * Math.cos(2 * turn * (day - HALF_DAY));
}

function seasonSumMs(day: number): number {
  const turn = (2 * Math.PI) / YEAR_D;
  const upto = (at: number) =>
    (ANNUAL_MS / turn) * Math.sin(turn * (at - ANNUAL_DAY)) +
    (HALF_MS / (2 * turn)) * Math.sin(2 * turn * (at - HALF_DAY));
  return upto(day) - upto(1);
}

export function figures(s: Setup): DaylengthFigures {
  checkSetup(s);
  const usual = MEAN_KG_M2_S * perMomentumMs();
  const dayMs = s.strength * (usual + seasonMs(s.day));
  const momentum = dayMs / perMomentumMs();
  const longer = dayMs - usual;
  const past = s.day - 1;
  return {
    wind_m_s: windMS(momentum),
    momentum_e26: momentum / 1e26,
    day_ms: dayMs,
    mean_ms: s.strength * usual,
    longer_ms: longer,
    behind_m: (GROUND_M_S * longer) / 1000,
    clock_ms: s.strength * (usual * past + seasonSumMs(s.day)) - usual * past,
  };
}
