/**
 * What holds a knot, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/knot_friction.py` —
 * the force that arrives at a free end, the friction from which a knot holds itself, the six crossings with their
 * twists, and the three colours of a closed rope — held to it by `simulate.test.ts`.
 *
 * Why here: the figures follow the reader's hand. A change to the model is made in Python first.
 */

export type Knot = "reef" | "granny";
export type Diagram = "trefoil" | "ring";

const WRAP_RAD: Record<Knot, readonly [number, number]> = {
  reef: [2.6 * Math.PI, 3 * Math.PI],
  granny: [1.6 * Math.PI, 2 * Math.PI],
};
export const FRICTION = [0, 0.5] as const;
export const PULL_N = [10, 500] as const;
export const HELD_N = [0, 100] as const;
export const COLOURS = 3;
const HALVINGS = 60;

/** Over (true) and under, crossing by crossing along the closed rope: the trefoil, and with crossing 1 turned over. */
export const CODES: Record<Diagram, readonly (readonly [number, boolean])[]> = {
  trefoil: [
    [0, false],
    [1, true],
    [2, false],
    [0, true],
    [1, false],
    [2, true],
  ],
  ring: [
    [0, false],
    [1, false],
    [2, false],
    [0, true],
    [1, true],
    [2, true],
  ],
};

/** The engine's `Setup`: the knot, how tight (0 to 1), the friction coefficient, the pull and the hand at each free
 *  end, N, and the closed rope of the second card. */
export interface Setup {
  knot: Knot;
  tight: number;
  friction: number;
  pull_n: number;
  held_n: number;
  diagram: Diagram;
}

/** The engine's `Crossing`: its column, −1, 0 or 1, its half, whether the left rope lies over, and its twist, ±1. */
export interface Crossing {
  column: number;
  upper: boolean;
  left_over: boolean;
  twist: number;
}

/** The engine's `KnotFigures`. */
export interface KnotFigures {
  wrap_rad: number;
  threshold: number;
  share: number;
  needed_n: number;
  holds: boolean;
  locks: boolean;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

function check(setup: Setup): void {
  if (setup.knot !== "reef" && setup.knot !== "granny") throw new Error("the knot is a reef knot or a granny knot");
  if (setup.diagram !== "trefoil" && setup.diagram !== "ring")
    throw new Error("the closed rope is a trefoil or a ring");
  if (!within(setup.tight, [0, 1])) throw new Error("how tight the knot is runs from 0 to 1");
  if (!within(setup.friction, FRICTION)) throw new Error("the friction coefficient is 0 to 0.5");
  if (!within(setup.pull_n, PULL_N)) throw new Error("the pull is 10 to 500 N");
  if (!within(setup.held_n, [HELD_N[0], Math.min(HELD_N[1], setup.pull_n)]))
    throw new Error("a free end is held with 0 to 100 N, and no harder than the rope is pulled");
}

export function wrapRad(knot: Knot, tight: number): number {
  const [loose, most] = WRAP_RAD[knot];
  return loose + tight * (most - loose);
}

/** What of the pull arrives at the free end as the rope is about to slip; naught where the knot holds itself. */
export function share(friction: number, wrap: number): number {
  const grown = Math.exp((friction * wrap) / 2);
  return Math.max(0, (1 / grown - 2 * friction) / (grown + 2 * friction));
}

/** The friction coefficient at which `2μ·e^(μΦ/2)` reaches 1, by halving. */
function threshold(wrap: number): number {
  let [low, high]: [number, number] = [FRICTION[0], FRICTION[1]];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (2 * middle * Math.exp((middle * wrap) / 2) < 1) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The six crossings of the knot laid open, the half tied first the lower one. */
export function crossings(knot: Knot): Crossing[] {
  return [false, true].flatMap((upper) =>
    [-1, 0, 1].map((column) => {
      const left_over = (column !== 0) !== (upper && knot === "granny");
      const slope = column ? -1 : 1;
      const left = [upper ? 1 : -1, slope];
      const right = [upper ? -1 : 1, slope];
      const turn = left[0] * right[1] - left[1] * right[0];
      return { column, upper, left_over, twist: Math.sign(left_over ? turn : -turn) };
    }),
  );
}

/** Patil's twist fluctuation: 1 where the crossings' twists cancel, 0 where all are alike. */
export function fluctuation(knot: Knot): number {
  const twists = crossings(knot).map((crossing) => crossing.twist);
  return 1 - (twists.reduce((sum, twist) => sum + twist, 0) / twists.length) ** 2;
}

/** For each crossing the piece on top and the two that end underneath. */
function pieces(diagram: Diagram): number[][] {
  const top: number[] = [];
  const below: number[][] = [];
  let piece = COLOURS - 1;
  for (const [crossing, over] of CODES[diagram]) {
    if (over) top[crossing] = piece;
    else {
      below[crossing] = [piece, (piece + 1) % 3];
      piece = (piece + 1) % 3;
    }
  }
  return top.map((on, k) => [on, ...below[k]]);
}

/** At which crossings the rule of the three colours is kept: all alike or all different. */
export function kept(diagram: Diagram, colours: readonly number[]): boolean[] {
  return pieces(diagram).map((at) => at.reduce((sum, k) => sum + colours[k], 0) % COLOURS === 0);
}

/** How many of the 27 ways to colour three pieces keep the rule at every crossing. */
export function colourings(diagram: Diagram): number {
  const every = Array.from({ length: COLOURS ** 3 }, (_, k) => [k % 3, Math.floor(k / 3) % 3, Math.floor(k / 9)]);
  return every.filter((colours) => kept(diagram, colours).every(Boolean)).length;
}

export function figures(setup: Setup): KnotFigures {
  check(setup);
  const wrap = wrapRad(setup.knot, setup.tight);
  const part = share(setup.friction, wrap);
  const needed = part * setup.pull_n;
  return {
    wrap_rad: wrap,
    threshold: threshold(wrap),
    share: part,
    needed_n: needed,
    holds: setup.held_n >= needed,
    locks: part === 0,
  };
}
