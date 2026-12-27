/**
 * Why one strikes and does not press, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hammer_nail.py` — the wood's resistance over the depth, the swing's energy and speed, and
 * every blow's way, force and time — held to it by `simulate.test.ts`.
 *
 * Why here: the sliders are answered at once, and the drawing asks for the nail's depth after every blow. The page's start comes
 * with the defaults. A change to the model is made in Python first.
 */

const G = 9.80665;
const POINT_N_MM = 59;
const SHANK_N_MM = 43;
const BREAK_MM = 10;
export const GOAL_MM = 50;
const NAIL_KG = 0.0044;
export const BODY_KG = 75;
const ROUNDING = 1e-9;

export const PUSH_N: readonly [number, number] = [10, 100];
export const PATH_M: readonly [number, number] = [0.1, 1];
export const HAMMER_KG: readonly [number, number] = [0.1, 2];

/** The engine's `Swing`: the hand's steady push, the way over which it pushes the head, and the head's mass. */
export interface Swing {
  push_n: number;
  path_m: number;
  hammer_kg: number;
}

export interface HammernailFigures {
  energy_j: number;
  speed_m_s: number;
  swing_s: number;
  share: number;
  blows: number;
  goal_n: number;
  pressed_mm: number;
  leaned_mm: number;
}

/** The engine's `Blow`: from where to where, the wood's force on the way and at its end, and how long it lasts. */
export interface Blow {
  from_mm: number;
  to_mm: number;
  mean_n: number;
  peak_n: number;
  lasts_ms: number;
}

function check(swing: Swing): void {
  const bounds: [number, readonly [number, number], string][] = [
    [swing.push_n, PUSH_N, "the hand pushes with 10 to 100 N"],
    [swing.path_m, PATH_M, "the swing is 0.1 to 1 m long"],
    [swing.hammer_kg, HAMMER_KG, "the hammer weighs 0.1 to 2 kg"],
  ];
  for (const [value, [low, high], what] of bounds) if (!(value >= low && value <= high)) throw new Error(what);
}

/** With what the wood holds against a nail so deep, N. */
export function resistance(depthMm: number): number {
  return POINT_N_MM * Math.min(depthMm, BREAK_MM) + SHANK_N_MM * Math.max(depthMm - BREAK_MM, 0);
}

/** The work to bring the nail so deep, J. */
function work(depthMm: number): number {
  const point = Math.min(depthMm, BREAK_MM);
  const shank = Math.max(depthMm - BREAK_MM, 0);
  return ((POINT_N_MM * point ** 2) / 2 + POINT_N_MM * BREAK_MM * shank + (SHANK_N_MM * shank ** 2) / 2) / 1000;
}

/** How deep so much work brings the nail, mm. */
function depthFor(workJ: number): number {
  if (workJ >= work(GOAL_MM)) return GOAL_MM;
  const atBreak = POINT_N_MM * BREAK_MM;
  if (workJ <= work(BREAK_MM)) return Math.sqrt((2000 * workJ) / POINT_N_MM);
  const left = 1000 * (workJ - work(BREAK_MM));
  return BREAK_MM + (2 * left) / (atBreak + Math.sqrt(atBreak ** 2 + 2 * SHANK_N_MM * left));
}

/** How deep a steady force presses the nail, mm. */
function pressedTo(forceN: number): number {
  const atBreak = POINT_N_MM * BREAK_MM;
  if (forceN <= atBreak) return forceN / POINT_N_MM;
  return Math.min(GOAL_MM, BREAK_MM + (forceN - atBreak) / SHANK_N_MM);
}

/** What holds for every blow of this swing. */
export function figures(swing: Swing): HammernailFigures {
  check(swing);
  const energy = swing.push_n * swing.path_m;
  const speed = Math.sqrt((2 * energy) / swing.hammer_kg);
  const share = swing.hammer_kg / (swing.hammer_kg + NAIL_KG);
  return {
    energy_j: energy,
    speed_m_s: speed,
    swing_s: (2 * swing.path_m) / speed,
    share,
    blows: Math.ceil(work(GOAL_MM) / (energy * share) - ROUNDING),
    goal_n: resistance(GOAL_MM),
    pressed_mm: pressedTo(swing.push_n),
    leaned_mm: pressedTo(BODY_KG * G),
  };
}

const STRETCHES = [
  [0, BREAK_MM, POINT_N_MM],
  [BREAK_MM, GOAL_MM, SHANK_N_MM],
] as const;

/** How long hammer and nail take from one depth to the other, ms. */
function lasts(startMm: number, endMm: number, energyJ: number, massKg: number): number {
  let total = 0;
  for (const [low, high, perMm] of STRETCHES) {
    const [a, b] = [Math.max(startMm, low), Math.min(endMm, high)];
    if (b <= a) continue;
    const omega = Math.sqrt((1000 * perMm) / massKg);
    const [first, last] = [a, b].map((x) =>
      Math.atan2(
        (omega * resistance(x)) / (1000 * perMm),
        Math.sqrt((2 * Math.max(energyJ - (work(x) - work(startMm)), 0)) / massKg),
      ),
    );
    total += (last - first) / omega;
  }
  return 1000 * total;
}

/** The first, second, ... blow of this swing; the last one ends where the nail is to stand. */
export function strike(swing: Swing, number: number): Blow {
  const shown = figures(swing);
  if (!(number >= 1 && number <= shown.blows)) throw new Error("there is no such blow");
  const each = shown.energy_j * shown.share;
  const [start, end] = [depthFor((number - 1) * each), depthFor(number * each)];
  return {
    from_mm: start,
    to_mm: end,
    mean_n: (1000 * (work(end) - work(start))) / (end - start),
    peak_n: resistance(end),
    lasts_ms: lasts(start, end, each, swing.hammer_kg + NAIL_KG),
  };
}
