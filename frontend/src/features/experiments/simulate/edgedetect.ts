/**
 * The browser port of `domain/experiments/convolution_filter.py`: nine numbers laid over every pixel of a small grey picture.
 *
 * The page asks this, not a route: the answer follows the finger from pixel to pixel. Held to the engine by
 * `simulate/cases/edgedetect.json` (`simulate.test.ts`); a change is made in Python first.
 */

import type { EdgedetectRequest } from "@/shared/types/experiments";

export const WHITE = 255;
export const MOST_WEIGHT = 9;
export const MOST_DIVISOR = 16;
export const MOST_NOISE = 40;
const SEED = 795;

export type Setup = EdgedetectRequest;
export type PictureName = Setup["picture"];
export type KernelName = "copy" | "blur" | "sharpen" | "outline" | "upright" | "level";

/** Nine weights, row by row from the top left, and what their sum is divided by. */
export const KERNELS: Readonly<Record<KernelName, readonly [readonly number[], number]>> = {
  copy: [[0, 0, 0, 0, 1, 0, 0, 0, 0], 1],
  blur: [[1, 1, 1, 1, 1, 1, 1, 1, 1], 9],
  sharpen: [[0, -1, 0, -1, 5, -1, 0, -1, 0], 1],
  outline: [[-1, -1, -1, -1, 8, -1, -1, -1, -1], 1],
  upright: [[-1, 0, 1, -2, 0, 2, -1, 0, 1], 4],
  level: [[-1, -2, -1, 0, 0, 0, 1, 2, 1], 4],
};

/** Width and height of each picture in pixels. */
export const SIZES: Readonly<Record<PictureName, readonly [number, number]>> = {
  house: [48, 36],
  disc: [25, 25],
  sharp: [7, 5],
  soft: [7, 5],
};
const STRIPES = { sharp: [5, 7, 6, 4, 152, 148, 149], soft: [5, 7, 6, 61, 113, 148, 149] } as const;
const DISC = [8, 60, 200] as const;

export interface Picture {
  width: number;
  height: number;
  greys: readonly number[];
}

export interface Edge {
  across: number;
  down: number;
  strength: number;
}

export interface EdgedetectFigures {
  patch: readonly number[];
  answer: number;
  drawn: number;
  edge: Edge;
  balance: number;
  gain: number;
}

function check(s: Setup): void {
  if (!(s.picture in SIZES)) throw new Error("there is no such picture");
  if (!(s.noise >= 0 && s.noise <= MOST_NOISE)) throw new Error(`the noise is 0 to ${MOST_NOISE}`);
  if (s.weights.length !== 9) throw new Error("the grid has nine numbers");
  if (s.weights.some((w) => !Number.isInteger(w) || Math.abs(w) > MOST_WEIGHT))
    throw new Error(`a weight is a whole number from -${MOST_WEIGHT} to ${MOST_WEIGHT}`);
  if (!Number.isInteger(s.divisor) || s.divisor < 1 || s.divisor > MOST_DIVISOR)
    throw new Error(`the divisor is a whole number from 1 to ${MOST_DIVISOR}`);
  const [width, height] = SIZES[s.picture];
  const inside = s.x >= 0 && s.x < width && s.y >= 0 && s.y < height;
  if (!Number.isInteger(s.x) || !Number.isInteger(s.y) || !inside) throw new Error("the pixel is not in the picture");
}

/** The house's front: its door, its window of four panes, its wall. */
function front(x: number, y: number): number {
  if (x >= 14 && x <= 17 && y >= 21) return 70;
  return x >= 21 && x <= 25 && y >= 19 && y <= 23 && x !== 23 && y !== 21 ? 40 : 205;
}

/** Sky, sun, meadow, tree, and the house under its roof. */
function house(x: number, y: number): number {
  if (x >= 10 && x <= 29 && y >= 16 && y <= 28) return front(x, y);
  if (y >= 5 && y <= 15 && x >= 24 - y && x <= 15 + y) return 60;
  if (x >= 37 && x <= 38 && y >= 22 && y <= 28) return 70;
  if ((2 * x - 75) ** 2 + (2 * y - 38) ** 2 <= 100) return 100;
  if (y >= 27) return 90 + 4 * (y - 27);
  return (x - 38) ** 2 + (y - 7) ** 2 <= 20 ? 245 : 150;
}

