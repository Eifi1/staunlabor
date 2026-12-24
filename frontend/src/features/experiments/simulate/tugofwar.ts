/**
 * Two on the ice and a rope, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rope_pull.py` (what the ground holds, how fast the
 * pull makes each gather speed, where the two meet, the work and the energies), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader sets the masses, the pull and the ground, and the two slide at once.
 * Closed forms, no time loop. Not ported: nothing; the page's start comes with the defaults.
 * A change to the model is made in Python first.
 */

export const G = 9.80665;
export const FLOORS = {
  smooth: [0.0, 0.0],
  skates: [0.04, 0.02],
  shoes_ice: [0.1, 0.05],
  wood: [0.9, 0.7],
} as const;
export const HAULERS = { left: [1.0, 0.0], both: [0.5, 0.5], right: [0.0, 1.0] } as const;
export const MASSES_KG = [30.0, 120.0] as const;
export const GAPS_M = [2.0, 20.0] as const;
export const PULLS_N = [1.0, 1100.0] as const;

export type Floor = keyof typeof FLOORS;
export type Hauler = keyof typeof HAULERS;

/** The engine's `Setup`: the two, the rope, the pull, who hauls it in, and what each stands on. */
export interface Setup {
  left_kg: number;
  right_kg: number;
  gap_m: number;
  pull_n: number;
  hauler: Hauler;
  floor_left: Floor;
  floor_right: Floor;
}

/** The engine's `PullFigures`. */
export interface PullFigures {
  accel_left: number;
  accel_right: number;
  hold_left_n: number;
  hold_right_n: number;
  slips_n: number;
  center_m: number;
  meet_s: number | null;
  meet_m: number | null;
  path_left_m: number;
  path_right_m: number;
  speed_left: number;
  speed_right: number;
  energy_left_j: number;
  energy_right_j: number;
  work_left_j: number;
  work_right_j: number;
  heat_j: number;
}

const within = (x: number, [lo, hi]: readonly [number, number]) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  for (const mass of [s.left_kg, s.right_kg]) {
    if (!within(mass, MASSES_KG)) throw new Error("a person weighs 30 to 120 kg");
  }
  if (!within(s.gap_m, GAPS_M)) throw new Error("the rope between the two is 2 to 20 m long");
  if (!within(s.pull_n, PULLS_N)) throw new Error("the pull is 1 to 1100 newtons");
  if (!Object.hasOwn(HAULERS, s.hauler)) {
    throw new Error(`the rope is hauled in by one of ${Object.keys(HAULERS).join(", ")}`);
  }
  for (const floor of [s.floor_left, s.floor_right]) {
    if (!Object.hasOwn(FLOORS, floor)) throw new Error(`the ground is one of ${Object.keys(FLOORS).join(", ")}`);
  }
}

function holdN(mass: number, floor: Floor): number {
  return FLOORS[floor][0] * mass * G;
}

function acceleration(mass: number, floor: Floor, pull: number): number {
  if (pull <= holdN(mass, floor)) return 0;
  return pull / mass - FLOORS[floor][1] * G;
}

export function figures(s: Setup): PullFigures {
  checkSetup(s);
  const left = acceleration(s.left_kg, s.floor_left, s.pull_n);
  const right = acceleration(s.right_kg, s.floor_right, s.pull_n);
  const closing = left + right;
  const meet = closing > 0 ? Math.sqrt((2 * s.gap_m) / closing) : null;
  const t = meet ?? 0;
  const pathLeft = (left * t ** 2) / 2;
  const pathRight = (right * t ** 2) / 2;
  const work = s.pull_n * (pathLeft + pathRight);
  const [shareLeft, shareRight] = HAULERS[s.hauler];
  const holdLeft = holdN(s.left_kg, s.floor_left);
  const holdRight = holdN(s.right_kg, s.floor_right);
  const rubbing = FLOORS[s.floor_left][1] * s.left_kg * pathLeft + FLOORS[s.floor_right][1] * s.right_kg * pathRight;
  return {
    accel_left: left,
    accel_right: right,
    hold_left_n: holdLeft,
    hold_right_n: holdRight,
    slips_n: Math.min(holdLeft, holdRight),
    center_m: (s.gap_m * s.right_kg) / (s.left_kg + s.right_kg),
    meet_s: meet,
    meet_m: meet === null ? null : pathLeft,
    path_left_m: pathLeft,
    path_right_m: pathRight,
    speed_left: left * t,
    speed_right: right * t,
    energy_left_j: (s.left_kg * (left * t) ** 2) / 2,
    energy_right_j: (s.right_kg * (right * t) ** 2) / 2,
    work_left_j: shareLeft * work,
    work_right_j: shareRight * work,
    heat_j: rubbing * G,
  };
}

/** Where the left person, the right one and their common centre of mass are after `seconds`, m. */
export function places(s: Setup, seconds: number): [number, number, number] {
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("the time since the start is naught or more");
  const shown = figures(s);
  const t = Math.min(seconds, shown.meet_s ?? 0);
  const left = (shown.accel_left * t ** 2) / 2;
  const right = s.gap_m - (shown.accel_right * t ** 2) / 2;
  return [left, right, (s.left_kg * left + s.right_kg * right) / (s.left_kg + s.right_kg)];
}
