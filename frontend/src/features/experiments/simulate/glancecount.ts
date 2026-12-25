/**
 * At a glance, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/subitizing.py` — how
 * often a glance with only so many bits names a number of dots exactly, the visitor's seeded cards, and how his answers
 * are counted — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor's own answers never leave the page, and the model follows the sliders at once. The draws are
 * Mulberry32's, as the engine's. There is no route; a change to the model is made in Python first.
 */

import { draw } from "./stroop";

const RATE = 48.6;
const LARGEST = 100;
export const MOST_SHOWN = 15;
const FEW = 4;
/** So long the test's dots stand, ms. */
export const FLASH_MS = 200;
const SURE = 0.9;
/** The share of exact answers to 1 to 15 dots shown for 160, 320 or 640 ms, counted from the study's open data. */
export const PEOPLE: readonly number[] = [
  0.954, 0.96, 0.943, 0.878, 0.738, 0.582, 0.446, 0.381, 0.294, 0.214, 0.107, 0.192, 0.087, 0.103, 0.146,
];
export const COUNTS: readonly number[] = [15, 30];
/** The radius of the disc the dots' middles lie in, in the card's units. */
export const DISC = 88;
const APART = 20;
const RADII: readonly [number, number] = [5, 7.5];
const STEEPEST = 64;
const HALVINGS = 60;

/** 1 to `LARGEST`, and the sum of their inverse squares. */
const NUMBERS = Array.from({ length: LARGEST }, (_, i) => i + 1);
const PRIOR_SUM = NUMBERS.reduce((sum, k) => sum + 1 / (k * k), 0);

/** The engine's `Setup`: how many dots, for how long, and the most bits a glance yields. */
export interface Setup {
  shown: number;
  time_ms: number;
  most_bits: number;
}

/** The bits this glance yields and those the exact number would cost; the share of exact answers, the answers' mean and
 *  their scatter as a share of the number shown; the largest number named right in nine glances of ten. */
interface Figures {
  bits: number;
  need: number;
  exact: number;
  mean: number;
  spread: number;
  glance: number;
}

/** A dot, from the disc's middle. */
interface Dot {
  x: number;
  y: number;
  r: number;
}

/** A flash answered: how many dots there were and how many the visitor said. */
export interface Answer {
  shown: number;
  said: number;
}

/** Of the few or of the many: the flashes, how many were answered exactly, the mean error as a share of the number. */
interface Tally {
  flashes: number;
  right: number;
  off: number;
}

/** How many bits the exact number `n` costs. */
export const cost = (n: number): number => Math.log2(PRIOR_SUM * n * n);

/** The prior drawn towards `shown` with `beta`, and by how many bits it then differs from the prior. */
function tilted(shown: number, beta: number): { shares: number[]; bits: number } {
  const weights = NUMBERS.map((k) => Math.exp(-beta * (shown - k) ** 2) / (PRIOR_SUM * k * k));
  const whole = weights.reduce((sum, w) => sum + w, 0);
  const square = weights.reduce((sum, w, i) => sum + w * (shown - i - 1) ** 2, 0) / whole;
  return { shares: weights.map((w) => w / whole), bits: -(beta * square + Math.log(whole)) / Math.LN2 };
}

/** How often each number from 1 to 100 is answered to `shown` dots, with `bits` to spend. */
export function answers(shown: number, bits: number): number[] {
  if (!(bits >= 0)) throw new Error("no fewer than naught bits");
  if (bits >= cost(shown)) return NUMBERS.map((k) => (k === shown ? 1 : 0));
  let [low, high] = [0, STEEPEST];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (tilted(shown, middle).bits < bits) low = middle;
    else high = middle;
  }
  return tilted(shown, low).shares;
}

function glanceOf(bits: number): number {
  let n = 0;
  while (n < MOST_SHOWN && answers(n + 1, bits)[n] >= SURE) n += 1;
  return n;
}

/** The page's numbers for `s`. */
export function figures(s: Setup): Figures {
  if (!(Number.isInteger(s.shown) && s.shown >= 1 && s.shown <= MOST_SHOWN)) throw new Error("1 to 15 dots are shown");
  if (!(s.time_ms >= 20 && s.time_ms <= 640)) throw new Error("the dots stand for 20 to 640 ms");
  if (!(s.most_bits >= 2 && s.most_bits <= 6)) throw new Error("a glance yields 2 to 6 bits at most");
  const bits = Math.min(s.most_bits, (RATE * s.time_ms) / 1000);
  const said = answers(s.shown, bits);
  const mean = said.reduce((sum, share, i) => sum + (i + 1) * share, 0);
  const variance = said.reduce((sum, share, i) => sum + (i + 1 - mean) ** 2 * share, 0);
  return {
    bits,
    need: cost(s.shown),
    exact: said[s.shown - 1],
    mean,
    spread: Math.sqrt(variance) / s.shown,
    glance: glanceOf(bits),
  };
}

/** `count` seeded dots in the disc, none touching another. */
export function dots(seed: number, count: number): Dot[] {
  if (!(Number.isInteger(count) && count >= 1 && count <= MOST_SHOWN)) throw new Error("1 to 15 dots are shown");
  const placed: Dot[] = [];
  for (let i = 0; placed.length < count; i += 3) {
    const x = DISC * (2 * draw(seed, i) - 1);
    const y = DISC * (2 * draw(seed, i + 1) - 1);
    const r = RADII[0] + draw(seed, i + 2) * (RADII[1] - RADII[0]);
    const inside = x * x + y * y <= DISC * DISC;
    if (inside && placed.every((d) => (x - d.x) ** 2 + (y - d.y) ** 2 >= APART * APART)) placed.push({ x, y, r });
  }
  return placed;
}

/** A run's numbers, 1 to 15 each as often, shuffled. */
export function session(seed: number, count: number): number[] {
  if (!COUNTS.includes(count)) throw new Error("a run has 15 or 30 flashes");
  const numbers = Array.from({ length: count }, (_, k) => 1 + (k % MOST_SHOWN));
  for (let k = count - 1; k > 0; k--) {
    const j = Math.floor(draw(seed, k) * (k + 1));
    [numbers[k], numbers[j]] = [numbers[j], numbers[k]];
  }
  return numbers;
}

/** The answers to few dots (up to four) and to many, apart. */
export function tally(given: readonly Answer[]): [Tally, Tally] {
  const count = (many: boolean): Tally => {
    const part = given.filter((a) => a.shown > FEW === many);
    const errors = part.reduce((sum, a) => sum + Math.abs(a.said - a.shown) / a.shown, 0);
    return {
      flashes: part.length,
      right: part.filter((a) => a.said === a.shown).length,
      off: part.length > 0 ? errors / part.length : 0,
    };
  };
  return [count(false), count(true)];
}