function grey(name: PictureName, x: number, y: number): number {
  if (name === "house") return house(x, y);
  if (name !== "disc") return STRIPES[name][x];
  const [radius, around, inside] = DISC;
  const middle = Math.floor(SIZES.disc[0] / 2);
  return (x - middle) ** 2 + (y - middle) ** 2 <= radius ** 2 ? inside : around;
}

/** Mulberry32, as the engine's `brownian.py` draws. */
function draws(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1) >>> 0;
    t = ((t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0)) ^ t) >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** So many standard normals, in pairs by Marsaglia's polar method. */
function normals(seed: number, count: number): number[] {
  const draw = draws(seed);
  const out: number[] = [];
  while (out.length < count) {
    const u = 2 * draw() - 1;
    const v = 2 * draw() - 1;
    const s = u * u + v * v;
    if (s <= 0 || s >= 1) continue;
    const f = Math.sqrt((-2 * Math.log(s)) / s);
    out.push(u * f, v * f);
  }
  return out;
}

/** Rounded to a grey, halves upwards, and kept within black and white. */
const whole = (value: number) => Math.min(WHITE, Math.max(0, Math.floor(value + 0.5)));

/** The picture, with that much noise on every pixel. */
export function picture(name: PictureName, noise = 0): Picture {
  const [width, height] = SIZES[name];
  const greys = Array.from({ length: width * height }, (_, n) => grey(name, n % width, Math.floor(n / width)));
  if (!(noise > 0)) return { width, height, greys };
  const grain = normals(SEED, greys.length);
  return { width, height, greys: greys.map((one, n) => whole(one + noise * grain[n])) };
}

/** The nine greys around a pixel; beyond the border the outermost pixels go on. */
function patchOf(image: Picture, x: number, y: number): number[] {
  const out: number[] = [];
  for (const j of [-1, 0, 1]) {
    const row = Math.min(image.height - 1, Math.max(0, y + j));
    for (const i of [-1, 0, 1]) {
      const column = Math.min(image.width - 1, Math.max(0, x + i));
      out.push(image.greys[row * image.width + column]);
    }
  }
  return out;
}

const answer = (patch: readonly number[], weights: readonly number[], divisor: number) =>
  // From a sum that begins at +0, so that nothing answers "minus nought".
  patch.reduce((sum, one, n) => sum + weights[n] * one, 0) / divisor;

const total = (weights: readonly number[]) => weights.reduce((sum, w) => sum + w, 0);

/** The grey an answer is drawn in: its size if the weights add up to nought, else the answer itself. */
export const drawn = (value: number, weights: readonly number[]) =>
  whole(total(weights) === 0 ? Math.abs(value) : value);

/** How strong the edge is at a pixel, whichever way it runs. */
export function edge(image: Picture, x: number, y: number): Edge {
  const patch = patchOf(image, x, y);
  const across = answer(patch, ...KERNELS.upright);
  const down = answer(patch, ...KERNELS.level);
  return { across, down, strength: Math.sqrt(across * across + down * down) };
}

/** The answer at every pixel, row by row. */
export function filtered(image: Picture, weights: readonly number[], divisor: number): number[] {
  return image.greys.map((_, n) =>
    answer(patchOf(image, n % image.width, Math.floor(n / image.width)), weights, divisor),
  );
}

/** Everything at the pixel looked at; `drawnFrom` is the setup's picture with its noise, where the page has it already. */
export function figures(s: Setup, drawnFrom?: Picture): EdgedetectFigures {
  check(s);
  const image = drawnFrom ?? picture(s.picture, s.noise);
  const patch = patchOf(image, s.x, s.y);
  const value = answer(patch, s.weights, s.divisor);
  return {
    patch,
    answer: value,
    drawn: drawn(value, s.weights),
    edge: edge(image, s.x, s.y),
    balance: total(s.weights) / s.divisor,
    gain: Math.sqrt(s.weights.reduce((sum, w) => sum + w * w, 0)) / s.divisor,
  };
}
