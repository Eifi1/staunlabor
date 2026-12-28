/**
 * The carpet that gets faster and faster, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/unrolling_carpet.py` — the unrolling carpet at any moment and at any radius of its roll, and
 * its figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and nudges, and the drawing and the charts follow at once. The speed is a closed form, the time
 * one integral over the radius. A change to the model is made in Python first.
 */

const G = 9.80665;
const CELLS = 240;
const GAUSS = [0.5 - Math.sqrt(3) / 6, 0.5 + Math.sqrt(3) / 6];
const STARTED = 1e-6;
const REST = 1e-12;
const HALVINGS = 60;

/** The engine's `Setup`: the carpet's length and thickness, the nudge's speed, the resistance as a share of the roll's weight. */
export interface Setup {
  length_m: number;
  thick_mm: number;
  nudge_m_s: number;
  resist: number;
}

/** The engine's `Moment`. */
export interface Moment {
  share: number;
  radius_m: number;
  rolled: number;
  laid_m: number;
  speed_m_s: number;
  turns: number;
  height: number;
  motion: number;
  lost: number;
}

/** The engine's `Figures`. */
export interface Figures {
  radius_m: number;
  layers: number;
  through: boolean;
  time_s: number;
  last: Moment;
  half_m_s: number | null;
  least_m_s: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(c: Setup): void {
  within("length_m", c.length_m, 2, 10);
  within("thick_mm", c.thick_mm, 4, 20);
  within("nudge_m_s", c.nudge_m_s, 0, 2.5);
  within("resist", c.resist, 0, 0.1);
}

/** `R = √(L·d/π)`. */
const radiusM = (c: Setup) => Math.sqrt((c.length_m * c.thick_mm) / 1000 / Math.PI);
/** The share at which the roll's radius is the carpet's thickness. */
const endOf = (c: Setup) => c.thick_mm / 1000 / radiusM(c);

/** What the way down to `share` adds to `(s·v)²`. */
function gain(c: Setup, share: number): number {
  const down = radiusM(c) * (1 - share ** 3) - (c.resist * c.length_m * (1 - share ** 4)) / 2;
  return ((4 * G) / 3) * down;
}

/** The share at which `s·v` is least. */
function slowest(c: Setup): number {
  if (c.resist === 0) return 1;
  return Math.min(1, Math.max(endOf(c), (3 * radiusM(c)) / (2 * c.resist * c.length_m)));
}

/** The share at which the motion is over: the end, or where the resistance has used up the nudge. */
function stopOf(c: Setup): number {
  let low = slowest(c);
  let high = 1;
  if (low === 1 || c.nudge_m_s ** 2 + gain(c, low) > 0) return endOf(c);
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (c.nudge_m_s ** 2 + gain(c, middle) > 0) high = middle;
    else low = middle;
  }
  return high;
}

/** The carpet when the roll's radius is `share` of its first. */
export function atShare(c: Setup, share: number): Moment {
  checkSetup(c);
  if (!(Number.isFinite(share) && share >= stopOf(c) && share <= 1)) {
    throw new Error("the roll does not come to this share of its radius");
  }
  const r = radiusM(c);
  const left = c.nudge_m_s ** 2 + gain(c, share);
  const square = left < REST ? 0 : left;
  const whole = G * r + 0.75 * c.nudge_m_s ** 2;
  return {
    share,
    radius_m: r * share,
    rolled: share ** 2,
    laid_m: c.length_m * (1 - share ** 2),
    speed_m_s: Math.sqrt(square) / share,
    turns: (c.length_m * (1 - share)) / (Math.PI * r),
    height: (G * r * share ** 3) / whole,
    motion: (0.75 * square) / whole,
    lost: (c.resist * G * c.length_m * (1 - share ** 4)) / 2 / whole,
  };
}

const angleOf = (u: number) => Math.PI * u * u * (3 - 2 * u);
const shareAt = (stop: number, u: number) => 1 - (1 - stop) * Math.sin(angleOf(u) / 2) ** 2;

/** The time from `u = start` over `width`, by Gauss's two points. */
function piece(c: Setup, stop: number, start: number, width: number): number {
  let total = 0;
  for (const at of GAUSS) {
    const u = start + at * width;
    const share = shareAt(stop, u);
    const slope = (((1 - stop) * Math.sin(angleOf(u))) / 2) * 6 * Math.PI * u * (1 - u);
    const square = c.nudge_m_s ** 2 + gain(c, share);
    // So near to a rest that the digits are gone, the way there is naught as well.
    if (square > 0) total += (2 * c.length_m * share ** 2 * slope) / Math.sqrt(square);
  }
  return (total * width) / 2;
}

/** The time at every cell's edge, from the nudge to the end of the motion. */
function timesOf(c: Setup, stop: number): number[] {
  const times = [0];
  if (1 - stop < STARTED) return times;
  for (let i = 0; i < CELLS; i++) times.push(times[i] + piece(c, stop, i / CELLS, 1 / CELLS));
  return times;
}

/** How long after the nudge the radius is `share` of its first. */
export function timeAt(c: Setup, share: number): number {
  checkSetup(c);
  const stop = stopOf(c);
  if (!(Number.isFinite(share) && share >= stop && share <= 1)) {
    throw new Error("the roll does not come to this share of its radius");
  }
  const times = timesOf(c, stop);
  if (times.length === 1) return 0;
  const turned = (2 * Math.asin(Math.sqrt(Math.min(1, (1 - share) / (1 - stop))))) / Math.PI;
  const u = 0.5 - Math.sin(Math.asin(1 - 2 * turned) / 3);
  const cell = Math.min(CELLS - 1, Math.floor(u * CELLS));
  return times[cell] + piece(c, stop, cell / CELLS, u - cell / CELLS);
}

/** The carpet `tS` seconds after the nudge; once the motion is over, as it was then. */
export function moment(c: Setup, tS: number): Moment {
  checkSetup(c);
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("t_s must be naught or more");
  const stop = stopOf(c);
  const times = timesOf(c, stop);
  if (tS >= times[times.length - 1]) return atShare(c, times.length > 1 ? stop : 1);
  const cell = times.findIndex((t) => t > tS) - 1;
  const start = cell / CELLS;
  let low = 0;
  let high = 1 / CELLS;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (times[cell] + piece(c, stop, start, middle) < tS) low = middle;
    else high = middle;
  }
  return atShare(c, Math.max(stop, shareAt(stop, start + high)));
}

/** The page's numbers for the carpet `c`. */
export function figures(c: Setup): Figures {
  checkSetup(c);
  const stop = stopOf(c);
  const r = radiusM(c);
  const times = timesOf(c, stop);
  const time = times[times.length - 1];
  return {
    radius_m: r,
    layers: r / (c.thick_mm / 1000),
    through: stop === endOf(c),
    time_s: time,
    last: atShare(c, time > 0 ? stop : 1),
    half_m_s: stop <= 0.5 ? atShare(c, 0.5).speed_m_s : null,
    least_m_s: Math.sqrt(Math.max(0, -gain(c, slowest(c)))),
  };
}
