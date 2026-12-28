/**
 * One more metre of rope round the Earth, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rope_around_earth.py`: how high a rope round a ball rises once it is a little longer, raised evenly
 * all round or pulled up at one point; held to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows the slider under the hand. A change to the model is made in Python first.
 */

export type Ball = "football" | "atomium" | "moon" | "earth" | "sun";
export type Lift = "even" | "point";
export type Companion = "die" | "cat" | "person" | "house" | "minster" | "eiffel";

export const RADIUS_M: Readonly<Record<Ball, number>> = {
  football: 0.69 / (2 * Math.PI),
  atomium: 9,
  moon: 1_737_151.3,
  earth: 6_378_137,
  sun: 695_700_000,
};
export const LIFTS: readonly Lift[] = ["even", "point"];
export const EXTRA_M: readonly [number, number] = [0.001, 10];
export const COMPANIONS_M: Readonly<Record<Companion, number>> = {
  die: 0.01,
  cat: 0.25,
  person: 1.7,
  house: 10,
  minster: 100.6,
  eiffel: 330,
};
const SERIES_BELOW = 0.1;

/** The engine's `Setup`. */
export interface Setup {
  ball: Ball;
  extra_m: number;
  lift: Lift;
}

/** The engine's `Pulled`. */
interface Pulled {
  height_m: number;
  touch_m: number;
}

/** The engine's `RopeearthFigures`. */
export interface RopeearthFigures {
  radius_m: number;
  girth_m: number;
  even_m: number;
  pulled_m: number;
  touch_m: number;
  slope_deg: number;
  height_m: number;
  companion: Companion;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(RADIUS_M, s.ball)) throw new Error("the ball must be football, atomium, moon, earth or sun");
  if (!LIFTS.includes(s.lift)) throw new Error("the rope is raised even or at one point");
  if (!(s.extra_m >= EXTRA_M[0] && s.extra_m <= EXTRA_M[1])) {
    throw new Error(`the added rope, m, must be ${EXTRA_M[0]} to ${EXTRA_M[1]}`);
  }
}

/** The engine's `_beyond`: how much longer the tangent is than its arc, on a ball of radius 1. */
function beyond(t: number): number {
  if (t >= SERIES_BELOW) return t - Math.atan(t);
  let sum = 0;
  for (let k = 1; k < 9; k += 1) sum += ((-1) ** (k + 1) * t ** (2 * k + 1)) / (2 * k + 1);
  return sum;
}

/** The engine's `pulled`: the rope pulled up at one point until it is tight. */
export function pulled(radius_m: number, extra_m: number): Pulled {
  if (!(radius_m > 0 && extra_m > 0)) throw new Error("the radius and the added rope must be more than naught");
  const wanted = extra_m / (2 * radius_m);
  let t = wanted + Math.PI / 2;
  for (;;) {
    const nearer = t - ((beyond(t) - wanted) * (1 + t * t)) / (t * t);
    if (!(nearer < t)) break;
    t = nearer;
  }
  return { height_m: (radius_m * t * t) / (1 + Math.sqrt(1 + t * t)), touch_m: radius_m * Math.atan(t) };
}

/** The engine's `_companion`: the thing whose height is nearest to the rope's, by how many times the one is the other. */
function companionOf(height_m: number): Companion {
  const names = Object.keys(COMPANIONS_M) as Companion[];
  const apart = (name: Companion) => Math.abs(Math.log(COMPANIONS_M[name] / height_m));
  return names.reduce((best, name) => (apart(name) < apart(best) ? name : best));
}

/** The engine's `figures`: how high the added rope comes, both ways. */
export function figures(setup: Setup): RopeearthFigures {
  checkSetup(setup);
  const radius = RADIUS_M[setup.ball];
  const even = setup.extra_m / (2 * Math.PI);
  const point = pulled(radius, setup.extra_m);
  const height = setup.lift === "even" ? even : point.height_m;
  return {
    radius_m: radius,
    girth_m: 2 * Math.PI * radius,
    even_m: even,
    pulled_m: point.height_m,
    touch_m: point.touch_m,
    slope_deg: ((point.touch_m / radius) * 180) / Math.PI,
    height_m: height,
    companion: companionOf(height),
  };
}
