/**
 * Work laid by, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/archery_bow.py` — the three bows' forces along the draw, the
 * energy under them, the arrow's speed with the virtual mass, the string's way back in slices and the
 * flight through the air — held to it by `simulate.test.ts`.
 *
 * Why here: the shot is drawn as it runs, and every slider shoots anew at once. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";
import { radians } from "./python";

export const DRAW_S = 1.0;
export const SLICES = 200;
export const SAMPLE_KG = 0.02062;
export const SAMPLE_DECAY = 0.00231;
export const CLIMB_DEG = 45.0;
export const FLIGHT_STEP_S = 0.02;
export const JAVELIN_KG = 0.8;
export const JAVELIN_MS = 29.71;
export const JAVELIN_M = 89.52;

/** The engine's `Bow`: its force along the draw, shares of the greatest, and its virtual mass, kg. */
interface Bow {
  shape: readonly number[];
  virtual_kg: number;
}

/** The three bows, in the order the page offers them. */
export const KINDS = ["longbow", "recurve", "compound"] as const;
export type Kind = (typeof KINDS)[number];

/* prettier-ignore */
export const BOWS: Record<Kind, Bow> = {
  longbow: {
    shape: [
      0.0, 0.085, 0.15, 0.21, 0.26, 0.315, 0.355, 0.39, 0.43, 0.47, 0.51,
      0.55, 0.595, 0.64, 0.69, 0.735, 0.785, 0.84, 0.89, 0.945, 1.0,
    ],
    virtual_kg: 0.0061,
  },
  recurve: {
    shape: [
      0.0, 0.1, 0.195, 0.27, 0.335, 0.395, 0.45, 0.495, 0.54, 0.58, 0.615,
      0.65, 0.685, 0.72, 0.76, 0.795, 0.835, 0.875, 0.915, 0.955, 1.0,
    ],
    virtual_kg: 0.0058,
  },
  compound: {
    shape: [
      0.0, 0.15, 0.315, 0.495, 0.635, 0.77, 0.86, 0.93, 0.98, 0.995, 1.0,
      0.985, 0.97, 0.95, 0.92, 0.88, 0.84, 0.755, 0.645, 0.505, 0.355,
    ],
    virtual_kg: 0.005,
  },
};

/** The engine's `Setup`: the bow, its greatest force, N, the draw, m, the arrow, kg. */
export interface Setup {
  bow: Kind;
  force_n: number;
  draw_m: number;
  arrow_kg: number;
}

/** The engine's `Moment`: the time since the release, s, the share of the draw left, the speed, m/s. */
export interface Moment {
  t: number;
  drawn: number;
  speed: number;
}

/** The engine's `Flight`: the arrow's places, m along and up, and its time in the air, s. */
export interface Flight {
  places: readonly (readonly [x: number, y: number])[];
  time_s: number;
}

/** The engine's `ShotFigures`. */
export interface ShotFigures {
  stored_j: number;
  hold_n: number;
  arrow_j: number;
  share: number;
  speed: number;
  push_s: number;
  arm_w: number;
  string_w: number;
  gain: number;
  range_m: number;
  flight_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ bow, force_n, draw_m, arrow_kg }: Setup): void {
  if (!KINDS.includes(bow)) throw new RangeError("the bow is a longbow, a recurve or a compound");
  if (!(force_n >= 10 && force_n <= 1000)) throw new RangeError("the bow pulls with 10 to 1000 newtons at most");
  if (!(draw_m >= 0.1 && draw_m <= 1)) throw new RangeError("the string is drawn 0.1 to 1 metre");
  if (!(arrow_kg >= 0.001 && arrow_kg <= 2)) throw new RangeError("the arrow has 1 gram to 2 kilograms");
}

/** The table's cell at a share of the draw, and how far into it. */
function cell(shape: readonly number[], drawn: number): [i: number, into: number] {
  if (!(drawn >= 0 && drawn <= 1)) throw new RangeError("the string is drawn between naught and all the way");
  const cells = shape.length - 1;
  const i = Math.min(cells - 1, Math.floor(drawn * cells));
  return [i, drawn * cells - i];
}

