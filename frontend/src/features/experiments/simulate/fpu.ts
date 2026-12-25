/**
 * The vibration that comes back, in the browser: a port of `backend/staunlabor/domain/experiments/fermi_pasta_ulam.py`, held to it
 * by `simulate/cases/fpu.json` (`simulate.test.ts`). The model, its sources and what it leaves out stand in the engine.
 *
 * Why here: the reader moves along a run of 400 swings and changes the springs under it. Beside the engine's figures the
 * port keeps the row as it stood after every swing, so that the drawing can take up any one of them (`exposures`).
 */

export const STRONGEST: Record<Springs, number> = { 16: 1.25, 32: 2 };
const FINE_STEPS: Record<Springs, number> = { 16: 128, 32: 256 };
const MANIAC_STEPS: Record<Springs, number> = { 16: 91, 32: 181 };
export const MOST_SWINGS = 400;
const HALF = 0.5;
const NINE_TENTHS = 0.9;
const OUTER = 1 / (2 - 2 ** (1 / 3));
const MIDDLE = 1 - 2 * OUTER;

export type Springs = 16 | 32;
export type Method = "fine" | "maniac";

/** The engine's `Chain`. */
export interface Chain {
  springs: Springs;
  strength: number;
  method: Method;
}

/** The row at a moment: displacements and speeds, the walls' noughts at both ends included. */
export interface Row {
  places: number[];
  speeds: number[];
}

/** The engine's `Run`, with the row after every whole swing instead of the last alone. */
export interface Track {
  rows: Row[];
  shares: number[][];
}

/** The engine's `FpuFigures`. */
export interface FpuFigures {
  first: number;
  lowest: number;
  strongest: number;
  strongest_share: number;
  second_most: number;
  second_swing: number;
  holders: number;
  return_swing: number | null;
  return_share: number | null;
  toda_swings: number | null;
  even: number;
  energy: number;
}

function checkChain(chain: Chain): void {
  if (chain.springs !== 16 && chain.springs !== 32) throw new Error("the chain has 16 or 32 springs");
  const most = STRONGEST[chain.springs];
  if (!(chain.strength >= 0 && chain.strength <= most)) {
    throw new Error(`the springs' unevenness is 0 to ${most}`);
  }
  if (chain.method !== "fine" && chain.method !== "maniac") {
    throw new Error("the time is stepped finely or as in 1955");
  }
}

const omega = (springs: number, k: number) => 2 * Math.sin((k * Math.PI) / (2 * springs));

/** The sines and squared frequencies of every vibration, which every swing's analysis asks for. */
function arcsOf(springs: number) {
  return Array.from({ length: springs - 1 }, (_, m) => ({
    square: omega(springs, m + 1) ** 2,
    arc: Array.from({ length: springs + 1 }, (_, i) => Math.sin((i * (m + 1) * Math.PI) / springs)),
  }));
}

function sharesOf(row: Row, arcs: ReturnType<typeof arcsOf>): number[] {
  const energies = arcs.map(({ square, arc }) => {
    let a = 0;
    let v = 0;
    for (let i = 0; i < arc.length; i += 1) {
      a += row.places[i] * arc[i];
      v += row.speeds[i] * arc[i];
    }
    return v * v + square * a * a;
  });
  const total = energies.reduce((sum, e) => sum + e, 0);
  return energies.map((e) => e / total);
}

function kick({ places, speeds }: Row, strength: number, h: number): void {
  let left = places[1] + strength * places[1] ** 2;
  for (let i = 1; i < places.length - 1; i += 1) {
    const d = places[i + 1] - places[i];
    const right = d + strength * d * d;
    speeds[i] += h * (right - left);
    left = right;
  }
}

function drift({ places, speeds }: Row, h: number): void {
  for (let i = 1; i < places.length - 1; i += 1) places[i] += h * speeds[i];
}

