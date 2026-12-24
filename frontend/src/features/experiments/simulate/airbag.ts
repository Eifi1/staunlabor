/**
 * A car against a wall and the dummy in it (the page `airbag`), in the browser: a
 * line-for-line port of `backend/staunlabor/domain/experiments/crash_crumple.py`
 * — the page's figures and both motions at any moment — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the crash plays at 60 frames a second and the sliders move the charts
 * at once. Closed forms, no time loop. Not ported: the page's crash, which comes
 * with the defaults, and the sources' figures that only the prose names. A change
 * to the model is made in Python first.
 */

export const G0 = 9.80665;
export const KMH = 3.6;
export const HOLDS = ["belt", "bag", "none"] as const;
export const BELT_GIVE_M = 0.15;
export const BAG_REACH_M = 0.25;
export const ROOM_M = 0.305;
export const PAD_M = 0.061;
export const KMH_LEAST = 10.0;
export const KMH_MOST = 130.0;
export const CRUMPLE_LEAST = 0.02;
export const CRUMPLE_MOST = 1.5;
export const SLACK_MOST = 0.1;
export const BAG_LIT_S = 0.015;
export const BAG_FULL_S = 0.05;

export type Hold = (typeof HOLDS)[number];

/** The engine's `Crash`: the speed, how much the front crumples, how loose the belt is, what holds the dummy. */
export interface Crash {
  kmh: number;
  crumple_m: number;
  slack_m: number;
  hold: Hold;
}

/** The engine's `CrashFigures`. */
export interface CrashFigures {
  free_m: number;
  give_m: number;
  car_g: number;
  person_g: number;
  car_s: number;
  caught_s: number;
  person_s: number;
  caught_kmh: number;
  way_m: number;
  fall_m: number;
}

/** The engine's `Moment`: how far, how fast and how hard braked both are. */
export interface Moment {
  car_m: number;
  person_m: number;
  car_kmh: number;
  person_kmh: number;
  car_g: number;
  person_g: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Crash.__post_init__`: the same bounds, the same refusals. */
function checkCrash(c: Crash): void {
  if (!within(c.kmh, KMH_LEAST, KMH_MOST)) throw new Error("the car does 10 to 130 km/h");
  if (!within(c.crumple_m, CRUMPLE_LEAST, CRUMPLE_MOST)) throw new Error("the front crumples by 0.02 to 1.5 metres");
  if (!within(c.slack_m, 0, SLACK_MOST)) throw new Error("the belt is loose by naught to 0.1 metres");
  if (!HOLDS.includes(c.hold)) throw new Error("the hold is belt, bag or none");
}

/** The free way in the car and the way held, as the engine picks them. */
function waysIn(c: Crash): [number, number] {
  if (c.hold === "none") return [ROOM_M, PAD_M];
  return [c.slack_m, c.hold === "belt" ? BELT_GIVE_M : BAG_REACH_M - c.slack_m];
}

export function figures(c: Crash): CrashFigures {
  checkCrash(c);
  const v = c.kmh / KMH;
  const s = c.crumple_m;
  const [free, give] = waysIn(c);
  const lost = Math.sqrt(free * s);
  const carS = (2 * s) / v;
  let way = give;
  let caughtS = (s + free) / v;
  let caught = v;
  let personS = caughtS + (2 * way) / v;
  if (free < s) {
    const early = give <= lost - free;
    caughtS = (2 * lost) / v;
    caught = v * Math.sqrt(free / s);
    way = early ? (s * give) / (give + free) : s + free + give - 2 * lost;
    personS = early ? carS : caughtS + (2 * way) / v;
  }
  const height = v ** 2 / (2 * G0);
  return {
    free_m: free,
    give_m: give,
    car_g: height / s,
    person_g: height / way,
    car_s: carS,
    caught_s: caughtS,
    person_s: personS,
    caught_kmh: caught * KMH,
    way_m: way,
    fall_m: height,
  };
}

/** The engine's `moment`: both, `timeS` after the car touched the wall. */
export function moment(c: Crash, timeS: number): Moment {
  if (!within(timeS, 0, Infinity)) throw new Error("time runs on from the touch");
  const v = c.kmh / KMH;
  const f = figures(c);
  const a = f.car_g * G0;
  const t = Math.min(timeS, f.car_s);
  const carM = v * t - (a * t ** 2) / 2;
  const carV = v - a * t;
  const car = { car_m: carM, car_kmh: carV * KMH, car_g: timeS < f.car_s ? f.car_g : 0 };
  if (timeS < f.caught_s) return { ...car, person_m: v * timeS, person_kmh: c.kmh, person_g: 0 };
  const aP = f.person_g * G0;
  const held = Math.min(timeS - f.caught_s, v / aP);
  const personV = v - aP * held;
  if (personV <= carV && f.caught_s < f.car_s && timeS > f.caught_s) {
    // As slow as the car, with the way inside used up: he rides on with it.
    return { ...car, person_m: carM + f.free_m + f.give_m, person_kmh: carV * KMH, person_g: car.car_g };
  }
  return {
    ...car,
    person_m: v * f.caught_s + v * held - (aP * held ** 2) / 2,
    person_kmh: personV * KMH,
    person_g: timeS < f.caught_s + v / aP ? f.person_g : 0,
  };
}
