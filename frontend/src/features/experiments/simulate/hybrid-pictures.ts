/**
 * The drawings of the picture that changes with distance, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hybrid_pictures.py`, two pairs, each a drawing for afar and
 * one for close by, held to it by `simulate.test.ts`. The page's own; no photograph, no real person's face.
 */

/** Points along each side of a picture; a power of two, for the transform. */
export const SIDE = 256;
/** A stroke's half width in the drawings for close by. */
const LINE = 0.011;
const DARK = -1.0;

/** `["oval", cx, cy, rx, ry, tone]`, `["patch", tone, x1, y1, …]` or `["line", half width, tone, x1, y1, …]`. */
export type Shape = readonly ["oval" | "patch" | "line", ...number[]];
/** A pair's drawing for afar and the one for close by. */
type Drawings = readonly [readonly Shape[], readonly Shape[]];

const radians = (degrees: number) => (degrees * Math.PI) / 180;

const CAT: readonly Shape[] = [
  ["patch", -0.5, -0.62, -0.78, -0.1, -0.42, -0.62, 0.0],
  ["patch", -0.5, 0.62, -0.78, 0.62, 0.0, 0.1, -0.42],
  ["oval", 0.0, 0.12, 0.68, 0.6, -0.5],
  ["oval", -0.28, 0.0, 0.17, 0.13, 0.65],
  ["oval", 0.28, 0.0, 0.17, 0.13, 0.65],
  ["oval", 0.0, 0.42, 0.27, 0.17, 0.35],
  ["oval", 0.0, 0.32, 0.09, 0.06, -0.65],
];

const LAUGH: readonly Shape[] = [
  ["oval", 0.0, 0.0, 0.7, 0.86, 0.4],
  ["oval", -0.28, -0.24, 0.13, 0.17, -0.65],
  ["oval", 0.28, -0.24, 0.13, 0.17, -0.65],
  ["patch", -0.65, -0.44, 0.2, 0.44, 0.2, 0.34, 0.44, 0.16, 0.6, -0.16, 0.6, -0.34, 0.44],
];

/** An arc as a stroke of twelve straight pieces; angles in degrees, clockwise as seen from the right. */
function wave(cx: number, cy: number, r: number, start: number, sweep: number, half: number): Shape {
  const turns = Array.from({ length: 13 }, (_, i) => radians(start + (sweep * i) / 12));
  return ["line", half, DARK, ...turns.flatMap((a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)])];
}

/** A closed oval as a stroke of 36 straight pieces. */
function ring(cx: number, cy: number, rx: number, ry: number): Shape {
  const turns = Array.from({ length: 37 }, (_, i) => radians(10 * i));
  return ["line", LINE * 1.5, DARK, ...turns.flatMap((a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)])];
}

/** A fish facing left: outline, rows of scales, tail with rays, fins, eye, gill, mouth, and bubbles. */
function fish(): readonly Shape[] {
  const shapes: Shape[] = [ring(-0.2, 0.06, 0.6, 0.4)];
  for (let row = -3; row < 4; row += 1) {
    for (let column = 0; column < 6; column += 1) {
      const cx = -0.24 + 0.13 * column + 0.065 * Math.abs(row % 2);
      const cy = 0.06 + 0.095 * row;
      if (((cx + 0.14) / 0.56) ** 2 + ((cy - 0.06) / 0.36) ** 2 < 0.9) {
        shapes.push(wave(cx, cy, 0.062, -90, 180, LINE));
      }
    }
  }
  shapes.push(["line", LINE * 1.5, DARK, 0.4, 0.06, 0.84, -0.34, 0.74, 0.06, 0.84, 0.46, 0.4, 0.06]);
  for (const y of [-0.18, -0.06, 0.06, 0.18, 0.3]) shapes.push(["line", LINE, DARK, 0.5, 0.06, 0.76, y]);
  for (const x of [-0.38, -0.24, -0.1, 0.04]) {
    shapes.push(["line", LINE, DARK, x, -0.33, x + 0.12, -0.56]);
    shapes.push(["line", LINE, DARK, x, 0.45, x + 0.1, 0.62]);
  }
  shapes.push(["line", LINE * 1.5, DARK, -0.44, -0.33, -0.26, -0.58, 0.18, -0.52, 0.24, -0.22]);
  shapes.push(["line", LINE * 1.5, DARK, -0.4, 0.44, -0.28, 0.64, 0.14, 0.62, 0.16, 0.4]);
  shapes.push(wave(-0.58, -0.04, 0.07, 0, 360, LINE), ["oval", -0.58, -0.04, 0.03, 0.03, DARK]);
  shapes.push(wave(-0.62, 0.06, 0.28, -50, 100, LINE * 1.5), wave(-0.72, 0.13, 0.12, 20, 100, LINE));
  for (const [x, y, r] of [
    [-0.8, -0.4, 0.06],
    [-0.7, -0.6, 0.08],
    [-0.84, -0.78, 0.05],
  ]) {
    shapes.push(wave(x, y, r, 0, 360, LINE));
  }
  return shapes;
}

/** A cross face on the same oval: brows drawn together, narrow eyes, a mouth bent down, furrows and hair. */
function scowl(): readonly Shape[] {
  const shapes: Shape[] = [ring(0, 0, 0.7, 0.86)];
  for (const side of [-1, 1]) {
    shapes.push(["line", LINE * 3, DARK, side * 0.5, -0.46, side * 0.12, -0.3]);
    shapes.push(["line", LINE * 1.5, DARK, side * 0.46, -0.24, side * 0.3, -0.29, side * 0.14, -0.2]);
    shapes.push(["line", LINE, DARK, side * 0.46, -0.24, side * 0.3, -0.17, side * 0.14, -0.2]);
    shapes.push(["oval", side * 0.29, -0.23, 0.04, 0.045, DARK]);
    shapes.push(["line", LINE, DARK, side * 0.05, -0.34, side * 0.06, -0.5]);
    shapes.push(["line", LINE, DARK, side * 0.17, 0.14, side * 0.36, 0.3, side * 0.42, 0.48]);
    shapes.push(["line", LINE, DARK, side * 0.3, -0.06, side * 0.44, -0.1]);
    for (let i = 0; i < 5; i += 1) {
      const [from, to] = [side * (0.06 + 0.12 * i), side * (0.1 + 0.13 * i)];
      shapes.push(["line", LINE, DARK, from, -0.84 + 0.03 * i * i, to, -0.68 + 0.035 * i * i]);
    }
  }
  shapes.push(["line", LINE * 1.5, DARK, -0.04, -0.2, -0.1, 0.08, -0.02, 0.13, 0.08, 0.1]);
  shapes.push(wave(0, 0.7, 0.32, 215, 110, LINE * 2));
  for (const y of [-0.56, -0.64]) shapes.push(["line", LINE, DARK, -0.4, y, 0, y - 0.03, 0.4, y]);
  shapes.push(["line", LINE, DARK, -0.12, 0.58, 0, 0.55, 0.12, 0.58]);
  return shapes;
}

export type Pair = "fish_cat" | "scowl_laugh";

/** Each pair's drawing for afar and for close by. */
export const PAIRS: Record<Pair, Drawings> = {
  fish_cat: [CAT, fish()],
  scowl_laugh: [LAUGH, scowl()],
};
