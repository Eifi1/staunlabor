/**
 * A picture made of waves, in the browser: a port of
 * `backend/staunlabor/domain/experiments/image_cosines.py` — a grey picture cut
 * into blocks of 8 by 8 points, each a sum of 64 waves, the waves rounded or left
 * out, and the bits a file needs for the rest — held to it by `simulate.test.ts`.
 *
 * Why here: the picture is put together anew as the slider moves, 432 blocks at a
 * time. The cosines are made of square roots alone, as there, so both sides round
 * alike. A change to the model is made in Python first.
 */

import { picture, SIDE, type Picture, type PictureName } from "./pixels-pictures";

export { picture, SIDE, type PictureName };

export const WAVES = SIDE * SIDE;
const MIDDLE = 128;
const WHITE = 255;

/** ITU-T T.81, Annex K, table K.1: the steps for brightness, those of quality 50. */
export const STEPS: readonly number[] = [
  ...[16, 11, 10, 16, 24, 40, 51, 61],
  ...[12, 12, 14, 19, 26, 58, 60, 55],
  ...[14, 13, 16, 24, 40, 57, 69, 56],
  ...[14, 17, 22, 29, 51, 87, 80, 62],
  ...[18, 22, 37, 56, 68, 109, 103, 77],
  ...[24, 35, 55, 64, 81, 104, 113, 92],
  ...[49, 64, 78, 87, 103, 121, 120, 101],
  ...[72, 92, 95, 98, 112, 100, 103, 99],
];

/** §K.3.3: how many codes are 1, 2, 3 … 16 bits long, and what the longer list's stand for. */
const FIRST_CODES = [0, 1, 5, 1, 1, 1, 1, 1, 1];
const WAVE_CODES = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125];
const WAVE_VALUES = [
  "01020300041105122131410613516107227114328191a1082342b1c11552d1f0",
  "2433627282090a161718191a25262728292a3435363738393a43444546474849",
  "4a535455565758595a636465666768696a737475767778797a83848586878889",
  "8a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5",
  "c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8",
  "f9fa",
].join("");
const BLOCK_ENDS = 0x00;
const SIXTEEN_NOUGHTS = 0xf0;

type Numbers = ArrayLike<number>;

/** A picture after its waves were thinned out: its grey steps, each block's strengths as they
 *  are left, the share of the numbers left, the bits (none where nothing was rounded), and by
 *  how many grey steps a point is off on average. */
export interface Result {
  samples: Uint8Array;
  kept: readonly Float64Array[];
  share: number;
  bits: number | null;
  error: number;
}

// ── the waves ───────────────────────────────────────────────────────────────

/** cos(k π / 16) for k from 0 to 31, by halving angles. */
function cosines(): number[] {
  const { sqrt } = Math;
  const c4 = sqrt(0.5);
  const [c2, c6] = [sqrt((1 + c4) / 2), sqrt((1 - c4) / 2)];
  const [c1, c3] = [sqrt((1 + c2) / 2), sqrt((1 + c6) / 2)];
  const [c5, c7] = [sqrt((1 - c6) / 2), sqrt((1 - c2) / 2)];
  const half = [1, c1, c2, c3, c4, c5, c6, c7, 0, -c7, -c6, -c5, -c4, -c3, -c2, -c1];
  return [...half, ...half.map((c) => -c)];
}

const COSINES = cosines();
/** Wave `u` at the point `x`, at `8 u + x`, scaled so that nothing grows or shrinks. */
const TABLE = Float64Array.from(
  { length: WAVES },
  (_, k) => (k < SIDE ? Math.sqrt(0.5) : COSINES[((2 * (k % SIDE) + 1) * (k >> 3)) % 32]) / 2,
);

/** §A.3.6: along the diagonals from the slowest wave to the quickest, turning at each end. */
export const ZIGZAG: readonly number[] = Array.from({ length: WAVES }, (_, place) => place).sort((a, b) => {
  const [across, down] = [(k: number) => k % SIDE, (k: number) => k >> 3];
  const key = (k: number) => {
    const diagonal = across(k) + down(k);
    return SIDE * 2 * diagonal + (diagonal % 2 ? down(k) : across(k));
  };
  return key(a) - key(b);
});

/** The 64 strengths of a block's waves, taken from a picture at `left`, `top`. */
function forward(whole: Picture, left: number, top: number): Float64Array {
  const lines = new Float64Array(WAVES);
  const out = new Float64Array(WAVES);
  for (let y = 0; y < SIDE; y++)
    for (let u = 0; u < SIDE; u++) {
      let total = 0;
      for (let x = 0; x < SIDE; x++)
        total += (whole.samples[(top + y) * whole.width + left + x] - MIDDLE) * TABLE[u * SIDE + x];
      lines[y * SIDE + u] = total;
    }
  for (let v = 0; v < SIDE; v++)
    for (let u = 0; u < SIDE; u++) {
      let total = 0;
      for (let y = 0; y < SIDE; y++) total += lines[y * SIDE + u] * TABLE[v * SIDE + y];
      out[v * SIDE + u] = total;
    }
  return out;
}

