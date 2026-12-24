/**
 * The clock whose pendulums are all alike, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/atomic_clock.py` — the toss, the share of the caesium
 * atoms that one flash or two turn, the middle fringe's width, the tosses drawn from a seed
 * (Mulberry32), the clock that turns its own microwave and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the microwave and the next cloud answers at once. The page's start
 * comes with the defaults. A change to the model is made in Python first.
 */

export const CAESIUM_HZ = 9_192_631_770;
export const GRAVITY = 9.80665;
export const FLASH_S = 0.01;
export const CYCLE_S = 1.6;
export const BOX_M = 0.635;
export const COUNT_M = 0.3;
export const DAY_S = 86_400;
export const COUNTED = 1000;
export const SETTLING = 10;
export const LEAST_HEIGHT_CM = 5;
export const MOST_HEIGHT_CM = 100;
export const MOST_ATOMS = 10_000_000;
export const MOST_OFFSET_HZ = 5;
export const MOST_PAIRS = 5000;

/** The engine's `Setup`. */
export interface Setup {
  flashes: number;
  height_cm: number;
  atoms: number;
  offset_hz: number;
}

/** The engine's `ClockFigures`. */
export interface ClockFigures {
  waiting_s: number;
  width_hz: number;
  neighbour_hz: number | null;
  share: number;
  toss_error: number;
  day_error: number;
  counted_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.flashes !== 1 && s.flashes !== 2) throw new Error("the atoms get one flash or two");
  if (!(s.height_cm >= LEAST_HEIGHT_CM && s.height_cm <= MOST_HEIGHT_CM)) {
    throw new Error(`the atoms rise ${LEAST_HEIGHT_CM} to ${MOST_HEIGHT_CM} cm above the box`);
  }
  if (!Number.isInteger(s.atoms) || s.atoms < 1 || s.atoms > MOST_ATOMS) {
    throw new Error(`a cloud has 1 to ${MOST_ATOMS} atoms`);
  }
  if (!(Math.abs(s.offset_hz) <= MOST_OFFSET_HZ)) throw new Error(`the microwave is up to ${MOST_OFFSET_HZ} Hz off`);
}

function waitingS(heightCm: number): number {
  return 2 * Math.sqrt((2 * heightCm) / 100 / GRAVITY);
}

export function cloudM(heightCm: number, t: number): number {
  const v = Math.sqrt(2 * GRAVITY * (BOX_M + heightCm / 100));
  return Math.max(0, v * t - (GRAVITY * t * t) / 2);
}

export function passesS(heightCm: number): readonly [number, number, number] {
  const top = BOX_M + heightCm / 100;
  const apex = Math.sqrt((2 * top) / GRAVITY);
  const half = waitingS(heightCm) / 2;
  return [apex - half, apex + half, apex + Math.sqrt((2 * (top - COUNT_M)) / GRAVITY)];
}

function oneFlash(offsetHz: number): number {
  const b = Math.PI / FLASH_S;
  const omega = Math.hypot(b, 2 * Math.PI * offsetHz);
  return ((b / omega) * Math.sin((omega * FLASH_S) / 2)) ** 2;
}

function twoFlashes(offsetHz: number, waiting: number): number {
  const delta = 2 * Math.PI * offsetHz;
  const b = Math.PI / 2 / FLASH_S;
  const omega = Math.hypot(b, delta);
  const [turn, wait] = [(omega * FLASH_S) / 2, (delta * (waiting - FLASH_S)) / 2];
  const inner = Math.cos(turn) * Math.cos(wait) - (delta / omega) * Math.sin(turn) * Math.sin(wait);
  return (((2 * b) / omega) * Math.sin(turn) * inner) ** 2;
}

export function share(s: Setup, offsetHz: number): number {
  return s.flashes === 1 ? oneFlash(offsetHz) : twoFlashes(offsetHz, waitingS(s.height_cm));
}

function widthHz(s: Setup): number {
  let [low, high] = [0, s.flashes === 1 ? 1 / FLASH_S : 1 / (2 * waitingS(s.height_cm))];
  for (let i = 0; i < 50; i += 1) {
    const middle = (low + high) / 2;
    if (share(s, middle) > 0.5) low = middle;
    else high = middle;
  }
  return low + high;
}

function slopePerHz(s: Setup): number {
  const at = widthHz(s) / 2;
  const step = at * 1e-4;
  return (share(s, at - step) - share(s, at + step)) / (2 * step);
}

function tossError(s: Setup): number {
  return 1 / (2 * Math.sqrt(s.atoms) * slopePerHz(s)) / CAESIUM_HZ;
}

function errorAfter(s: Setup, seconds: number): number {
  return tossError(s) * Math.sqrt(CYCLE_S / seconds);
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  if (!Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32) throw new Error("a seed is a whole number of 32 bits");
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function changed(p: number, atoms: number, draw: () => number): number {
  if (atoms <= COUNTED) {
    let count = 0;
    for (let i = 0; i < atoms; i += 1) if (draw() < p) count += 1;
    return count;
  }
  const far = Math.sqrt(-2 * Math.log(1 - draw()));
  const bell = far * Math.cos(2 * Math.PI * draw());
  const count = Math.floor(atoms * p + Math.sqrt(atoms * p * Math.max(0, 1 - p)) * bell + 0.5);
  return Math.min(atoms, Math.max(0, count));
}

export function ask(s: Setup, offsetHz: number, seed: number): number {
  checkSetup(s);
  return changed(share(s, offsetHz), s.atoms, draws(seed)) / s.atoms;
}

export function regulate(s: Setup, pairs: number, seed: number): readonly number[] {
  checkSetup(s);
  if (!Number.isInteger(pairs) || pairs < 1 || pairs > MOST_PAIRS) {
    throw new Error(`the clock turns itself 1 to ${MOST_PAIRS} times`);
  }
  const draw = draws(seed);
  const [half, slope] = [widthHz(s) / 2, slopePerHz(s)];
  let at = s.offset_hz;
  const out = [at];
  for (let i = 0; i < pairs; i += 1) {
    const low = changed(share(s, at - half), s.atoms, draw);
    const high = changed(share(s, at + half), s.atoms, draw);
    at -= (low - high) / s.atoms / (2 * slope);
    out.push(at);
  }
  return out;
}

export function figures(s: Setup): ClockFigures {
  checkSetup(s);
  const width = widthHz(s);
  return {
    waiting_s: waitingS(s.height_cm),
    width_hz: width,
    neighbour_hz: s.flashes === 2 ? 2 * width : null,
    share: share(s, s.offset_hz),
    toss_error: tossError(s),
    day_error: errorAfter(s, DAY_S),
    counted_s: passesS(s.height_cm)[2],
  };
}
