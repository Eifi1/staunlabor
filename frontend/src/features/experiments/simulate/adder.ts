/**
 * Reckoning with switches, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/binary_adder.py` — a place of five
 * gates or of nine NAND, the row at rest and one step of time after another,
 * what its lamps and carries show, read plainly and as two's complement; and
 * the wider rows: two numbers drawn, their carry sequences, the average of the
 * longest and the slowest change — held to it by `simulate.test.ts`.
 *
 * Why here: the reader throws a switch while the carry of the last one still
 * runs, and every gate must answer at once. Whole bits; the average is the
 * engine's sum of doubles in the engine's order. Not ported: `way` and
 * `longest_way`, which the engine's tests use, and the page's start, which
 * comes with the defaults. A change to the model is made in Python first.
 */

export const PLACES = 4;
export const MOST_WIDTH = 64;

const STEP = 0x6d2b79f5;
const MASK = 0xffffffff;

/** Binary digits, the ones first. */
type Bits = readonly number[];
/** Every gate's output, an array a place, in the order of the build's gates. */
export type State = readonly Bits[];
export type BuildName = "five" | "nand";
export type GateKind = "xor" | "and" | "or" | "nand";

interface Gate {
  kind: GateKind;
  /** What its inputs hang on: "a", "b", "c" (the carry that comes in), or an earlier gate. */
  first: string;
  second: string;
}

interface Build {
  gates: Readonly<Record<string, Gate>>;
  sum: string;
  carry: string;
}

const gateOf = (kind: GateKind, first: string, second: string): Gate => ({ kind, first, second });

export const BUILDS: Readonly<Record<BuildName, Build>> = {
  five: {
    gates: {
      x: gateOf("xor", "a", "b"),
      g: gateOf("and", "a", "b"),
      s: gateOf("xor", "x", "c"),
      t: gateOf("and", "x", "c"),
      o: gateOf("or", "g", "t"),
    },
    sum: "s",
    carry: "o",
  },
  nand: {
    gates: {
      n1: gateOf("nand", "a", "b"),
      n2: gateOf("nand", "a", "n1"),
      n3: gateOf("nand", "n1", "b"),
      n4: gateOf("nand", "n2", "n3"),
      n5: gateOf("nand", "n4", "c"),
      n6: gateOf("nand", "n4", "n5"),
      n7: gateOf("nand", "n5", "c"),
      n8: gateOf("nand", "n6", "n7"),
      n9: gateOf("nand", "n1", "n5"),
    },
    sum: "n8",
    carry: "n9",
  },
};

/** The engine's `Switches`: the two numbers and the ninth switch, a carry into the ones. */
export interface Switches {
  a: number;
  b: number;
  one: number;
}

/** The engine's `Figures`, `Run` and `Wide`. */
export interface AdderFigures {
  total: number;
  shown: number;
  with_carry: number;
  carries: number[];
  signed_a: number;
  signed_b: number;
  signed_total: number;
  signed_shown: number;
}

interface Run {
  start: number;
  length: number;
}

export interface Wide {
  a: number[];
  b: number[];
  lamps: number[];
  last_carry: number;
  runs: Run[];
  longest: number;
  mean: number;
  largest: string;
  gates: number;
  steps: number;
}

function whole(value: number, least: number, most: number, what: string): void {
  if (!Number.isInteger(value) || value < least || value > most) {
    throw new Error(`${what}: a whole number from ${least} to ${most}`);
  }
}

/** The engine's `Switches.__post_init__`: the same bounds, the same refusals. */
export function checkSwitches(s: Switches): void {
  whole(s.a, 0, 2 ** PLACES - 1, "the first number");
  whole(s.b, 0, 2 ** PLACES - 1, "the second number");
  whole(s.one, 0, 1, "the ninth switch");
}

/** `value` in binary, one digit for each of the exhibit's places, the ones first. */
export function digits(value: number): number[] {
  whole(value, 0, 2 ** PLACES - 1, "the number");
  return Array.from({ length: PLACES }, (_, j) => (value >> j) & 1);
}

/** `Σ bⱼ·2ʲ`. */
export function number(bits: Bits): number {
  return bits.reduce((sum, bit, j) => sum + bit * 2 ** j, 0);
}

/** The same digits as two's complement: the highest place counts `−2ⁿ⁻¹`. */
export function signed(bits: Bits): number {
  return number(bits) - bits[bits.length - 1] * 2 ** bits.length;
}

/** One gate: 1 where it lets current through. */
export function gate(kind: GateKind, u: number, v: number): number {
  if (kind === "xor") return u ^ v;
  if (kind === "and") return u & v;
  return kind === "or" ? u | v : 1 - (u & v);
}