/** The block the waves add up to, before it is rounded to grey steps. */
export function inverse(strengths: Numbers): Float64Array {
  const lines = new Float64Array(WAVES);
  const out = new Float64Array(WAVES);
  for (let v = 0; v < SIDE; v++)
    for (let x = 0; x < SIDE; x++) {
      let total = 0;
      for (let u = 0; u < SIDE; u++) total += strengths[v * SIDE + u] * TABLE[u * SIDE + x];
      lines[v * SIDE + x] = total;
    }
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      let total = 0;
      for (let v = 0; v < SIDE; v++) total += lines[v * SIDE + x] * TABLE[v * SIDE + y];
      out[y * SIDE + x] = total + MIDDLE;
    }
  return out;
}

const taken = new Map<PictureName, readonly Float64Array[]>();

/** The strengths of every block of a picture, line by line from the upper left; kept. */
export function strengthsOf(name: PictureName): readonly Float64Array[] {
  const known = taken.get(name);
  if (known) return known;
  const whole = picture(name);
  const blocks: Float64Array[] = [];
  for (let top = 0; top < whole.height; top += SIDE)
    for (let left = 0; left < whole.width; left += SIDE) blocks.push(forward(whole, left, top));
  taken.set(name, blocks);
  return blocks;
}

// ── the rounding and the bits ───────────────────────────────────────────────

/** The 64 steps of a quality from 1 to 100, as the Independent JPEG Group scales them. */
export function stepsAt(quality: number): number[] {
  if (!Number.isInteger(quality) || quality < 1 || quality > 100)
    throw new RangeError(`the quality goes from 1 to 100, not ${quality}`);
  const percent = quality < 50 ? Math.floor(5000 / quality) : 200 - 2 * quality;
  return STEPS.map((step) => Math.min(255, Math.max(1, Math.floor((step * percent + 50) / 100))));
}

/** The length of each value's code, by the value. */
function lengths(counts: readonly number[], values: readonly number[]): number[] {
  const out: number[] = [];
  let at = 0;
  counts.forEach((count, k) => {
    for (let i = 0; i < count; i++) out[values[at++]] = k + 1;
  });
  return out;
}

const FIRST = lengths(
  FIRST_CODES,
  Array.from({ length: 12 }, (_, k) => k),
);
const WAVE = lengths(
  WAVE_CODES,
  (WAVE_VALUES.match(/../g) ?? []).map((pair) => parseInt(pair, 16)),
);

/** Binary digits of a whole number, its sign left aside: 0 for 0. */
const bitLength = (value: number) => 32 - Math.clz32(Math.abs(value));

/** The bits of one block's whole numbers, `previous` the first number of the block before. */
function blockBits(numbers: Numbers, previous: number): number {
  let length = bitLength(numbers[0] - previous);
  let bits = FIRST[length] + length;
  let noughts = 0;
  for (const place of ZIGZAG.slice(1)) {
    if (numbers[place] === 0) {
      noughts += 1;
      continue;
    }
    for (; noughts > 15; noughts -= 16) bits += WAVE[SIXTEEN_NOUGHTS];
    length = bitLength(numbers[place]);
    bits += WAVE[16 * noughts + length] + length;
    noughts = 0;
  }
  return bits + (noughts ? WAVE[BLOCK_ENDS] : 0);
}

// ── a whole picture ─────────────────────────────────────────────────────────

/** The grey steps of a picture from its blocks' waves, whole numbers from 0 to 255. */
function putTogether(whole: Picture, blocks: readonly Numbers[]): Uint8Array {
  const samples = new Uint8Array(whole.samples.length);
  const across = whole.width / SIDE;
  blocks.forEach((strengths, index) => {
    const start = Math.floor(index / across) * SIDE * whole.width + (index % across) * SIDE;
    inverse(strengths).forEach((grey, place) => {
      samples[start + (place >> 3) * whole.width + (place % SIDE)] = Math.min(
        WHITE,
        Math.max(0, Math.floor(grey + 0.5)),
      );
    });
  });
  return samples;
}

const off = (whole: Picture, samples: Uint8Array) =>
  samples.reduce((total, grey, k) => total + Math.abs(grey - whole.samples[k]), 0) / samples.length;

/** The picture as a file of this quality gives it back. */
export function saved(name: PictureName, quality: number): Result {
  const [whole, steps] = [picture(name), stepsAt(quality)];
  let [bits, left, before] = [0, 0, whole.previous];
  const kept = strengthsOf(name).map((strengths) => {
    const numbers = strengths.map((s, k) => Math.floor(s / steps[k] + 0.5));
    bits += blockBits(numbers, before);
    before = numbers[0];
    left += numbers.reduce((n, number) => n + (number === 0 ? 0 : 1), 0);
    return numbers.map((number, k) => number * steps[k]);
  });
  const samples = putTogether(whole, kept);
  return { samples, kept, share: left / samples.length, bits, error: off(whole, samples) };
}

/** The picture from the first `waves` of every block's 64, in zigzag order, none rounded. */
export function firstWaves(name: PictureName, waves: number): Result {
  if (!Number.isInteger(waves) || waves < 1 || waves > WAVES)
    throw new RangeError(`a block has 1 to ${WAVES} waves, not ${waves}`);
  const chosen = new Set(ZIGZAG.slice(0, waves));
  const kept = strengthsOf(name).map((strengths) => strengths.map((s, k) => (chosen.has(k) ? s : 0)));
  const samples = putTogether(picture(name), kept);
  return { samples, kept, share: waves / WAVES, bits: null, error: off(picture(name), samples) };
}
