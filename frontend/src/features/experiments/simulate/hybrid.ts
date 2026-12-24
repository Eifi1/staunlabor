/**
 * The picture that changes with distance, in the browser: a port of
 * `backend/staunlabor/domain/experiments/hybrid_image.py` — the drawings' points and waves, the two
 * blurs, the eye's curve, each layer's contrast as seen, the angle at which the picture changes, and
 * the picture itself, small as it stands there and as the eye's curve leaves it — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader walks away from the picture, and both views follow at once. The transform works
 * in place on two arrays, not on complex numbers as the engine's, since a step has some 10 ms for it.
 */

import { PAIRS, SIDE, type Pair, type Shape } from "./hybrid-pictures";

export type { Pair };

/** Mannos and Sakrison's four numbers: the height, the foot, the scale (degrees) and the power. */
export const EYE = [2.6, 0.0192, 0.114, 1.1] as const;
export const SHOWS = ["both", "far", "near"] as const;
export type Show = (typeof SHOWS)[number];
export const DISTANCES_M = [0.5, 20] as const;
export const WIDTHS_CM = [4, 40] as const;
export const LOW_CUTS = [4, 32] as const;
export const HIGH_CUTS = [8, 64] as const;
export const SCREEN_M = 0.5;
export const SCREEN_CUT = 160;
export const SEARCH_DEG = 0.1;
export const SEARCH_STEP = 1.1;
export const RINGS = Math.round((Math.SQRT2 * SIDE) / 2) + 1;

/** The engine's `Setup`: which pair, from how far, how wide, where each layer is cut, and what is shown. */
export interface Setup {
  pair: Pair;
  distance_m: number;
  width_cm: number;
  low_cut: number;
  high_cut: number;
  show: Show;
}

