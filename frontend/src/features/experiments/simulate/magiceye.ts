/**
 * The picture in the pattern, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/autostereogram.py` — the hidden figures' heights, the pattern dot by dot,
 * how well it agrees with a copy of itself slid sideways, where the two lines of sight meet and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the pattern follows every stroke of the visitor's drawing. No time loop. Not ported: the page's start,
 * which comes with the defaults. A change to the model is made in Python first.
 */

export const WIDTH = 480;
export const HEIGHT = 240;
export const STRIP = 80;
const MAP_WIDTH = WIDTH - STRIP;
const CELL = 20;
export const COLUMNS = MAP_WIDTH / CELL;
export const ROWS = HEIGHT / CELL;
const COLOURS = 4;

export const SHAPES = ["ring", "steps", "dome", "own"] as const;
const RING = [50, 95] as const;
const DOME = 100;
const STEPS = [40, 80] as const;

export const RAISES = [1, 20] as const;
export const REPEATS_MM = [8, 60] as const;
export const DISTANCES_MM = [250, 1000] as const;
export const EYES_MM = [50, 75] as const;

export type Shape = (typeof SHAPES)[number];
export type Gaze = "behind" | "crossed";

/** The engine's `Setup`. */
export interface Setup {
  shape: Shape;
  raise_dots: number;
  repeat_mm: number;
  distance_mm: number;
  eye_mm: number;
  gaze: Gaze;
  /** The visitor's own figure, row by row: 0 flat, 1 half as high, 2 as high as it goes. */
  cells: string;
  seed: number;
}

/** The engine's `MagiceyeFigures`. */
export interface MagiceyeFigures {
  near_mm: number;
  back_mm: number | null;
  figure_mm: number | null;
  rise_mm: number | null;
  step_mm: number | null;
  planes: number;
  flat: boolean;
}

/** The engine's `Comparison`: the parts that agree, of the dots repeated at this distance and of the others. */
export interface Comparison {
  same: number | null;
  other: number | null;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!SHAPES.includes(setup.shape)) throw new Error(`the figure is one of ${SHAPES.join(", ")}`);
  if (setup.gaze !== "behind" && setup.gaze !== "crossed") {
    throw new Error("the eyes look behind the page or are crossed");
  }
  if (!Number.isInteger(setup.raise_dots)) throw new Error("the figure is raised by whole dots");
  if (!within(setup.raise_dots, RAISES)) throw new Error(`the figure is raised by ${RAISES[0]} to ${RAISES[1]} dots`);
  if (!within(setup.repeat_mm, REPEATS_MM)) throw new Error("the pattern repeats every 8 to 60 mm");
  if (!within(setup.distance_mm, DISTANCES_MM)) throw new Error("the page is 25 cm to 1 m away");
  if (!within(setup.eye_mm, EYES_MM)) throw new Error("the eyes are 50 to 75 mm apart");
  if (setup.cells.length !== COLUMNS * ROWS || /[^012]/.test(setup.cells)) {
    throw new Error(`the drawing is ${COLUMNS * ROWS} cells of 0, 1 or 2`);
  }
  if (!(Number.isInteger(setup.seed) && setup.seed >= 0 && setup.seed <= 0xffffffff)) {
    throw new Error("the seed is a whole number of 32 bits");
  }
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How high the figure stands over the background at a dot of the height map, naught to one. */
function heightAt(setup: Setup, column: number, row: number): number {
  if (setup.shape === "own") {
    return Number(setup.cells[Math.floor(row / CELL) * COLUMNS + Math.floor(column / CELL)]) / 2;
  }
  if (setup.shape === "steps") {
    const [margin, wide] = STEPS;
    const inside = column >= margin && column < MAP_WIDTH - margin && row >= margin && row < HEIGHT - margin;
    return inside ? (Math.floor((column - margin) / wide) + 1) / 4 : 0;
  }
  const out2 = (column + 0.5 - MAP_WIDTH / 2) ** 2 + (row + 0.5 - HEIGHT / 2) ** 2;
  if (setup.shape === "ring") return out2 >= RING[0] ** 2 && out2 <= RING[1] ** 2 ? 1 : 0;
  return out2 < DOME ** 2 ? Math.sqrt(1 - out2 / DOME ** 2) : 0;
}

/** How many dots to the left each dot of a row has its counterpart, naught for one drawn afresh. */
function repeats(setup: Setup, row: number): number[] {
  const out = Array.from({ length: STRIP }, () => 0);
  // How far to the right the figure so far still hides a dot at height naught from the left eye.
  let reach = -1;
  for (let column = 0; column < MAP_WIDTH; column += 1) {
    const height = Math.floor(setup.raise_dots * heightAt(setup, column, row) + 0.5);
    out.push(reach - column >= height ? 0 : STRIP - height);
    reach = Math.max(reach, column + height);
  }
  return out;
}

/** The pattern, row by row, as the colours' numbers. */
export function picture(setup: Setup): number[][] {
  checkSetup(setup);
  const draw = mulberry(setup.seed);
  return Array.from({ length: HEIGHT }, (_, row) => {
    const line: number[] = [];
    repeats(setup, row).forEach((back, x) => {
      line.push(back ? line[x - back] : Math.floor(draw() * COLOURS));
    });
    return line;
  });
}

/** The pattern (`rows`, this setup's `picture`) over its copy slid by `dots`: how many dots agree. */
export function comparison(setup: Setup, rows: readonly number[][], dots: number): Comparison {
  if (!Number.isInteger(dots) || dots < STRIP - RAISES[1] || dots > STRIP) {
    throw new Error(`the copy is slid by ${STRIP - RAISES[1]} to ${STRIP} dots`);
  }
  const met = [0, 0];
  const all = [0, 0];
  rows.forEach((line, row) => {
    const back = repeats(setup, row);
    for (let x = STRIP; x < WIDTH; x += 1) {
      const kind = back[x] === dots ? 0 : 1;
      all[kind] += 1;
      if (line[x] === line[x - dots]) met[kind] += 1;
    }
  });
  return { same: all[0] ? met[0] / all[0] : null, other: all[1] ? met[1] / all[1] : null };
}

/** Where the lines of sight through two dots `repeatMm` apart meet, from the page; null where they never do. */
export function depthMm(setup: Setup, repeatMm: number): number | null {
  if (setup.gaze === "crossed") return (setup.distance_mm * repeatMm) / (setup.eye_mm + repeatMm);
  if (repeatMm >= setup.eye_mm) return null;
  return (setup.distance_mm * repeatMm) / (setup.eye_mm - repeatMm);
}

/** How many dots narrower the repeat is where the figure is highest: less in a drawing of half-high cells alone. */
function topDots(setup: Setup): number {
  const share = setup.shape === "own" ? Math.max(...[...setup.cells].map(Number)) / 2 : 1;
  return Math.floor(setup.raise_dots * share + 0.5);
}

export function figures(setup: Setup): MagiceyeFigures {
  checkSetup(setup);
  const dot = setup.repeat_mm / STRIP;
  const top = topDots(setup);
  const near = dot * (STRIP - top);
  const back = depthMm(setup, setup.repeat_mm);
  const figure = depthMm(setup, near);
  const finer = depthMm(setup, dot * (STRIP - 1));
  return {
    near_mm: near,
    back_mm: back,
    figure_mm: figure,
    rise_mm: back === null || figure === null ? null : back - figure,
    step_mm: back === null || finer === null ? null : back - finer,
    planes: top + 1,
    flat: top === 0,
  };
}
