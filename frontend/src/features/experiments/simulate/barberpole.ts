/**
 * Which way the stripes go, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/aperture_problem.py`, held to it by `simulate.test.ts`: the page's figures, and
 * where the stripes and their ends stand behind the window once the sheet has moved.
 *
 * Why here: stripes and ends are drawn at every frame and answer the sliders at once. Closed forms, no time loop. Not
 * ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export type Way = "side" | "up" | "across";
export type WindowShape = "slit" | "round";
export type Pattern = "stripes" | "dots" | "crossed";

export const WAYS: readonly Way[] = ["side", "up", "across"];
export const WINDOWS: readonly WindowShape[] = ["slit", "round"];
export const PATTERNS: readonly Pattern[] = ["stripes", "dots", "crossed"];
export const SLOPE_DEG = [20.0, 70.0] as const;
export const PERIOD_CM = [1.5, 5.0] as const;
export const ACROSS_CM_S = [0.5, 4.0] as const;
export const SIDE_CM = [2.0, 20.0] as const;

/** The engine's `Setup`: the stripes, the window, the way the sheet moves and what is printed on it. */
export interface Setup {
  slope_deg: number;
  period_cm: number;
  across_cm_s: number;
  width_cm: number;
  height_cm: number;
  window: WindowShape;
  way: Way;
  pattern: Pattern;
}

/** The engine's `Motion`: how fast, and which way, degrees above the right. */
interface Motion {
  cm_s: number;
  deg: number;
}

/** The engine's `BarberpoleFigures`. */
export interface BarberpoleFigures {
  across: Motion;
  sheet: Motion;
  ends: Motion;
  shared: Motion;
  climb_cm_s: number;
  slide_cm_s: number;
  upright: number;
  level: number;
  number: number;
}

const RAD = Math.PI / 180;

function between(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

function oneOf(value: string, choices: readonly string[], what: string): void {
  if (!choices.includes(value)) throw new Error(`${what} is one of ${choices.join(", ")}`);
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup(setup: Setup): void {
  between(setup.slope_deg, SLOPE_DEG, "the stripes slope by 20 to 70 degrees");
  between(setup.period_cm, PERIOD_CM, "the stripes stand 1.5 to 5 cm apart");
  between(setup.across_cm_s, ACROSS_CM_S, "the stripes move 0.5 to 4 cm/s across themselves");
  between(setup.width_cm, SIDE_CM, "the window is 2 to 20 cm wide");
  between(setup.height_cm, SIDE_CM, "the window is 2 to 20 cm high");
  oneOf(setup.window, WINDOWS, "a window");
  oneOf(setup.way, WAYS, "a way");
  oneOf(setup.pattern, PATTERNS, "a pattern");
}

/** The unit vector across the stripes, to the right and up; the second set's to the right and down. */
function normal(setup: Setup, second: boolean): [number, number] {
  const slope = setup.slope_deg * RAD;
  return [Math.sin(slope), second ? -Math.cos(slope) : Math.cos(slope)];
}

const motion = (x: number, y: number): Motion => ({ cm_s: Math.hypot(x, y), deg: Math.atan2(y, x) / RAD });

/** The sheet's velocity: whichever way it goes, the same speed across its stripes. */
function velocity(setup: Setup): [number, number] {
  const [nx, ny] = normal(setup, false);
  if (setup.way === "side") return [setup.across_cm_s / nx, 0];
  if (setup.way === "up") return [0, setup.across_cm_s / ny];
  return [setup.across_cm_s * nx, setup.across_cm_s * ny];
}

/** The page's numbers. */
export function figures(setup: Setup): BarberpoleFigures {
  checkSetup(setup);
  const [s, period] = [setup.across_cm_s, setup.period_cm];
  const [nx, ny] = normal(setup, false);
  const [vx, vy] = velocity(setup);
  const slit = setup.window === "slit";
  const wayX = slit ? setup.width_cm : setup.width_cm * nx;
  const wayY = slit ? setup.height_cm : setup.width_cm * ny;
  const through = wayX * nx + wayY * ny;
  // The two sets' lines, x·nx + y·ny = s and x·nx − y·ny = r, cross where the sum and the difference say.
  const r = vx * nx - vy * ny;
  return {
    across: motion(s * nx, s * ny),
    sheet: motion(vx, vy),
    ends: motion((s * wayX) / through, (s * wayY) / through),
    shared: motion((s + r) / (2 * nx), (s - r) / (2 * ny)),
    climb_cm_s: s / ny,
    slide_cm_s: s / nx,
    upright: slit ? (2 * wayY * ny) / period : 0,
    level: slit ? (2 * wayX * nx) / period : 0,
    number: (2 * through) / period,
  };
}

/** The stripes' middle lines behind the window once the sheet has moved by `(x, y)`: how far each lies from the window's
 *  middle, across the stripes, cm. */
export function lines(setup: Setup, xCm: number, yCm: number, second = false): number[] {
  if (!(Number.isFinite(xCm) && Number.isFinite(yCm))) throw new Error("the sheet has moved by a finite way");
  const [nx, ny] = normal(setup, second);
  const { period_cm: period, width_cm: width } = setup;
  // Half a stripe more: its middle may be out of sight while its rim is not.
  const reach = (setup.window === "round" ? width : Math.hypot(width, setup.height_cm)) / 2 + period / 4;
  const way = xCm * nx + yCm * ny;
  const first = way - period * Math.floor(way / period);
  const least = Math.ceil((-reach - first) / period);
  const most = Math.floor((reach - first) / period);
  return Array.from({ length: most - least + 1 }, (_, i) => first + (least + i) * period);
}

/** Where the middle lines of the first set meet the window's edge, cm from its middle, to the right and up. */
export function ends(setup: Setup, xCm: number, yCm: number): [number, number][] {
  const [nx, ny] = normal(setup, false);
  const [w, h] = [setup.width_cm / 2, setup.height_cm / 2];
  return lines(setup, xCm, yCm).flatMap((off): [number, number][] => {
    if (setup.window === "round") {
      const half = Math.sqrt(Math.max(0, w ** 2 - off ** 2));
      return half > 0 ? [-1, 1].map((k) => [off * nx + k * half * ny, off * ny - k * half * nx]) : [];
    }
    const upright = [-w, w].map((x): [number, number] => [x, (off - x * nx) / ny]);
    const level = [-h, h].map((y): [number, number] => [(off - y * ny) / nx, y]);
    return [...upright.filter(([, y]) => Math.abs(y) < h), ...level.filter(([x]) => Math.abs(x) < w)];
  });
}
