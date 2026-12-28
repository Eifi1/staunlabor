/**
 * Counting an area, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/pick_theorem.py`: which bands the rule holds
 * for, the nails counted, the area by both ways, every nail's piece of a turn and the smallest triangles; held to it by `simulate.test.ts`.
 *
 * Why here: the count follows the finger that pulls the band. A change to the model is made in Python first.
 */

export type Nail = readonly [number, number];
export type Band = readonly Nail[];
/** The outer band and, if there is one, the hole's. */
export type Bands = readonly Band[];
type Line = readonly [Nail, Nail];
export type Shape = "fish" | "star" | "splinter" | "frame" | "round";
export type Look = "nails" | "halves" | "turns";

export const LAST_NAIL = 8;
const MOST_CORNERS = 20;
export const SHAPES: Readonly<Record<Shape, Bands>> = {
  fish: [
    [
      [0, 4],
      [2, 2],
      [5, 2],
      [8, 0],
      [7, 4],
      [8, 7],
      [5, 6],
      [2, 6],
    ],
  ],
  star: [
    [
      [4, 8],
      [3, 5],
      [0, 4],
      [3, 3],
      [4, 0],
      [5, 3],
      [8, 4],
      [5, 5],
    ],
  ],
  splinter: [
    [
      [0, 0],
      [7, 6],
      [8, 7],
    ],
  ],
  frame: [
    [
      [1, 1],
      [7, 1],
      [7, 7],
      [1, 7],
    ],
    [
      [4, 2],
      [6, 4],
      [4, 6],
      [2, 4],
    ],
  ],
  round: [
    [
      [8, 4],
      [7, 6],
      [6, 7],
      [4, 8],
      [2, 7],
      [1, 6],
      [0, 4],
      [1, 2],
      [2, 1],
      [4, 0],
      [6, 1],
      [7, 2],
    ],
  ],
};
export const LOOKS: readonly Look[] = ["nails", "halves", "turns"];

/** The engine's `AreaFigures`. */
export interface AreaFigures {
  inside: number;
  on_band: number;
  holes: number;
  counted: number;
  measured: number;
  turns: number;
}

/** The engine's `Piece`. */
interface Piece {
  x: number;
  y: number;
  start_rad: number;
  turn: number;
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Twice the triangle's area, positive if `a`, `b`, `c` run counterclockwise. */
export const cross = (a: Nail, b: Nail, c: Nail) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);

/** Whether the nail lies on the line from `a` to `b`, its ends included. */
const on = (p: Nail, a: Nail, b: Nail) =>
  cross(a, b, p) === 0 && (p[0] - a[0]) * (p[0] - b[0]) + (p[1] - a[1]) * (p[1] - b[1]) <= 0;

/** Whether the lines from `a` to `b` and from `c` to `d` cross between their ends. */
const cut = (a: Nail, b: Nail, c: Nail, d: Nail) =>
  cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;

const sides = (band: Band): Line[] => band.map((a, k) => [a, band[(k + 1) % band.length]]);

/** Whether the point `(x, y) / scale`, which lies on no band, is in the area: a ray to the right crosses the bands an odd number of times. */
function within(bands: Bands, x: number, y: number, scale: number): boolean {
  let odd = false;
  for (const [[ax, ay], [bx, by]] of bands.flatMap(sides)) {
    if (ay * scale > y !== by * scale > y) {
      const left = (bx - ax) * (y - ay * scale) - (x - ax * scale) * (by - ay);
      if (left > 0 === by > ay) odd = !odd;
    }
  }
  return odd;
}

/** Whether two sides meet anywhere but at the corner that neighbours share, or a corner folds the band back on itself. */
function tangled(bands: Bands): boolean {
  const all = bands.flatMap((band, k) => sides(band).map(([a, b], i) => ({ k, i, n: band.length, a, b })));
  return all.some(({ k, i, n, a, b }, at) =>
    all.slice(at + 1).some(({ k: m, i: j, a: c, b: d }) => {
      if (k === m && (j === i + 1 || (i === 0 && j === n - 1))) {
        const [before, corner, after] = j === i + 1 ? [a, b, d] : [c, a, b];
        const back =
          (before[0] - corner[0]) * (after[0] - corner[0]) + (before[1] - corner[1]) * (after[1] - corner[1]);
        return cross(before, corner, after) === 0 && back >= 0;
      }
      return cut(a, b, c, d) || on(c, a, b) || on(d, a, b) || on(a, c, d) || on(b, c, d);
    }),
  );
}

const onBoard = (v: number) => Number.isInteger(v) && v >= 0 && v <= LAST_NAIL;

/** Why the rule cannot be used on these bands, or nothing if it can. */
export function fault(bands: Bands): string | null {
  if (bands.length < 1 || bands.length > 2) return "one band, and at most one more for a hole";
  if (bands.some((band) => band.length < 3 || band.length > MOST_CORNERS)) {
    return `a band has 3 to ${MOST_CORNERS} corners`;
  }
  if (!bands.flat(2).every(onBoard)) return "every corner sits on a nail of the board";
  if (tangled(bands)) return "a band touches neither itself nor the other";
  if (bands.length === 2 && !within([bands[0]], bands[1][0][0], bands[1][0][1], 1)) {
    return "the hole lies inside the outer band";
  }
  return null;
}

/** Twice the area a band encloses, positive if it runs counterclockwise. */
const twice = (band: Band) => sides(band).reduce((sum, [[ax, ay], [bx, by]]) => sum + ax * by - bx * ay, 0);

