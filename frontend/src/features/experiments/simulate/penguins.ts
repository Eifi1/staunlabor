/**
 * The penguins' huddle, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/penguin_huddle.py` (the wind's potential and the air's warmth relaxed on the
 * birds' own grid, each bird's loss, who moves and where to, the grid that moves along, the books and the page's
 * figures), held to it by `simulate.test.ts`. The sums run in the engine's order, so that a run of many turns, in which
 * the least difference would send another bird, comes out the same.
 *
 * Why here: the page plays two turns a second and a whole round at the press of a button. A change to the model is made
 * in Python first.
 */

export const BIRDS = [20, 100] as const;
export const WIND = [0, 4] as const;
export const WHIM = [0, 1] as const;
const SEEDS = 1_000_000;
export const COLUMNS = 44;
export const ROWS = 27;
const MIDDLE = [17, 13] as const;
const OVER_FLOW = 1.75;
const OVER_WARMTH = 1.3;
const FINE = 1e-9;
const COARSE = 1e-3;
const DENSITY = 10;
export const SPACING_M = Math.sqrt(2 / (Math.sqrt(3) * DENSITY));
export const ROW = Math.sqrt(3) / 2;
export const MOST_TURNS = 2000;
// What each of 60 birds has lost after 300 turns, over the mean: the engine's `LONG_TURNS` and its three runs.
// prettier-ignore
export const LONG_STILL = [
  4.548, 4.384, 4.357, 3.389, 3.343, 2.707, 2.692, 2.666, 2.659, 2.654, 2.59, 2.581, 2.538, 2.53, 2.491, 2.417,
  2.302, 1.745, 1.54, 1.453, 1.356, 1.145, 1.08, 0.83, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0,
] as const;
// prettier-ignore
export const LONG_WIND = [
  1.846, 1.543, 1.465, 1.462, 1.448, 1.427, 1.392, 1.392, 1.374, 1.361, 1.323, 1.317, 1.299, 1.294, 1.276, 1.257,
  1.249, 1.237, 1.192, 1.157, 1.155, 1.146, 1.12, 1.089, 1.085, 1.069, 1.065, 1.065, 1.057, 1.054, 1.047, 1.025,
  1.019, 1.01, 1.008, 0.993, 0.98, 0.955, 0.914, 0.905, 0.799, 0.77, 0.761, 0.758, 0.753, 0.743, 0.736, 0.68,
  0.678, 0.674, 0.572, 0.526, 0.521, 0.483, 0.465, 0.425, 0.42, 0.408, 0.387, 0.367,
] as const;
// prettier-ignore
export const LONG_CALM = [
  3.968, 3.963, 3.815, 3.779, 3.465, 2.633, 2.61, 2.561, 2.52, 2.458, 2.434, 2.345, 2.303, 2.234, 2.233, 2.06,
  2.059, 1.992, 1.988, 1.973, 1.972, 1.925, 1.922, 0.229, 0.213, 0.184, 0.153, 0.007, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0,
] as const;

/** The engine's `Setup`: how many birds, the wind, the whim, the seed of the whims. */
export interface Setup {
  birds: number;
  wind: number;
  whim: number;
  seed: number;
}

/** The engine's `Huddle`, its names as they are there. */
export interface Huddle {
  setup: Setup;
  turn: number;
  cells: readonly number[];
  losses: readonly number[];
  sums: readonly number[];
  moves: readonly number[];
  last: readonly number[];
  out: readonly boolean[];
  waits: readonly number[];
  phi: Float64Array;
  warmth: Float64Array;
  shift: readonly [number, number];
  random: number;
  mover: number;
  left: number;
  alone: number;
}

/** The engine's `HuddleFigures`. */
export interface HuddleFigures {
  edge: number;
  never_out: number;
  open_share: number;
  loss: number;
  coldest: number;
  warmest: number;
  fewest: number;
  most: number;
  wait: number | null;
  spread: number | null;
  chance: number;
  length_m: number;
  breadth_m: number;
  drift_m: number;
  peclet: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ birds, wind, whim, seed }: Setup): void {
  if (!(Number.isInteger(birds) && birds >= BIRDS[0] && birds <= BIRDS[1])) {
    throw new Error("a huddle has 20 to 100 birds");
  }
  if (!(wind >= WIND[0] && wind <= WIND[1])) throw new Error("the wind is 0 to 4");
  if (!(whim >= WHIM[0] && whim <= WHIM[1])) throw new Error("the whim is 0 to 1");
  if (!(Number.isInteger(seed) && seed >= 0 && seed < SEEDS)) {
    throw new Error("the seed is a whole number under a million");
  }
}

