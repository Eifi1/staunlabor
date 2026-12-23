/**
 * Balls that order themselves, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sphere_packing.py` — the tray of equal hard
 * balls, the shaking by Metropolis' rule from a seeded draw (Mulberry32), an attempt's
 * rounds and strength, the balls laid in squares and in rows, what is read off a tray
 * (neighbours, directions, grains, the share covered), and the twenty attempts at each
 * fade — held to it by `simulate.test.ts`, ball by ball.
 *
 * Why here: the reader shakes, stops, takes a ball out and sees every ball move, some
 * ten thousand tries a frame. Not ported: the lone ball's mean height and the
 * densities, which the page states and the tests hold, and the page's start, which comes
 * with the defaults. A change to the model is made in Python first.
 */

export const WIDE = 20;
export const HIGH = 14;
export const BALLS = 195;
export const MOST_OUT = 20;
const BIGGEST = 0.5;
export const SWEEPS_PER_S = 3000;
export const HARD_SWEEPS = 3000;
export const REST_SWEEPS = 1500;
export const LEAST_STRENGTH = 0.1;
export const MOST_STRENGTH = 4;
export const MOST_FADE_S = 10;
const MOST_SEED = 2 ** 31 - 1;
const NEAR = 1.35;
const ALIKE = 0.5;
const LEAST_GRAIN = 5;
const WINDOW = [1, 1, 19, 8] as const;
const LINES = 50;
export const ROW = Math.sqrt(3) / 2;

const CELL = 1 / Math.sqrt(2);
const ACROSS = Math.ceil(WIDE / CELL) + 4;
const UP = Math.ceil(HIGH / CELL) + 4;

/** At strength 2, by the fade in seconds: the balls with six neighbours, per cent of those inside, twenty attempts each. */
export const ATTEMPTS: Record<string, readonly number[]> = {
  "0": [49, 29, 39, 46, 44, 35, 38, 31, 35, 36, 36, 40, 39, 30, 44, 31, 34, 41, 43, 49],
  "1": [78, 67, 48, 78, 43, 64, 52, 57, 57, 59, 76, 68, 60, 70, 54, 60, 44, 73, 59, 54],
  "2": [59, 66, 75, 71, 79, 80, 88, 85, 52, 60, 81, 76, 72, 63, 74, 64, 82, 67, 74, 66],
  "4": [76, 83, 83, 80, 73, 84, 85, 82, 74, 84, 79, 83, 71, 82, 54, 76, 64, 82, 87, 86],
  "8": [84, 84, 84, 79, 86, 69, 78, 83, 87, 93, 79, 84, 90, 80, 84, 89, 90, 88, 78, 92],
};

/** A ball's centre, in ball widths from the tray's lower left corner. */
export type Place = readonly [number, number];

/** The engine's `Shake`: the strength in ball widths, the fade in seconds of the picture, the draw's seed. */
export interface Shake {
  strength: number;
  fade_s: number;
  seed: number;
}

/** The engine's `Look`. */
export interface Look {
  neighbours: number[];
  inside: boolean[];
  direction: number[];
  inner: number;
  with_six: number;
  six_share: number;
  covered: number;
  grains: number[];
}

/** The engine's `Shake.__post_init__`: the same bounds, the same refusals. */
function checkShake({ strength, fade_s, seed }: Shake): void {
  if (!(strength >= LEAST_STRENGTH && strength <= MOST_STRENGTH)) {
    throw new Error(`the strength is ${LEAST_STRENGTH} to ${MOST_STRENGTH} ball widths`);
  }
  if (!(fade_s >= 0 && fade_s <= MOST_FADE_S)) throw new Error(`the shaking fades over naught to ${MOST_FADE_S} s`);
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MOST_SEED)) {
    throw new Error(`the seed is a whole number from 0 to ${MOST_SEED}`);
  }
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cellOf = (x: number, y: number) => (Math.floor(y / CELL) + 2) * ACROSS + Math.floor(x / CELL) + 2;

/** The cells round a cell in which a ball could be nearer than a ball width, the nearest first. */
const ROUND = [-2, -1, 0, 1, 2]
  .flatMap((up) => [-2, -1, 0, 1, 2].map((side) => [up, side]))
  .map(([up, side]) => ({ step: up * ACROSS + side, far: up * up + side * side }))
  .filter(({ far }) => far < 8)
  .sort((a, b) => a.far - b.far)
  .map(({ step }) => step);

/** The engine's `Tray`: the balls' places and the draw that shakes them. */
export class Tray {
  private readonly x: Float64Array;
  private readonly y: Float64Array;
  private readonly grid = new Int32Array(ACROSS * UP).fill(-1);
  private readonly next: () => number;

  constructor(places: readonly Place[], seed: number) {
    this.next = draws(seed);
    this.x = Float64Array.from(places, ([x]) => x);
    this.y = Float64Array.from(places, ([, y]) => y);
    places.forEach(([x, y], i) => {
      this.grid[cellOf(x, y)] = i;
    });
  }

  sweep(strength: number): void {
    const { next, grid, x: xs, y: ys } = this;
    for (let i = 0; i < xs.length; i += 1) {
      const u = next();
      const longest = BIGGEST * u * u;
      const x = xs[i] + longest * (2 * next() - 1);
      const up = longest * (2 * next() - 1);
      const y = ys[i] + up;
      const chance = next();
      if (!(x >= 0.5 && x <= WIDE - 0.5 && y >= 0.5 && y <= HIGH - 0.5)) continue;
      if (up > 0 && (strength <= 0 || chance >= Math.exp(-up / strength))) continue;
      const cell = cellOf(x, y);
      if (this.blocked(i, x, y, cell)) continue;
      grid[cellOf(xs[i], ys[i])] = -1;
      grid[cell] = i;
      xs[i] = x;
      ys[i] = y;
    }
  }

