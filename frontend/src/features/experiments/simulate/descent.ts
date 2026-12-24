/**
 * The browser's port of the walk down in fog, held to the engine
 * (`gradient_descent.py`) by `simulate.test.ts`: three landscapes, their height
 * and slope, and the walk against the slope step by step, with momentum. The
 * page computes the whole walk at once and shows it little by little.
 */

export type Land = "valley" | "hills" | "line";
export type State = "arrived" | "lost" | "restless";
export type Point = readonly [number, number];

/** The map of each land: its middle and half its width; half its height is `FLAT` of that. */
export const WINDOWS: Record<Land, readonly [number, number, number]> = {
  valley: [0, 0, 4],
  hills: [0, 0, 4],
  line: [48, 6, 64],
};
export const FLAT = 0.625;
export const STEPS = [0.01, 3] as const;
export const MOMENTA = [0, 0.95] as const;
export const STRETCHES = [1, 20] as const;
/** Arrived: the slope, and the share of the last step kept, no greater than this. */
export const STILL = 0.001;
/** Lost: so many half widths of the map from its middle. Restless: not at rest after so many steps. */
export const FENCE = 100;
export const MOST_STEPS = 2000;

/** The hills: the wide bowl's curvature, then each hollow's place, depth and width. */
export const BOWL = 0.1;
export const HOLLOWS = [
  [1.8, -0.6, 2, 0.9],
  [-1.8, 0.5, 0.5, 0.7],
] as const;

/** Fifteen women of 30 to 39 years: the height in m and the mean mass in kg. */
export const HEIGHTS_M = [
  1.47, 1.5, 1.52, 1.55, 1.57, 1.6, 1.63, 1.65, 1.68, 1.7, 1.73, 1.75, 1.78, 1.8, 1.83,
] as const;
export const MASSES_KG = [
  52.21, 53.12, 54.48, 55.84, 57.2, 58.57, 59.93, 61.29, 63.11, 64.47, 66.28, 68.1, 69.92, 72.19, 74.46,
] as const;
/** The height the line's first number belongs to, m, and the unit of its second, m. */
export const MIDDLE_M = 1.65;
export const TENTH_M = 0.1;

/** The land, the step size, the momentum, the valley's stretch, and where the walk begins. */
export interface Setup {
  land: Land;
  step: number;
  momentum: number;
  stretch: number;
  x: number;
  y: number;
}

function within(value: number, ends: readonly [number, number], what: string): void {
  if (!(value >= ends[0] && value <= ends[1])) throw new Error(`${what} is ${ends[0]} to ${ends[1]}`);
}

/** Throws on what the engine refuses, in its words. */
function checkSetup(s: Setup): void {
  if (!(s.land in WINDOWS)) throw new Error("the land is valley, hills or line");
  within(s.step, STEPS, "the step size");
  within(s.momentum, MOMENTA, "the momentum");
  within(s.stretch, STRETCHES, "the valley's stretch");
  const [cx, cy, half] = WINDOWS[s.land];
  if (!(Math.abs(s.x - cx) <= half && Math.abs(s.y - cy) <= FLAT * half)) {
    throw new Error("the walk begins on the map");
  }
}

const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

/** The means the line's error is made of, `u` the height over 1.65 m in 10 cm and `m` the mass. */
const US = HEIGHTS_M.map((h) => (h - MIDDLE_M) / TENTH_M);
const SUMS = {
  u: mean(US),
  uu: mean(US.map((u) => u * u)),
  m: mean(MASSES_KG),
  um: mean(US.map((u, i) => u * MASSES_KG[i])),
  mm: mean(MASSES_KG.map((m) => m * m)),
};

/** How high the land is at `(x, y)`; on `line` half the mean squared error, in kg². */
export function height(land: Land, stretch: number, x: number, y: number): number {
  if (land === "valley") return (x * x + stretch * y * y) / 2;
  if (land === "line") {
    const { u, uu, m, um, mm } = SUMS;
    return (x * x + 2 * x * y * u + y * y * uu - 2 * x * m - 2 * y * um + mm) / 2;
  }
  let down = 0;
  for (const [hx, hy, deep, wide] of HOLLOWS) {
    down += deep * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (2 * wide * wide));
  }
  return (BOWL * (x * x + y * y)) / 2 - down;
}

/** The gradient, which points straight uphill. */
export function slope(land: Land, stretch: number, x: number, y: number): Point {
  if (land === "valley") return [x, stretch * y];
  if (land === "line") {
    const { u, uu, m, um } = SUMS;
    return [x + y * u - m, x * u + y * uu - um];
  }
  let gx = BOWL * x;
  let gy = BOWL * y;
  for (const [hx, hy, deep, wide] of HOLLOWS) {
    const dx = x - hx;
    const dy = y - hy;
    const pull = (deep * Math.exp(-(dx * dx + dy * dy) / (2 * wide * wide))) / (wide * wide);
    gx += pull * dx;
    gy += pull * dy;
  }
  return [gx, gy];
}

