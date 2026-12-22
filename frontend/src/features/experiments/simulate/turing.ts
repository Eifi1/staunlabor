/**
 * The machine of four rules, in the browser: a port of
 * `backend/staunlabor/domain/experiments/turing_machine.py` — the cards read
 * and written, the machine step after step, whether it ever stops as far as
 * anyone can tell, all 20,736 machines of two cards, and the laps of the
 * champion of five — held to it by `simulate.test.ts`.
 *
 * Why here: the page walks ten million steps a second, and the reader changes a
 * rule and wants to see what comes of it. Whole numbers throughout. One thing
 * differs in form: the tape is an array with an end, `HALF_TAPE` squares to
 * either side of the start, where the engine keeps only what was written; the
 * engine's `run` stops at the same square. Not ported: `hydra`, which the
 * engine's tests use. A change to the model is made in Python first.
 */

export const MOST_CARDS = 6;
export const REACH = 6;
export const HALF_TAPE = 16_384;
export const LOOK = 2_000;
export const STOP = -1;
export const CENSUS_LOOK = 20;

const LETTERS = "ABCDEF";
/** The engine's `_KEPT`. */
const KEPT = 12;

export interface Rule {
  write: number;
  move: number;
  card: number;
}

type Cards = readonly Rule[];

export const MACHINES = {
  two: "1RB1LB_1LA1RH",
  three: "1RB1RH_1LB0RC_1LC1LA",
  four: "1RB1LB_1LA0LC_1RH1LD_1RD0RA",
  five: "1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RH0LA",
  next: "1RH0LA",
  sum: "1RB1RA_0LC1RB_0LH0RH",
  copy: "0RH0RB_0RC1RB_1LD1RC_0LE1LD_1RA1LE",
  trail: "1RA0RH",
  antihydra: "1RB1RA_0LC1LE_1LD1LC_1LA0LB_1LF1RE_1RH0RA",
} as const;
export type MachineName = keyof typeof MACHINES;

export const TAPES: Readonly<Partial<Record<MachineName, readonly number[]>>> = {
  next: [-3, -1, 0],
  sum: [0, 1, 3, 4, 5],
  copy: [0, 1, 2],
};

/** The engine's `Machine`: the cards, and the ones on the tape beforehand. */
export interface Machine {
  code: string;
  ones: readonly number[];
}

export const letterOf = (card: number): string => (card === STOP ? "H" : LETTERS[card]);

export function readCards(code: string): Rule[] {
  const parts = code.split("_");
  if (parts.length > MOST_CARDS || parts.some((part) => part.length !== 6)) {
    throw new Error(`one to ${MOST_CARDS} cards of two rules, each as 1RB`);
  }
  const known = LETTERS.slice(0, parts.length);
  return parts
    .flatMap((part) => [part.slice(0, 3), part.slice(3)])
    .map(([write, move, card]) => {
      if (!"01".includes(write) || !"LR".includes(move) || !`${known}H`.includes(card)) {
        throw new Error("a rule writes 0 or 1, goes L or R, and calls one of the cards or H");
      }
      return { write: Number(write), move: move === "R" ? 1 : -1, card: known.indexOf(card) };
    });
}

export function writeCards(cards: Cards): string {
  const rules = cards.map((r) => `${r.write}${r.move > 0 ? "R" : "L"}${letterOf(r.card)}`);
  return Array.from({ length: rules.length / 2 }, (_, i) => rules[2 * i] + rules[2 * i + 1]).join("_");
}

/** The engine's `Machine.__post_init__`: the same bounds, the same refusals. */
export function checkMachine(machine: Machine): void {
  readCards(machine.code);
  machine.ones.forEach((at, i) => {
    if (!Number.isInteger(at) || Math.abs(at) > REACH || (i > 0 && at <= machine.ones[i - 1])) {
      throw new Error(`ones on squares from −${REACH} to ${REACH}, each once and in order`);
    }
  });
}

/** The machine at one moment: the engine's `Shown`, with the whole tape, the start in its middle. */
export interface Walk {
  steps: number;
  card: number;
  at: number;
  tape: Uint8Array;
  left: number;
  right: number;
  off: boolean;
}

export function begin(machine: Machine): Walk {
  checkMachine(machine);
  const tape = new Uint8Array(2 * HALF_TAPE + 1);
  for (const at of machine.ones) tape[HALF_TAPE + at] = 1;
  return { steps: 0, card: 0, at: 0, tape, left: 0, right: 0, off: false };
}

/** `count` more steps, or fewer if it stops or comes to the tape's end; `walk` itself stays as it is. */
export function go(cards: Cards, walk: Walk, count: number): Walk {
  const tape = walk.tape.slice();
  // The rules as plain arrays: this loop runs some 47 million times for the champion of five cards.
  const write = cards.map((r) => r.write);
  const move = cards.map((r) => r.move);
  const next = cards.map((r) => r.card);
  let { card, at, steps, left, right } = walk;
  const last = steps + count;
  while (card !== STOP && steps < last && at < HALF_TAPE && at > -HALF_TAPE) {
    const line = 2 * card + tape[HALF_TAPE + at];
    tape[HALF_TAPE + at] = write[line];
    at += move[line];
    card = next[line];
    steps++;
    if (card !== STOP) {
      if (at < left) left = at;
      else if (at > right) right = at;
    }
  }
  return { steps, card, at, tape, left, right, off: Math.abs(at) >= HALF_TAPE };
}

export const symbolAt = (walk: Walk, at: number): number => walk.tape[HALF_TAPE + at] ?? 0;

