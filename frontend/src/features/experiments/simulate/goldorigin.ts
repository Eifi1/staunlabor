/**
 * Where gold comes from, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/element_origin.py` — iron nuclei that
 * catch neutrons and decay in between — held to it by `simulate.test.ts`.
 *
 * Why here: the chart is drawn anew at every notch of a slider. One sweep over
 * the nuclei, no time loop. A change to the model is made in Python first.
 */
import { ROWS } from "./goldorigin-table";

export const IRON_Z = 26;
const IRON_A = 56;
const CAPTURE_CM2 = 1e-25;
const SPEED_CM_S = 29_979_245_800 * Math.sqrt((2 * 30) / 939_565.42);
/** A year of 365.25 days, s. */
export const YEAR_S = 31_557_600;
const LEAST = 1e-12;
export const MERCURY_MB = 173;
export const GOLD_MB = 582;
export const MERCURY_ATOMS = 0.046;
export const GOLD_ATOMS = 0.195;
export const POWERS: readonly [number, number] = [6, 24];
export const CAUGHT: readonly [number, number] = [0, 153];

/** The engine's `Element`: half-lives in s, infinite for a nucleus that lasts. */
interface Element {
  symbol: string;
  first: number;
  holds: number;
  seen: number;
  half_lives_s: readonly number[];
  back: readonly number[];
}

/** The engine's `Shower`: the power of ten of the neutrons per cm³, and how many each nucleus catches. */
export interface Shower {
  power: number;
  caught: number;
}

/** The engine's `Cell`: a place on the chart and the share of the nuclei that pass it or end there. */
export interface Cell {
  z: number;
  n: number;
  share: number;
}

/** The engine's `Flow`. */
interface Flow {
  cells: Cell[];
  seconds: number;
  ends: Cell[];
}

/** The engine's `Track`: one nucleus by the more likely turns, and which of its places is the last neutron's. */
export interface Track {
  z: number[];
  n: number[];
  last: number;
}

/** The engine's `ShowerFigures`. */
export interface ShowerFigures {
  wait_s: number;
  seconds: number;
  ends: Cell[];
  last_z: number;
  last_n: number;
  last_half_life_s: number | null;
  decays: number;
  unseen: number;
}

function elementOf(row: string): Element {
  const [symbol, first, holds, seen, ...lives] = row.split(" ");
  const pairs = lives.map((life) => life.split("/"));
  return {
    symbol,
    first: Number(first),
    holds: Number(holds),
    seen: Number(seen),
    half_lives_s: pairs.map((pair) => (pair[0] === "s" ? Infinity : 10 ** Number(pair[0]))),
    back: pairs.map((pair) => (pair.length > 1 ? Number(pair[1]) : 0)),
  };
}

export const ELEMENTS: readonly Element[] = ROWS.map(elementOf);

function check(shower: Shower): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the power of ten of the neutrons per cm³", shower.power, POWERS],
    ["the number of neutrons caught", shower.caught, CAUGHT],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
  if (!Number.isInteger(shower.caught)) throw new RangeError("the number of neutrons caught is a whole one");
}

/** How many neutrons a nucleus catches in a second. */
function capturePerS(power: number): number {
  return 10 ** power * CAPTURE_CM2 * SPEED_CM_S;
}

/** The decays per second of a nucleus, and the share of them that lead back by one element. */
function decayOf(z: number, n: number): [number, number] {
  const element = ELEMENTS[z - IRON_Z];
  const place = n - element.first;
  return [Math.log(2) / element.half_lives_s[place], element.back[place]];
}

function catches(z: number, n: number): boolean {
  return n + 1 <= ELEMENTS[z - IRON_Z].holds;
}

/** The engine's `flow`: the share of the nuclei at every place, the mean time, and what they end as. */
export function flow(shower: Shower): Flow {
  check(shower);
  const rate = capturePerS(shower.power);
  const end = IRON_A + shower.caught;
  const passed = new Map<number, Cell>();
  const ends = new Map<number, number>();
  let seconds = 0;
  let arriving = new Map<number, number>([[IRON_Z, 1]]);
  for (let a = IRON_A; a <= end; a++) {
    const caught = new Map<number, number>();
    const waiting = [...arriving].sort((one, other) => one[0] - other[0]);
    for (let next = waiting.pop(); next; next = waiting.pop()) {
      const [z, share] = next;
      if (share < LEAST) continue;
      const n = a - z;
      const place = passed.get(1000 * z + n) ?? { z, n, share: 0 };
      passed.set(1000 * z + n, { z, n, share: place.share + share });
      const [decay, back] = decayOf(z, n);
      const capture = a < end && catches(z, n) ? rate : 0;
      const total = decay + capture;
      if (total === 0) {
        ends.set(z, (ends.get(z) ?? 0) + share);
        continue;
      }
      if (a < end) seconds += share / total;
      caught.set(z, (caught.get(z) ?? 0) + (share * capture) / total);
      waiting.push([z + 1, (share * decay * (1 - back)) / total]);
      waiting.push([z - 1, (share * decay * back) / total]);
    }
    arriving = caught;
  }
  return {
    cells: [...passed].sort((one, other) => one[0] - other[0]).map(([, cell]) => cell),
    seconds,
    ends: [...ends]
      .sort((one, other) => one[0] - other[0])
      .map(([z, share]) => ({ z, n: end - z, share }))
      .sort((one, other) => other.share - one.share),
  };
}

/** The engine's `track`: one nucleus by the more likely turns, from iron to what lasts. */
export function track(shower: Shower): Track {
  check(shower);
  const rate = capturePerS(shower.power);
  const end = IRON_A + shower.caught;
  let z = IRON_Z;
  let n = IRON_A - IRON_Z;
  const way: Track = { z: [z], n: [n], last: 0 };
  for (;;) {
    const [decay, back] = decayOf(z, n);
    const capture = z + n < end && catches(z, n) ? rate : 0;
    if (decay + capture === 0) return way;
    if (capture >= decay) {
      n += 1;
      way.last = way.z.length;
    } else {
      const step = back > 0.5 ? -1 : 1;
      z += step;
      n -= step;
    }
    way.z.push(z);
    way.n.push(n);
  }
}

/** The engine's `figures`: everything the page says in numbers of one shower of neutrons. */
export function figures(shower: Shower): ShowerFigures {
  const result = flow(shower);
  const way = track(shower);
  const z = way.z[way.last];
  const n = way.n[way.last];
  const [decay] = decayOf(z, n);
  return {
    wait_s: 1 / capturePerS(shower.power),
    seconds: result.seconds,
    ends: result.ends,
    last_z: z,
    last_n: n,
    last_half_life_s: decay > 0 ? Math.log(2) / decay : null,
    decays: way.z.length - 1 - way.last,
    unseen: way.z.filter((protons, i) => way.n[i] > ELEMENTS[protons - IRON_Z].seen).length,
  };
}

/** The engine's `slow_share`: the share of the Solar System's gold that came by the slow way. */
export function slowShare(): number {
  return (MERCURY_MB * MERCURY_ATOMS) / (GOLD_MB * GOLD_ATOMS);
}
