/**
 * From one to billions, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dna_copies.py` — the tube round after
 * round with its four kinds of double piece, the round of light, what a tenth of
 * the start costs, and the line through Svec's readings — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the picture follows the rounds at sixty frames a second, and the
 * sliders change the tube under it. A change to the model is made in Python first.
 */

export const AVOGADRO = 6.02214076e23;
export const PRIMER_MOL_L = 0.3e-6;
export const VOLUME_L = 20e-6;
/** The pairs of starters in the tube, and so the most new pieces there can be. */
export const PRIMER_PAIRS = PRIMER_MOL_L * VOLUME_L * AVOGADRO;
/** So many copies the machine tells from none. */
export const LIGHT_COPIES = 1e10;
export const HEAT_S = 10.0;
export const COOL_S = 20.0;
export const COPY_S = 30.0;
export const LEAST_START = 1.0;
export const MOST_START = 1e6;
export const LEAST_EFFICIENCY = 0.5;
export const MOST_EFFICIENCY = 1.0;
export const MOST_ROUNDS = 60;
export const MEASURED_EFFICIENCY = 0.951;

/** Svec's readings: from the thinnest solution, each ten times as strong as the one before. */
export const DILUTIONS: readonly (readonly number[])[] = [
  [25.64, 25.46, 25.57, 25.53],
  [22.09, 22.03, 21.98, 21.96],
  [18.39, 18.48, 18.24, 18.33],
  [15.21, 14.87, 14.89, 14.78],
  [11.86, 11.45, 11.51, 11.74],
  [8.31, 8.51, 8.1, 8.47],
];

/** The engine's `Tube`: the pieces at the start and the share copied in a round. */
export interface Tube {
  start: number;
  efficiency: number;
}

/** The engine's `Round`: the tube after a round, on average. */
export interface Round {
  copies: number;
  whole: number;
  first: number;
  mixed: number;
  short: number;
  free: number;
  copied: number;
}

/** The engine's `CopiesFigures`. */
export interface CopiesFigures {
  copies: number;
  short_share: number;
  used: number;
  growth: number;
  light: number;
  tenfold: number;
  minutes: number;
}

function checkEfficiency(efficiency: number): void {
  if (!(efficiency >= LEAST_EFFICIENCY && efficiency <= MOST_EFFICIENCY)) {
    throw new Error(`the efficiency is ${LEAST_EFFICIENCY} to ${MOST_EFFICIENCY}`);
  }
}

/** The engine's `Tube.__post_init__`: the same bounds, the same refusals. */
function checkTube(t: Tube): void {
  if (!(t.start >= LEAST_START && t.start <= MOST_START)) {
    throw new Error(`a tube starts with ${LEAST_START} to ${MOST_START} pieces`);
  }
  checkEfficiency(t.efficiency);
}

function after(t: Tube, whole: number, first: number, mixed: number, short: number): Round {
  const copies = whole + first + mixed + short;
  const free = Math.max(0, 1 - (copies - t.start) / PRIMER_PAIRS);
  return { copies, whole, first, mixed, short, free, copied: t.efficiency * free };
}

/** The tube before the first round and after each of `rounds`. */
export function run(t: Tube, rounds: number): Round[] {
  checkTube(t);
  if (!Number.isInteger(rounds) || rounds < 0 || rounds > MOST_ROUNDS) {
    throw new Error(`the rounds are 0 to ${MOST_ROUNDS}, whole`);
  }
  const seen = [after(t, t.start, 0, 0, 0)];
  for (let n = 0; n < rounds; n++) {
    const r = seen[n];
    const e = r.copied;
    // What each strand's copy makes: an original's a half-long one, every other's a short one.
    seen.push(
      after(t, r.whole * (1 - e), r.first + 2 * e * r.whole, r.mixed + e * r.first, r.short * (1 + e) + e * r.mixed),
    );
  }
  return seen;
}

/** The round, with its fraction, at which there are `LIGHT_COPIES`. */
export function lightRound(t: Tube): number {
  const copies = run(t, MOST_ROUNDS).map((r) => r.copies);
  const n = copies.findIndex((there) => there >= LIGHT_COPIES);
  return n - 1 + Math.log(LIGHT_COPIES / copies[n - 1]) / Math.log(copies[n] / copies[n - 1]);
}

/** The rounds by which a tenth of the pieces puts the light off, `ln 10/ln(1 + e)`. */
function tenfoldRounds(efficiency: number): number {
  checkEfficiency(efficiency);
  return Math.log(10) / Math.log(1 + efficiency);
}

/** The line through the middle of Svec's readings: the round of light `step` tenfolds above the thinnest. */
export function dilutionRound(efficiency: number, step: number): number {
  if (!Number.isInteger(step) || step < 0 || step >= DILUTIONS.length) {
    throw new Error(`the solutions are 0 to ${DILUTIONS.length - 1}`);
  }
  const readings = DILUTIONS.flat();
  const middle = (DILUTIONS.length - 1) / 2;
  return readings.reduce((sum, r) => sum + r, 0) / readings.length - tenfoldRounds(efficiency) * (step - middle);
}

export function figures(t: Tube, rounds: number): CopiesFigures {
  const seen = run(t, rounds);
  const r = seen[seen.length - 1];
  return {
    copies: r.copies,
    short_share: r.short / r.copies,
    used: 1 - r.free,
    growth: 1 + r.copied,
    light: lightRound(t),
    tenfold: tenfoldRounds(t.efficiency),
    minutes: (rounds * (HEAT_S + COOL_S + COPY_S)) / 60,
  };
}
