/**
 * The egg in the sheet, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/catching_egg.py` — the force on the shell for a catcher and its way, the
 * shortest ways, the fastest throw, the force and the way at every moment of the stop, and the page's figures — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the egg flies at 60 frames a second. Closed forms, no time loop. A change
 * to the model is made in Python first.
 */

export const G0 = 9.80665;
export const EGG_G = 59.0;
export const EGG_BREAK_N = 45.2;
export const SQUEEZE_M = 0.213e-3;
export const STIFFNESS_N_M = EGG_BREAK_N / SQUEEZE_M;
export const CATCHERS = ["wall", "sheet", "hands"] as const;
export const SPEED_MS = [0.2, 35.0] as const;
export const GIVE_M = [0.0, 1.0] as const;
export const MASS_G = [40.0, 80.0] as const;
export const BREAK_N = [25.0, 70.0] as const;

/** What stops the egg. */
export type Catcher = (typeof CATCHERS)[number];

/** The engine's `Setup`: what stops the egg, its speed, the catcher's way, the egg's mass and the force that breaks it. */
export interface Setup {
  catcher: Catcher;
  speed_ms: number;
  give_m: number;
  mass_g: number;
  break_n: number;
}

/** The engine's `EggFigures`. */
export interface EggFigures {
  momentum_ns: number;
  energy_j: number;
  egg_energy_j: number;
  hard_drop_m: number;
  force_n: number;
  holds: boolean;
  decel_g: number;
  stop_s: number;
  end_s: number;
  least_sheet_m: number;
  least_hands_m: number;
  most_speed_ms: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!CATCHERS.includes(s.catcher)) throw new Error("the egg is stopped by the wall, the sheet or the hands");
  const bounded = [
    [s.speed_ms, SPEED_MS, "the egg's speed in metres a second"],
    [s.give_m, GIVE_M, "the catcher's way in metres"],
    [s.mass_g, MASS_G, "the egg's mass in grams"],
    [s.break_n, BREAK_N, "the force that breaks the egg in newtons"],
  ] as const;
  for (const [value, [low, high], words] of bounded) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${words} is ${low} to ${high}`);
  }
}

function wayOf(s: Setup): number {
  return s.catcher === "wall" ? 0 : s.give_m;
}

export function forceFor(s: Setup, giveM: number, catcher: Catcher): number {
  const twiceEnergy = (s.mass_g / 1000) * s.speed_ms ** 2;
  const way = (catcher === "hands" ? 2 : 1) * giveM;
  return (2 * twiceEnergy) / (way + Math.sqrt(way * way + (4 * twiceEnergy) / STIFFNESS_N_M));
}

function leastWay(s: Setup, catcher: Catcher): number {
  const held = s.break_n ** 2 / STIFFNESS_N_M;
  return Math.max(0, ((s.mass_g / 1000) * s.speed_ms ** 2 - held) / ((catcher === "hands" ? 2 : 1) * s.break_n));
}

function mostSpeed(s: Setup): number {
  const way = (s.catcher === "hands" ? 2 : 1) * wayOf(s);
  return Math.sqrt((s.break_n ** 2 / STIFFNESS_N_M + way * s.break_n) / (s.mass_g / 1000));
}

/** The engine's `_Stop`: ω of the first part, the force it would swing up to, when that part ends, and the force and the
 *  speed left from then on. */
interface Stop {
  omega: number;
  swing_n: number;
  yield_s: number;
  force_n: number;
  left_ms: number;
}

function stopOf(s: Setup): Stop {
  const m = s.mass_g / 1000;
  const force = forceFor(s, wayOf(s), s.catcher);
  if (s.catcher === "hands" && s.give_m > 0) {
    const omega = Math.sqrt(STIFFNESS_N_M / m);
    const swing = m * s.speed_ms * omega;
    const yields = Math.asin(force / swing);
    return {
      omega,
      swing_n: swing,
      yield_s: yields / omega,
      force_n: force,
      left_ms: s.speed_ms * Math.cos(yields),
    };
  }
  const omega = force / (m * s.speed_ms);
  return { omega, swing_n: force, yield_s: Math.PI / 2 / omega, force_n: force, left_ms: 0 };
}

/** The engine's `at`: the force on the shell and the way, `t` seconds after the first touch, were the egg not to break. */
export function at(s: Setup, t: number): [number, number] {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time since the first touch is naught or more");
  const stop = stopOf(s);
  const m = s.mass_g / 1000;
  const first = Math.min(t, stop.yield_s);
  const way = (s.speed_ms / stop.omega) * Math.sin(stop.omega * first);
  if (t <= stop.yield_s) return [stop.swing_n * Math.sin(stop.omega * first), way];
  const on = Math.min(t - stop.yield_s, (stop.left_ms * m) / stop.force_n);
  return [stop.force_n, way + stop.left_ms * on - ((stop.force_n / m) * on * on) / 2];
}

export function figures(s: Setup): EggFigures {
  checkSetup(s);
  const m = s.mass_g / 1000;
  const stop = stopOf(s);
  const holds = stop.force_n <= s.break_n;
  const whole = stop.yield_s + (stop.left_ms * m) / stop.force_n;
  const eggEnergy = s.break_n ** 2 / (2 * STIFFNESS_N_M);
  return {
    momentum_ns: m * s.speed_ms,
    energy_j: (m * s.speed_ms ** 2) / 2,
    egg_energy_j: eggEnergy,
    hard_drop_m: eggEnergy / (m * G0),
    force_n: stop.force_n,
    holds,
    decel_g: stop.force_n / m / G0,
    stop_s: whole,
    end_s: holds ? whole : Math.asin(s.break_n / stop.swing_n) / stop.omega,
    least_sheet_m: leastWay(s, "sheet"),
    least_hands_m: leastWay(s, "hands"),
    most_speed_ms: mostSpeed(s),
  };
}