/** The land's weakest and strongest curvature at `(x, y)`: the eigenvalues of its second derivatives. */
export function curvatures(land: Land, stretch: number, x: number, y: number): Point {
  if (land === "valley") return [Math.min(1, stretch), Math.max(1, stretch)];
  let [a, b, c] = land === "line" ? [1, SUMS.u, SUMS.uu] : [BOWL, 0, BOWL];
  if (land === "hills") {
    for (const [hx, hy, deep, wide] of HOLLOWS) {
      const dx = x - hx;
      const dy = y - hy;
      const ww = wide * wide;
      const pull = (deep * Math.exp(-(dx * dx + dy * dy) / (2 * ww))) / ww;
      a += pull * (1 - (dx * dx) / ww);
      b -= (pull * dx * dy) / ww;
      c += pull * (1 - (dy * dy) / ww);
    }
  }
  const middle = (a + c) / 2;
  const apart = Math.hypot((a - c) / 2, b);
  return [middle - apart, middle + apart];
}

function lowestPlaces(land: Land): readonly Point[] {
  if (land === "valley") return [[0, 0]];
  if (land === "line") {
    const { u, uu, m, um } = SUMS;
    const tilt = (um - u * m) / (uu - u * u);
    return [[m - tilt * u, tilt]];
  }
  return HOLLOWS.map(([hx, hy]) => {
    let [x, y] = [hx as number, hy as number];
    for (let k = 0; k < 200; k++) {
      const [gx, gy] = slope(land, 1, x, y);
      [x, y] = [x - 0.3 * gx, y - 0.3 * gy];
    }
    return [x, y] as const;
  });
}

const BOTTOMS: Record<Land, readonly Point[]> = {
  valley: lowestPlaces("valley"),
  hills: lowestPlaces("hills"),
  line: lowestPlaces("line"),
};

/** The lowest places, the deepest first. */
export const bottoms = (land: Land): readonly Point[] => BOTTOMS[land];

/** Where a walk without momentum stands on a parabola after so many steps, from its foot. */
export function along(start: number, step: number, curvature: number, steps: number): number {
  return start * (1 - step * curvature) ** steps;
}

/** Every place stood on, the start first, and how it ended. */
export interface Walk {
  path: readonly Point[];
  state: State;
}

/** Step by step against the slope until it is level, the walker is lost, or 2000 steps are gone. */
export function walk(s: Setup): Walk {
  checkSetup(s);
  const [cx, cy, half] = WINDOWS[s.land];
  let [x, y, vx, vy] = [s.x, s.y, 0, 0];
  const path: Point[] = [[x, y]];
  for (;;) {
    const [gx, gy] = slope(s.land, s.stretch, x, y);
    if (Math.hypot(gx, gy) <= STILL && s.momentum * Math.hypot(vx, vy) <= STILL) return { path, state: "arrived" };
    if (Math.hypot(x - cx, y - cy) > FENCE * half) return { path, state: "lost" };
    if (path.length > MOST_STEPS) return { path, state: "restless" };
    vx = s.momentum * vx + gx;
    vy = s.momentum * vy + gy;
    x -= s.step * vx;
    y -= s.step * vy;
    path.push([x, y]);
  }
}

export interface DescentFigures {
  state: State;
  steps: number;
  end_x: number;
  end_y: number;
  /** Which of `bottoms` it ended in; none if it ended elsewhere. */
  bottom: number | null;
  start_height: number;
  end_height: number;
  /** The deepest place's height, its weakest and strongest curvature. */
  lowest: number;
  weakest: number;
  strongest: number;
  /** The step size from which on that place cannot be reached, and the best one without momentum. */
  limit: number;
  best: number;
}

/** What the page shows of a whole walk, `done` the walk of this setup. */
export function figures(s: Setup, done: Walk = walk(s)): DescentFigures {
  const [x, y] = done.path[done.path.length - 1];
  const places = bottoms(s.land);
  const near = places.findIndex(([bx, by]) => Math.hypot(x - bx, y - by) < WINDOWS[s.land][2] / 40);
  const [weakest, strongest] = curvatures(s.land, s.stretch, ...places[0]);
  return {
    state: done.state,
    steps: done.path.length - 1,
    end_x: x,
    end_y: y,
    bottom: done.state === "arrived" && near >= 0 ? near : null,
    start_height: height(s.land, s.stretch, s.x, s.y),
    end_height: height(s.land, s.stretch, x, y),
    lowest: height(s.land, s.stretch, ...places[0]),
    weakest,
    strongest,
    limit: (2 + 2 * s.momentum) / strongest,
    best: 2 / (weakest + strongest),
  };
}
