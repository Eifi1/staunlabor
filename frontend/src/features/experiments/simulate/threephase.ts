/**
 * The browser port of the engine's three currents (`domain/experiments/three_phase.py`): the complex
 * voltages and currents of three houses on six, four or three wires, what flows now, and the page's
 * figures. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the wires' currents are drawn sixty times a second.
 */

export type Wires = "six" | "four" | "three";

/** Six wires, four or three, and what each of the three houses draws at 230 V, kW. */
export interface Setup {
  wires: Wires;
  a_kw: number;
  b_kw: number;
  c_kw: number;
}

/** An arrow, or a complex number: along and across. */
export type Arrow = [number, number];

/** The effective voltages at the houses, V, and their currents, A, as arrows. */
interface Phasors {
  volts: Arrow[];
  currents: Arrow[];
}

/** The currents now, A, their sum, and the houses' power together, W. */
export interface Moment {
  currents: number[];
  total: number;
  power_w: number;
}

export interface ThreephaseFigures {
  volts: number[];
  between_v: number;
  currents: number[];
  /** The three currents added up: what a shared way back carries. */
  sum_a: number;
  /** At a house that draws anything; null if none does. */
  lowest_v: number | null;
  highest_v: number | null;
  mean_w: number;
  /** How far the power swings above and below its mean. */
  swing_w: number;
  /** The wires' heat, as a share of what the same houses cost on six. */
  heat_share: number | null;
}

export const WIRES: readonly Wires[] = ["six", "four", "three"];
/** The effective voltage of one winding, V. */
export const PHASE_V = 230;
/** The most a house may draw, kW. */
export const MOST_KW = 12;

const PHASES = [0, 1, 2] as const;
const long = ([x, y]: Arrow) => Math.hypot(x, y);
const added = (arrows: Arrow[]): Arrow => arrows.reduce<Arrow>(([x, y], [a, b]) => [x + a, y + b], [0, 0]);
const total = (values: number[]) => values.reduce((sum, v) => sum + v, 0);

function checked({ wires, a_kw, b_kw, c_kw }: Setup): void {
  if (!WIRES.includes(wires)) throw new Error(`the wires one of ${WIRES.join(", ")}`);
  for (const kw of [a_kw, b_kw, c_kw]) {
    if (!(kw >= 0 && kw <= MOST_KW)) throw new Error(`a house draws 0 to ${MOST_KW} kW`);
  }
}

const windings = (): Arrow[] =>
  PHASES.map((k) => [PHASE_V * Math.cos((2 * Math.PI * k) / 3), -PHASE_V * Math.sin((2 * Math.PI * k) / 3)]);

const conductances = ({ a_kw, b_kw, c_kw }: Setup) => [a_kw, b_kw, c_kw].map((kw) => (1000 * kw) / PHASE_V ** 2);

/** The voltages at the houses and the currents, as arrows; their lengths are effective values. */
export function phasors(setup: Setup): Phasors {
  checked(setup);
  const g = conductances(setup);
  const all = total(g);
  let shift: Arrow = [0, 0];
  if (setup.wires === "three" && all > 0) {
    const [x, y] = added(windings().map(([a, b], k) => [g[k] * a, g[k] * b]));
    shift = [x / all, y / all];
  }
  const volts = windings().map(([a, b]): Arrow => [a - shift[0], b - shift[1]]);
  return { volts, currents: volts.map(([a, b], k): Arrow => [g[k] * a, g[k] * b]) };
}

/** What flows `cycles` cycles after the first winding's peak. */
export function moment(setup: Setup, cycles: number): Moment {
  if (!Number.isFinite(cycles)) throw new Error("the moment must be a number");
  const { volts, currents } = phasors(setup);
  const angle = 2 * Math.PI * (cycles % 1);
  const [c, s] = [Math.SQRT2 * Math.cos(angle), Math.SQRT2 * Math.sin(angle)];
  const now = ([x, y]: Arrow) => x * c - y * s;
  const flows = currents.map(now);
  return { currents: flows, total: total(flows), power_w: total(volts.map((v, k) => now(v) * flows[k])) };
}

export function figures(setup: Setup): ThreephaseFigures {
  const { volts, currents } = phasors(setup);
  const g = conductances(setup);
  const [first, second] = windings();
  const lengths = volts.map(long);
  const felt = lengths.filter((_, k) => g[k] > 0);
  const six = 2 * total(g.map((each) => (each * PHASE_V) ** 2));
  const there = total(currents.map((i) => long(i) ** 2));
  const sum = long(added(currents));
  const back = { six: there, four: sum ** 2, three: 0 }[setup.wires];
  const squares = volts.map(([x, y], k): Arrow => [g[k] * (x * x - y * y), g[k] * 2 * x * y]);
  return {
    volts: lengths,
    between_v: long([first[0] - second[0], first[1] - second[1]]),
    currents: currents.map(long),
    sum_a: sum,
    lowest_v: felt.length > 0 ? Math.min(...felt) : null,
    highest_v: felt.length > 0 ? Math.max(...felt) : null,
    mean_w: total(lengths.map((v, k) => g[k] * v * v)),
    swing_w: long(added(squares)),
    heat_share: six > 0 ? (there + back) / six : null,
  };
}
