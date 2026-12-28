/**
 * The hand that stands still, in the browser: a port of `backend/staunlabor/domain/experiments/chronostasis.py` — how long a
 * jump of the eye takes, how much longer the first step then seems, what a faster inner clock would give, and the reader's
 * own clock — held to it by `simulate.test.ts`.
 *
 * Why here: the clock goes with the frames. Closed forms, no time loop. The page's start comes with the defaults. A change to
 * the model is made in Python first.
 */

export const WAYS = ["jump", "still", "moved"] as const;
export type Way = (typeof WAYS)[number];

export const ANGLES_DEG = [5.0, 55.0] as const;
export const LEADS_MS = [0.0, 120.0] as const;
export const FIRSTS_MS = [200.0, 1600.0] as const;
export const NEXTS_MS = [500.0, 1400.0] as const;
export const MEASURED_DEG = 20.0;
export const MEASURED_MS = [
  [333.0, 87.0],
  [667.0, 95.0],
  [1000.0, 126.0],
  [1333.0, 119.0],
] as const;
const JUMP_LEAST_MS = 21.0;
const JUMP_MS_PER_DEG = 2.2;
const FASTER = 1.12;
const TICK_MS = 1000.0;
const ROUND_TICKS = 5;
const SIGNAL_TICK = 3;
const SIGNAL_MS = 200.0;

/** The engine's `Look`: how wide the eye jumps, °, how far before the jump the brain sets the picture back, how long the first
 *  step and the next one last, ms, and what the eye and the clock do. */
export interface Look {
  angle_deg: number;
  lead_ms: number;
  first_ms: number;
  next_ms: number;
  way: Way;
}

/** The engine's `EyejumpFigures`. */
export interface EyejumpFigures {
  jump_ms: number;
  effect_ms: number;
  felt_ms: number;
  equal_ms: number;
  chance: number;
}

/** The engine's `Tick`. */
export interface Tick {
  steps: number;
  cross: boolean;
}

const between = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function checkLook(look: Look): void {
  if (!WAYS.includes(look.way)) throw new Error("the eye and the clock do one of jump, still, moved");
  if (!between(look.angle_deg, ANGLES_DEG)) throw new Error("the eye jumps 5 to 55");
  if (!between(look.lead_ms, LEADS_MS)) throw new Error("the picture is set back by 0 to 120");
  if (!between(look.first_ms, FIRSTS_MS)) throw new Error("the first step lasts 200 to 1600");
  if (!between(look.next_ms, NEXTS_MS)) throw new Error("the next step lasts 500 to 1400");
}

/** By how much a step may be shorter and yet seem `step_ms` long to a clock 1.12 times as fast. */
export function fasterMs(step_ms: number): number {
  if (!(Number.isFinite(step_ms) && step_ms >= 0)) throw new Error("a step lasts naught or longer");
  return step_ms * (1 - 1 / FASTER);
}

/** The page's numbers for one look. */
export function figures(look: Look): EyejumpFigures {
  checkLook(look);
  const jump_ms = look.way === "still" ? 0 : JUMP_LEAST_MS + JUMP_MS_PER_DEG * look.angle_deg;
  const effect_ms = look.way === "jump" ? jump_ms + look.lead_ms : 0;
  return {
    jump_ms,
    effect_ms,
    felt_ms: look.first_ms + effect_ms,
    equal_ms: look.next_ms - effect_ms,
    chance: effect_ms / look.next_ms,
  };
}

/** The reader's clock `t_ms` after its start. */
export function ticking(t_ms: number): Tick {
  if (!(Number.isFinite(t_ms) && t_ms >= 0)) throw new Error("the clock's time is naught or later");
  const into = t_ms % (ROUND_TICKS * TICK_MS);
  return { steps: Math.floor(t_ms / TICK_MS), cross: into < SIGNAL_TICK * TICK_MS - SIGNAL_MS };
}
