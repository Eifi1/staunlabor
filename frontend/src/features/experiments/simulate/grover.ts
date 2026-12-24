/**
 * Grover's search in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/grover_search.py` —
 * the two amplitudes, flipped and mirrored half round by half round, the first crest of the chance, what the same
 * number of questions gives without quantum mechanics, and the measurement from a seed (Mulberry32) — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader steps, runs and moves the sliders, and the bars and the chart follow at once. The page's start
 * comes with the defaults. A change to the model is made in Python first.
 */

export const LEAST_QUBITS = 2;
export const MOST_QUBITS = 20;
export const MOST_HITS = 3;
export const LEAST_LAST_ROUND = 6;
export const MOST_HALVES = 10_000;

/** The engine's `Setup`: 2^qubits boxes, how many are full, the first full one's number. */
export interface Setup {
  qubits: number;
  hits: number;
  box: number;
}

/** The engine's `State`: the amplitude of every full box and of every empty one. */
export interface State {
  full: number;
  empty: number;
}

/** The engine's `GroverFigures`. */
export interface GroverFigures {
  boxes: number;
  asked: number;
  chance: number;
  classical: number;
  best: number;
  best_chance: number;
  last: number;
  classical_mean: number;
}

const whole = (value: number, least: number, most: number) =>
  Number.isInteger(value) && value >= least && value <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!whole(s.qubits, LEAST_QUBITS, MOST_QUBITS)) {
    throw new Error(`the search takes ${LEAST_QUBITS} to ${MOST_QUBITS} qubits`);
  }
  if (!whole(s.hits, 1, MOST_HITS)) throw new Error(`one to ${MOST_HITS} boxes are full`);
  if (!whole(s.box, 1, 2 ** s.qubits)) throw new Error("the full box is one of the boxes");
}

/** The numbers of the full boxes, in order. */
export function fullBoxes(s: Setup): number[] {
  checkSetup(s);
  const boxes = 2 ** s.qubits;
  const apart = Math.floor(boxes / s.hits);
  return Array.from({ length: s.hits }, (_, k) => ((s.box - 1 + k * apart) % boxes) + 1).sort((a, b) => a - b);
}

/** The mean of all amplitudes, at which they are mirrored. */
export function mean(s: Setup, state: State): number {
  const boxes = 2 ** s.qubits;
  return (s.hits * state.full + (boxes - s.hits) * state.empty) / boxes;
}

/** The probability that a measurement now gives a full box. */
export function chance(s: Setup, state: State): number {
  return s.hits * state.full ** 2;
}

/** The register at the start and after each of `halves` half rounds: flip, mirror, flip, mirror … */
export function walk(s: Setup, halves: number): State[] {
  checkSetup(s);
  if (!whole(halves, 0, MOST_HALVES)) throw new Error(`the search is walked for 0 to ${MOST_HALVES} half rounds`);
  const level = 1 / Math.sqrt(2 ** s.qubits);
  let now: State = { full: level, empty: level };
  const states = [now];
  for (let half = 0; half < halves; half += 1) {
    if (half % 2 === 0) {
      now = { full: -now.full, empty: now.empty };
    } else {
      const m = mean(s, now);
      now = { full: 2 * m - now.full, empty: 2 * m - now.empty };
    }
    states.push(now);
  }
  return states;
}

/** The rounds to the first crest of the chance: the whole number nearest π/(4θ) − 1/2, a tie to the fewer. */
function bestRound(s: Setup): number {
  const theta = Math.asin(Math.sqrt(s.hits / 2 ** s.qubits));
  return Math.max(0, Math.ceil(Math.PI / (4 * theta) - 1 - 1e-9));
}

/** How far the page goes: past the second crest. */
function lastRound(s: Setup): number {
  return Math.max(LEAST_LAST_ROUND, 4 * bestRound(s) + 2);
}

/** The chance without quantum mechanics: so many boxes opened, and if all were empty one more pointed at blindly. */
export function classical(s: Setup, questions: number): number {
  const boxes = 2 ** s.qubits;
  const seen = questions + 1;
  let missed = 1;
  for (let k = 0; k < s.hits; k += 1) missed *= Math.max(0, boxes - seen - k) / (boxes - k);
  return 1 - missed;
}

/** The page's numbers after `halves` half rounds. */
export function figures(s: Setup, halves: number): GroverFigures {
  checkSetup(s);
  const best = bestRound(s);
  const states = walk(s, Math.max(halves, 2 * best));
  const asked = Math.floor((halves + 1) / 2);
  return {
    boxes: 2 ** s.qubits,
    asked,
    chance: chance(s, states[halves]),
    classical: classical(s, asked),
    best,
    best_chance: chance(s, states[2 * best]),
    last: lastRound(s),
    classical_mean: (2 ** s.qubits + 1) / (s.hits + 1),
  };
}

/** Mulberry32's first draw after `seed`, in [0, 1). */
function drawOf(seed: number): number {
  if (!whole(seed, 0, 2 ** 32 - 1)) throw new Error("a seed is a whole number of 32 bits");
  const state = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The number of the box that a measurement gives: one draw, by the squares of the amplitudes. */
export function measure(s: Setup, state: State, seed: number): number {
  const p = chance(s, state);
  const draw = drawOf(seed);
  const full = fullBoxes(s);
  if (draw < p) return full[Math.min(s.hits - 1, Math.floor((draw / p) * s.hits))];
  const empty = 2 ** s.qubits - s.hits;
  let box = Math.min(empty - 1, Math.floor(((draw - p) / (1 - p)) * empty)) + 1;
  for (const number of full) if (number <= box) box += 1;
  return box;
}
