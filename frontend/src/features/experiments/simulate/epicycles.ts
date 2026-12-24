/**
 * Circles riding on circles, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/fourier_epicycles.py` — the page's four lines, a line's Fourier series from
 * its corners, its 200 largest circles, the pen on them, and how far it is off after the first one, two … of them —
 * held to it by `simulate.test.ts`.
 *
 * Why here: a line drawn by the reader is taken apart as his finger lifts, and the pen answers every frame. A change
 * to the model is made in Python first.
 */

export const FASTEST = 400;
export const MOST_CIRCLES = 200;
export const PLACES = 480;
export const CLOSE = 0.01;
export const MOST_POINTS = 600;
export const FURTHEST = 10.0;
export const SHORTEST = 0.2;
export const STAR_INNER = (3 - Math.sqrt(5)) / 2;
export const PIECES = 360;
export const SHAPES = ["square", "star", "heart", "eight"] as const;

export type Shape = (typeof SHAPES)[number];
export type Point = readonly [number, number];

/** The engine's `Circle`: its turns a round (below naught: clockwise), its arm at the start, its radius. */
export interface Circle {
  turns: number;
  x: number;
  y: number;
  radius: number;
}

/** The engine's `Drawing`: a line taken apart; the distances left are shares of its reach. */
export interface Drawing {
  middle: Point;
  reach: number;
  circles: readonly Circle[];
  furthest: readonly number[];
  typical: readonly number[];
}

/** The engine's `EpicycleFigures`. */
export interface EpicycleFigures {
  furthest: number;
  typical: number;
  needed: number | null;
  first_radius: number;
  last_radius: number;
  last_turns: number;
}

/** A straight piece: its start, its length, its direction. */
interface Piece {
  from: Point;
  length: number;
  along: Point;
}