const rowOf = (cell: number) => Math.floor(cell / COLUMNS);

/** The six cells round one inside the grid; every other row stands half a bird to the right. */
function neighbours(cell: number): readonly number[] {
  const o = rowOf(cell) % 2;
  const down = cell + COLUMNS + o;
  const up = cell - COLUMNS + o;
  return [cell + 1, down, down - 1, cell - 1, up - 1, up];
}

/** How far along the wind a cell lies, in birds' distances. */
export function along(cell: number): number {
  return (cell % COLUMNS) + (rowOf(cell) % 2) / 2;
}

/** The cells that are worked out, all but the grid's rim, and their neighbours. */
export const INNER: readonly number[] = Array.from({ length: COLUMNS * ROWS }, (_, cell) => cell).filter(
  (cell) => cell % COLUMNS > 0 && cell % COLUMNS < COLUMNS - 1 && rowOf(cell) > 0 && rowOf(cell) < ROWS - 1,
);
const ROUND = new Map(INNER.map((cell) => [cell, neighbours(cell)]));

/** The six cells round one of `INNER`. */
export function round(cell: number): readonly number[] {
  const six = ROUND.get(cell);
  if (!six) throw new Error("no place for a bird");
  return six;
}

/** The site's generator, mulberry32: the next state and a number from 0 to 1. */
function mulberry(state: number): [number, number] {
  const a = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [a, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

/** The wind's potential, relaxed in place: every open cell the mean of its six neighbours, a bird's cell counting as
 *  the open cell itself. */
function flow(phi: Float64Array, taken: ReadonlySet<number>, tolerance: number): void {
  const air: number[] = [];
  for (const i of INNER) if (!taken.has(i)) air.push(i, ...round(i).map((j) => (taken.has(j) ? i : j)));
  const list = Int32Array.from(air);
  let worst = tolerance;
  while (worst >= tolerance) {
    worst = 0;
    for (let k = 0; k < list.length; k += 7) {
      const i = list[k];
      const sum =
        phi[list[k + 1]] + phi[list[k + 2]] + phi[list[k + 3]] + phi[list[k + 4]] + phi[list[k + 5]] + phi[list[k + 6]];
      const step = OVER_FLOW * (sum / 6 - phi[i]);
      phi[i] += step;
      if (Math.abs(step) > worst) worst = Math.abs(step);
    }
  }
}

/** The air's warmth, relaxed in place: every open cell the mean of its neighbours, each weighed with 1 for the
 *  spreading and with the wind that blows in from it. */
function warm(
  warmth: Float64Array,
  phi: Float64Array,
  taken: ReadonlySet<number>,
  wind: number,
  tolerance: number,
): void {
  const places: number[] = [];
  const shares: number[] = [];
  for (const i of INNER) {
    if (taken.has(i)) continue;
    const six = round(i);
    const weights = six.map((j) => (taken.has(j) ? 1 : 1 + Math.max(0, wind * (phi[i] - phi[j]))));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    places.push(i, ...six);
    shares.push(0, ...weights.map((weight) => weight / total));
  }
  const list = Int32Array.from(places);
  const share = Float64Array.from(shares);
  let worst = tolerance;
  while (worst >= tolerance) {
    worst = 0;
    for (let k = 0; k < list.length; k += 7) {
      const i = list[k];
      const mean =
        share[k + 1] * warmth[list[k + 1]] +
        share[k + 2] * warmth[list[k + 2]] +
        share[k + 3] * warmth[list[k + 3]] +
        share[k + 4] * warmth[list[k + 4]] +
        share[k + 5] * warmth[list[k + 5]] +
        share[k + 6] * warmth[list[k + 6]];
      const step = OVER_WARMTH * (mean - warmth[i]);
      warmth[i] += step;
      if (Math.abs(step) > worst) worst = Math.abs(step);
    }
  }
}

/** What a bird in `cell` loses: the cold at each of its open sides. */
function lossAt(cell: number, warmth: Float64Array, taken: ReadonlySet<number>): number {
  let loss = 0;
  for (const j of round(cell)) if (!taken.has(j)) loss += 1 - warmth[j];
  return loss;
}

/** The wind and the warmth round the birds, in place, and each bird's loss. */
function settle(cells: number[], phi: Float64Array, warmth: Float64Array, wind: number, tolerance: number): number[] {
  const taken = new Set(cells);
  flow(phi, taken, tolerance);
  warm(warmth, phi, taken, wind, tolerance);
  return cells.map((cell) => lossAt(cell, warmth, taken));
}

const evenWind = () => Float64Array.from({ length: COLUMNS * ROWS }, (_, cell) => along(cell));

/** The `birds` cells nearest to the middle: the round huddle it begins with. */
function gather(birds: number): number[] {
  const [column, row] = MIDDLE;
  const away = (cell: number) => {
    const dx = along(cell) - column - (row % 2) / 2;
    const dy = rowOf(cell) - row;
    return 4 * dx * dx + 3 * dy * dy;
  };
  return [...INNER].sort((a, b) => away(a) - away(b) || a - b).slice(0, birds);
}

function settled(birds: number, wind: number) {
  const cells = gather(birds);
  const phi = evenWind();
  const warmth = new Float64Array(COLUMNS * ROWS);
  for (const cell of cells) warmth[cell] = 1;
  return { cells, phi, warmth, losses: settle(cells, phi, warmth, wind, FINE) };
}

/** The round huddle before anybody has moved. */
export function begin(setup: Setup): Huddle {
  checkSetup(setup);
  const alone = settled(1, setup.wind).losses[0];
  const { cells, phi, warmth, losses } = settled(setup.birds, setup.wind);
  const none = cells.map(() => 0);
  return {
    setup,
    turn: 0,
    cells,
    losses,
    sums: losses,
    moves: none,
    last: none,
    out: losses.map((loss) => loss > 0),
    waits: [],
    phi,
    warmth,
    shift: [0, 0],
    random: setup.seed,
    mover: -1,
    left: -1,
    alone,
  };
}

/** Who moves and where to: the bird that feels the greatest loss, and the open cell beside two birds or more where it
 *  feels it would lose the least; and the random state. */
function choose(h: Huddle): { mover: number; place: number; state: number } {
  let state = h.random;
  const { whim } = h.setup;
  const edge = h.losses.filter((loss) => loss > 0);
  const mean = edge.reduce((sum, loss) => sum + loss, 0) / edge.length;
  const felt = (loss: number) => {
    if (whim === 0) return loss;
    const [next, r] = mulberry(state);
    state = next;
    return loss + whim * (r - 0.5) * mean;
  };
  let mover = -1;
  let most = -Infinity;
  h.losses.forEach((loss, bird) => {
    if (!(loss > 0)) return;
    const feels = felt(loss);
    if (feels > most) [mover, most] = [bird, feels];
  });
  const from = h.cells[mover];
  const taken = new Set(h.cells);
  taken.delete(from);
  let place = -1;
  let least = Infinity;
  for (const cell of INNER) {
    if (taken.has(cell) || cell === from || round(cell).filter((j) => taken.has(j)).length < 2) continue;
    const feels = felt(lossAt(cell, h.warmth, taken));
    if (feels < least) [place, least] = [cell, feels];
  }
  return { mover, place, state };
}

/** The grid moved along with the huddle, by whole columns and pairs of rows: new air comes in cold and in the even wind. */
function recentre(cells: number[], phi: Float64Array, warmth: Float64Array) {
  const mean = (of: (cell: number) => number) => cells.reduce((sum, cell) => sum + of(cell), 0) / cells.length;
  const column = mean((cell) => cell % COLUMNS) - MIDDLE[0];
  const row = mean(rowOf) - MIDDLE[1];
  const dc = column >= 1 ? 1 : column <= -1 ? -1 : 0;
  const dr = row >= 2 ? 2 : row <= -2 ? -2 : 0;
  if (dc === 0 && dr === 0) return { cells, phi, warmth, dc, dr };
  const wind = evenWind();
  const heat = new Float64Array(COLUMNS * ROWS);
  for (const i of INNER) {
    const c = (i % COLUMNS) + dc;
    const r = rowOf(i) + dr;
    if (c > 0 && c < COLUMNS - 1 && r > 0 && r < ROWS - 1) {
      wind[i] = phi[r * COLUMNS + c] - dc;
      heat[i] = warmth[r * COLUMNS + c];
    }
  }
  return { cells: cells.map((cell) => cell - dr * COLUMNS - dc), phi: wind, warmth: heat, dc, dr };
}

/** The books after a turn: the sums, the moves and the waits. */
function next(
  h: Huddle,
  after: Pick<Huddle, "cells" | "losses" | "phi" | "warmth" | "shift" | "random" | "mover" | "left">,
): Huddle {
  const turn = h.turn + 1;
  const { mover, losses } = after;
  const moved = mover >= 0;
  return {
    ...h,
    ...after,
    turn,
    sums: h.sums.map((sum, bird) => sum + losses[bird]),
    moves: moved ? h.moves.map((count, bird) => count + (bird === mover ? 1 : 0)) : h.moves,
    last: moved ? h.last.map((before, bird) => (bird === mover ? turn : before)) : h.last,
    out: h.out.map((was, bird) => was || losses[bird] > 0),
    waits: moved && h.moves[mover] > 0 ? [...h.waits, turn - h.last[mover]] : h.waits,
  };
}

/** One turn: one bird moves and the wind and the warmth settle round the new huddle; or, not `moving`, everybody stays
 *  and only the cold goes on. */
export function advance(h: Huddle, moving = true): Huddle {
  if (!moving) return next(h, { ...h, mover: -1, left: -1 });
  const { mover, place, state } = choose(h);
  const left = h.cells[mover];
  const cells = [...h.cells];
  cells[mover] = place;
  const phi = Float64Array.from(h.phi);
  const warmth = Float64Array.from(h.warmth);
  warmth[place] = 1;
  const taken = new Set(cells);
  const air = round(left).filter((j) => !taken.has(j));
  if (air.length > 0) phi[left] = air.reduce((sum, j) => sum + phi[j], 0) / air.length;
  const now = recentre(cells, phi, warmth);
  return next(h, {
    cells: now.cells,
    losses: settle(now.cells, now.phi, now.warmth, h.setup.wind, COARSE),
    phi: now.phi,
    warmth: now.warmth,
    shift: [h.shift[0] + now.dc, h.shift[1] + now.dr],
    random: state,
    mover,
    left: left - now.dr * COLUMNS - now.dc,
  });
}

/** The huddle after `turns` turns. */
export function run(setup: Setup, turns: number, moving = true): Huddle {
  if (!(Number.isInteger(turns) && turns >= 0 && turns <= MOST_TURNS)) {
    throw new Error("a run has 0 to 2000 whole turns");
  }
  let h = begin(setup);
  for (let k = 0; k < turns; k += 1) h = advance(h, moving);
  return h;
}

const meanOf = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const span = (values: readonly number[]) => Math.max(...values) - Math.min(...values);

/** The page's figures of a huddle. */
export function figures(h: Huddle): HuddleFigures {
  const { birds, wind } = h.setup;
  const taken = new Set(h.cells);
  const open = h.cells.reduce((sum, cell) => sum + round(cell).filter((j) => !taken.has(j)).length, 0);
  const xs = h.cells.map(along);
  const ys = h.cells.map((cell) => rowOf(cell) * ROW);
  const mean = meanOf(h.sums);
  const wait = h.waits.length > 0 ? meanOf(h.waits) : null;
  const drift = meanOf(xs) + h.shift[0] - meanOf(gather(birds).map(along));
  return {
    edge: h.losses.filter((loss) => loss > 0).length,
    never_out: h.out.filter((was) => !was).length,
    open_share: open / (6 * birds),
    loss: meanOf(h.losses) / h.alone,
    coldest: Math.max(...h.sums) / mean,
    warmest: Math.min(...h.sums) / mean,
    fewest: Math.min(...h.moves),
    most: Math.max(...h.moves),
    wait,
    spread: wait === null ? null : Math.sqrt(meanOf(h.waits.map((w) => (w - wait) * (w - wait)))) / birds,
    chance: Math.sqrt((birds - 1) / birds),
    length_m: (span(xs) + 1) * SPACING_M,
    breadth_m: (span(ys) + 1) * SPACING_M,
    drift_m: drift * SPACING_M,
    peclet: wind * Math.sqrt((birds * ROW) / Math.PI),
  };
}
