/**
 * Where the drops of the mayonnaise's drawing lie: `cells`, for every number of drops from one to eighty a picture filled with
 * cells, each picture the one before it with two neighbours made one. A drawing's geometry only: how many drops there are is
 * the port's (`simulate/mayonnaise.ts`).
 */

type Point = readonly [number, number];

/** The picture in its own units, and the most drops in it. */
export const PICTURE = { width: 300, height: 240 } as const;
export const MOST_DROPS = 80;

/** A cell: its corners in turn, its middle, and how far its nearest edge is from there. */
export interface Cell {
  corners: Point[];
  middle: Point;
  inner: number;
}

/** The part of a polygon nearer to `a` than to `b`. */
function nearer(polygon: Point[], a: Point, b: Point): Point[] {
  const [nx, ny] = [b[0] - a[0], b[1] - a[1]];
  const limit = (nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2;
  const over = ([x, y]: Point) => nx * x + ny * y - limit;
  const kept: Point[] = [];
  polygon.forEach((p, k) => {
    const q = polygon[(k + 1) % polygon.length];
    const [at, next] = [over(p), over(q)];
    if (at <= 0) kept.push(p);
    if (at * next < 0) {
      const share = at / (at - next);
      kept.push([p[0] + share * (q[0] - p[0]), p[1] + share * (q[1] - p[1])]);
    }
  });
  return kept;
}

/** A polygon's centre of area. */
function centre(polygon: Point[]): Point {
  let [area, cx, cy] = [0, 0, 0];
  polygon.forEach(([x, y], k) => {
    const [u, v] = polygon[(k + 1) % polygon.length];
    const cross = x * v - u * y;
    area += cross;
    cx += (x + u) * cross;
    cy += (y + v) * cross;
  });
  return [cx / (3 * area), cy / (3 * area)];
}

/** Each point's cell: the part of the picture nearer to it than to any other. */
function around(points: Point[]): Point[][] {
  const { width, height } = PICTURE;
  const frame: Point[] = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  return points.map((p, k) => {
    let cell = frame;
    // The nearest first: from the first too far to cut the cell on, none can.
    const others = points
      .flatMap((q, j) => (j === k ? [] : [{ q, far: (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 }]))
      .sort((a, b) => a.far - b.far);
    for (const { q, far } of others) {
      if (far > 4 * Math.max(...cell.map(([x, y]) => (x - p[0]) ** 2 + (y - p[1]) ** 2))) break;
      cell = nearer(cell, p, q);
    }
    return cell;
  });
}

/** The points moved to their cells' centres, `rounds` times: the cells grow alike. */
function evened(points: Point[], rounds: number): Point[] {
  let now = points;
  for (let round = 0; round < rounds; round++) now = around(now).map(centre);
  return now;
}

/** One drop fewer: one of them and its nearest neighbour become one between them. */
function merged(points: Point[]): Point[] {
  // A step without a factor in common with most numbers: the merging wanders over the picture.
  const at = ((points.length * 37 + 11) % 53) % points.length;
  const apart = (p: Point) => Math.hypot(p[0] - points[at][0], p[1] - points[at][1]);
  const other = points.reduce(
    (best, p, k) => (k !== at && (best === at || apart(p) < apart(points[best])) ? k : best),
    at,
  );
  const between: Point = [(points[at][0] + points[other][0]) / 2, (points[at][1] + points[other][1]) / 2];
  return evened([...points.filter((_, k) => k !== at && k !== other), between], 2);
}

/** How far the edge from `p` to `q` is from a point. */
function away([x, y]: Point, p: Point, q: Point): number {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  return Math.abs(dx * (y - p[1]) - dy * (x - p[0])) / (Math.hypot(dx, dy) || 1);
}

let pictures: Point[][] | null = null;

/** The middles for every number of drops, worked out once: `[n]` holds `n` of them. */
function middles(): Point[][] {
  if (pictures) return pictures;
  const { width, height } = PICTURE;
  // Scattered evenly by two irrational steps, then evened out.
  const first = Array.from({ length: MOST_DROPS }, (_, k): Point => [
    ((k + 0.5) * 0.7548776662 * width) % width,
    ((k + 0.5) * 0.569840291 * height) % height,
  ]);
  const all: Point[][] = [];
  all[MOST_DROPS] = evened(first, 12);
  for (let n = MOST_DROPS - 1; n >= 1; n--) all[n] = merged(all[n + 1]);
  pictures = all;
  return all;
}

/** The picture with `count` drops. */
export function cells(count: number): Cell[] {
  const points = middles()[Math.min(MOST_DROPS, Math.max(1, Math.round(count)))];
  return around(points).map((corners) => {
    const middle = centre(corners);
    const inner = Math.min(...corners.map((p, k) => away(middle, p, corners[(k + 1) % corners.length])));
    return { corners, middle, inner };
  });
}
