/**
 * The rock that seems to climb, in the browser: a port of
 * `backend/staunlabor/domain/experiments/motion_aftereffect.py` — how tired the cells for
 * down and for up are at any moment, how far the picture has moved, how long the still
 * picture seems to move, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the picture runs and the sliders answer at once. Closed forms, no time loop.
 * The page's start comes with the defaults. A change to the model is made in Python first.
 */

export const MOST_LOOK_S = 600.0;
export const TIRE_S = [1.0, 200.0] as const;
export const NOTICE = [0.01, 0.9] as const;
export const FLECKS = 4;
export const PERIOD = 300.0;
export const LEAST_FLECK = 24.0;
export const SPEED = 85.0;
export const WOHLGEMUTH = [
  [2.0, 0.0],
  [5.0, 2.5],
  [10.0, 7.0],
  [20.0, 17.0],
  [120.0, 20.0],
] as const;

/** The engine's `Look`: how long the water falls, then climbs, and the model's two numbers. */
export interface Look {
  down_s: number;
  up_s: number;
  tire_s: number;
  notice: number;
}

/** The engine's `LookFigures`. */
export interface LookFigures {
  down: number;
  up: number;
  balance: number;
  way: "up" | "down" | "none";
  lasts_s: number;
  least_look_s: number;
  most_s: number;
}

const between = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Look.__post_init__`: the same bounds, the same refusals. */
function checkLook(look: Look): void {
  if (!between(look.down_s, 0, MOST_LOOK_S)) throw new Error("the water falls for naught to 600 s");
  if (!between(look.up_s, 0, MOST_LOOK_S)) throw new Error("the water climbs for naught to 600 s");
  if (!between(look.tire_s, TIRE_S[0], TIRE_S[1])) throw new Error("the cells tire in 1 to 200 s");
  if (!between(look.notice, NOTICE[0], NOTICE[1])) throw new Error("the least difference seen is 0.01 to 0.9");
}

function checkTime(at_s: number): void {
  if (!between(at_s, 0, Infinity)) throw new Error("the time runs from the water's start");
}

/** How long the water has fallen, climbed and stood `at_s` seconds in. */
function parts(look: Look, at_s: number): [number, number, number] {
  checkTime(at_s);
  return [
    Math.min(at_s, look.down_s),
    Math.min(Math.max(0, at_s - look.down_s), look.up_s),
    Math.max(0, at_s - look.down_s - look.up_s),
  ];
}

export function tiredness(look: Look, at_s: number): { down: number; up: number } {
  const [fell, climbed, stood] = parts(look, at_s);
  const tau = look.tire_s;
  return {
    down: -Math.expm1(-fell / tau) * Math.exp(-(climbed + stood) / tau),
    up: -Math.expm1(-climbed / tau) * Math.exp(-stood / tau),
  };
}

export function fallen(look: Look, at_s: number): number {
  const [fell, climbed] = parts(look, at_s);
  return SPEED * (fell - climbed);
}

export function figures(look: Look): LookFigures {
  checkLook(look);
  const { down, up } = tiredness(look, look.down_s + look.up_s);
  const b = Math.abs(down - up);
  const lasts = b > look.notice ? look.tire_s * Math.log(b / look.notice) : 0;
  return {
    down,
    up,
    balance: down - up,
    way: lasts === 0 ? "none" : down > up ? "up" : "down",
    lasts_s: lasts,
    least_look_s: -look.tire_s * Math.log1p(-look.notice),
    most_s: look.tire_s * Math.log(1 / look.notice),
  };
}
