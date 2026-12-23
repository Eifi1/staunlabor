/**
 * Who steers a flock of birds, in the browser: a port of
 * `backend/staunlabor/domain/experiments/bird_flock.py` — the flock's start, one
 * step of it (each bird takes over the mean heading of those it watches, a little
 * wrongly), whom a bird watches, the order, and what is known without a run —
 * held to it by `simulate.test.ts`.
 *
 * Every sum is taken in the engine's order and the headings are turned by the
 * engine's own series, not by `Math.sin`: so both fly the same flock to the last
 * digit, and the engine's table of long runs is this port's as well. A change to
 * the model is made in Python first.
 */

export const BIRDS = 400;
export const NEAREST = 7;
export const SIDE = 20;
export const SPEED = 0.2;
export const LEAST_SPACING = 0.5;
export const MOST_SPACING = 2;
export const MOST_ERROR_DEG = 180;
const MOST_CELLS = 20;
const NEAREST_CELLS = 9;

export const LONG_ERRORS_DEG = Array.from({ length: 19 }, (_, k) => 10 * k);
export const LONG_SPACINGS = [0.5, 1, 1.5, 2];
/** The engine's long runs at those errors: watching the seven nearest, at any spacing. */
export const LONG_SEVEN = [
  1, 0.9549, 0.9055, 0.8459, 0.7521, 0.5781, 0.4473, 0.3455, 0.2521, 0.1836, 0.1337, 0.1077, 0.0794, 0.0632, 0.0563,
  0.0497, 0.0465, 0.0446, 0.0438,
];
/** And watching all within a distance, a row for each spacing. */
export const LONG_DISTANCE = [
  [
    1, 0.993, 0.9726, 0.9393, 0.8937, 0.837, 0.7719, 0.6927, 0.6015, 0.5094, 0.3999, 0.2629, 0.1519, 0.0924, 0.0664,
    0.0548, 0.048, 0.0451, 0.0439,
  ],
  [
    1, 0.9796, 0.9329, 0.8593, 0.7715, 0.57, 0.4003, 0.278, 0.1916, 0.1204, 0.0934, 0.0712, 0.0604, 0.0528, 0.0496,
    0.0467, 0.045, 0.0443, 0.0445,
  ],
  [
    1, 0.9608, 0.8889, 0.7749, 0.5624, 0.3012, 0.1818, 0.1217, 0.0901, 0.0707, 0.061, 0.055, 0.0507, 0.0483, 0.0467,
    0.0454, 0.0448, 0.0447, 0.0441,
  ],
  [
    1, 0.9454, 0.848, 0.6737, 0.3284, 0.1632, 0.1057, 0.0825, 0.0663, 0.0594, 0.0532, 0.0499, 0.0476, 0.0465, 0.0454,
    0.0448, 0.0441, 0.0445, 0.0441,
  ],
];

const STEP = 0x6d2b79f5;

export type Sight = "seven" | "distance";

export interface Flock {
  /** a: the error reaches from minus to plus this, degrees. */
  error_deg: number;
  /** The birds' mean spacing, ranges of sight. */
  spacing: number;
  /** Whom a bird watches: its seven nearest, or all within a distance. */
  sight: Sight;
}

/** The flock after `steps` steps: where each bird is, and its heading as an arrow of length one. */
export interface Birds {
  steps: number;
  x: Float64Array;
  y: Float64Array;
  east: Float64Array;
  north: Float64Array;
}

/** Refuses what the engine's `Flock` refuses. */
function checkFlock({ error_deg, spacing, sight }: Flock): void {
  if (!(error_deg >= 0 && error_deg <= MOST_ERROR_DEG))
    throw new RangeError(`the error is naught to ${MOST_ERROR_DEG} degrees`);
  if (!(spacing >= LEAST_SPACING && spacing <= MOST_SPACING))
    throw new RangeError(`the spacing is ${LEAST_SPACING} to ${MOST_SPACING} ranges of sight`);
  if (sight !== "seven" && sight !== "distance")
    throw new RangeError("a bird watches its seven nearest or all within a distance");
}

/** The range of sight, spacings: lengths are in spacings, so a flock pulled apart sees less far. */
export const reachOf = ({ spacing }: Flock): number => 1 / spacing;

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Writes the arrow turned by `angle` (at most π either way) to place `at`, by the engine's series. */
function turn(east: number, north: number, angle: number, birds: Birds, at: number): void {
  const square = angle * angle;
  let [cosine, even] = [1, 1];
  let [sine, odd] = [angle, angle];
  for (let k = 1; k < 15; k++) {
    even = (-even * square) / ((2 * k - 1) * (2 * k));
    odd = (-odd * square) / (2 * k * (2 * k + 1));
    cosine += even;
    sine += odd;
  }
  birds.east[at] = east * cosine - north * sine;
  birds.north[at] = north * cosine + east * sine;
}