/** One step of the chain's method, and how many make a swing. */
function stepper(chain: Chain): { step: (row: Row) => void; many: number } {
  const fine = chain.method === "fine";
  const many = (fine ? FINE_STEPS : MANIAC_STEPS)[chain.springs];
  const dt = (2 * Math.PI) / omega(chain.springs, 1) / many;
  const lengths = (fine ? [OUTER, MIDDLE, OUTER] : [1]).map((w) => w * dt);
  const step = (row: Row) => {
    for (const h of lengths) {
      kick(row, chain.strength, h / 2);
      drift(row, h);
      kick(row, chain.strength, h / 2);
    }
  };
  return { step, many };
}

const copy = (row: Row): Row => ({ places: [...row.places], speeds: [...row.speeds] });

export function run(chain: Chain, swings: number): Track {
  checkChain(chain);
  if (!Number.isInteger(swings) || swings < 0 || swings > MOST_SWINGS) {
    throw new Error(`the run is 0 to ${MOST_SWINGS} whole swings`);
  }
  const n = chain.springs;
  const row: Row = {
    places: Array.from({ length: n + 1 }, (_, i) => (i > 0 && i < n ? Math.sin((i * Math.PI) / n) : 0)),
    speeds: Array.from({ length: n + 1 }, () => 0),
  };
  const arcs = arcsOf(n);
  const track: Track = { rows: [copy(row)], shares: [sharesOf(row, arcs)] };
  const { step, many } = stepper(chain);
  for (let done = 0; done < swings; done += 1) {
    for (let k = 0; k < many; k += 1) step(row);
    track.rows.push(copy(row));
    track.shares.push(sharesOf(row, arcs));
  }
  return track;
}

/** The row at `count` moments spread evenly over the swing that begins with `row`, the beginning first, the next swing's last. */
export function exposures(chain: Chain, row: Row, count: number): number[][] {
  const { step, many } = stepper(chain);
  const moving = copy(row);
  const all = [[...moving.places]];
  let done = 0;
  for (let k = 1; k <= count; k += 1) {
    for (const until = Math.round((k * many) / count); done < until; done += 1) step(moving);
    all.push([...moving.places]);
  }
  return all;
}

function energy(chain: Chain, { places, speeds }: Row): number {
  let total = speeds.reduce((sum, v) => sum + v * v, 0) / 2;
  for (let i = 0; i < chain.springs; i += 1) {
    const d = places[i + 1] - places[i];
    total += (d * d) / 2 + (chain.strength * d ** 3) / 3;
  }
  return total;
}

function firstReturn(history: readonly number[][]): number | null {
  let out = false;
  let best: number | null = null;
  for (const [n, now] of history.entries()) {
    if (now[0] < HALF) {
      if (best !== null) return best;
      out = true;
    } else if (out && (best === null || now[0] > history[best][0])) best = n;
  }
  return best;
}

function holders(now: readonly number[]): number {
  let held = 0;
  let many = 0;
  for (const share of [...now].sort((a, b) => b - a)) {
    if (held >= NINE_TENTHS) break;
    held += share;
    many += 1;
  }
  return many;
}

/** The engine's `figures`, for a track watched until `swing`. */
export function figures(chain: Chain, track: Track, swing: number): FpuFigures {
  const history = track.shares.slice(0, swing + 1);
  const last = history[history.length - 1];
  const seconds = history.map((s) => s[1]);
  const back = firstReturn(history);
  const most = Math.max(...last);
  const secondMost = Math.max(...seconds);
  return {
    first: last[0],
    lowest: Math.min(...history.map((s) => s[0])),
    strongest: last.indexOf(most) + 1,
    strongest_share: most,
    second_most: secondMost,
    second_swing: seconds.indexOf(secondMost),
    holders: holders(last),
    return_swing: back,
    return_share: back === null ? null : history[back][0],
    toda_swings:
      chain.strength === 0 ? null : (3 * chain.springs ** 1.5) / (Math.PI ** 1.5 * Math.sqrt(2 * chain.strength)),
    even: 1 / (chain.springs - 1),
    energy: energy(chain, track.rows[swing]),
  };
}