/** What the place's wires carry, by name: its three inputs and each of its gates. */
export function wiresOf(build: BuildName, gates: Bits, a: number, b: number, c: number): Record<string, number> {
  const wires: Record<string, number> = { a, b, c };
  Object.keys(BUILDS[build].gates).forEach((name, i) => (wires[name] = gates[i]));
  return wires;
}

/** Every gate at rest with these digits: place after place, the carry handed on. */
export function settled(build: BuildName, a: Bits, b: Bits, one: number): number[][] {
  const made = BUILDS[build];
  let carry = one;
  return a.map((u, j) => {
    const wires: Record<string, number> = { a: u, b: b[j], c: carry };
    const out = Object.entries(made.gates).map(
      ([name, g]) => (wires[name] = gate(g.kind, wires[g.first], wires[g.second])),
    );
    carry = wires[made.carry];
    return out;
  });
}

function wire(build: BuildName, state: State, which: string): number[] {
  const index = Object.keys(BUILDS[build].gates).indexOf(which);
  return state.map((place) => place[index]);
}

/** What the lamps under the places show. */
export function sumsOf(build: BuildName, state: State): number[] {
  return wire(build, state, BUILDS[build].sum);
}

/** `c₁ … cₙ`: the carry each place hands on, the last one the lamp of its own. */
export function carriesOf(build: BuildName, state: State): number[] {
  return wire(build, state, BUILDS[build].carry);
}

/** One step of time: every gate at once takes what its inputs were. */
export function step(build: BuildName, state: State, a: Bits, b: Bits, one: number): number[][] {
  const carries = [one, ...carriesOf(build, state)];
  return state.map((gates, j) => {
    const wires = wiresOf(build, gates, a[j], b[j], carries[j]);
    return Object.values(BUILDS[build].gates).map((g) => gate(g.kind, wires[g.first], wires[g.second]));
  });
}

export const sameState = (one: State, other: State): boolean =>
  one.every((place, j) => place.every((bit, i) => bit === other[j][i]));

/** The page's row at rest, read both ways. */
export function figures(s: Switches): AdderFigures {
  checkSwitches(s);
  const a = digits(s.a);
  const b = digits(s.b);
  const state = settled("five", a, b, s.one);
  const lamps = sumsOf("five", state);
  const carries = carriesOf("five", state);
  return {
    total: s.a + s.b + s.one,
    shown: number(lamps),
    with_carry: number([...lamps, carries[PLACES - 1]]),
    carries,
    signed_a: signed(a),
    signed_b: signed(b),
    signed_total: signed(a) + signed(b) + s.one,
    signed_shown: signed(lamps),
  };
}

// ── wider rows ───────────────────────────────────────────────────────────────

/** `2·n + 1`: the gates on the longest path of a row of five-gate places. */
function worstSteps(width: number): number {
  whole(width, 1, MOST_WIDTH, "the places");
  return 2 * width + 1;
}

/** Mulberry32's draw `index` from `seed`, in [0, 1): the engine's, bit for bit. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Every carry sequence of the sum, the lowest first. */
function carryRuns(a: Bits, b: Bits): Run[] {
  const out: Run[] = [];
  let going = false;
  a.forEach((u, j) => {
    if (u & b[j]) {
      out.push({ start: j, length: 1 });
      going = true;
    } else if (u ^ b[j] && going) out[out.length - 1].length += 1;
    else going = false;
  });
  return out;
}

/** `pₙ(v)`: the chance that some carry goes `v` places or more. */
function atLeast(width: number, v: number): number {
  const p = Array.from({ length: width + 1 }, () => 0);
  for (let n = v; n <= width; n++) p[n] = p[n - 1] + (1 - p[n - v]) / 2 ** (v + 1);
  return p[width];
}

/** `aₙ`: the longest carry sequence, averaged over all pairs of numbers. */
export function meanLongest(width: number): number {
  whole(width, 1, MOST_WIDTH, "the places");
  let sum = 0;
  for (let v = 1; v <= width; v++) sum += atLeast(width, v);
  return sum;
}

/** The second card: a row of `width` places and two numbers drawn from `seed`. */
export function wide(width: number, seed: number): Wide {
  whole(width, 1, MOST_WIDTH, "the places");
  whole(seed, 0, MASK, "a seed");
  const drawn = (offset: number) => Array.from({ length: width }, (_, j) => (draw(seed, 2 * j + offset) < 0.5 ? 1 : 0));
  const a = drawn(0);
  const b = drawn(1);
  const state = settled("five", a, b, 0);
  const runs = carryRuns(a, b);
  return {
    a,
    b,
    lamps: sumsOf("five", state),
    last_carry: carriesOf("five", state)[width - 1],
    runs,
    longest: Math.max(0, ...runs.map((r) => r.length)),
    mean: meanLongest(width),
    largest: String((1n << BigInt(width)) - 1n),
    gates: Object.keys(BUILDS.five.gates).length * width,
    steps: worstSteps(width),
  };
}
