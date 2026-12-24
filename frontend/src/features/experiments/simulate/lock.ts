/**
 * The pin tumbler lock, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pin_tumbler.py` — the count of the keys the makers'
 * rule leaves, which pins a key brings to the shear line, how many keys turn the lock and the
 * chance that a stranger's does, and locks drawn at random — held to it by `simulate.test.ts`.
 *
 * Why here: the reader cuts the key step by step and the pins follow at once. The page's lock
 * comes with the defaults. A change to the model is made in Python first.
 */

export const LEAST_PINS = 4;
export const MOST_PINS = 7;
export const LEAST_DEPTHS = 4;
export const MOST_DEPTHS = 10;
export const LEAST_STEP = 2;

/** The engine's `Lock`: depths, the rule for neighbours, the lock's two rows and the key in it. */
export interface Lock {
  depths: number;
  step: number;
  code: readonly number[];
  master: readonly number[];
  mastered: boolean;
  key: readonly number[];
}

/** The engine's `LockFigures`. */
export interface LockFigures {
  off: number[];
  at_line: number;
  steep: number | null;
  opens: boolean;
  all_keys: number;
  keys: number;
  mixtures: number;
  opening: number;
  chance: number;
  bits: number;
}

type Choices = readonly (readonly number[])[];

const whole = (v: number, least: number, most: number) => Number.isInteger(v) && v >= least && v <= most;
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

function checkSize(pins: number, depths: number, step: number): void {
  if (!whole(pins, LEAST_PINS, MOST_PINS)) throw new Error(`a lock has ${LEAST_PINS} to ${MOST_PINS} pins`);
  if (!whole(depths, LEAST_DEPTHS, MOST_DEPTHS)) {
    throw new Error(`a cut has ${LEAST_DEPTHS} to ${MOST_DEPTHS} depths`);
  }
  if (!whole(step, LEAST_STEP, MOST_DEPTHS - 1)) {
    throw new Error(`neighbouring cuts differ by up to ${LEAST_STEP} to ${MOST_DEPTHS - 1} steps`);
  }
}

/** The engine's `Lock.__post_init__`. */
function checkLock(lock: Lock): void {
  checkSize(lock.code.length, lock.depths, lock.step);
  for (const row of [lock.code, lock.master, lock.key]) {
    if (row.length !== lock.code.length) throw new Error("every key has a cut for every pin");
    if (row.some((a) => !whole(a, 1, lock.depths))) {
      throw new Error(`a cut is a whole depth from 1 to ${lock.depths}`);
    }
  }
  if (steepAt(lock.code, lock.step) !== null || steepAt(lock.master, lock.step) !== null) {
    throw new Error("the lock's own keys keep the rule for neighbouring cuts");
  }
}

function steepAt(row: readonly number[], step: number): number | null {
  const at = row.findIndex((a, i) => i < row.length - 1 && Math.abs(a - row[i + 1]) > step);
  return at < 0 ? null : at;
}

const depthsTo = (depths: number) => Array.from({ length: depths }, (_, i) => i + 1);

function rowsLeft(choices: Choices, step: number): number[][] {
  const table = [choices[choices.length - 1].map(() => 1)];
  for (let i = choices.length - 2; i >= 0; i--) {
    const after = table[0];
    table.unshift(choices[i].map((a) => sum(after.filter((_, j) => Math.abs(a - choices[i + 1][j]) <= step))));
  }
  return table;
}

function count(choices: Choices, step: number): number {
  return sum(rowsLeft(choices, step)[0]);
}

function allowed(pins: number, depths: number, step: number): number {
  checkSize(pins, depths, step);
  return count(
    Array.from({ length: pins }, () => depthsTo(depths)),
    step,
  );
}

function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function rowFrom(choices: Choices, step: number, seed: number, first: number): number[] {
  const table = rowsLeft(choices, step);
  const row: number[] = [];
  choices.forEach((depths, i) => {
    const left = depths.map((a, j) => (i === 0 || Math.abs(a - row[i - 1]) <= step ? table[i][j] : 0));
    let at = Math.floor(draw(seed, first + i) * sum(left));
    const j = left.findIndex((w) => {
      if (at < w) return true;
      at -= w;
      return false;
    });
    row.push(depths[j]);
  });
  return row;
}

export function drawn(pins: number, depths: number, step: number, seed: number): Lock {
  checkSize(pins, depths, step);
  if (!whole(seed, 0, 2 ** 32 - 1)) throw new Error("a seed is a whole number of 32 bits");
  const every = Array.from({ length: pins }, () => depthsTo(depths));
  const code = rowFrom(every, step, seed, 0);
  const others = code.map((c) => depthsTo(depths).filter((a) => a !== c));
  return {
    depths,
    step,
    code,
    master: rowFrom(others, step, seed, pins),
    mastered: false,
    key: rowFrom(every, step, seed, 2 * pins),
  };
}

function cutsOf(lock: Lock): number[][] {
  return lock.code.map((c, i) => (!lock.mastered || c === lock.master[i] ? [c] : [c, lock.master[i]]));
}

export function figures(lock: Lock): LockFigures {
  checkLock(lock);
  const cuts = cutsOf(lock);
  const off = cuts.map((pin, i) =>
    pin.map((c) => c - lock.key[i]).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)),
  );
  const steep = steepAt(lock.key, lock.step);
  const keys = allowed(lock.code.length, lock.depths, lock.step);
  const opening = count(cuts, lock.step);
  return {
    off,
    at_line: off.filter((o) => o === 0).length,
    steep,
    opens: steep === null && off.every((o) => o === 0),
    all_keys: lock.depths ** lock.code.length,
    keys,
    mixtures: cuts.reduce((product, pin) => product * pin.length, 1),
    opening,
    chance: opening / keys,
    bits: Math.log2(keys / opening),
  };
}

export function byPins(depths: number, step: number): [pins: number, all: number, keys: number, mastered: number][] {
  return Array.from({ length: MOST_PINS - LEAST_PINS + 1 }, (_, i) => {
    const pins = LEAST_PINS + i;
    const keys = allowed(pins, depths, step);
    return [pins, depths ** pins, keys, keys / 2 ** pins];
  });
}