export function corners(shape: Shape): Point[] {
  if (shape === "square") {
    const side = Math.sqrt(0.5);
    return [
      [side, side],
      [-side, side],
      [-side, -side],
      [side, -side],
    ];
  }
  if (shape === "star") {
    const turn = Math.PI / 5;
    return Array.from({ length: 10 }, (_, k) => {
      const r = k % 2 === 0 ? 1.0 : STAR_INNER;
      return [-r * Math.sin(k * turn), r * Math.cos(k * turn)] as const;
    });
  }
  const angles = Array.from({ length: PIECES }, (_, k) => (2 * Math.PI * k) / PIECES);
  if (shape === "heart") {
    return angles.map((a) => [
      (-16 * Math.sin(a) ** 3) / 17,
      (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17,
    ]);
  }
  if (shape === "eight") return angles.map((a) => [Math.sin(a), Math.sin(2 * a) / 2]);
  throw new Error(`the shapes are ${SHAPES.join(", ")}`);
}

function piecesOf(line: readonly Point[]): { pieces: Piece[]; whole: number } {
  if (!(line.length >= 2 && line.length <= MOST_POINTS)) throw new Error(`a line has 2 to ${MOST_POINTS} points`);
  if (!line.every((p) => p.every((v) => Number.isFinite(v) && Math.abs(v) <= FURTHEST))) {
    throw new Error(`a line's points lie within ${FURTHEST} of naught`);
  }
  const pieces: Piece[] = [];
  let whole = 0;
  line.forEach(([x0, y0], k) => {
    const [x1, y1] = line[(k + 1) % line.length];
    const length = Math.hypot(x1 - x0, y1 - y0);
    if (length > 0) {
      pieces.push({ from: [x0, y0], length, along: [(x1 - x0) / length, (y1 - y0) / length] });
      whole += length;
    }
  });
  if (whole < SHORTEST) throw new Error(`a line is at least ${SHORTEST} long`);
  return { pieces, whole };
}

function pointsAlong(line: readonly Point[]): Point[] {
  const { pieces, whole } = piecesOf(line);
  const out: Point[] = [];
  let at = 0;
  let before = 0;
  for (let j = 0; j < PLACES; j++) {
    const gone = (whole * j) / PLACES;
    while (at < pieces.length - 1 && before + pieces[at].length <= gone) {
      before += pieces[at].length;
      at += 1;
    }
    const { from, along } = pieces[at];
    out.push([from[0] + (gone - before) * along[0], from[1] + (gone - before) * along[1]]);
  }
  return out;
}

function moments(line: readonly Point[]): { middle: Point; square: number } {
  const { pieces, whole } = piecesOf(line);
  let mx = 0;
  let my = 0;
  for (const { from, length, along } of pieces) {
    mx += length * (from[0] + (length * along[0]) / 2);
    my += length * (from[1] + (length * along[1]) / 2);
  }
  mx /= whole;
  my /= whole;
  let square = 0;
  for (const { from, length, along } of pieces) {
    const px = from[0] + (length * along[0]) / 2 - mx;
    const py = from[1] + (length * along[1]) / 2 - my;
    square += length * (px * px + py * py + (length * length) / 12);
  }
  return { middle: [mx, my], square: square / whole };
}

function circlesOf(line: readonly Point[]): Circle[] {
  const { pieces, whole } = piecesOf(line);
  let before = 0;
  const bends = pieces.map(({ length, along }, k) => {
    const last = pieces[(k + pieces.length - 1) % pieces.length].along;
    const bend = { t: before / whole, x: last[0] - along[0], y: last[1] - along[1] };
    before += length;
    return bend;
  });
  const found: (Circle & { size: number })[] = [];
  for (let n = -FASTEST; n <= FASTEST; n++) {
    if (n === 0) continue;
    let x = 0;
    let y = 0;
    for (const bend of bends) {
      const a = 2 * Math.PI * n * bend.t;
      const c = Math.cos(a);
      const s = Math.sin(a);
      x += bend.x * c + bend.y * s;
      y += bend.y * c - bend.x * s;
    }
    const scale = whole / (2 * Math.PI * n) ** 2;
    const radius = scale * Math.hypot(x, y);
    found.push({ turns: n, x: scale * x, y: scale * y, radius, size: Math.floor(radius * 1e9 + 0.5) });
  }
  found.sort((a, b) => b.size - a.size || Math.abs(a.turns) - Math.abs(b.turns) || b.turns - a.turns);
  return found.slice(0, MOST_CIRCLES).map(({ turns, x, y, radius }) => ({ turns, x, y, radius }));
}

/** A circle's arm after `share` of a round. */
export function arm(circle: Circle, share: number): Point {
  const a = 2 * Math.PI * circle.turns * share;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [circle.x * c - circle.y * s, circle.x * s + circle.y * c];
}

export function pen(middle: Point, circles: readonly Circle[], share: number): Point {
  let [x, y] = middle;
  for (const circle of circles) {
    const [ax, ay] = arm(circle, share);
    x += ax;
    y += ay;
  }
  return [x, y];
}

function misses(line: readonly Point[], circles: readonly Circle[]): { furthest: number[]; typical: number[] } {
  const { middle, square } = moments(line);
  const left = pointsAlong(line).map(([x, y]) => [x - middle[0], y - middle[1]]);
  let rest = square;
  const furthest: number[] = [];
  const typical: number[] = [];
  for (const circle of circles) {
    let most = 0;
    left.forEach((p, j) => {
      const [ax, ay] = arm(circle, j / PLACES);
      p[0] -= ax;
      p[1] -= ay;
      most = Math.max(most, Math.hypot(p[0], p[1]));
    });
    furthest.push(most);
    rest -= circle.radius ** 2;
    typical.push(Math.sqrt(Math.max(0, rest)));
  }
  return { furthest, typical };
}

export function drawing(line: readonly Point[]): Drawing {
  const { middle } = moments(line);
  const reach = Math.max(...line.map(([x, y]) => Math.hypot(x - middle[0], y - middle[1])));
  const circles = circlesOf(line);
  const { furthest, typical } = misses(line, circles);
  return {
    middle,
    reach,
    circles,
    furthest: furthest.map((f) => f / reach),
    typical: typical.map((t) => t / reach),
  };
}

export function figures(d: Drawing, circles: number): EpicycleFigures {
  if (!(Number.isInteger(circles) && circles >= 1 && circles <= MOST_CIRCLES)) {
    throw new Error(`the circles are 1 to ${MOST_CIRCLES}`);
  }
  const first = d.circles[0];
  const last = d.circles[circles - 1];
  const k = d.furthest.findIndex((f) => f <= CLOSE);
  return {
    furthest: d.furthest[circles - 1],
    typical: d.typical[circles - 1],
    needed: k < 0 ? null : k + 1,
    first_radius: first.radius / d.reach,
    last_radius: last.radius / d.reach,
    last_turns: last.turns,
  };
}
