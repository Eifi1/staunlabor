/**
 * The pulley block, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/block_and_tackle.py`: the tension of
 * every strand while the load rises and while it sinks, the pull on any number
 * of strands, the fewest that do and the best, what the hand does with the load
 * and where it hangs a moment later. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the load follows the hand's slider and the rope frame by frame. The
 * page's start comes with the defaults. A change to the model is made in Python
 * first.
 */

export const G0 = 9.80665;
export const MOST_PARTS = 2_000;
export const TOP_M = 1.0;
export const ROPE_M_S = 0.6;

/** The engine's `Tackle`: the strands, the load, a sheave's friction `K − 1`, its weight, the hand's pull. */
export interface Tackle {
  parts: number;
  load_kg: number;
  friction: number;
  sheave_kg: number;
  hand_n: number;
}

/** The engine's `PulleysFigures`. */
export interface PulleysFigures {
  load_n: number;
  hung_n: number;
  pull_n: number;
  ideal_n: number;
  hold_n: number;
  gain: number;
  most_gain: number | null;
  ceiling_n: number;
  work_j: number;
  efficiency: number;
  needed_parts: number | null;
  best_parts: number | null;
}

const within = (x: number, least: number, most: number) => Number.isFinite(x) && x >= least && x <= most;

/** The engine's `Tackle.__post_init__`: the same bounds, the same refusals. */
function check(t: Tackle): void {
  if (!(Number.isInteger(t.parts) && within(t.parts, 1, MOST_PARTS))) {
    throw new Error(`a tackle has 1 to ${MOST_PARTS} whole strands`);
  }
  if (!within(t.load_kg, 1, 10_000)) throw new Error("the load is 1 to 10000 kg");
  if (!within(t.friction, 0, 0.25)) throw new Error("a sheave's friction is naught to a quarter");
  if (!within(t.sheave_kg, 0, 100)) throw new Error("a sheave weighs naught to 100 kg");
  if (!within(t.hand_n, 0, 1e6)) throw new Error("the hand pulls naught to a million newtons");
}

function hungN(t: Tackle, parts: number): number {
  return (t.load_kg + Math.floor(parts / 2) * t.sheave_kg) * G0;
}

/** `K⁻¹ + … + K⁻ⁿ` while the load rises, `K + … + Kⁿ` while it sinks. */
function strandsSum(friction: number, parts: number, sinks: boolean): number {
  let total = 0;
  let share = 1;
  for (let i = 0; i < parts; i++) {
    share = sinks ? share * (1 + friction) : share / (1 + friction);
    total += share;
  }
  return total;
}

/** The pull that lifts the load on 1, 2, … `most` strands. */
export function pullsN(t: Tackle, most: number = MOST_PARTS): number[] {
  const out: number[] = [];
  let total = 0;
  let share = 1;
  for (let parts = 1; parts <= most; parts++) {
    share /= 1 + t.friction;
    total += share;
    out.push(hungN(t, parts) / total);
  }
  return out;
}

function neededParts(t: Tackle, pulls: number[]): number | null {
  const at = pulls.findIndex((pull) => pull <= t.hand_n);
  return at < 0 ? null : at + 1;
}

function bestParts(t: Tackle, pulls: number[]): number | null {
  if (t.friction === 0 || t.sheave_kg === 0) return null;
  const best = pulls.indexOf(pulls.reduce((least, pull) => Math.min(least, pull))) + 1;
  return best < MOST_PARTS ? best : null;
}

/** The tension in the rope at the hand and in every strand after it, while the load rises or sinks. */
export function strandsN(t: Tackle, sinks: boolean): number[] {
  const k = 1 + t.friction;
  const pull = hungN(t, t.parts) / strandsSum(t.friction, t.parts, sinks);
  return Array.from({ length: t.parts + 1 }, (_, i) => (sinks ? pull * k ** i : pull / k ** i));
}

/** What the hand does with the hanging load: 1 it rises, −1 it sinks, 0 friction holds it. */
export function moves(t: Tackle): 1 | 0 | -1 {
  if (t.hand_n >= strandsN(t, false)[0]) return 1;
  return t.hand_n < strandsN(t, true)[0] ? -1 : 0;
}

/** Where the load is `seconds` later, `n` metres of rope for each metre, between floor and top. */
export function heightAfter(t: Tackle, heightM: number, seconds: number): number {
  if (!within(heightM, 0, TOP_M) || !(Number.isFinite(seconds) && seconds >= 0)) {
    throw new Error(`the load hangs from naught to ${TOP_M} m up, and time runs on`);
  }
  return Math.min(TOP_M, Math.max(0, heightM + (moves(t) * ROPE_M_S * seconds) / t.parts));
}

export function figures(t: Tackle): PulleysFigures {
  check(t);
  const pulls = pullsN(t);
  const pull = strandsN(t, false)[0];
  const load = t.load_kg * G0;
  const hung = hungN(t, t.parts);
  return {
    load_n: load,
    hung_n: hung,
    pull_n: pull,
    ideal_n: load / t.parts,
    hold_n: strandsN(t, true)[0],
    gain: load / pull,
    most_gain: t.friction > 0 ? 1 / t.friction : null,
    ceiling_n: hung + Math.floor((t.parts + 1) / 2) * t.sheave_kg * G0 + pull,
    work_j: pull * t.parts,
    efficiency: load / (pull * t.parts),
    needed_parts: neededParts(t, pulls),
    best_parts: bestParts(t, pulls),
  };
}
