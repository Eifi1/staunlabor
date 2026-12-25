/**
 * Iron's hidden magnets, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/magnetic_domains.py` — the domains'
 * own fields, the coil's field brought slowly from one value to the next and
 * the jumps on the way, a blow, the heating and the loop from full to full —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the nail turns over under the reader's hand on the field's slider.
 * Integers and a few sums decide which domain turns, so the port lands on the
 * engine's very domains. A change to the model is made in Python first.
 */

const FULL_J_T_KG = 217.6;
const DENSITY_KG_M3 = 7874.0;
const MU0 = 4e-7 * Math.PI;
/** μ₀·M: what every domain has all the time, tesla. */
export const FULL_T = MU0 * FULL_J_T_KG * DENSITY_KG_M3;
const BLOW = 2.0;
const MOST_SIDE = 120;
const FAR = 1e6;

/** The engine's `Nail`: its domains across and along, their own fields' spread, the neighbours' push, the grip, the seed. */
export interface Nail {
  rows: number;
  cols: number;
  spread: number;
  coupling: number;
  grip: number;
  seed: number;
}

/** The engine's `Jump`: the field it came at and how many domains turned together. */
export interface Jump {
  field: number;
  size: number;
}

/** The engine's `Loop`; a branch's points are the field and the magnetisation after each jump. */
export interface Loop {
  remanence: number;
  coercivity: number;
  jumps: number;
  largest: number;
  up: [number, number][];
  down: [number, number][];
}

const between = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

function checkSeed(seed: number): void {
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number from 0 to 4294967295");
  }
}

/** The engine's `Nail.__post_init__`: the same bounds, the same refusals. */
function checkNail(nail: Nail): void {
  for (const side of [nail.rows, nail.cols]) {
    if (!(Number.isInteger(side) && between(side, 1, MOST_SIDE))) {
      throw new Error(`a nail is 1 to ${MOST_SIDE} domains long and wide`);
    }
  }
  if (!between(nail.spread, 0, 10)) throw new Error("the domains' own fields spread by 0 to 10");
  if (!between(nail.coupling, 0, 10)) throw new Error("a neighbour presses with 0 to 10");
  if (!between(nail.grip, 0, 10)) throw new Error("the grip is 0 to 10");
  checkSeed(nail.seed);
}

/** Mulberry32 from `seed`: a draw in [0, 1) per call. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normals from `seed` by Marsaglia's polar method, both of a pair in turn. */
function normals(seed: number): () => number {
  const draw = draws(seed);
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const z = spare;
      spare = null;
      return z;
    }
    for (;;) {
      const u = 2 * draw() - 1;
      const v = 2 * draw() - 1;
      const q = u * u + v * v;
      if (q > 0 && q < 1) {
        const f = Math.sqrt((-2 * Math.log(q)) / q);
        spare = v * f;
        return u * f;
      }
    }
  };
}

export function ownFields(nail: Nail): number[] {
  checkNail(nail);
  const normal = normals(nail.seed);
  return Array.from({ length: nail.rows * nail.cols }, () => nail.spread * normal());
}

function neighbours(nail: Nail, i: number): number[] {
  const col = i % nail.cols;
  const row = (i - col) / nail.cols;
  const out: number[] = [];
  if (row > 0) out.push(i - nail.cols);
  if (row < nail.rows - 1) out.push(i + nail.cols);
  if (col > 0) out.push(i - 1);
  if (col < nail.cols - 1) out.push(i + 1);
  return out;
}

/** The coil's field at which domain `i` turns over: from this up if it points against the field, down if along it. */
function givesAt(nail: Nail, own: readonly number[], regions: readonly number[], i: number): number {
  const push = nail.coupling * neighbours(nail, i).reduce((sum, j) => sum + regions[j], 0) + own[i];
  return (regions[i] < 0 ? nail.grip : -nail.grip) - push;
}

/** Domain `first` turns, and with it all it topples at this field: which. Changes `regions`. */
function topple(nail: Nail, own: readonly number[], regions: number[], first: number, field: number): number[] {
  const was = regions[first];
  regions[first] = -was;
  const turned = [first];
  for (const i of turned) {
    for (const j of neighbours(nail, i)) {
      if (regions[j] !== was) continue;
      const at = givesAt(nail, own, regions, j);
      if (was < 0 ? at <= field : at >= field) {
        regions[j] = -was;
        turned.push(j);
      }
    }
  }
  return turned;
}

