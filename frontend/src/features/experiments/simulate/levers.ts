/**
 * The three kinds of lever, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/lever_classes.py` — what the load
 * gets of the hand's force and way, which point lies in the middle, what the joint holds and what a walnut would ask for — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves hand and load, and the tool follows at once. A closed form, no time loop. A change to the model is made in
 * Python first.
 */

export type Tool = "scissors" | "nutcracker" | "tweezers";

/** What a hard-shelled walnut took, N. */
export const WALNUT_N = 273.96;

/** The engine's `Lever`: whether the load is across the joint; hand and load from it, cm; the hand's force, N, and way, mm, on each arm. */
export interface Lever {
  across: boolean;
  hand_cm: number;
  load_cm: number;
  hand_n: number;
  way_mm: number;
}

/** The engine's `LeverFigures`. */
export interface LeverFigures {
  /** Which point is in the middle: 1 the pivot, 2 the load, 3 the hand; 0 with hand and load at one place. */
  kind: number;
  gain: number;
  load_n: number;
  load_mm: number;
  turn_deg: number;
  work_j: number;
  joint_n: number;
  need_n: number;
  cracks: boolean;
}

/** The page's three tools: across, hand and load, cm. */
export const TOOLS: Record<Tool, readonly [boolean, number, number]> = {
  scissors: [true, 8, 4],
  nutcracker: [false, 14, 3.5],
  tweezers: [false, 4, 10],
};

const BOUNDS = {
  hand_cm: [3, 20],
  load_cm: [1, 20],
  hand_n: [1, 300],
  way_mm: [1, 10],
} as const;

/** The engine's refusals. */
function checkLever(lever: Lever): void {
  for (const name of ["hand_cm", "load_cm", "hand_n", "way_mm"] as const) {
    const [least, most] = BOUNDS[name];
    if (!(lever[name] >= least && lever[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

function kindOf(lever: Lever): number {
  if (lever.across) return 1;
  if (lever.hand_cm === lever.load_cm) return 0;
  return lever.load_cm < lever.hand_cm ? 2 : 3;
}

/** The page's numbers for `lever`. */
export function figures(lever: Lever): LeverFigures {
  checkLever(lever);
  const gain = lever.hand_cm / lever.load_cm;
  const load = lever.hand_n * gain;
  return {
    kind: kindOf(lever),
    gain,
    load_n: load,
    load_mm: lever.way_mm / gain,
    turn_deg: ((lever.way_mm / (10 * lever.hand_cm)) * 180) / Math.PI,
    work_j: (lever.hand_n * lever.way_mm) / 1000,
    joint_n: lever.across ? load + lever.hand_n : Math.abs(load - lever.hand_n),
    need_n: WALNUT_N / gain,
    cracks: load >= WALNUT_N,
  };
}