const empty = (steps: number): Birds => ({
  steps,
  x: new Float64Array(BIRDS),
  y: new Float64Array(BIRDS),
  east: new Float64Array(BIRDS),
  north: new Float64Array(BIRDS),
});

/** Every bird where it is, but flying any way. */
export function startled(birds: Birds, seed: number): Birds {
  const next = { ...empty(birds.steps), x: birds.x, y: birds.y };
  for (let k = 0; k < BIRDS; k++) turn(1, 0, (draw(seed, 2 * BIRDS + k) - 0.5) * (2 * Math.PI), next, k);
  return next;
}

/** The birds anywhere in the field, each flying any way, or all the same if `aligned`. */
export function start(seed: number, aligned = false): Birds {
  const birds = empty(0);
  for (let k = 0; k < BIRDS; k++) {
    birds.x[k] = draw(seed, k) * SIDE;
    birds.y[k] = draw(seed, BIRDS + k) * SIDE;
  }
  if (!aligned) return startled(birds, seed);
  birds.east.fill(1);
  return birds;
}

/** The birds sorted into cells, so that a bird looks for neighbours nearby only. */
interface Field {
  birds: Birds;
  cells: number;
  width: number;
  /** Each bird's cell, and the birds in the order of the cells: cell `c` has those from `from[c]` on. */
  column: Int32Array;
  row: Int32Array;
  from: Int32Array;
  sorted: Int32Array;
}

function fieldOf(flock: Flock, birds: Birds): Field {
  const cells = flock.sight === "seven" ? NEAREST_CELLS : Math.min(MOST_CELLS, Math.floor(SIDE / reachOf(flock)));
  const width = SIDE / cells;
  const column = new Int32Array(BIRDS);
  const row = new Int32Array(BIRDS);
  const from = new Int32Array(cells * cells + 1);
  for (let k = 0; k < BIRDS; k++) {
    column[k] = Math.min(cells - 1, Math.floor(birds.x[k] / width));
    row[k] = Math.min(cells - 1, Math.floor(birds.y[k] / width));
    from[row[k] * cells + column[k] + 1] += 1;
  }
  for (let c = 0; c < cells * cells; c++) from[c + 1] += from[c];
  const next = from.slice();
  const sorted = new Int32Array(BIRDS);
  for (let k = 0; k < BIRDS; k++) sorted[next[row[k] * cells + column[k]]++] = k;
  return { birds, cells, width, column, row, from, sorted };
}

/** Whom a bird watches: the first `count` of `who`, and for the nearest the squares of their distances. */
interface Watched {
  count: number;
  who: Int32Array;
  square: Float64Array;
}

const nobody = (): Watched => ({ count: 0, who: new Int32Array(BIRDS), square: new Float64Array(BIRDS) });

/** Keeps the seven nearest found so far in order, and of two equally far the first by number. */
function keepNearest(seen: Watched, square: number, k: number): void {
  const { who, square: squares } = seen;
  let at = seen.count;
  if (at === NEAREST) {
    if (square > squares[at - 1] || (square === squares[at - 1] && k > who[at - 1])) return;
    at -= 1;
  } else seen.count += 1;
  for (; at > 0 && (squares[at - 1] > square || (squares[at - 1] === square && who[at - 1] > k)); at--) {
    squares[at] = squares[at - 1];
    who[at] = who[at - 1];
  }
  squares[at] = square;
  who[at] = k;
}

/** Goes through the birds up to `reach` cells away and keeps those within sight, or the nearest. */
function look(field: Field, flock: Flock, bird: number, reach: number, seen: Watched): void {
  const { birds, cells, from, sorted } = field;
  const furthest = reachOf(flock) * reachOf(flock);
  const { x, y } = birds;
  seen.count = 0;
  for (let a = field.row[bird] - reach; a <= field.row[bird] + reach; a++) {
    const row = a < 0 ? a + cells : a >= cells ? a - cells : a;
    const fromY = (a < 0 ? -SIDE : a >= cells ? SIDE : 0) - y[bird];
    for (let b = field.column[bird] - reach; b <= field.column[bird] + reach; b++) {
      const column = b < 0 ? b + cells : b >= cells ? b - cells : b;
      const fromX = (b < 0 ? -SIDE : b >= cells ? SIDE : 0) - x[bird];
      const cell = row * cells + column;
      for (let at = from[cell]; at < from[cell + 1]; at++) {
        const k = sorted[at];
        if (k === bird) continue;
        const dx = x[k] + fromX;
        const dy = y[k] + fromY;
        const square = dx * dx + dy * dy;
        if (flock.sight === "seven") keepNearest(seen, square, k);
        else if (square <= furthest) seen.who[seen.count++] = k;
      }
    }
  }
}

