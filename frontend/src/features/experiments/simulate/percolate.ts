/**
 * When the water gets through, in the browser: a port of `backend/staunlabor/domain/experiments/percolation.py`, line for line,
 * held to it by `simulate.test.ts` — the layer of grains and pores drawn by chance, the water's way in, the steady flow through
 * it (a linear equation a pore, by elimination), the page's tiles and the average of many layers.
 *
 * Why here: the page draws a layer and works out its flow at every move of a slider. There is no route; a change is made in
 * Python first. Mulberry32 runs on 32-bit integers (`Math.imul`, `>>>`), so a seed gives the same layer here as there.
 */

/** The endless square lattice's threshold. */
export const THRESHOLD = 0.592746;
/** The cells along a side, least and most. */
export const SIDE = [3, 60] as const;
export const MOST_SEED = 4294967295;
/** The chart: so many layers of so many cells a side, at each of these shares of pores. */
export const CHART_SIDE = 24;
export const CHART_LAYERS = 40;
export const CHART_SHARES = [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1] as const;
/** A pore whose flow is a smaller part of the whole than this carries none: rounding, not water. */
const STILL = 1e-9;

/** The pores' share, the cells a side, the draw. */
export interface Setup {
  open: number;
  side: number;
  seed: number;
}

/** The water's way in: each cell's step of getting wet, −1 where it never does; the steps in all; whether it reaches the bottom. */
export interface Soak {
  times: number[];
  steps: number;
  through: boolean;
}

/** The steady flow: through each cell, as a share of the outflow; the outflow, as a share of the empty layer's. */
export interface Stream {
  through: number[];
  outflow: number;
}

/** The page's tiles, as shares, and the lowest row the water reached, counted from 1. */
export interface Figures {
  pores: number;
  wet: number;
  flowing: number;
  outflow: number;
  depth: number;
}

/** Many layers at one share of pores: how many let water through, the wet pores' share and the outflow, on average. */
export interface Average {
  through: number;
  wet: number;
  outflow: number;
}

function checked({ open, side, seed }: Setup) {
  if (!(open >= 0 && open <= 1)) throw new Error("the pores' share lies between 0 and 1");
  if (!(side >= SIDE[0] && side <= SIDE[1])) throw new Error(`a layer is ${SIDE[0]} to ${SIDE[1]} cells a side`);
  if (!(seed >= 0 && seed <= MOST_SEED)) throw new Error("a seed is a whole number from 0 to 2³² − 1");
}

/** The cells row by row, true for a pore: cell i where Mulberry32's i-th draw lies below the pores' share. */
export function layer(setup: Setup): boolean[] {
  checked(setup);
  let state = setup.seed;
  return Array.from({ length: setup.side ** 2 }, () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296 < setup.open;
  });
}

const known = new Map<number, number[][]>();

/** The cells that share a side with each cell: above, left, right, below. */
function beside(side: number): number[][] {
  const kept = known.get(side);
  if (kept) return kept;
  const near = Array.from({ length: side ** 2 }, (_, i) => {
    const column = i % side;
    const here: number[] = [];
    if (i >= side) here.push(i - side);
    if (column > 0) here.push(i - 1);
    if (column < side - 1) here.push(i + 1);
    if (i < side * (side - 1)) here.push(i + side);
    return here;
  });
  known.set(side, near);
  return near;
}

/** The water spreading from the top row's pores (with `below`, from the bottom row's), a neighbour further each step. */
export function soak(side: number, cells: readonly boolean[], below = false): Soak {
  const near = beside(side);
  const times = new Array<number>(side ** 2).fill(-1);
  const bottom = side * (side - 1);
  const row = (first: number) => Array.from({ length: side }, (_, c) => first + c);
  let front = row(below ? bottom : 0).filter((i) => cells[i]);
  for (const i of front) times[i] = 0;
  let steps = 0;
  while (front.length > 0) {
    steps += 1;
    const following: number[] = [];
    for (const i of front) {
      for (const j of near[i]) {
        if (cells[j] && times[j] < 0) {
          times[j] = steps;
          following.push(j);
        }
      }
    }
    front = following;
  }
  return { times, steps, through: row(below ? 0 : bottom).some((i) => times[i] >= 0) };
}

