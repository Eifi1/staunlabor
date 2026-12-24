/**
 * The pictures of the page `pixels`, in the browser: a port of
 * `backend/staunlabor/domain/experiments/image_pictures.py` — a lake, a face, a
 * page of letters and four single blocks, in grey steps — held to it line by
 * line by `simulate.test.ts`.
 *
 * Only sums, products, divisions, square roots and whole-number scrambling, as
 * there, so both sides come to the very same grey steps. A change to a picture is
 * made in Python first.
 */

export const SIDE = 8;
const WIDTH = 192;
const HEIGHT = 144;
const WHITE = 255;

const PAPER = 240;
const INK = 24;
/** The words, points per dot of a letter, the left and the upper end. */
const LINES: readonly (readonly [string, number, number, number])[] = [
  ["STAUN", 4, 9, 6],
  ["LABOR", 4, 9, 46],
  ["ABCDEFGHIJKLMNO", 2, 6, 86],
  ["PQRSTUVWXYZ 0123456789", 1, 30, 111],
  ["LOREM IPSUM DOLOR SIT AMET", 1, 18, 127],
];
/** Letters of 5 by 7 dots: two hexadecimal digits a row, the left dot is 16. */
const GLYPHS: Readonly<Record<string, string>> = {
  A: "0e11111f111111",
  B: "1e11111e11111e",
  C: "0e11101010110e",
  D: "1e11111111111e",
  E: "1f10101e10101f",
  F: "1f10101e101010",
  G: "0e11101711110f",
  H: "1111111f111111",
  I: "0e04040404040e",
  J: "0702020202120c",
  K: "11121418141211",
  L: "1010101010101f",
  M: "111b1515111111",
  N: "11111915131111",
  O: "0e11111111110e",
  P: "1e11111e101010",
  Q: "0e11111115120d",
  R: "1e11111e141211",
  S: "0f10100e01011e",
  T: "1f040404040404",
  U: "1111111111110e",
  V: "11111111110a04",
  W: "1111111515150a",
  X: "11110a040a1111",
  Y: "1111110a040404",
  Z: "1f01020408101f",
  0: "0e11131519110e",
  1: "040c040404040e",
  2: "0e11010204081f",
  3: "1f02040201110e",
  4: "02060a121f0202",
  5: "1f101e0101110e",
  6: "0608101e11110e",
  7: "1f010204080808",
  8: "0e11110e11110e",
  9: "0e11110f01020c",
  " ": "00000000000000",
};
/** Wikipedia's and Wallace's worked blocks; a hard edge and a ramp between the same two greys. */
const EXAMPLES = {
  wikipedia: [
    ...[52, 55, 61, 66, 70, 61, 64, 73],
    ...[63, 59, 55, 90, 109, 85, 69, 72],
    ...[62, 59, 68, 113, 144, 104, 66, 73],
    ...[63, 58, 71, 122, 154, 106, 70, 69],
    ...[67, 61, 68, 104, 126, 88, 68, 70],
    ...[79, 65, 60, 70, 77, 68, 58, 75],
    ...[85, 71, 64, 59, 55, 61, 65, 83],
    ...[87, 79, 69, 68, 65, 76, 78, 94],
  ],
  wallace: [
    ...[139, 144, 149, 153, 155, 155, 155, 155],
    ...[144, 151, 153, 156, 159, 156, 156, 156],
    ...[150, 155, 160, 163, 158, 156, 156, 156],
    ...[159, 161, 162, 160, 160, 159, 159, 159],
    ...[159, 160, 161, 162, 162, 155, 155, 155],
    ...[161, 161, 161, 161, 160, 157, 157, 157],
    ...[162, 162, 161, 163, 162, 157, 157, 157],
    ...[162, 162, 161, 161, 163, 158, 158, 158],
  ],
  edge: Array.from({ length: SIDE }, () => [16, 16, 16, 16, 240, 240, 240, 240]).flat(),
  ramp: Array.from({ length: SIDE }, () => [16, 48, 80, 112, 144, 176, 208, 240]).flat(),
} as const;
type BlockName = keyof typeof EXAMPLES;
export type PictureName = "lake" | "face" | "letters" | BlockName;
/** The first number of the block before, which a file counts from; 0 at a picture's start. */
const PREVIOUS: Partial<Record<PictureName, number>> = { wallace: 12 };

/** A picture in grey steps, line by line. */
export interface Picture {
  width: number;
  height: number;
  samples: Uint8Array;
  previous: number;
}

// ── the drawing's tools ─────────────────────────────────────────────────────

