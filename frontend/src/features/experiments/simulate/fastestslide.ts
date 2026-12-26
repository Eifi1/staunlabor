/**
 * The slide drawn by hand, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/drawn_slide.py`: the
 * block's time on five corners, the fastest track beside it, where both are at any moment, and what a way across costs. Held to
 * the engine by `simulate.test.ts`.
 *
 * Why here: the track changes under the finger and the blocks move at every frame. Closed forms, no time loop. A change to the
 * model is made in Python first.
 */

export const DROP_M = 1.0;
export const SHARES = [0.0, 0.05, 0.2, 0.4, 0.6, 0.8, 1.0];
export const RUN_M = [1.0, 6.0] as const;
export const SHALLOWEST_M = 0.01;
const HALVINGS = 60;
const LEAST_TURN = 1e-6;
const G = 9.80665;

/** The engine's `Slide`: how far along the finish lies and the five corners' depths below the start, m. */
export interface Slide {
  run_m: number;
  depths_m: number[];
}

/** The engine's `Place`: where a block is, m along and m below the start, and how fast. */
export interface Place {
  x_m: number;
  y_m: number;
  speed_m_s: number;
}

/** The engine's `SlideFigures`. */
export interface SlideFigures {
  time_s: number;
  line_s: number;
  best_s: number;
  excess_pct: number;
  length_m: number;
  line_m: number;
  best_m: number;
  finish_m_s: number;
  best_deepest_m: number;
  prices: number[];
  best_price: number;
}

type Point = readonly [x_m: number, y_m: number];
type Piece = readonly [from: Point, to: Point];

function checkRun(run: number): void {
  if (!(RUN_M[0] <= run && run <= RUN_M[1])) throw new Error("the finish lies 1 to 6 m along");
}

export function deepestM(run: number): number {
  return DROP_M + 0.4 * run;
}

function checkSlide(s: Slide): void {
  checkRun(s.run_m);
  if (s.depths_m.length !== SHARES.length - 2) throw new Error("the slide has five corners");
  if (!s.depths_m.every((d) => SHALLOWEST_M <= d && d <= deepestM(s.run_m))) {
    throw new Error("a corner lies at least 1 cm below the start and not deeper than the frame");
  }
}

const speedAt = (y: number) => Math.sqrt(2 * G * y);

/** The slide's straight pieces, from the start to the finish. */
function piecesOf(s: Slide): Piece[] {
  const depths = [0, ...s.depths_m, DROP_M];
  const points = SHARES.map((share, i): Point => [share * s.run_m, depths[i]]);
  return points.slice(1).map((to, i): Piece => [points[i], to]);
}

const lengthOf = ([a, b]: Piece) => Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
const meanSpeed = ([a, b]: Piece) => (speedAt(a[1]) + speedAt(b[1])) / 2;
const priceOf = (p: Piece) => (10 * (p[1][0] - p[0][0])) / (lengthOf(p) * meanSpeed(p));
const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);

/** The turn between `low` and `high` at which `before` stops holding, by halving. */
function halved(low: number, high: number, before: (turn: number) => boolean): number {
  let [lo, hi] = [low, high];
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (lo + hi) / 2;
    if (before(middle)) lo = middle;
    else hi = middle;
  }
  return (lo + hi) / 2;
}

function turnRad(run: number): number {
  checkRun(run);
  return halved(
    LEAST_TURN,
    2 * Math.PI - LEAST_TURN,
    (turn) => (turn - Math.sin(turn)) * DROP_M < run * (1 - Math.cos(turn)),
  );
}

const radiusM = (turn: number) => DROP_M / (1 - Math.cos(turn));

/** The five corners laid on the fastest track. */
export function bestDepths(run: number): number[] {
  const radius = radiusM(turnRad(run));
  return SHARES.slice(1, -1).map((share) => {
    const turn = halved(0, 2 * Math.PI, (middle) => radius * (middle - Math.sin(middle)) < share * run);
    return radius * (1 - Math.cos(turn));
  });
}

/** The five corners laid on a circle that is level at the finish. */
export function arcDepths(run: number): number[] {
  checkRun(run);
  const radius = (run ** 2 + DROP_M ** 2) / (2 * DROP_M);
  return SHARES.slice(1, -1).map((share) => DROP_M - radius + Math.sqrt(radius ** 2 - ((1 - share) * run) ** 2));
}

export function place(s: Slide, t: number): Place {
  checkSlide(s);
  let left = Math.max(0, t);
  for (const piece of piecesOf(s)) {
    const [a, b] = piece;
    const length = lengthOf(piece);
    const takes = length / meanSpeed(piece);
    if (left < takes) {
      const along = (G * (b[1] - a[1])) / length;
      const share = (speedAt(a[1]) * left + (along * left ** 2) / 2) / length;
      const y = a[1] + share * (b[1] - a[1]);
      return { x_m: a[0] + share * (b[0] - a[0]), y_m: y, speed_m_s: speedAt(Math.max(0, y)) };
    }
    left -= takes;
  }
  return { x_m: s.run_m, y_m: DROP_M, speed_m_s: speedAt(DROP_M) };
}

export function bestPlace(run: number, t: number): Place {
  const end = turnRad(run);
  const radius = radiusM(end);
  const turn = Math.min(end, Math.max(0, t) * Math.sqrt(G / radius));
  const y = radius * (1 - Math.cos(turn));
  return { x_m: radius * (turn - Math.sin(turn)), y_m: y, speed_m_s: speedAt(y) };
}

export function figures(s: Slide): SlideFigures {
  checkSlide(s);
  const pieces = piecesOf(s);
  const time = sum(pieces.map((p) => lengthOf(p) / meanSpeed(p)));
  const line = Math.sqrt(s.run_m ** 2 + DROP_M ** 2);
  const turn = turnRad(s.run_m);
  const radius = radiusM(turn);
  const best = turn * Math.sqrt(radius / G);
  return {
    time_s: time,
    line_s: (2 * line) / speedAt(DROP_M),
    best_s: best,
    excess_pct: 100 * (time / best - 1),
    length_m: sum(pieces.map(lengthOf)),
    line_m: line,
    best_m: 4 * radius * (1 - Math.cos(turn / 2)),
    finish_m_s: speedAt(DROP_M),
    best_deepest_m: turn > Math.PI ? 2 * radius : DROP_M,
    prices: pieces.map(priceOf),
    best_price: 10 / Math.sqrt(4 * G * radius),
  };
}