/** The pressure in each of the pores `inside`, which join top and bottom, by elimination without pivoting. */
function pressures(side: number, inside: readonly number[]): number[] {
  const near = beside(side);
  const place = new Map(inside.map((cell, k) => [cell, k]));
  const right: number[] = [];
  const rows = inside.map((cell, k) => {
    const ways = near[cell].flatMap((j) => {
      const at = place.get(j);
      return at === undefined ? [] : [at - k];
    });
    const top = cell < side;
    const bottom = cell >= side * (side - 1);
    const row = new Array<number>(Math.max(0, ...ways) + 1).fill(0);
    row[0] = ways.length + Number(top) + Number(bottom);
    for (const way of ways) if (way > 0) row[way] = -1;
    right.push(top ? 1 : 0);
    return row;
  });
  rows.forEach((row, k) => {
    for (let way = 1; way < row.length; way++) {
      if (row[way] === 0) continue;
      const factor = row[way] / row[0];
      const under = rows[k + way];
      while (under.length < row.length - way) under.push(0);
      for (let j = way; j < row.length; j++) under[j - way] -= factor * row[j];
      right[k + way] -= factor * right[k];
    }
  });
  const out = new Array<number>(rows.length).fill(0);
  for (let k = rows.length - 1; k >= 0; k--) {
    let rest = right[k];
    for (let way = 1; way < rows[k].length; way++) rest -= rows[k][way] * out[k + way];
    out[k] = rest / rows[k][0];
  }
  return out;
}

/** The steady flow through the layer, the pressure 1 above it and 0 below. */
export function stream(side: number, cells: readonly boolean[]): Stream {
  const down = soak(side, cells).times;
  const up = soak(side, cells, true).times;
  const inside = down.flatMap((time, i) => (time >= 0 && up[i] >= 0 ? [i] : []));
  const through = new Array<number>(side ** 2).fill(0);
  if (inside.length === 0) return { through, outflow: 0 };
  const found = pressures(side, inside);
  const pressure = new Map(inside.map((cell, k) => [cell, found[k]]));
  const near = beside(side);
  const last = side * (side - 1);
  let outflow = 0;
  for (const [cell, here] of pressure) if (cell >= last) outflow += here;
  for (const [cell, here] of pressure) {
    let passing = 0;
    for (const j of near[cell]) {
      const there = pressure.get(j);
      if (there !== undefined) passing += Math.abs(here - there);
    }
    if (cell < side) passing += 1 - here;
    if (cell >= last) passing += here;
    // What flows in flows out again: half of all that passes the pore's sides.
    const share = passing / 2 / outflow;
    through[cell] = share > STILL ? share : 0;
  }
  return { through, outflow: (outflow * (side + 1)) / side };
}

/** The page's tiles for a layer that has taken all the water it takes. */
export function figures(side: number, cells: readonly boolean[], wet: Soak, flow: Stream): Figures {
  const pores = cells.filter(Boolean).length;
  const reached = wet.times.flatMap((time, i) => (time >= 0 ? [Math.floor(i / side) + 1] : []));
  return {
    pores: pores / side ** 2,
    wet: pores ? reached.length / pores : 0,
    flowing: pores ? flow.through.filter((share) => share > 0).length / pores : 0,
    outflow: flow.outflow,
    depth: reached.at(-1) ?? 0,
  };
}

/** `layers` layers from the seeds `seed`, `seed + 1`, …, each with this share of pores. */
export function average(share: number, side: number, layers: number, seed: number): Average {
  if (layers < 1 || seed + layers - 1 > MOST_SEED) throw new Error("at least one layer, and no seed past 2³² − 1");
  const sum = { through: 0, wet: 0, outflow: 0 };
  for (let k = 0; k < layers; k++) {
    const cells = layer({ open: share, side, seed: seed + k });
    const soaked = soak(side, cells);
    const shown = figures(side, cells, soaked, stream(side, cells));
    sum.through += Number(soaked.through);
    sum.wet += shown.wet;
    sum.outflow += shown.outflow;
  }
  return { through: sum.through / layers, wet: sum.wet / layers, outflow: sum.outflow / layers };
}