function checked(nail: Nail, regions: readonly number[]): number[] {
  if (regions.length !== nail.rows * nail.cols || regions.some((s) => s !== -1 && s !== 1)) {
    throw new Error("every domain of the nail points one way (1) or the other (-1)");
  }
  return [...regions];
}

/** The domain that gives way next, or -1 if none is left: the least of `gives`, whose turned ones are infinite. */
function nextOf(gives: readonly number[]): number {
  let first = -1;
  let least = Infinity;
  for (let i = 0; i < gives.length; i++) {
    if (gives[i] < least) {
      least = gives[i];
      first = i;
    }
  }
  return first;
}

/** The coil's field brought slowly from `start`, where the nail is at rest, to `field`: the domains and the jumps. */
export function drive(
  nail: Nail,
  own: readonly number[],
  regions: readonly number[],
  start: number,
  field: number,
): { regions: number[]; jumps: Jump[] } {
  if (!(Number.isFinite(start) && Number.isFinite(field))) throw new Error("the field is a finite number");
  const now = checked(nail, regions);
  const jumps: Jump[] = [];
  if (field === start) return { regions: now, jumps };
  const was = field > start ? -1 : 1;
  const gives = now.map((s, i) => (s === was ? -was * givesAt(nail, own, now, i) : Infinity));
  for (;;) {
    const first = nextOf(gives);
    if (first < 0 || gives[first] > -was * field) break;
    const at = -was * gives[first];
    const turned = topple(nail, own, now, first, at);
    jumps.push({ field: at, size: turned.length });
    for (const i of turned) gives[i] = Infinity;
    for (const i of turned) {
      for (const j of neighbours(nail, i)) {
        if (now[j] === was) gives[j] = -was * givesAt(nail, own, now, j);
      }
    }
  }
  return { regions: now, jumps };
}

/** The domains brought to rest at `field` from any state, row by row until none turns. Changes `regions`. */
function settled(nail: Nail, own: readonly number[], regions: number[], field: number): number[] {
  let moved = true;
  while (moved) {
    moved = false;
    for (let i = 0; i < regions.length; i++) {
      const at = givesAt(nail, own, regions, i);
      if (regions[i] < 0 ? at < field : at > field) {
        regions[i] = -regions[i];
        moved = true;
      }
    }
  }
  return regions;
}

/** The mean of the domains: 1 all along the field, -1 all against, 0 cancelled. */
export function magnetisation(regions: readonly number[]): number {
  return regions.reduce((sum, s) => sum + s, 0) / regions.length;
}

/** The nail heated through its Curie point and cooled in `field`. */
export function heated(nail: Nail, own: readonly number[], field: number, seed: number): number[] {
  checkSeed(seed);
  const draw = draws(seed);
  const fresh = own.map(() => (draw() < 0.5 ? 1 : -1));
  return settled(nail, own, fresh, field);
}

/** The nail after a blow in `field`: shaken, settled, the shaking gone, settled again. */
export function struck(
  nail: Nail,
  own: readonly number[],
  regions: readonly number[],
  field: number,
  seed: number,
): number[] {
  checkSeed(seed);
  const normal = normals(seed);
  const shaken = own.map((h) => h + BLOW * normal());
  return settled(nail, own, settled(nail, shaken, checked(nail, regions), field), field);
}

/** The field at which half the domains have turned. */
function crossing(count: number, jumps: readonly Jump[]): number {
  let turned = 0;
  for (const jump of jumps) {
    turned += jump.size;
    if (2 * turned >= count) return jump.field;
  }
  throw new Error("the sweep did not turn the nail over");
}

/** The magnetisation after each jump of a sweep that starts full against `way`. */
function branch(count: number, jumps: readonly Jump[], way: number): [number, number][] {
  let turned = 0;
  return jumps.map((jump) => {
    turned += jump.size;
    return [jump.field, way * ((2 * turned) / count - 1)];
  });
}

/** The nail swept from full to full and back: what it keeps, how wide its loop is, how it crackles on the way up. */
export function loop(nail: Nail): Loop {
  const own = ownFields(nail);
  const count = own.length;
  const rest = drive(nail, own, Array<number>(count).fill(1), FAR, 0);
  const down = drive(nail, own, rest.regions, 0, -FAR);
  const { jumps } = drive(nail, own, down.regions, -FAR, FAR);
  const back = [...rest.jumps, ...down.jumps];
  return {
    remanence: magnetisation(rest.regions),
    coercivity: (crossing(count, jumps) - crossing(count, back)) / 2,
    jumps: jumps.length,
    largest: Math.max(...jumps.map((jump) => jump.size)),
    up: branch(count, jumps, 1),
    down: branch(count, back, -1),
  };
}
