/**
 * The click at the dark exit, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mach_zehnder.py` — what each of the two ways brings to each exit, where a
 * photon ends and with which share, one photon after another from a seed (Mulberry32), whether a covered box holds
 * something, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader sends photon after photon and moves the sliders, and drawing, counts and chart follow at once.
 * The page's start comes with the defaults. A change to the model is made in Python first.
 */

export const LEAST_THROUGH_PCT = 50;
export const MOST_THROUGH_PCT = 95;
export const MOST_PHASE_DEG = 360;
export const MOST_PHOTONS = 100_000;
export const DARK = 1e-12;

export type Way = "none" | "one" | "two";
const WAYS: readonly Way[] = ["none", "one", "two"];
/** Where a photon ends. */
export type End = "hit" | "exit_one" | "exit_two";

/** The engine's `Setup`: the first mirror lets through, %, way 2 is later, degrees, the way something stands in. */
export interface Setup {
  through_pct: number;
  phase_deg: number;
  blocked: Way;
}

/** The engine's `Amplitudes`: what each way brings to each exit, for way 2 in its two parts. */
export interface Amplitudes {
  first_one: number;
  first_two: [number, number];
  second_one: number;
  second_two: [number, number];
}

interface Chances {
  exit_one: number;
  exit_two: number;
  hit: number;
}

/** The engine's `TwowaysFigures`. */
export interface TwowaysFigures extends Chances {
  dark: boolean;
  found: number | null;
  photons: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.through_pct >= LEAST_THROUGH_PCT && s.through_pct <= MOST_THROUGH_PCT)) {
    throw new Error(`the first mirror lets through ${LEAST_THROUGH_PCT} to ${MOST_THROUGH_PCT} %`);
  }
  if (!(s.phase_deg >= 0 && s.phase_deg <= MOST_PHASE_DEG)) {
    throw new Error(`way 2 is later by 0 to ${MOST_PHASE_DEG} degrees`);
  }
  if (!WAYS.includes(s.blocked)) throw new Error("something stands in way one, in way two or in none");
}

export function amplitudes(s: Setup): Amplitudes {
  checkSetup(s);
  const through = s.through_pct / 100;
  const back = 1 - through;
  const both = Math.sqrt(through * back);
  const turn = (s.phase_deg * Math.PI) / 180;
  const one = s.blocked === "one" ? 0 : 1;
  const two = s.blocked === "two" ? 0 : 1;
  return {
    first_one: one * through,
    first_two: [two * back * Math.cos(turn), two * back * Math.sin(turn)],
    second_one: one * both,
    second_two: [-two * both * Math.cos(turn), -two * both * Math.sin(turn)],
  };
}

function chances(s: Setup): Chances {
  const a = amplitudes(s);
  const through = s.through_pct / 100;
  return {
    exit_one: (a.first_one + a.first_two[0]) ** 2 + a.first_two[1] ** 2,
    exit_two: (a.second_one + a.second_two[0]) ** 2 + a.second_two[1] ** 2,
    hit: { none: 0, one: through, two: 1 - through }[s.blocked],
  };
}

/** The page's numbers for `s`. */
export function figures(s: Setup): TwowaysFigures {
  const c = chances(s);
  const dark = chances({ ...s, blocked: "none" }).exit_two < DARK;
  const told = c.exit_two + c.hit;
  const tells = dark && s.blocked !== "none";
  return { ...c, dark, found: tells ? c.exit_two / told : null, photons: tells ? 1 / told : null };
}

/** Mulberry32's draw number `n` (from 1) after `seed`: its state only counts up. */
function drawAt(seed: number, n: number): number {
  if (!(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32)) throw new Error("a seed is a whole number of 32 bits");
  const state = (seed + Math.imul(n, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Where photon number `index` (from 0) ends. */
export function photon(s: Setup, seed: number, index: number): End {
  if (!(Number.isInteger(index) && index >= 0 && index < MOST_PHOTONS)) {
    throw new Error(`a photon has a number from 0 to below ${MOST_PHOTONS}`);
  }
  const c = chances(s);
  const draw = drawAt(seed, index + 1);
  if (draw < c.hit) return "hit";
  return draw < c.hit + c.exit_two ? "exit_two" : "exit_one";
}

/** Whether the covered box of the run `seed` holds something. */
export function boxHolds(seed: number): boolean {
  return drawAt(seed, MOST_PHOTONS + 1) < 0.5;
}