  private blocked(i: number, x: number, y: number, cell: number): boolean {
    const { grid, x: xs, y: ys } = this;
    for (const step of ROUND) {
      const j = grid[cell + step];
      if (j < 0 || j === i) continue;
      const dx = xs[j] - x;
      const dy = ys[j] - y;
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  }

  places(): Place[] {
    return Array.from(this.x, (x, i) => [x, this.y[i]] as const);
  }
}

export function inSquares(): Place[] {
  return Array.from({ length: BALLS }, (_, k) => [0.5 + (k % WIDE), 0.5 + Math.floor(k / WIDE)] as const);
}

export function inRows(): Place[] {
  const out: Place[] = [];
  for (let row = 0; out.length < BALLS; row += 1) {
    const [first, many] = row % 2 ? [1, WIDE - 1] : [0.5, WIDE];
    for (let k = 0; k < many && out.length < BALLS; k += 1) out.push([first + k, 0.5 + row * ROW]);
  }
  return out;
}

export function without(places: readonly Place[], ball: number): Place[] {
  if (!(ball >= 0 && ball < places.length)) throw new Error("there is no such ball in the tray");
  if (places.length <= BALLS - MOST_OUT) throw new Error(`at most ${MOST_OUT} balls are taken out`);
  return places.filter((_, k) => k !== ball);
}

const fadeSweeps = (shake: Shake) => Math.round(shake.fade_s * SWEEPS_PER_S);

export function plan(shake: Shake): number {
  checkShake(shake);
  return HARD_SWEEPS + fadeSweeps(shake) + REST_SWEEPS;
}

export function strengthAt(shake: Shake, sweep: number): number {
  const faded = sweep + 1 - HARD_SWEEPS;
  if (faded <= 0) return shake.strength;
  const fade = fadeSweeps(shake);
  return faded < fade ? shake.strength * (1 - faded / fade) : 0;
}

export function attempt(shake: Shake): Place[] {
  const tray = new Tray(inSquares(), shake.seed);
  const all = plan(shake);
  for (let sweep = 0; sweep < all; sweep += 1) tray.sweep(strengthAt(shake, sweep));
  return tray.places();
}

function pairs(places: readonly Place[]): number[][] {
  const near: number[][] = places.map(() => []);
  places.forEach(([x, y], i) => {
    for (let j = i + 1; j < places.length; j += 1) {
      const dx = places[j][0] - x;
      const dy = places[j][1] - y;
      if (dx * dx + dy * dy < NEAR * NEAR) {
        near[i].push(j);
        near[j].push(i);
      }
    }
  });
  return near;
}

function orderOf(places: readonly Place[], near: number[][]): Place[] {
  return places.map(([x, y], i) => {
    let re = 0;
    let im = 0;
    for (const j of near[i]) {
      const angle = 6 * Math.atan2(places[j][1] - y, places[j][0] - x);
      re += Math.cos(angle);
      im += Math.sin(angle);
    }
    const n = near[i].length;
    return n ? [re / n, im / n] : [0, 0];
  });
}

const insideOf = (places: readonly Place[]): boolean[] =>
  places.map(
    ([x, y]) => x > 1 && x < WIDE - 1 && y > 1 && places.some(([a, b]) => Math.abs(a - x) < 0.75 && b - y > 0.5),
  );

function grainsOf(near: number[][], order: Place[]): number[] {
  const seen = near.map((others) => others.length !== 6);
  const sizes: number[] = [];
  for (let start = 0; start < near.length; start += 1) {
    if (seen[start]) continue;
    seen[start] = true;
    const grain = [start];
    for (const i of grain) {
      const [a, b] = order[i];
      for (const j of near[i]) {
        const [c, d] = order[j];
        if (seen[j] || a * c + b * d <= ALIKE * Math.hypot(a, b) * Math.hypot(c, d)) continue;
        seen[j] = true;
        grain.push(j);
      }
    }
    if (grain.length >= LEAST_GRAIN) sizes.push(grain.length);
  }
  return sizes.sort((a, b) => b - a);
}

function covered(places: readonly Place[]): number {
  const [left, low, right, high] = WINDOW;
  const lines = Math.round((high - low) * LINES);
  let total = 0;
  for (const [x, y] of places) {
    const first = Math.max(0, Math.ceil((y - 0.5 - low) * LINES - 0.5));
    const last = Math.min(lines - 1, Math.floor((y + 0.5 - low) * LINES - 0.5));
    for (let line = first; line <= last; line += 1) {
      const off = low + (line + 0.5) / LINES - y;
      const half = Math.sqrt(Math.max(0, 0.25 - off * off));
      total += Math.max(0, Math.min(right, x + half) - Math.max(left, x - half));
    }
  }
  return total / (lines * (right - left));
}

/** The rows' direction in degrees, 0 to 60, to a millionth; naught where there is none. */
function turned(re: number, im: number): number {
  if (Math.hypot(re, im) < 1e-9) return 0;
  const degrees = Math.floor(((Math.atan2(im, re) * 180) / Math.PI / 6) * 1e6 + 0.5) / 1e6;
  return degrees < 0 ? degrees + 60 : degrees;
}

export function look(places: readonly Place[]): Look {
  const near = pairs(places);
  const order = orderOf(places, near);
  const inside = insideOf(places);
  const inner = inside.filter(Boolean).length;
  const withSix = near.filter((others, i) => inside[i] && others.length === 6).length;
  return {
    neighbours: near.map((others) => others.length),
    inside,
    direction: order.map(([re, im]) => turned(re, im)),
    inner,
    with_six: withSix,
    six_share: inner ? withSix / inner : 0,
    covered: covered(places),
    grains: grainsOf(near, order),
  };
}
