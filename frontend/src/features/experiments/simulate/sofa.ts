/**
 * The sofa round the corner, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/moving_sofa.py`, the four shapes, their way round the bend and their areas, held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader pushes the sofa and cuts its hole by hand, and the drawing follows at once. Closed forms, no time loop.
 * All lengths are in corridor widths; only `figures` turns them into metres. A change to the model is made in Python first.
 */

export const SHAPES = ["square", "halfdisc", "handset", "gerver"] as const;
export type Shape = (typeof SHAPES)[number];
type Range = readonly [number, number];
export const WIDTH_M: Range = [0.6, 2];
export const MIDDLE: Range = [0, 1.9];
export const HOLE: Range = [0, 0.95];
const SLIDE = 0.6;
const SQUARE_SLIDE = 2;
const SLIDE_SHARE = 0.15;
const STEPS = 24;

const QUARTER = Math.PI / 2;
/** Gerver's sofa, Romik's table 1 (arXiv:1606.08111): two angles, and the constants of the corner path's first three pieces. */
const PHI = 0.039177364790083641;
const THETA = 0.681301509382724894;
const [A1, A2] = [1.210322422072688751, -0.25];
const [B1, B2] = [-0.527624598026784624, 0.920258385160637622];
const [C1, C2] = [0.626045522848465867, -0.944750803946430751];
const KAPPA: readonly Point[] = [
  [-0.210322422072688751, 0.25],
  [-0.919179292771593322, 0.472406619750805465],
  [-0.613763229430251668, 0.88962647900322186],
];

export type Point = readonly [number, number];

/** The engine's `Setup`: the shape, the corridor's width, m, and the handset's middle piece and hole, in corridor widths. */
export interface Setup {
  shape: Shape;
  width_m: number;
  middle: number;
  hole: number;
}

/** The engine's `Pose`: the inner corner as the sofa sees it, the turn, degrees clockwise, and how far the sofa is from it. */
interface Pose {
  corner_x: number;
  corner_y: number;
  turn_deg: number;
  slide_x: number;
  slide_y: number;
}

/** The engine's `Figures`: the area, m² and in corridor squares, length and thickness at the middle, m, how deep the inner
 *  corner would cut in, m, and whether the sofa gets round. */
