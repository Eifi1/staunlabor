/**
 * Maxwell's demon in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/maxwell_demon.py` — sixty
 * molecules in two flat boxes, the door between them and who keeps it, the sides' temperatures, what the sorting is worth and
 * what the notes cost — held to it by `simulate.test.ts`.
 *
 * Why here: the molecules move at 60 frames a second and the visitor holds the door. A change to the model is made in Python
 * first.
 */

const BOLTZMANN = 1.380649e-23;
const ZEPTO = 1e-21;
const STEP = 0.01;
const NOTES = 40;
const MOST_STEPS = 200_000;

const EACH = 30;
export const HALF_WIDTH = 1.2;
export const DOOR = 0.25;
export const THRESHOLD: [number, number] = [0.5, 2];
export const TEMPERATURE_K: [number, number] = [100, 600];
export const MOST_SEED = 9999;

/** Who keeps the door: the demon, the visitor, or nobody. */
export type Keeper = "demon" | "you" | "open";

/** The engine's `Setup`: from which energy a molecule is fast, in means of the start; the start's temperature, K; the draw. */
export interface Setup {
  threshold: number;
  temperature_k: number;
  seed: number;
}

export interface Molecule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** In means of the start. */
  energy: number;
  /** −1 left of the partition, +1 right. */
  side: number;
}

/** The engine's `Gas`: the molecules, the time, the generator's state, how often the doorman looked and his last notes. */
export interface Gas {
  molecules: Molecule[];
  time: number;
  state: number;
  looks: number;
  notes: number[];
}

/** The engine's `Figures`: counts, temperatures in K (null where nobody is), energies in 10⁻²¹ J. */
export interface DemonFigures {
  left: number;
  right: number;
  left_k: number | null;
  right_k: number | null;
  astray: number;
  worth_zj: number;
  price_zj: number;
  bit_zj: number;
}

function checkSetup({ threshold, temperature_k, seed }: Setup): void {
  if (!(threshold >= THRESHOLD[0] && threshold <= THRESHOLD[1])) {
    throw new Error(`a molecule counts as fast from ${THRESHOLD[0]} to ${THRESHOLD[1]} times the mean energy`);
  }
  if (!(temperature_k >= TEMPERATURE_K[0] && temperature_k <= TEMPERATURE_K[1])) {
    throw new Error(`the gas starts at ${TEMPERATURE_K[0]} to ${TEMPERATURE_K[1]} K`);
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error(`the seed is a whole number from 0 to ${MOST_SEED}`);
  }
}

