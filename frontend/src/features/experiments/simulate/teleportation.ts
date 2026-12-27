/**
 * Sent, not copied, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/quantum_teleportation.py` — the three atoms' state
 * against the four Bell states, atom 3's arrow before and after the half turn, a pair mixed
 * with noise, the fidelity with and without the call, what measuring and phoning gives, and
 * the atoms drawn from a seed (Mulberry32) — held to it by `simulate.test.ts`.
 *
 * Why here: every turn of the arrow and every atom shows at once. Not ported: the page's start and
 * its first seed, which come with the defaults or stand in the page. A change to the model is made
 * in Python first.
 */

export type Vector = readonly [number, number, number];

/** What the two bits say, in the order of `TURNS`: Φ⁺, Φ⁻, Ψ⁺, Ψ⁻. */
export const BITS = ["00", "01", "10", "11"] as const;
/** The turn each asks for, as signs on the arrow's x, y and z: none, then half a turn about z, x and y. */
export const TURNS: readonly Vector[] = [
  [1, 1, 1],
  [-1, -1, 1],
  [1, -1, -1],
  [-1, 1, -1],
];
/** The most that measuring and phoning gives on average over all directions. */
export const CLASSICAL = 2 / 3;
const LIGHT_KM_MS = 299.792458;
export const MOST_TILT_DEG = 180;
export const MOST_TURN_DEG = 360;
export const NEAREST_KM = 10;
export const FARTHEST_KM = 1400;
export const MOST_ATOMS = 10_000;
/** Fidelities measured: calcium ions, beryllium ions, photons sent up to a satellite. */
export const LABS = { calcium: 0.75, beryllium: 0.78, satellite: 0.8 } as const;

const R = Math.sqrt(0.5);
/** The four Bell states' amplitudes, first atom down, second across. */
const BELL = [
  [
    [R, 0],
    [0, R],
  ],
  [
    [R, 0],
    [0, -R],
  ],
  [
    [0, R],
    [R, 0],
  ],
  [
    [0, R],
    [-R, 0],
  ],
];

const MASK = 0xffffffff;
const STEP = 0x6d2b79f5;
const DRAWS = 2;

/** The engine's `Sending`. */
export interface Sending {
  tilt_deg: number;
  turn_deg: number;
  purity: number;
  distance_km: number;
  phone: "call" | "silent";
}

/** The engine's `Outcome`. */
interface Outcome {
  chance: number;
  before: Vector;
  after: Vector;
}

/** The engine's `TeleportationFigures`. */
export interface TeleportationFigures {
  outcomes: Outcome[];
  unheard: Vector;
  called: number;
  silent: number;
  fidelity: number;
  call_ms: number;
}

/** The engine's `Attempt`. */
export interface Attempt {
  result: number;
  same: boolean;
}

/** The engine's `Tally`. */
export interface Tally {
  results: number[];
  same: number;
}

function checked(sending: Sending): void {
  if (!(sending.tilt_deg >= 0 && sending.tilt_deg <= MOST_TILT_DEG))
    throw new Error(`the arrow is tilted by 0 to ${MOST_TILT_DEG} degrees`);
  if (!(sending.turn_deg >= 0 && sending.turn_deg <= MOST_TURN_DEG))
    throw new Error(`the arrow is turned by 0 to ${MOST_TURN_DEG} degrees`);
  if (!(sending.purity >= 0 && sending.purity <= 1)) throw new Error("a pair's purity is a share, 0 to 1");
  if (!(sending.distance_km >= NEAREST_KM && sending.distance_km <= FARTHEST_KM))
    throw new Error(`the way is ${NEAREST_KM} to ${FARTHEST_KM} km`);
  if (sending.phone !== "call" && sending.phone !== "silent") throw new Error("the phone is one of call, silent");
}

function whole(value: number, low: number, high: number, what: string): void {
  if (!Number.isInteger(value) || value < low || value > high)
    throw new Error(`${what} is a whole number from ${low} to ${high}`);
}

/** The state's arrow on the sphere, of length 1. */
export function arrow(tiltDeg: number, turnDeg: number): Vector {
  const tilt = (tiltDeg * Math.PI) / 180;
  const turn = (turnDeg * Math.PI) / 180;
  return [Math.sin(tilt) * Math.cos(turn), Math.sin(tilt) * Math.sin(turn), Math.cos(tilt)];
}