/** A number from 0 up to 1 that looks drawn at random and is the same every time. */
function chance(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** From 0 to 1 without a corner at either end. */
function soft(value: number): number {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

const mix = (a: number, b: number, share: number) => a + (b - a) * share;

/** Chance at whole places, soft between them: 0 to 1. */
function rough(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [soft(x - i), soft(y - j)];
  const upper = mix(chance(i, j), chance(i + 1, j), u);
  const lower = mix(chance(i, j + 1), chance(i + 1, j + 1), u);
  return mix(upper, lower, v);
}

/** Coarse and fine roughness together, as in clouds and rock: 0 to 1. */
const folds = (x: number, y: number) =>
  (8 * rough(x, y) + 4 * rough(2 * x, 2 * y) + 2 * rough(4 * x, 4 * y) + rough(8 * x, 8 * y)) / 15;

/** A camera's grain: up to `most` steps brighter or darker. */
const grain = (x: number, y: number, most: number) => most * (chance(x + 977, y + 331) + chance(x + 131, y + 811) - 1);

// ── the lake ────────────────────────────────────────────────────────────────

/** The row where the lake begins. */
const SHORE = 92;

/** The row of a mountain's outline, its summit near the column `peak`. */
const ridge = (x: number, peak: number, slope: number, seed: number) =>
  slope * Math.abs(x - peak) + 26 * (folds(x / 34, seed) - 0.5);

/** The land above the water: sky, sun, clouds and two ranges. */
function scene(x: number, y: number): number {
  const sun = (x - 148) * (x - 148) + (y - 24) * (y - 24);
  let grey = 118 + 0.95 * y + 105 / (1 + sun / 260);
  if (sun < 110) grey = 250;
  const cloud = soft((folds(x / 46, y / 15 + 7) - 0.5) * 4);
  grey = mix(grey, 226, 0.6 * cloud * soft((70 - y) / 40));
  const far = Math.min(38 + ridge(x, 62, 0.42, 3), 50 + ridge(x, 158, 0.5, 5));
  let rock = 128 + 50 * folds(x / 9, y / 9 + 40);
  if (y < far + 13 + 16 * folds(x / 6, 90)) rock = 226 - 46 * soft((folds((x + y) / 13, (x - y) / 7 + 60) - 0.42) * 5);
  grey = mix(grey, rock, clamp(y - far + 0.5));
  const near = Math.min(66 + ridge(x, 8, 0.3, 11), 78 + ridge(x, 190, 0.2, 17));
  return mix(grey, 62 + 40 * folds(x / 4, y / 3 + 20), clamp(y - near + 0.5));
}

/** Whether a fir covers a point, its foot at `foot`. */
function fir(x: number, y: number, foot: readonly [number, number], tall: number): boolean {
  const up = foot[1] - y;
  if (up < 0 || up > tall) return false;
  if (up < tall * 0.1) return Math.abs(x - foot[0]) <= 1;
  const share = (tall - up) / tall;
  const branch = (up % 7) / 7;
  return Math.abs(x - foot[0]) < tall * 0.3 * share * (1.15 - 0.6 * branch) + 0.4;
}

const FIRS: readonly (readonly [readonly [number, number], number])[] = [
  [[22, 134], 88],
  [[44, 138], 62],
  [[8, 139], 54],
];

function lake(x: number, y: number): number {
  let grey: number;
  if (y < SHORE) grey = scene(x, y);
  else {
    // Mirrored, pulled about by the ripples, darker the nearer it is.
    const deep = y - SHORE;
    const ripple = 7 * (rough(x / 17, y / 1.7) - 0.5) * (1 + deep / 26);
    grey = 0.78 * scene(x, Math.max(0, SHORE - 1.35 * deep + ripple)) + 12 * rough(x / 6, y) - 0.25 * deep;
  }
  const bank = 126 + 0.11 * (x - 40) + 5 * rough(x / 11, 3);
  if (y > bank) grey = 44 + 74 * rough(x / 1.3, y / 3.1) * rough(x / 3, y / 5 + 30);
  for (const [foot, tall] of FIRS) if (fir(x, y, foot, tall)) grey = 26 + 34 * chance(x, y);
  return grey + grain(x, y, 4);
}

// ── the face ────────────────────────────────────────────────────────────────

type Pair = readonly [number, number];

/** How far out a point lies: 0 in the oval's middle, 1 on its rim. */
function oval(x: number, y: number, middle: Pair, half: Pair): number {
  const [u, v] = [(x - middle[0]) / half[0], (y - middle[1]) / half[1]];
  return Math.sqrt(u * u + v * v);
}

/** 1 inside an oval, 0 outside, soft over a point's width at the rim. */
const inside = (out: number, half: number) => clamp((1 - out) * half + 0.5);

function eye(x: number, y: number, middle: number, under: number): number {
  let grey = under - 26 * soft(1.6 - oval(x, y, [middle, 67], [12, 7]));
  const white = oval(x, y, [middle, 69], [9, 4.2]);
  grey = mix(grey, 222 - 60 * white * white, inside(white, 4.2));
  if (white < 1) {
    const iris = oval(x, y, [middle + 0.5, 68.4], [4.4, 4.4]);
    grey = mix(grey, 104 - 40 * iris, inside(iris, 4.4));
    grey = mix(grey, 20, inside(oval(x, y, [middle + 0.5, 68.4], [2, 2]), 2));
    grey = mix(grey, 245, inside(oval(x, y, [middle - 1, 67], [1, 1]), 1));
  }
  const lid = Math.abs(oval(x, y, [middle, 69.5], [10, 5.6]) - 1);
  if (y < 69) grey = mix(grey, 54, clamp(1.3 - 7 * lid));
  const brow = oval(x, y, [middle, 57 + 0.02 * (x - middle) * (x - middle)], [11, 1.7]);
  return mix(grey, 92 + 30 * rough(x / 1.5, y / 3), 0.8 * inside(brow, 1.7));
}

/** The face's own light: from the upper left, falling off to the rim. */
function skin(x: number, y: number): number {
  const out = oval(x, y, [96, 74], [39, 52]);
  const height = Math.sqrt(Math.max(0, 1 - out * out));
  const light = 0.6 * height - (0.36 * (x - 96)) / 39 - (0.16 * (y - 74)) / 52;
  let grey = 104 + 126 * clamp(0.22 + 0.86 * light);
  // The nose: a ridge with its shade on the right, and two nostrils.
  const nose = soft((y - 60) / 34) * soft((98 - y) / 8);
  grey += nose * (16 / (1 + ((x - 94) * (x - 94)) / 9) - 30 / (1 + ((x - 103) * (x - 103)) / 10));
  for (const side of [-6, 6]) grey -= 70 * inside(oval(x, y, [96 + side, 93], [3, 1.7]), 1.7);
  grey -= 16 * soft(1 - oval(x, y, [72, 88], [13, 10]));
  const mouth = 107 - 0.018 * (x - 95) * (x - 95);
  const lips = oval(x, y, [95, mouth], [13, 3.8]);
  grey = mix(grey, 142 - 18 * soft((y - mouth) / 3), inside(lips, 3.8));
  if (lips < 1) grey -= 50 * clamp(1.2 - Math.abs(y - mouth));
  return grey;
}

/** A knitted jumper: rows of stitches. */
function jumper(x: number, y: number): number {
  const stitch = (x + (y % 4 < 2 ? 2 : 0)) % 4 < 2 ? 1 : 0;
  return 70 + 46 * stitch + 24 * rough(x / 9, y / 5);
}

function face(x: number, y: number): number {
  let grey = 92 + 0.42 * (144 - y) + 26 / (1 + ((x - 40) * (x - 40) + (y - 40) * (y - 40)) / 1600);
  const strands = 40 + 52 * rough(x / 2.1 + y / 30, y / 26) + 26 / (1 + ((x - 70) * (x - 70)) / 420);
  const head = inside(oval(x, y, [96, 66], [53, 60]), 50);
  grey = mix(grey, strands, head);
  if (y > 66) grey = mix(grey, strands, clamp(50.5 - Math.abs(x - 96) + 3 * rough(y / 9, 4)));
  if (y > 104) {
    const neck = clamp(19.5 - Math.abs(x - 95) + 0.05 * (y - 120) * (y - 120) * clamp(y - 120));
    grey = mix(grey, 138 - 0.9 * (x - 80) + 0.6 * (y - 124), neck);
  }
  const collar = 134 - 0.09 * Math.abs(x - 96) + 0.004 * (x - 96) * (x - 96);
  if (y > collar && Math.abs(x - 96) < 84) grey = jumper(x, y);
  grey = mix(grey, skin(x, y), inside(oval(x, y, [96, 74], [39, 52]), 45));
  if (y < 62) {
    const fringe = 33 + 0.0065 * (x - 116) * (x - 116) + 3 * rough(x / 4, 8);
    grey = mix(grey, strands, clamp(fringe - y + 0.5) * head);
  }
  for (const middle of [79, 113]) grey = eye(x, y, middle, grey);
  return grey + grain(x, y, 4);
}

// ── the letters ─────────────────────────────────────────────────────────────

function letters(x: number, y: number): number {
  for (const [text, dot, left, top] of LINES) {
    const [column, row] = [Math.floor((x - left) / dot), Math.floor((y - top) / dot)];
    if (row < 0 || row >= 7 || column < 0 || column >= 6 * text.length || column % 6 > 4) continue;
    const glyph = GLYPHS[text[Math.floor(column / 6)]];
    if ((parseInt(glyph.slice(2 * row, 2 * row + 2), 16) >> (4 - (column % 6))) & 1) return INK;
  }
  return PAPER;
}

const DRAWN = { lake, face, letters };
const drawings = new Map<PictureName, Picture>();

/** One of the page's pictures, by its name; drawn once and kept. */
export function picture(name: PictureName): Picture {
  const known = drawings.get(name);
  if (known) return known;
  const previous = PREVIOUS[name] ?? 0;
  let drawn: Picture;
  if (name in EXAMPLES) {
    drawn = { width: SIDE, height: SIDE, samples: Uint8Array.from(EXAMPLES[name as BlockName]), previous };
  } else {
    const draw = DRAWN[name as keyof typeof DRAWN];
    const samples = new Uint8Array(WIDTH * HEIGHT);
    for (let y = 0; y < HEIGHT; y++)
      for (let x = 0; x < WIDTH; x++)
        samples[y * WIDTH + x] = Math.floor(Math.min(WHITE, Math.max(0, draw(x, y))) + 0.5);
    drawn = { width: WIDTH, height: HEIGHT, samples, previous };
  }
  drawings.set(name, drawn);
  return drawn;
}