/** The engine's `HybridFigures`. */
export interface HybridFigures {
  angle_deg: number;
  low_cpd: number;
  high_cpd: number;
  low_sensitivity: number;
  high_sensitivity: number;
  contrast_far: number;
  contrast_near: number;
  near_share: number;
  swap_deg: number;
  swap_m: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!(setup.pair in PAIRS)) throw new Error(`the pair is one of ${Object.keys(PAIRS).join(", ")}`);
  if (!SHOWS.includes(setup.show)) throw new Error(`what is shown is one of ${SHOWS.join(", ")}`);
  const bounded: [string, number, readonly [number, number]][] = [
    ["the distance in metres", setup.distance_m, DISTANCES_M],
    ["the width in centimetres", setup.width_cm, WIDTHS_CM],
    ["the far picture's cut", setup.low_cut, LOW_CUTS],
    ["the near picture's cut", setup.high_cut, HIGH_CUTS],
  ];
  for (const [name, value, [low, high]] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

/** What the blur leaves of a wave: half at the cut. */
export function gain(waves: number, cut: number): number {
  return 2 ** -((waves / cut) ** 2);
}

/** The eye's relative sensitivity to stripes, `cpd` waves to a degree. */
export function sensitivity(cpd: number): number {
  const [height, foot, scale, power] = EYE;
  return height * (foot + scale * cpd) * Math.exp(-((scale * cpd) ** power));
}

function angleDeg(widthM: number, distanceM: number): number {
  return (2 * Math.atan(widthM / (2 * distanceM)) * 180) / Math.PI;
}

/** A shape's corners as pairs, and how far its edge lies about them. */
function cornersOf(shape: Shape): { corners: [number, number][]; around: number } {
  const [kind, ...numbers] = shape;
  const at = kind === "patch" ? numbers.slice(1) : numbers.slice(2);
  const corners = Array.from({ length: at.length / 2 }, (_, i): [number, number] => [at[2 * i], at[2 * i + 1]]);
  return { corners, around: kind === "patch" ? 0 : numbers[0] };
}

/** The rectangle a shape lies in: left, top, right, bottom. */
function boxOf(shape: Shape): [number, number, number, number] {
  if (shape[0] === "oval") {
    const [, cx, cy, rx, ry] = shape;
    return [cx - rx, cy - ry, cx + rx, cy + ry];
  }
  const { corners, around } = cornersOf(shape);
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  return [Math.min(...xs) - around, Math.min(...ys) - around, Math.max(...xs) + around, Math.max(...ys) + around];
}

/** How far a point lies inside a shape's edge (outside: below naught), as a function of the point. */
function depthIn(shape: Shape): (x: number, y: number) => number {
  if (shape[0] === "oval") {
    const [, cx, cy, rx, ry] = shape;
    return (x, y) => (1 - Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)) * Math.min(rx, ry);
  }
  const { corners, around } = cornersOf(shape);
  if (shape[0] === "patch") {
    return (x, y) => {
      let least = Infinity;
      corners.forEach(([x1, y1], i) => {
        const [x2, y2] = corners[(i + 1) % corners.length];
        const away = ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
        least = Math.min(least, away);
      });
      return least;
    };
  }
  return (x, y) => {
    let nearest = Infinity;
    for (let i = 1; i < corners.length; i += 1) {
      const [x1, y1] = corners[i - 1];
      const [dx, dy] = [corners[i][0] - x1, corners[i][1] - y1];
      const along = Math.min(1, Math.max(0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
      nearest = Math.min(nearest, Math.sqrt((x - x1 - along * dx) ** 2 + (y - y1 - along * dy) ** 2));
    }
    return around - nearest;
  };
}

/** Where a shape's tone stands in its list. */
const TONE_AT = { oval: 5, patch: 1, line: 2 } as const;

/** A drawing's points row by row, each shape painted over the ones before it. */
function drawing(shapes: readonly Shape[]): Float64Array {
  const out = new Float64Array(SIDE * SIDE);
  const point = 2 / SIDE;
  const first = (edge: number) => Math.max(0, Math.min(SIDE, Math.floor((edge + 1) / point)));
  for (const shape of shapes) {
    const tone = shape[TONE_AT[shape[0]]] as number;
    const [left, top, right, bottom] = boxOf(shape);
    const depth = depthIn(shape);
    for (let row = first(top); row < Math.min(SIDE, first(bottom) + 2); row += 1) {
      for (let column = first(left); column < Math.min(SIDE, first(right) + 2); column += 1) {
        const inside = depth((column + 0.5) * point - 1, (row + 0.5) * point - 1);
        const cover = Math.min(1, Math.max(0, 0.5 + inside / point));
        const at = row * SIDE + column;
        out[at] += cover * (tone - out[at]);
      }
    }
  }
  return out;
}

/** Numbers with a real and an imaginary part, in two arrays. */
interface Waves {
  re: Float64Array;
  im: Float64Array;
}

const COS = Float64Array.from({ length: SIDE / 2 }, (_, m) => Math.cos((2 * Math.PI * m) / SIDE));
const SIN = Float64Array.from({ length: SIDE / 2 }, (_, m) => Math.sin((2 * Math.PI * m) / SIDE));

/** One row or column in place, `z_n = Σ_k X_k·e^(+2πi·kn/N)`: radix 2 after the bit-reversed order. */
function transformLine({ re, im }: Waves, from: number, step: number): void {
  const swap = (a: number, b: number) => {
    [re[a], re[b]] = [re[b], re[a]];
    [im[a], im[b]] = [im[b], im[a]];
  };
  for (let i = 1, j = 0; i < SIDE; i += 1) {
    let bit = SIDE >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j |= bit;
    if (i < j) swap(from + i * step, from + j * step);
  }
  for (let half = 1; half < SIDE; half *= 2) {
    const turn = SIDE / (2 * half);
    for (let start = 0; start < SIDE; start += 2 * half) {
      for (let m = 0; m < half; m += 1) {
        const a = from + (start + m) * step;
        const b = a + half * step;
        const [c, s] = [COS[m * turn], SIN[m * turn]];
        const x = re[b] * c - im[b] * s;
        const y = re[b] * s + im[b] * c;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
    }
  }
}

/** The two-dimensional transform of a picture in place, rows then columns, unscaled. */
function transform(values: Waves): Waves {
  for (let row = 0; row < SIDE; row += 1) transformLine(values, row * SIDE, 1);
  for (let column = 0; column < SIDE; column += 1) transformLine(values, column, SIDE);
  return values;
}

/** How many waves each place in the transform stands for, to the nearest whole number. */
const RING_AT = Uint8Array.from({ length: SIDE * SIDE }, (_, at) => {
  const [row, column] = [Math.floor(at / SIDE), at % SIDE];
  const [down, across] = [Math.min(row, SIDE - row), Math.min(column, SIDE - column)];
  return Math.floor(Math.sqrt(down * down + across * across) + 0.5);
});

/** A pair worked out once: the waves of its two drawings and their squared contrast, ring by ring. */
interface Prepared {
  waves: readonly [Waves, Waves];
  powers: readonly [number[], number[]];
}

const prepared = new Map<Pair, Prepared>();

function prepare(pair: Pair): Prepared {
  const known = prepared.get(pair);
  if (known) return known;
  const count = SIDE * SIDE;
  const empty = (): Waves => ({ re: new Float64Array(count), im: new Float64Array(count) });
  const [far, near] = PAIRS[pair].map(drawing);
  // The conjugate in and out turns the inverse transform into the forward one.
  const both = transform({ re: far, im: near.map((v) => -v) });
  const waves: [Waves, Waves] = [empty(), empty()];
  const powers: [number[], number[]] = [Array<number>(RINGS).fill(0), Array<number>(RINGS).fill(0)];
  for (let at = 0; at < count; at += 1) {
    const [row, column] = [Math.floor(at / SIDE), at % SIDE];
    const other = ((SIDE - row) % SIDE) * SIDE + ((SIDE - column) % SIDE);
    // `here` is the wave, `there` the conjugate of the opposite one; the transform's own sign is turned back.
    const [hereRe, hereIm] = [both.re[at] / count, -both.im[at] / count];
    const [thereRe, thereIm] = [both.re[other] / count, both.im[other] / count];
    waves[0].re[at] = (hereRe + thereRe) / 2;
    waves[0].im[at] = (hereIm + thereIm) / 2;
    waves[1].re[at] = (hereIm - thereIm) / 2;
    waves[1].im[at] = (thereRe - hereRe) / 2;
    for (const layer of [0, 1]) powers[layer][RING_AT[at]] += waves[layer].re[at] ** 2 + waves[layer].im[at] ** 2;
  }
  const ready: Prepared = { waves, powers };
  prepared.set(pair, ready);
  return ready;
}

/** Each drawing's squared contrast, ring by ring. */
export function powers(pair: Pair): readonly [number[], number[]] {
  return prepare(pair).powers;
}

/** Each layer's contrast as the eye sees it when the picture fills `angle` degrees: the far one, the near one. */
function contrasts(setup: Setup, angle: number): [number, number] {
  const [far, near] = powers(setup.pair);
  let [first, second] = [0, 0];
  for (let k = 1; k < RINGS; k += 1) {
    const eye = sensitivity(k / angle);
    first += far[k] * (gain(k, setup.low_cut) * eye) ** 2;
    second += near[k] * ((1 - gain(k, setup.high_cut)) * eye) ** 2;
  }
  return [Math.sqrt(first), Math.sqrt(second)];
}

/** The angle at which the picture changes: coming from afar, the first at which the near layer has as much
 *  contrast as the far one. Every pair has one between any two cut-offs within the bounds. */
function swapDeg(setup: Setup): number {
  const nearWins = (angle: number) => {
    const [far, near] = contrasts(setup, angle);
    return near >= far;
  };
  let high: number = SEARCH_DEG;
  while (!nearWins(high)) high *= SEARCH_STEP;
  let low = high / SEARCH_STEP;
  for (let i = 0; i < 50; i += 1) {
    const middle = (low + high) / 2;
    if (nearWins(middle)) high = middle;
    else low = middle;
  }
  return high;
}

/** The numbers the page shows. */
export function figures(setup: Setup): HybridFigures {
  checkSetup(setup);
  const width = setup.width_cm / 100;
  const angle = angleDeg(width, setup.distance_m);
  const [far, near] = contrasts(setup, angle);
  const swap = swapDeg(setup);
  return {
    angle_deg: angle,
    low_cpd: setup.low_cut / angle,
    high_cpd: setup.high_cut / angle,
    low_sensitivity: sensitivity(setup.low_cut / angle),
    high_sensitivity: sensitivity(setup.high_cut / angle),
    contrast_far: far,
    contrast_near: near,
    near_share: near / (far + near),
    swap_deg: swap,
    swap_m: width / (2 * Math.tan((swap * Math.PI) / 360)),
  };
}

/** The picture as the page draws it small, blurred for its points, and what the eye's curve leaves of it
 *  (about its mean), both as contrasts, point by point, row by row. */
export function pictures(setup: Setup): [Float64Array, Float64Array] {
  checkSetup(setup);
  const angle = angleDeg(setup.width_cm / 100, setup.distance_m);
  const cut = (SCREEN_CUT * SCREEN_M) / setup.distance_m;
  const rings = Array.from({ length: RINGS }, (_, k) => k);
  const far = rings.map((k) => (setup.show === "near" ? 0 : gain(k, setup.low_cut)));
  const near = rings.map((k) => (setup.show === "far" ? 0 : 1 - gain(k, setup.high_cut)));
  const screen = rings.map((k) => gain(k, cut));
  const eye = rings.map((k) => (k ? sensitivity(k / angle) : 0));
  const [first, second] = prepare(setup.pair).waves;
  const mixed: Waves = { re: new Float64Array(SIDE * SIDE), im: new Float64Array(SIDE * SIDE) };
  for (let at = 0; at < SIDE * SIDE; at += 1) {
    const k = RING_AT[at];
    const re = far[k] * first.re[at] + near[k] * second.re[at];
    const im = far[k] * first.im[at] + near[k] * second.im[at];
    // The screen's picture in the real part, the eye's in the imaginary: one transform for both.
    mixed.re[at] = re * screen[k] - im * eye[k];
    mixed.im[at] = re * eye[k] + im * screen[k];
  }
  const both = transform(mixed);
  return [both.re, both.im];
}