/** Whom `bird` watches; the seven nearest from the nearest on. */
function watch(field: Field, flock: Flock, bird: number, seen: Watched): void {
  look(field, flock, bird, 1, seen);
  if (flock.sight === "distance") return;
  const sure = (reach: number) => seen.count === NEAREST && seen.square[NEAREST - 1] <= (reach * field.width) ** 2;
  // Nobody outside the cells searched is nearer than `reach` cells; four either way are all nine.
  for (let reach = 1; reach < 4 && !sure(reach); reach++) look(field, flock, bird, reach + 1, seen);
}

/** Whom `bird` watches. */
export function watched(flock: Flock, birds: Birds, bird: number): number[] {
  const seen = nobody();
  watch(fieldOf(flock, birds), flock, bird, seen);
  return Array.from(seen.who.subarray(0, seen.count));
}

function wrapped(place: number): number {
  const on = place < 0 ? place + SIDE : place;
  return on >= SIDE ? on - SIDE : on;
}

/** One step on: every bird turns to the mean heading of those it watches and its own, errs, and flies. */
export function step(flock: Flock, birds: Birds, seed: number): Birds {
  checkFlock(flock);
  const field = fieldOf(flock, birds);
  const seen = nobody();
  const next = empty(birds.steps + 1);
  const first = (birds.steps + 3) * BIRDS;
  const widest = 2 * ((flock.error_deg * Math.PI) / 180);
  for (let bird = 0; bird < BIRDS; bird++) {
    let east = birds.east[bird];
    let north = birds.north[bird];
    watch(field, flock, bird, seen);
    for (let at = 0; at < seen.count; at++) {
      east += birds.east[seen.who[at]];
      north += birds.north[seen.who[at]];
    }
    let length = Math.sqrt(east * east + north * north);
    // Arrows that cancel point nowhere: the bird keeps its heading.
    if (length === 0) [east, north, length] = [birds.east[bird], birds.north[bird], 1];
    turn(east / length, north / length, (draw(seed, first + bird) - 0.5) * widest, next, bird);
    next.x[bird] = wrapped(birds.x[bird] + SPEED * next.east[bird]);
    next.y[bird] = wrapped(birds.y[bird] + SPEED * next.north[bird]);
  }
  return next;
}

/** The mean of all headings, as an arrow: where the flock flies, and how much as one. */
export function meanHeading({ east, north }: Birds): [number, number] {
  let [e, n] = [0, 0];
  for (let k = 0; k < BIRDS; k++) {
    e += east[k];
    n += north[k];
  }
  return [e / BIRDS, n / BIRDS];
}

/** The length of the mean heading: 1 where all fly the same way. */
export function order(birds: Birds): number {
  const [east, north] = meanHeading(birds);
  return Math.sqrt(east * east + north * north);
}

/** The order in the long run, from the engine's table: the settings of the page's sliders only. */
export function longRun({ error_deg, spacing, sight }: Flock): number {
  const row = sight === "seven" ? LONG_SEVEN : LONG_DISTANCE[LONG_SPACINGS.indexOf(spacing)];
  const at = LONG_ERRORS_DEG.indexOf(error_deg);
  if (at < 0 || !LONG_SPACINGS.includes(spacing))
    throw new RangeError("the long run is known in steps of 10 degrees and of half a range of sight");
  return row[at];
}

/** The order of a flock whose birds all aim the same way and only err. */
export function ceiling(errorDeg: number): number {
  const a = (errorDeg * Math.PI) / 180;
  return a > 0 ? Math.sin(a) / a : 1;
}

/** The order left on average where each flies any way. */
export const chanceOrder = (): number => Math.sqrt(Math.PI / (4 * BIRDS));

/** How many birds are within a bird's range of sight on average, if they are anywhere. */
export const seenWithin = (spacing: number): number =>
  ((BIRDS - 1) * Math.PI * ((1 / spacing) * (1 / spacing))) / (SIDE * SIDE);