/** Mulberry32 from `state`: each call gives the next draw in [0, 1); `state()` where it stands. */
function mulberry(from: number): { draw: () => number; state: () => number } {
  let state = from >>> 0;
  return {
    state: () => state,
    draw: () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), state | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** Any direction, all alike: a point in the unit circle, drawn again until it is in it. */
function direction(draw: () => number): [number, number] {
  for (;;) {
    const a = 2 * draw() - 1;
    const b = 2 * draw() - 1;
    const r = Math.sqrt(a * a + b * b);
    if (r > 0.01 && r <= 1) return [a / r, b / r];
  }
}

/** The energies of one side's molecules, the slowest first, their mean 1. */
function energies(): number[] {
  const raw = Array.from({ length: EACH }, (_, i) => -Math.log(1 - (i + 0.5) / EACH));
  const mean = raw.reduce((sum, e) => sum + e, 0) / EACH;
  return raw.map((e) => e / mean);
}

/** Both sides equally warm, places and directions drawn. */
export function fresh(setup: Setup): Gas {
  checkSetup(setup);
  const { draw, state } = mulberry(setup.seed);
  const molecules: Molecule[] = [];
  for (const side of [-1, 1]) {
    for (const energy of energies()) {
      const x = side * HALF_WIDTH * draw();
      const y = draw();
      const [a, b] = direction(draw);
      const speed = Math.sqrt(2 * energy);
      molecules.push({ x, y, vx: speed * a, vy: speed * b, energy, side });
    }
  }
  return { molecules, time: 0, state: state(), looks: 0, notes: [] };
}

/** Whether a molecule is on the wrong side: a fast one left, a slow one right. */
const isAstray = (m: Molecule, threshold: number) => m.energy > threshold !== m.side > 0;

const astrayOf = (molecules: readonly Molecule[], threshold: number) =>
  molecules.filter((m) => isAstray(m, threshold)).length;

/** The gas `steps` steps on. `held`: whether the visitor holds the door open, read for `you` alone. */
export function advance(gas: Gas, setup: Setup, keeper: Keeper, held: boolean, steps: number): Gas {
  const { threshold } = setup;
  const molecules = gas.molecules.map((m) => ({ ...m }));
  const { draw, state } = mulberry(gas.state);
  const notes = [...gas.notes];
  let { looks } = gas;
  let astray = astrayOf(molecules, threshold);

  /** Whether the door lets `m` through; the doorman's note, if there is one. */
  const atDoor = (m: Molecule): boolean => {
    // All sorted: the demon keeps the door shut and looks no more.
    const resting = keeper === "demon" && astray === 0;
    const wrong = isAstray(m, threshold);
    const through = keeper === "open" || (keeper === "you" ? held : wrong);
    if (keeper !== "open" && !resting) {
      looks += 1;
      notes.push(through ? 1 : 0);
    }
    if (through) {
      m.side = -m.side;
      astray += wrong ? -1 : 1;
    }
    return through;
  };

  for (let k = 0; k < steps; k++) {
    for (const m of molecules) {
      const { x: x0, y: y0 } = m;
      m.x += m.vx * STEP;
      m.y += m.vy * STEP;
      if (m.x * m.side < 0) {
        const near = Math.abs(y0 + ((m.y - y0) * x0) / (x0 - m.x) - 0.5) < DOOR / 2;
        if (!near || !atDoor(m)) {
          m.x = -m.x;
          m.vx = -m.vx;
        }
      } else if (Math.abs(m.x) > HALF_WIDTH) {
        m.x = m.side * 2 * HALF_WIDTH - m.x;
        const speed = Math.sqrt(2 * m.energy);
        const across = 2 * draw() - 1;
        m.vx = -m.side * speed * Math.sqrt(1 - across * across);
        m.vy = speed * across;
      }
      if (m.y < 0) {
        m.y = -m.y;
        m.vy = -m.vy;
      } else if (m.y > 1) {
        m.y = 2 - m.y;
        m.vy = -m.vy;
      }
    }
  }
  return { molecules, time: gas.time + steps * STEP, state: state(), looks, notes: notes.slice(-NOTES) };
}

/** The demon at the door until every molecule is on its side. */
export function toEnd(from: Gas, setup: Setup): Gas {
  let gas = from;
  for (let k = 0; k < MOST_STEPS / 100 && astrayOf(gas.molecules, setup.threshold) > 0; k++) {
    gas = advance(gas, setup, "demon", false, 100);
  }
  return gas;
}

/** `ΔS/k`: by how much the entropy of the gas has fallen. */
function worth(molecules: readonly Molecule[]): number {
  let fallen = 0;
  for (const side of [-1, 1]) {
    const here = molecules.filter((m) => m.side === side);
    const total = here.reduce((sum, m) => sum + m.energy, 0);
    if (here.length > 0) fallen -= here.length * Math.log(((total / here.length) * EACH) / here.length);
  }
  // At the start both logarithms are of 1 up to the last digit, which is not worth anything.
  return fallen > 1e-9 ? fallen : 0;
}

/** The accounts of this moment. */
export function figures(gas: Gas, setup: Setup): DemonFigures {
  checkSetup(setup);
  const sideOf = (side: number) => {
    const here = gas.molecules.filter((m) => m.side === side);
    const warmth = here.reduce((sum, m) => sum + m.energy, 0);
    return { count: here.length, kelvin: here.length > 0 ? (setup.temperature_k * warmth) / here.length : null };
  };
  const [left, right] = [sideOf(-1), sideOf(1)];
  const unit = (BOLTZMANN * setup.temperature_k) / ZEPTO;
  const bit = unit * Math.log(2);
  return {
    left: left.count,
    right: right.count,
    left_k: left.kelvin,
    right_k: right.kelvin,
    astray: astrayOf(gas.molecules, setup.threshold),
    worth_zj: unit * worth(gas.molecules),
    price_zj: bit * gas.looks,
    bit_zj: bit,
  };
}

/** The demon's whole run from the start: after so many looks, the worth and the price, 10⁻²¹ J. */
export function course(setup: Setup): [looks: number, worth: number, price: number][] {
  let gas = fresh(setup);
  const out: [number, number, number][] = [[0, 0, 0]];
  for (let k = 0; k < MOST_STEPS / 10 && astrayOf(gas.molecules, setup.threshold) > 0; k++) {
    const before = gas.looks;
    gas = advance(gas, setup, "demon", false, 10);
    if (gas.looks > before) {
      const now = figures(gas, setup);
      out.push([gas.looks, now.worth_zj, now.price_zj]);
    }
  }
  return out;
}
