/**
 * The tower of Hanoi, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tower_hanoi.py` — the fewest moves
 * `2ⁿ − 1` (exact, as a `bigint` up to sixty-four discs), the positions `3ⁿ`,
 * the shortest way's move `m` and the position after it from the binary of
 * `m`, the Gray code, the rules of a move, the fewest moves left from any
 * position and its first move, the goal, the way's step, the spans and the
 * marks of a time, the count and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves a disc, or watches the shortest way move one a
 * beat, and the drawing, the counter and the figures follow at once. Exact
 * whole numbers, no time loop. Not ported: the page's start, which the page
 * takes from the defaults. A change to the model is made in Python first.
 */

export const PEGS = 3;
export const START_PEG = 0;
export const LUCAS_DISCS = 8;
export const LEGEND_DISCS = 64;
export const MOST_DISCS = 64;
export const MOST_PLAYED = 10;
export const YEAR_S = 365.25 * 86_400;
export const UNIVERSE_A = 13.787e9;
export const SPANS: readonly (readonly [string, number])[] = [
  ["seconds", 1.0],
  ["minutes", 60.0],
  ["hours", 3600.0],
  ["days", 86_400.0],
  ["years", YEAR_S],
  ["billion_years", 1e9 * YEAR_S],
];
export const MARKS: readonly (readonly [string, number])[] = [
  ["minute", 60.0],
  ["hour", 3600.0],
  ["day", 86_400.0],
  ["year", YEAR_S],
  ["universe", UNIVERSE_A * YEAR_S],
];

/** A position: each disc's peg, the smallest disc first. */
export type Pegs = readonly number[];

/** The engine's `Tower`: the discs played and the discs counted. */
export interface Tower {
  discs: number;
  count: number;
}

/** The engine's `Move`: the disc, 1 the smallest, the peg it leaves and the peg it goes to. */
export interface Move {
  disc: number;
  source: number;
  target: number;
}

/** The engine's `Span`, `Mark`, `HanoiCount` and `HanoiFigures`. */
export interface Span {
  value: number;
  unit: string;
}

export interface Mark {
  name: string;
  seconds: number;
  discs: number | null;
}

export interface HanoiCount {
  discs: number;
  moves: bigint;
  smallest: bigint;
  positions: bigint;
  seconds: number;
  years: number;
  universes: number;
  span: Span;
  marks: Mark[];
  beyond: string | null;
}

export interface HanoiFigures {
  discs: number;
  least: number;
  positions: number;
  goal: number;
  left: number;
  solved: boolean;
  step: number | null;
  gray: number | null;
  counted: Move | null;
  best: Move | null;
}

const whole = (x: number) => Number.isInteger(x);
const mod = (a: number, b: number) => ((a % b) + b) % b;

function counted(n: number): void {
  if (!(whole(n) && n >= 1 && n <= MOST_DISCS)) throw new Error(`a tower counts 1 to ${MOST_DISCS} whole discs`);
}

function played(n: number): void {
  if (!(whole(n) && n >= 1 && n <= MOST_PLAYED)) {
    throw new Error(`a tower played has 1 to ${MOST_PLAYED} whole discs`);
  }
}

function pegOk(p: number): void {
  if (!(whole(p) && p >= 0 && p < PEGS)) throw new Error("a peg is 0, 1 or 2");
}

function positionOk(pegs: Pegs): void {
  played(pegs.length);
  for (const p of pegs) pegOk(p);
}

function stepOk(n: number, m: number): void {
  if (!(whole(m) && m >= 0 && m <= 2 ** n - 1)) throw new Error("the shortest way has naught to 2ⁿ − 1 whole moves");
}

/** The engine's `Tower.__post_init__`: the same bounds, the same refusals. */
export function checkTower(t: Tower): void {
  played(t.discs);
  counted(t.count);
}

export function leastMoves(n: number): bigint {
  counted(n);
  return 2n ** BigInt(n) - 1n;
}

export function positions(n: number): bigint {
  counted(n);
  return 3n ** BigInt(n);
}

export function movesOfDisc(n: number, k: number): bigint {
  counted(n);
  if (!(whole(k) && k >= 1 && k <= n)) throw new Error("a disc is 1 to n");
  return 2n ** BigInt(n - k);
}

export function discOfMove(m: number): number {
  const most = 2 ** MOST_PLAYED - 1;
  if (!(whole(m) && m >= 1 && m <= most)) throw new Error(`a move played is 1 to ${most}`);
  return Math.clz32(0) - Math.clz32(m & -m);
}

export function moveOf(n: number, m: number): Move {
  played(n);
  stepOk(n, m);
  if (m === 0) throw new Error("the shortest way's moves are counted from 1");
  let source = (m & (m - 1)) % 3;
  let target = ((m | (m - 1)) + 1) % 3;
  if (n % 2 === 0) {
    source = mod(-source, 3);
    target = mod(-target, 3);
  }
  return { disc: discOfMove(m), source, target };
}