/** Atoms 1 and 2 found in the Bell state `result` when 2 and 3 were in `pair`: the chance, and atom 3's arrow times it. */
function projected(sending: Sending, result: number, pair: number): [number, Vector] {
  const tilt = (sending.tilt_deg * Math.PI) / 180;
  const turn = (sending.turn_deg * Math.PI) / 180;
  const beta = Math.sin(tilt / 2);
  const real = [Math.cos(tilt / 2), beta * Math.cos(turn)];
  const imaginary = [0, beta * Math.sin(turn)];
  const re = [0, 0];
  const im = [0, 0];
  for (const third of [0, 1]) {
    for (const first of [0, 1]) {
      for (const second of [0, 1]) {
        const weight = BELL[result][first][second] * BELL[pair][second][third];
        re[third] += weight * real[first];
        im[third] += weight * imaginary[first];
      }
    }
  }
  const up = re[0] * re[0] + im[0] * im[0];
  const down = re[1] * re[1] + im[1] * im[1];
  return [up + down, [2 * (re[0] * re[1] + im[0] * im[1]), 2 * (re[0] * im[1] - im[0] * re[1]), up - down]];
}

function outcomeOf(sending: Sending, result: number): Outcome {
  const others = (1 - sending.purity) / 4;
  let chance = 0;
  const sums = [0, 0, 0];
  for (const pair of [0, 1, 2, 3]) {
    const weight = pair === 0 ? sending.purity + others : others;
    const [share, vector] = projected(sending, result, pair);
    chance += weight * share;
    for (const axis of [0, 1, 2]) sums[axis] += weight * vector[axis];
  }
  const before: Vector = [sums[0] / chance, sums[1] / chance, sums[2] / chance];
  const signs = TURNS[result];
  return { chance, before, after: [signs[0] * before[0], signs[1] * before[1], signs[2] * before[2]] };
}

const outcomesOf = (sending: Sending) => BITS.map((_, result) => outcomeOf(sending, result));

const match = (sent: Vector, there: Vector) => (1 + sent[0] * there[0] + sent[1] * there[1] + sent[2] * there[2]) / 2;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** The page's figures for a sending. */
export function figures(sending: Sending): TeleportationFigures {
  checked(sending);
  const sent = arrow(sending.tilt_deg, sending.turn_deg);
  const outcomes = outcomesOf(sending);
  const called = sum(outcomes.map((o) => o.chance * match(sent, o.after)));
  const silent = sum(outcomes.map((o) => o.chance * match(sent, o.before)));
  const along = (axis: number) => sum(outcomes.map((o) => o.chance * o.before[axis]));
  return {
    outcomes,
    unheard: [along(0), along(1), along(2)],
    called,
    silent,
    fidelity: sending.phone === "call" ? called : silent,
    call_ms: sending.distance_km / LIGHT_KM_MS,
  };
}

/** The fidelity if atom 1 is only measured along the upright and the answer phoned, for an arrow tilted by `tiltDeg`. */
export function measuredFidelity(tiltDeg: number): number {
  return (1 + Math.cos((tiltDeg * Math.PI) / 180) ** 2) / 2;
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1): its state is the seed plus `index + 1` steps. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Each result's own chance and its match's, a match certain but for rounding made certain. */
function chancesOf(sending: Sending): [number, number][] {
  const sent = arrow(sending.tilt_deg, sending.turn_deg);
  return outcomesOf(sending).map((o) => [
    o.chance,
    Math.round(match(sent, sending.phone === "call" ? o.after : o.before) * 1e12) / 1e12,
  ]);
}

function sentAtom(chances: [number, number][], seed: number, index: number): Attempt {
  let left = draw(seed, DRAWS * index);
  let result = 0;
  while (result < 3 && left >= chances[result][0]) {
    left -= chances[result][0];
    result += 1;
  }
  return { result, same: draw(seed, DRAWS * index + 1) < chances[result][1] };
}

/** Atom `index` (from 0) of the sending drawn from `seed`. */
export function attempt(sending: Sending, seed: number, index: number): Attempt {
  checked(sending);
  whole(seed, 0, MASK, "a seed");
  whole(index, 0, MOST_ATOMS - 1, "an atom");
  return sentAtom(chancesOf(sending), seed, index);
}

/** The first `atoms` atoms of the sending drawn from `seed`, counted. */
export function tally(sending: Sending, seed: number, atoms: number): Tally {
  checked(sending);
  whole(seed, 0, MASK, "a seed");
  whole(atoms, 0, MOST_ATOMS, "the atoms");
  const chances = chancesOf(sending);
  const out: Tally = { results: [0, 0, 0, 0], same: 0 };
  for (let index = 0; index < atoms; index++) {
    const one = sentAtom(chances, seed, index);
    out.results[one.result] += 1;
    if (one.same) out.same += 1;
  }
  return out;
}