export const countOnes = (walk: Walk): number => walk.tape.reduce((sum, symbol) => sum + symbol, 0);

// ── does it ever stop? ───────────────────────────────────────────────────────

export interface Fate {
  kind: "stops" | "repeats" | "no_stop" | "unknown";
  steps: number;
  period: number;
  shift: number;
}

interface Moment {
  step: number;
  card: number;
  at: number;
  tape: Uint8Array;
  back: number;
}

function canStop(cards: Cards): boolean {
  const seen = new Set([0]);
  // A set takes new members while it is walked, and walks them too.
  for (const card of seen) {
    for (const rule of cards.slice(2 * card, 2 * card + 2)) {
      if (rule.card === STOP) return true;
      seen.add(rule.card);
    }
  }
  return false;
}

/** The engine's `_same`, the squares counted within the arrays. */
function same(before: Uint8Array, at: number, after: Uint8Array, then: number, first: number, last: number): boolean {
  for (let x = first; x <= last; x++) if ((before[at + x] ?? 0) !== (after[then + x] ?? 0)) return false;
  return true;
}

const ending = (kind: Fate["kind"], steps = 0, period = 0, shift = 0): Fate => ({ kind, steps, period, shift });

function again(records: readonly Moment[], now: Moment): Fate | null {
  for (let i = records.length - 1; i >= 0; i--) {
    const old = records[i];
    const back = old.back - old.at;
    if (old.card === now.card && same(old.tape, old.at, now.tape, now.at, Math.min(back, 0), Math.max(back, 0))) {
      return ending("repeats", old.step, now.step - old.step, now.at - old.at);
    }
  }
  return null;
}

/** Whether the machine ever stops, as far as `look` steps can tell. */
export const fate = (machine: Machine, look = LOOK): Fate => decide(readCards(machine.code), machine.ones, look);

/** The engine's `fate`, from the cards themselves: the map asks 20,736 times. */
function decide(cards: Cards, ones: readonly number[], look: number): Fate {
  if (!canStop(cards)) return ending("no_stop");
  // Room for every step in either direction; `zero` is the start.
  const zero = look + REACH + 1;
  const tape = new Uint8Array(2 * zero + 1);
  for (const at of ones) tape[zero + at] = 1;
  let left = zero + Math.min(0, ...ones);
  let right = zero + Math.max(0, ...ones);
  const lefts: Moment[] = [];
  const rights: Moment[] = [];
  let mark: Moment = { step: 0, card: 0, at: zero, tape: tape.slice(), back: zero };
  let card = 0;
  let at = zero;
  for (let step = 1; step <= look; step++) {
    const rule = cards[2 * card + tape[at]];
    tape[at] = rule.write;
    at += rule.move;
    card = rule.card;
    if (card === STOP) return ending("stops", step);
    for (const old of rights) old.back = Math.min(old.back, at);
    for (const old of lefts) old.back = Math.max(old.back, at);
    if (at < left || at > right) {
      const records = at < left ? lefts : rights;
      left = Math.min(left, at);
      right = Math.max(right, at);
      const now = { step, card, at, tape: tape.slice(), back: at };
      const found = again(records, now);
      if (found) return found;
      records.push(now);
      if (records.length > KEPT) records.shift();
    } else if (card === mark.card && at === mark.at && same(mark.tape, 0, tape, 0, left, right)) {
      return ending("repeats", mark.step, step - mark.step);
    }
    if (step >= 2 * mark.step) mark = { step, card, at, tape: tape.slice(), back: at };
  }
  return ending("unknown", look);
}

// ── all of them ──────────────────────────────────────────────────────────────

/** Radó's `(4(n + 1))²ⁿ`; exact to four cards, which is as far as a double counts whole numbers here. */
export const machines = (cards: number): number => (4 * (cards + 1)) ** (2 * cards);

const PAIR_RULES: readonly Rule[] = [0, 1, STOP].flatMap((card) =>
  [0, 1].flatMap((write) => [-1, 1].map((move) => ({ write, move, card }))),
);
/** The map's side: 12 · 12 rules of card A across, those of card B down. */
export const SIDE = PAIR_RULES.length ** 2;

/** The machine of two cards on the map's square `index`, row after row. */
export function pair(index: number): Rule[] {
  const [across, down] = [index % SIDE, Math.floor(index / SIDE)];
  const rules = [across, down].flatMap((card) => [Math.floor(card / 12), card % 12]);
  return rules.map((i) => PAIR_RULES[i]);
}

/** All 20,736 machines of two cards: the steps until each stops, 0 for never, −1 if that could not be told. */
export function census(): number[] {
  return Array.from({ length: SIDE * SIDE }, (_, index) => {
    const found = decide(pair(index), [], CENSUS_LOOK);
    return found.kind === "unknown" ? -1 : found.kind === "stops" ? found.steps : 0;
  });
}

// ── the champion of five cards ───────────────────────────────────────────────

/** `C(n)` at a lap's start, and the steps to the next, or to the end. */
export interface Lap {
  n: number;
  steps: number;
}

export function laps(): Lap[] {
  const out: Lap[] = [];
  for (let n = 0; ;) {
    const k = Math.floor(n / 3);
    const rest = n % 3;
    if (rest === 2) return [...out, { n, steps: 6 * k + 12 }];
    out.push({ n, steps: 5 * k * k + (rest === 0 ? 19 * k + 15 : 25 * k + 27) });
    n = 5 * k + (rest === 0 ? 6 : 9);
  }
}