export function pegsAfter(n: number, m: number): number[] {
  played(n);
  stepOk(n, m);
  const out: number[] = [];
  for (let k = 1; k <= n; k++) {
    const times = Math.floor((m + 2 ** (k - 1)) / 2 ** k);
    const way = (n - k) % 2 === 0 ? -1 : 1;
    out.push(mod(way * times, PEGS));
  }
  return out;
}

export function gray(m: number): number {
  const most = 2 ** MOST_PLAYED - 1;
  if (!(whole(m) && m >= 0 && m <= most)) throw new Error(`a step played is naught to ${most}`);
  return m ^ (m >> 1);
}

export function topOf(pegs: Pegs, peg: number): number | null {
  positionOk(pegs);
  pegOk(peg);
  const at = pegs.indexOf(peg);
  return at < 0 ? null : at + 1;
}

export function refusal(pegs: Pegs, source: number, target: number): "same" | "empty" | "larger" | null {
  const top = topOf(pegs, source);
  const under = topOf(pegs, target);
  if (source === target) return "same";
  if (top === null) return "empty";
  if (under !== null && under < top) return "larger";
  return null;
}

export function moved(pegs: Pegs, source: number, target: number): number[] {
  const why = refusal(pegs, source, target);
  if (why !== null) throw new Error(`no such move: ${why}`);
  const disc = topOf(pegs, source);
  return pegs.map((p, i) => (i + 1 === disc ? target : p));
}

export function movesLeft(pegs: Pegs, goal: number): number {
  positionOk(pegs);
  pegOk(goal);
  let total = 0;
  let target = goal;
  for (let k = pegs.length; k >= 1; k--) {
    const peg = pegs[k - 1];
    if (peg !== target) {
      total += 2 ** (k - 1);
      target = PEGS - peg - target;
    }
  }
  return total;
}

export function bestMove(pegs: Pegs, goal: number): Move | null {
  positionOk(pegs);
  pegOk(goal);
  let best: Move | null = null;
  let target = goal;
  for (let k = pegs.length; k >= 1; k--) {
    const peg = pegs[k - 1];
    if (peg !== target) {
      best = { disc: k, source: peg, target };
      target = PEGS - peg - target;
    }
  }
  return best;
}

export function goalOf(pegs: Pegs): number {
  return movesLeft(pegs, 1) < movesLeft(pegs, 2) ? 1 : 2;
}

export function stepOf(pegs: Pegs, goal: number): number | null {
  const done = movesLeft(pegs, START_PEG);
  return BigInt(done + movesLeft(pegs, goal)) === leastMoves(pegs.length) ? done : null;
}

export function span(seconds: number): Span {
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("a time is naught or more");
  let [unit, size] = SPANS[0];
  for (const [name, length] of SPANS) {
    if (seconds >= length) [unit, size] = [name, length];
  }
  return { value: seconds / size, unit };
}

export function firstLonger(seconds: number): number | null {
  if (!(seconds >= 0)) throw new Error("a time is naught or more");
  for (let n = 1; n <= MOST_DISCS; n++) if (Number(leastMoves(n)) > seconds) return n;
  return null;
}

export function marks(): Mark[] {
  return MARKS.map(([name, seconds]) => ({ name, seconds, discs: firstLonger(seconds) }));
}

export function count(n: number): HanoiCount {
  const moves = leastMoves(n);
  const seconds = Number(moves);
  const marked = marks();
  const beyond = [...marked].reverse().find((m) => m.discs !== null && n >= m.discs);
  return {
    discs: n,
    moves,
    smallest: movesOfDisc(n, 1),
    positions: positions(n),
    seconds,
    years: seconds / YEAR_S,
    universes: seconds / YEAR_S / UNIVERSE_A,
    span: span(seconds),
    marks: marked,
    beyond: beyond?.name ?? null,
  };
}

/** The binary rule's move towards the right peg, made towards `goal`: the middle and the right peg swapped. */
function mirrored(move: Move, goal: number): Move {
  if (goal === 2) return move;
  return { disc: move.disc, source: mod(-move.source, PEGS), target: mod(-move.target, PEGS) };
}

export function figures(pegs: Pegs): HanoiFigures {
  const n = pegs.length;
  const goal = goalOf(pegs);
  const left = movesLeft(pegs, goal);
  const step = stepOf(pegs, goal);
  return {
    discs: n,
    least: Number(leastMoves(n)),
    positions: Number(positions(n)),
    goal,
    left,
    solved: left === 0,
    step,
    gray: step === null ? null : gray(step),
    counted: step !== null && left > 0 ? mirrored(moveOf(n, step + 1), goal) : null,
    best: bestMove(pegs, goal),
  };
}