/** The force at a share of the draw, N. */
export function forceN(s: Setup, drawn: number): number {
  const { shape } = BOWS[s.bow];
  const [i, into] = cell(shape, drawn);
  return s.force_n * (shape[i] + (shape[i + 1] - shape[i]) * into);
}

/** The area under the force up to a share of the draw, J: the work done so far. */
export function storedJ(s: Setup, drawn = 1): number {
  const { shape } = BOWS[s.bow];
  const [i, into] = cell(shape, drawn);
  let whole = 0;
  for (let k = 0; k < i; k++) whole += (shape[k] + shape[k + 1]) / 2;
  const begun = into * (shape[i] + ((shape[i + 1] - shape[i]) * into) / 2);
  return (s.force_n * s.draw_m * (whole + begun)) / (shape.length - 1);
}

/** The arrow's speed when a share of the draw is still left, m/s. */
export function speedMs(s: Setup, left = 0): number {
  checkSetup(s);
  const given = storedJ(s) - storedJ(s, left);
  return Math.sqrt((2 * given) / (s.arrow_kg + BOWS[s.bow].virtual_kg));
}

/** The string's way back: each slice at the mean of the speeds at its ends. */
export function push(s: Setup): Moment[] {
  const moments: Moment[] = [{ t: 0, drawn: 1, speed: 0 }];
  for (let i = 1; i <= SLICES; i++) {
    const before = moments[moments.length - 1];
    const left = (SLICES - i) / SLICES;
    const speed = speedMs(s, left);
    moments.push({ t: before.t + (2 * (s.draw_m / SLICES)) / (before.speed + speed), drawn: left, speed });
  }
  return moments;
}

/** An arrow shot at 45° from the ground until it is down again. */
export function fly(speed: number, massKg: number): Flight {
  if (!(speed > 0 && speed <= 1000 && massKg > 0))
    throw new RangeError("the arrow has a speed, 1000 m/s at most, and a mass");
  const decay = (SAMPLE_DECAY * SAMPLE_KG) / massKg;
  const climb = radians(CLIMB_DEG);
  const inAir = (_t: number, [, , u, v]: readonly number[]) => {
    const slowed = decay * Math.hypot(u, v);
    return [u, v, -slowed * u, -G - slowed * v];
  };
  let z = [0, 0, speed * Math.cos(climb), speed * Math.sin(climb)];
  const places: [number, number][] = [[0, 0]];
  let t = 0;
  for (;;) {
    const after = rk4(inAir, t, z, FLIGHT_STEP_S);
    if (after[1] <= 0) {
      const part = z[1] > 0 ? z[1] / (z[1] - after[1]) : 1;
      places.push([z[0] + part * (after[0] - z[0]), 0]);
      return { places, time_s: t + part * FLIGHT_STEP_S };
    }
    t += FLIGHT_STEP_S;
    z = after;
    places.push([z[0], z[1]]);
  }
}

/** The page's numbers for a shot, from its way back and its flight where the caller has them. */
export function figures(
  s: Setup,
  way: readonly Moment[] = push(s),
  flight: Flight = fly(speedMs(s), s.arrow_kg),
): ShotFigures {
  const stored_j = storedJ(s);
  const speed = speedMs(s);
  const push_s = way[way.length - 1].t;
  const arrow_j = (s.arrow_kg * speed ** 2) / 2;
  return {
    stored_j,
    hold_n: forceN(s, 1),
    arrow_j,
    share: arrow_j / stored_j,
    speed,
    push_s,
    arm_w: stored_j / DRAW_S,
    string_w: stored_j / push_s,
    gain: DRAW_S / push_s,
    range_m: flight.places[flight.places.length - 1][0],
    flight_s: flight.time_s,
  };
}