/** The bands, the area always on their left: the outer one counterclockwise, the hole's clockwise. */
function checked(bands: Bands): Bands {
  const wrong = fault(bands);
  if (wrong) throw new Error(wrong);
  return bands.map((band, k) => (twice(band) > 0 === (k === 0) ? band : [...band].reverse()));
}

/** Every nail on the bands, corners and those the band only passes, with its piece of a turn. */
export function pieces(bands: Bands): Piece[] {
  return checked(bands).flatMap((band) =>
    sides(band).flatMap(([corner, after], k) => {
      const before = band[(k + band.length - 1) % band.length];
      const [dx, dy] = [after[0] - corner[0], after[1] - corner[1]];
      const start = Math.atan2(dy, dx);
      const wide = Math.atan2(before[1] - corner[1], before[0] - corner[0]) - start;
      const turn = (wide < 0 ? wide + 2 * Math.PI : wide) / (2 * Math.PI);
      const steps = gcd(dx, dy);
      return Array.from({ length: steps }, (_, j) => ({
        x: corner[0] + (j * dx) / steps,
        y: corner[1] + (j * dy) / steps,
        start_rad: start,
        turn: j === 0 ? turn : 0.5,
      }));
    }),
  );
}

/** Every nail in the area that touches no band, row by row from below. */
export function nailsInside(bands: Bands): Nail[] {
  const all = checked(bands).flatMap(sides);
  const out: Nail[] = [];
  for (let y = 0; y <= LAST_NAIL; y += 1) {
    for (let x = 0; x <= LAST_NAIL; x += 1) {
      if (!all.some(([a, b]) => on([x, y], a, b)) && within(bands, x, y, 1)) out.push([x, y]);
    }
  }
  return out;
}

/** The nails counted, and the area by both ways. */
export function figures(bands: Bands): AreaFigures {
  const ring = pieces(bands);
  const inside = nailsInside(bands).length;
  const holes = bands.length - 1;
  return {
    inside,
    on_band: ring.length,
    holes,
    counted: inside + ring.length / 2 - 1 + holes,
    measured: checked(bands).reduce((sum, band) => sum + twice(band), 0) / 2,
    turns: inside + ring.reduce((sum, piece) => sum + piece.turn, 0),
  };
}

const order = (a: Nail, b: Nail) => a[0] - b[0] || a[1] - b[1];
const name = ([x, y]: Nail) => `${x},${y}`;
const lineName = (a: Nail, b: Nail) => (order(a, b) < 0 ? `${name(a)} ${name(b)}` : `${name(b)} ${name(a)}`);

/** Every line between two nails of the board that passes no other nail, the shortest first. */
function lines(): Line[] {
  const board = Array.from({ length: (LAST_NAIL + 1) ** 2 }, (_, i): Nail => {
    return [Math.floor(i / (LAST_NAIL + 1)), i % (LAST_NAIL + 1)];
  });
  const free = board.flatMap((a, i) =>
    board
      .slice(i + 1)
      .filter((b) => gcd(b[0] - a[0], b[1] - a[1]) === 1)
      .map((b): Line => [a, b]),
  );
  const long = ([a, b]: Line) => (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  return free.sort((p, q) => long(p) - long(q) || order(p[0], q[0]) || order(p[1], q[1]));
}

/** The area cut into triangles that have nails at their corners only: the bands' own sides from nail to nail, then line after line, the shortest
 *  first, as long as one fits without crossing another. */
export function halves(bands: Bands): (readonly [Nail, Nail, Nail])[] {
  const shown = figures(bands);
  const drawn = bands.flatMap(sides).flatMap(([a, b]) => {
    const steps = gcd(b[0] - a[0], b[1] - a[1]);
    const at = (j: number): Nail => [a[0] + (j * (b[0] - a[0])) / steps, a[1] + (j * (b[1] - a[1])) / steps];
    return Array.from({ length: steps }, (_, j): Line => [at(j), at(j + 1)]);
  });
  const taken = new Set(drawn.map(([a, b]) => lineName(a, b)));
  // Every nail inside brings three lines, every one on a band two, less three and three more for a hole: then no other fits.
  const most = 3 * shown.inside + 2 * shown.on_band - 3 + 3 * shown.holes;
  for (const [a, b] of lines()) {
    if (drawn.length === most) break;
    if (taken.has(lineName(a, b)) || !within(bands, a[0] + b[0], a[1] + b[1], 2)) continue;
    if (!drawn.some(([c, d]) => cut(a, b, c, d))) {
      drawn.push([a, b]);
      taken.add(lineName(a, b));
    }
  }
  return triangles(bands, drawn, taken);
}

/** The triangles between the lines, each with its corners from left to right; a hole that is one itself is left out. */
function triangles(bands: Bands, drawn: readonly Line[], taken: ReadonlySet<string>) {
  const beyond = new Map<string, { a: Nail; to: Nail[] }>();
  for (const [p, q] of drawn) {
    const [a, b] = order(p, q) < 0 ? [p, q] : [q, p];
    const known = beyond.get(name(a)) ?? { a, to: [] };
    known.to.push(b);
    beyond.set(name(a), known);
  }
  return [...beyond.values()]
    .sort((p, q) => order(p.a, q.a))
    .flatMap(({ a, to }) => {
      const far = [...to].sort(order);
      return far.flatMap((b, i) =>
        far
          .slice(i + 1)
          .filter(
            (c) =>
              taken.has(lineName(b, c)) &&
              Math.abs(cross(a, b, c)) === 1 &&
              within(bands, a[0] + b[0] + c[0], a[1] + b[1] + c[1], 3),
          )
          .map((c) => [a, b, c] as const),
      );
    });
}
