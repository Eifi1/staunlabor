/**
 * The pendulum that always takes the same time, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cycloidal_pendulum.py`, held to it by `simulate.test.ts`: where the string and its
 * bob are at an angle, a swing's period from the energy, a clock's gain a day, the angle at a moment, and the page's numbers.
 *
 * Why here: the page draws both pendulums at every frame. A change to the model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";
import { degrees, fmod, radians } from "./python";

const DAY_S = 86_400.0;
export const LENGTH_M = [0.25, 2.0] as const;
export const CHEEKS = [0.0, 1.3] as const;
export const WIDE_DEG = [4.0, 70.0] as const;
export const NARROW_DEG = [1.0, 20.0] as const;
const SAG = 0.9;
const PLACES = 64;
const STEPS = 200;
const SAME = 1e-12;

/** The engine's `Setup`: both strings, m; the cheeks' size, 1 being Huygens'; the two swings, degrees each side. */
export interface Setup {
  length_m: number;
  cheeks: number;
  wide_deg: number;
  narrow_deg: number;
}

/** The engine's `Place`: where the string leaves the cheek, and the bob, m to the side and down. */
export interface Place {
  touch_x: number;
  touch_y: number;
  bob_x: number;
  bob_y: number;
}

/** The engine's `Swing`. */
export interface Swing {
  period_s: number;
  rate_s_day: number;
  sag_s_day: number;
  free_m: number;
  touch_x_m: number;
}

/** The engine's `CycloidpendulumFigures`. */
export interface CycloidpendulumFigures {
  wide: Swing;
  narrow: Swing;
  behind: number;
  opposed_s: number | null;
}

function between(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new RangeError(says);
}

/** The engine's `Setup.__post_init__`. */
function check(setup: Setup): void {
  between(setup.length_m, LENGTH_M, "the strings are 0.25 to 2 m long");
  between(setup.cheeks, CHEEKS, "the cheeks are 0 to 1.3 times Huygens' size");
  between(setup.wide_deg, WIDE_DEG, "the wide swing is 4 to 70 degrees each side");
  between(setup.narrow_deg, NARROW_DEG, "the narrow swing is 1 to 20 degrees each side");
  if (setup.narrow_deg > setup.wide_deg) throw new RangeError("the narrow swing is not wider than the wide one");
}

function checkTime(seconds: number): void {
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new RangeError("the time is naught or more");
}

/** The string `angle` degrees from the plumb line. */
export function place(setup: Setup, angle: number): Place {
  const theta = radians(angle);
  const side = theta < 0 ? -1 : 1;
  const out = Math.abs(theta);
  const r = (setup.cheeks * setup.length_m) / 4;
  const free = setup.length_m * (1 - setup.cheeks * (1 - Math.cos(out)));
  const x = r * (2 * out - Math.sin(2 * out));
  const y = r * (1 - Math.cos(2 * out));
  return {
    touch_x: side * x,
    touch_y: y,
    bob_x: side * (x + free * Math.sin(out)),
    bob_y: y + free * Math.cos(out),
  };
}

/** The time of one whole swing, out and back, let go at `start` degrees. */
export function periodS(setup: Setup, start: number): number {
  if (!(Number.isFinite(start) && start > 0 && start <= WIDE_DEG[1])) {
    throw new RangeError("a swing is more than naught and at most 70 degrees each side");
  }
  const k = setup.cheeks;
  const half = Math.sin(radians(start) / 2);
  const turn = 1 - 2 * half * half;
  let total = 0;
  for (let i = 0; i < PLACES; i++) {
    const at = half * Math.sin(((i + 0.5) * Math.PI) / (2 * PLACES));
    const cos = 1 - 2 * at * at;
    total += (1 - k * (1 - cos)) / Math.sqrt((1 - at * at) * (1 - k + (k * (cos + turn)) / 2));
  }
  return (2 * Math.PI * Math.sqrt(setup.length_m / G) * total) / PLACES;
}

/** What a clock set right for the smallest swing gains a day at this one, s. */
export function rateSDay(setup: Setup, start: number): number {
  const ratio = (2 * Math.PI * Math.sqrt(setup.length_m / G)) / periodS(setup, start);
  return Math.abs(ratio - 1) < SAME ? 0 : DAY_S * (ratio - 1);
}

/** Where the free string stands `seconds` after it was let go at rest at `start` degrees. */
export function angleDeg(setup: Setup, start: number, seconds: number): number {
  checkTime(seconds);
  const period = periodS(setup, start);
  let into = fmod(seconds, period);
  into = Math.min(into, period - into);
  const side = into <= period / 4 ? 1 : -1;
  into = Math.min(into, period / 2 - into);
  const k = setup.cheeks;
  const pull = G / setup.length_m;
  const slope = (_t: number, s: readonly number[]) => {
    const sin = Math.sin(s[0]);
    return [s[1], (sin * (k * s[1] * s[1] - pull)) / (1 - k * (1 - Math.cos(s[0])))];
  };
  let state = [radians(start), 0];
  for (let i = 0; i < STEPS; i++) state = rk4(slope, 0, state, into / STEPS);
  return side * degrees(state[0]);
}

function swing(setup: Setup, start: number): Swing {
  const rate = rateSDay(setup, start);
  return {
    period_s: periodS(setup, start),
    rate_s_day: rate,
    sag_s_day: rateSDay(setup, SAG * start) - rate,
    free_m: setup.length_m * (1 - setup.cheeks * (1 - Math.cos(radians(start)))),
    touch_x_m: place(setup, start).touch_x,
  };
}

/** The page's numbers, `seconds` after both pendulums were let go together. */
export function figures(setup: Setup, seconds: number): CycloidpendulumFigures {
  check(setup);
  checkTime(seconds);
  const wide = swing(setup, setup.wide_deg);
  const narrow = swing(setup, setup.narrow_deg);
  const each = 1 / narrow.period_s - 1 / wide.period_s;
  const apart = Math.abs(wide.period_s / narrow.period_s - 1) >= SAME;
  return {
    wide,
    narrow,
    behind: apart ? seconds * each : 0,
    opposed_s: apart ? 0.5 / Math.abs(each) : null,
  };
}
