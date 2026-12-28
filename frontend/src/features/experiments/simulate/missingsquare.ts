/**
 * Four pieces and a hole, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/curry_triangle.py`: the two triangles and
 * the squares of Curry's figure in both layouts, their areas, and the strip between the two slanted edges; held to it by `simulate.test.ts`.
 *
 * Why here: the drawings follow the sliders at every frame. A change to the model is made in Python first.
 */

export type Laid = "full" | "gap";
const LAID: readonly Laid[] = ["full", "gap"];
export const SIZES: readonly number[] = [4, 5, 6, 7, 8, 9];
export const WIDTH_CM: readonly [number, number] = [10, 60];
const CLASSIC = 6;
const FIRST_PIECE: Partial<Record<number, number>> = { 4: 1, 5: 3 };

/** The engine's `Setup`. */
export interface Setup {
  size: number;
  width_cm: number;
  laid: Laid;
}

/** The engine's `Square`: a unit square's two places and its piece. */
interface Square {
  full_x: number;
  full_y: number;
  gap_x: number;
  gap_y: number;
  piece: number;
}

/** The engine's `PuzzleFigures`. */
export interface PuzzleFigures {
  wide: number;
  tall: number;
  flat_w: number;
  flat_h: number;
  steep_w: number;
  steep_h: number;
  pieces: number;
  outline: number;
  triangle: number;
  places: number;
  hole_x: number;
  hole_y: number;
  off_line: number;
  bend_deg: number;
  strip: number;
  strip_width: number;
  square_mm: number;
  strip_mm: number;
  squares: readonly Square[];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!SIZES.includes(s.size)) throw new Error(`the size is one of ${SIZES.join(", ")}`);
  if (!(s.width_cm >= WIDTH_CM[0] && s.width_cm <= WIDTH_CM[1])) {
    throw new Error(`the figure is ${WIDTH_CM[0]} to ${WIDTH_CM[1]} cm wide`);
  }
  if (!LAID.includes(s.laid)) throw new Error(`the pieces are laid one of ${LAID.join(", ")}`);
}

function fibonacci(n: number): number {
  let [a, b] = [0, 1];
  for (let i = 0; i < n; i += 1) [a, b] = [b, a + b];
  return a;
}

/** The i-th square, counted along the rows from below; in the classic figure the upper piece slides as a whole. */
function square(size: number, i: number, fullW: number, gapW: number): Square {
  const [x, y] = [i % fullW, Math.floor(i / fullW)];
  if (size === CLASSIC) {
    const upper = y === 2 || (y === 1 && x >= 2) ? 1 : 0;
    return { full_x: x, full_y: y, gap_x: x + 3 * upper, gap_y: y - upper, piece: upper };
  }
  const piece = i >= (FIRST_PIECE[size] ?? i + 1) ? 1 : 0;
  return { full_x: x, full_y: y, gap_x: i % gapW, gap_y: Math.floor(i / gapW), piece };
}

type Point = readonly [number, number];

/** The area inside corners given in turn, by the shoelace rule. */
const areaInside = (corners: readonly Point[]) =>
  corners.reduce((sum, [x, y], i) => {
    const [u, v] = corners[(i + 1) % corners.length];
    return sum + x * v - u * y;
  }, 0) / 2;

const degrees = (radians: number) => (radians * 180) / Math.PI;

/** The pieces, their areas and the strip between the two slanted edges. */
export function figures(s: Setup): PuzzleFigures {
  checkSetup(s);
  const long: Point = [fibonacci(s.size), fibonacci(s.size - 2)];
  const short: Point = [fibonacci(s.size - 1), fibonacci(s.size - 3)];
  const [flat, steep] = long[1] / long[0] <= short[1] / short[0] ? [long, short] : [short, long];
  const [[flat_w, flat_h], [steep_w, steep_h]] = [flat, steep];
  const [wide, tall] = [flat_w + steep_w, flat_h + steep_h];
  const [count, places] = [steep_w * flat_h, flat_w * steep_h];
  const pieces = (flat_w * flat_h + steep_w * steep_h) / 2 + count;
  const strip = areaInside([[0, 0], flat, [wide, tall], steep]);
  const strip_width = strip / Math.hypot(...long);
  const square_mm = (10 * s.width_cm) / wide;
  return {
    wide,
    tall,
    flat_w,
    flat_h,
    steep_w,
    steep_h,
    pieces,
    outline: pieces + (s.laid === "gap" ? places - count : 0),
    triangle: (wide * tall) / 2,
    places,
    hole_x: s.size === CLASSIC ? 2 : flat_w - 1,
    hole_y: steep_h - 1,
    off_line: steep_h - (steep_w * tall) / wide,
    bend_deg: degrees(Math.atan(steep_h / steep_w) - Math.atan(flat_h / flat_w)),
    strip,
    strip_width,
    square_mm,
    strip_mm: strip_width * square_mm,
    squares: Array.from({ length: count }, (_, i) => square(s.size, i, steep_w, flat_w)),
  };
}