export interface SofaFigures {
  area_m2: number;
  squares: number;
  length_m: number;
  neck_m: number;
  cut_m: number;
  passes: boolean;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (!SHAPES.includes(s.shape)) throw new Error("the sofa is a square, a half disc, a handset or Gerver's");
  const bounds: [number, Range, string][] = [
    [s.width_m, WIDTH_M, "the corridor is 0.6 to 2 m wide"],
    [s.middle, MIDDLE, "the middle piece is 0 to 1.9 corridor widths long"],
    [s.hole, HOLE, "the hole's radius is 0 to 0.95 corridor widths"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(what);
  }
}

/** The middle piece and the hole's radius; the half disc is a handset without either. */
const parts = (s: Setup): Point => (s.shape === "handset" ? [s.middle, s.hole] : [0, 0]);

const turned = (t: number, along: number, across: number): Point => [
  along * Math.cos(t) - across * Math.sin(t),
  along * Math.sin(t) + across * Math.cos(t),
];

/** Gerver's path up to its middle: Romik's solution 1, 2 or 3 before it is turned, how fast that changes, and its shift. */
function piece(t: number): readonly [Point, Point, Point] {
  if (t < PHI) {
    const [c, d] = [Math.cos(t), Math.sin(t)];
    return [[A1 * c + A2 * d - 1, -A2 * c + A1 * d - 0.5], [-A1 * d + A2 * c, A2 * d + A1 * c], KAPPA[0]];
  }
  if (t < THETA) return [[(-t * t) / 4 + B1 * t + B2, t / 2 - B1 - 1], [-t / 2 + B1, 0.5], KAPPA[1]];
  return [[C1 - t, C2 + t], [-1, 1], KAPPA[2]];
}

/** The other half of Gerver's sofa: it is the same left and right of its middle. */
const mirrored = ([x, y]: Point): Point => [2 * KAPPA[2][0] - x, y];

/** Where the inner corner is once Gerver's sofa has turned by `t`. */
function path(t: number): Point {
  if (t > Math.PI / 4) return mirrored(path(QUARTER - t));
  const [[along, across], , [kx, ky]] = piece(t);
  const [x, y] = turned(t, along, across);
  return [x + kx, y + ky];
}

/** Where Gerver's sofa touches the first arm's far wall (`wall` 1) or near wall (0) as it turns by `t`. */
function touch(t: number, wall: number): Point {
  let push: number;
  if (t <= Math.PI / 4) {
    const [[, across], [pace]] = piece(t);
    push = pace - across;
  } else {
    const [[along], [, pace]] = piece(QUARTER - t);
    push = -(pace + along);
  }
  const [x, y] = path(t);
  const [dx, dy] = turned(t, wall, push);
  return [x + dx, y + dy];
}

/** The points of a curve from piece to piece, so that every joint is a point of its own. */
function curve(place: (t: number) => Point, ends: readonly number[], steps: number): Point[] {
  const points = [place(ends[0])];
  for (let k = 1; k < ends.length; k++) {
    for (let i = 1; i <= steps; i++) points.push(place(ends[k - 1] + ((ends[k] - ends[k - 1]) * i) / steps));
  }
  return points;
}

const arc = (x: number, radius: number, start: number, end: number, steps: number): Point[] =>
  curve((t) => [x + radius * Math.cos(t), radius * Math.sin(t)], [start, end], steps);

function gerver(steps: number): Point[] {
  const [late, last] = [QUARTER - THETA, QUARTER - PHI];
  const back = curve((t) => touch(t, 1), [0, PHI, THETA, late, last, QUARTER], steps);
  const front = curve((t) => touch(t, 0), [late, last, QUARTER], steps);
  const hole = curve(path, [last, late, THETA, PHI], steps);
  return [...back, ...back.map(mirrored).reverse(), ...front.map(mirrored).reverse(), ...hole, ...front];
}

/** The sofa's corners in order, against the clock, in corridor widths: its back is at height 1, its front at 0. */
export function outline(s: Setup, steps: number = STEPS): Point[] {
  check(s);
  if (s.shape === "square") {
    return [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
  }
  if (s.shape === "gerver") return gerver(steps);
  const [middle, hole] = parts(s);
  const points = [...arc(0, 1, 0, QUARTER, steps), ...arc(-middle, 1, QUARTER, Math.PI, steps)];
  return hole > 0 ? [...points, ...arc(-middle / 2, hole, Math.PI, 0, 2 * steps)] : points;
}

/** The corridor's inner corner as the sofa sees it once it has turned so far, in corridor widths. */
export function corner(s: Setup, turnDeg: number): Point {
  if (!(turnDeg >= 0 && turnDeg <= 90)) throw new Error("the sofa turns by 0 to 90 degrees");
  if (s.shape === "square") return [0, 0];
  const t = (turnDeg * Math.PI) / 180;
  if (s.shape === "gerver") return path(t);
  const reach = parts(s)[0] / 2;
  return [reach * (Math.cos(2 * t) - 1), reach * Math.sin(2 * t)];
}

/** Where the sofa is after a share `way` (0 to 1) of its way round the corner. */
export function pose(s: Setup, way: number): Pose {
  if (!(way >= 0 && way <= 1)) throw new Error("the way runs from 0 to 1");
  if (s.shape === "square") {
    const [before, after] = [Math.max(0, 1 - 2 * way), Math.max(0, 2 * way - 1)];
    return { corner_x: 0, corner_y: 0, turn_deg: 0, slide_x: -SQUARE_SLIDE * before, slide_y: -SQUARE_SLIDE * after };
  }
  const before = Math.max(0, 1 - way / SLIDE_SHARE);
  const after = Math.max(0, 1 - (1 - way) / SLIDE_SHARE);
  const turn = 90 * Math.min(1, Math.max(0, (way - SLIDE_SHARE) / (1 - 2 * SLIDE_SHARE)));
  const [x, y] = corner(s, turn);
  return { corner_x: x, corner_y: y, turn_deg: turn, slide_x: -SLIDE * before, slide_y: -SLIDE * after };
}

/** The area inside the corners, the surveyor's sum. */
function areaOf(points: readonly Point[]): number {
  let sum = 0;
  points.forEach(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length];
    sum += x * v - u * y;
  });
  return sum / 2;
}

/** The page's numbers. The area is the outline's; the error of its straight steps is taken out with twice as many. */
export function figures(s: Setup): SofaFigures {
  const points = outline(s);
  const area = (4 * areaOf(outline(s, 2 * STEPS)) - areaOf(points)) / 3;
  const across = points.map(([x]) => x);
  const [middle, hole] = parts(s);
  const deep = s.shape === "gerver" ? path(Math.PI / 4)[1] : hole;
  const cut = Math.max(0, middle / 2 - hole);
  return {
    area_m2: area * s.width_m ** 2,
    squares: area,
    length_m: (Math.max(...across) - Math.min(...across)) * s.width_m,
    neck_m: (1 - deep) * s.width_m,
    cut_m: cut * s.width_m,
    passes: cut < 1e-9,
  };
}
