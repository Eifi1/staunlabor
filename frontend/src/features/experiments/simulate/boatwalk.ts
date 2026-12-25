/**
 * Walking in a boat, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/walk_in_boat.py` —
 * the walk, the water's drag, the run by Runge and Kutta's steps and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the boat follows every slider at once and slides before the reader's eyes. A change to the model is made in
 * Python first.
 */

const REF_MS = 0.5;
const POWER = { linear: 1.0, towed: 1.9 } as const;
export const BOAT_M = 4.0;
export const STERN_M = 0.6;
export const GAP_M = 0.5;
export const WATCH_S = 120.0;
const WALK_STEPS = 200;
const REST_STEP_S = 0.1;
type Pair = readonly [number, number];
export const WALKER_KG: Pair = [30.0, 120.0];
export const BOAT_KG: Pair = [40.0, 500.0];
export const WAY_M: Pair = [0.5, 3.0];
export const PACE_MS: Pair = [0.2, 1.5];
export const DRAG_N: Pair = [0.2, 20.0];

/** The engine's `Setup`. */
export interface Setup {
  walker_kg: number;
  boat_kg: number;
  way_m: number;
  pace_ms: number;
  water: "none" | "linear" | "towed";
  drag_n: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t_s: number;
  along_m: number;
  boat_m: number;
  speed_ms: number;
}

/** The engine's `WalkFigures`. */
export interface WalkFigures {
  walk_s: number;
  boat_m: number;
  ground_m: number;
  centre_m: number;
  momentum: number;
  last_m: number;
  last_s: number;
  touched: boolean;
  back_s: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!["none", "linear", "towed"].includes(s.water))
    throw new Error("the water brakes not at all, linearly or as a towed hull");
  const bounded: readonly (readonly [number, Pair, string])[] = [
    [s.walker_kg, WALKER_KG, "the walker's mass"],
    [s.boat_kg, BOAT_KG, "the boat's mass"],
    [s.way_m, WAY_M, "the way along the boat"],
    [s.pace_ms, PACE_MS, "the walking speed"],
    [s.drag_n, DRAG_N, "the drag at half a metre a second"],
  ];
  for (const [value, [low, high], name] of bounded) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${name}: ${low} to ${high}`);
  }
}

function drag(s: Setup, speed: number): number {
  if (s.water === "none" || speed === 0) return 0;
  return -Math.sign(speed) * s.drag_n * (Math.abs(speed) / REF_MS) ** POWER[s.water];
}

/** The walker's way along the boat and speed along it. */
function walk(s: Setup, t: number): readonly [number, number] {
  const whole = s.way_m / s.pace_ms;
  if (t >= whole) return [s.way_m, 0];
  const turn = (2 * Math.PI * t) / whole;
  return [s.pace_ms * t - (s.way_m * Math.sin(turn)) / (2 * Math.PI), s.pace_ms * (1 - Math.cos(turn))];
}

export function run(s: Setup): Moment[] {
  checkSetup(s);
  const total = s.walker_kg + s.boat_kg;
  const whole = s.way_m / s.pace_ms;
  const speed = (t: number, momentum: number) => (momentum - s.walker_kg * walk(s, t)[1]) / total;
  let [x, p] = [0, 0];
  const out: Moment[] = [{ t_s: 0, along_m: 0, boat_m: 0, speed_ms: 0 }];
  const rests = Math.round(WATCH_S / REST_STEP_S);
  for (let k = 0; k < WALK_STEPS + rests; k += 1) {
    const walking = k < WALK_STEPS;
    const t = walking ? (whole * k) / WALK_STEPS : whole + REST_STEP_S * (k - WALK_STEPS);
    const dt = walking ? whole / WALK_STEPS : REST_STEP_S;
    const v1 = speed(t, p);
    const f1 = drag(s, v1);
    const v2 = speed(t + dt / 2, p + (f1 * dt) / 2);
    const f2 = drag(s, v2);
    const v3 = speed(t + dt / 2, p + (f2 * dt) / 2);
    const f3 = drag(s, v3);
    const v4 = speed(t + dt, p + f3 * dt);
    const moved = (dt * (v1 + 2 * v2 + 2 * v3 + v4)) / 6;
    p += (dt * (f1 + 2 * f2 + 2 * f3 + drag(s, v4))) / 6;
    if (x + moved >= GAP_M) {
      const touch = t + (dt * (GAP_M - x)) / moved;
      out.push({ t_s: touch, along_m: walk(s, touch)[0], boat_m: GAP_M, speed_ms: speed(touch, p) });
      return out;
    }
    x += moved;
    out.push({ t_s: t + dt, along_m: walk(s, t + dt)[0], boat_m: x, speed_ms: speed(t + dt, p) });
  }
  return out;
}

export function figures(s: Setup, moments: readonly Moment[]): WalkFigures {
  const end = moments[WALK_STEPS];
  const last = moments[moments.length - 1];
  const total = s.walker_kg + s.boat_kg;
  let back: number | null = null;
  if (s.water === "towed") {
    // The linear law only nears the start; without drag nothing returns.
    const over = moments.findIndex((m, i) => i > WALK_STEPS && moments[i - 1].boat_m < 0 && m.boat_m >= 0);
    if (over > 0) {
      const [a, b] = [moments[over - 1], moments[over]];
      back = a.t_s - (a.boat_m * (b.t_s - a.t_s)) / (b.boat_m - a.boat_m);
    }
  }
  return {
    walk_s: end.t_s,
    boat_m: end.boat_m,
    ground_m: s.way_m + end.boat_m,
    centre_m: end.boat_m + (s.walker_kg * s.way_m) / total,
    momentum: total * end.speed_ms,
    last_m: last.boat_m,
    last_s: last.t_s - end.t_s,
    touched: last.boat_m >= GAP_M,
    back_s: back,
  };
}
