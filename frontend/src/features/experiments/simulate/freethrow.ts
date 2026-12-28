/**
 * The high throw into the basket: the browser's port of the engine's `basketball_arc.py`, held to it by `simulate.test.ts`
 * (`simulate/cases/freethrow.json`). What the model is and what it leaves out stands there.
 */

import { erf } from "./hermann";

/** The ball's and the ring's radius, the ring's height, m. */
export const BALL_M = 0.12;
export const RING_M = 0.23;
export const RIM_M = 3.05;
/** Gravity, m/s². */
export const G = 9.81;
const HEIGHT_M = [1.2, 2.8] as const;
const DISTANCE_M = [1.5, 9] as const;
const ANGLE_DEG = [20, 85] as const;
const SPEED_M_S = [3, 20] as const;
const ANGLE_ERROR_DEG = [0.1, 5] as const;
const SPEED_ERROR_PCT = [0.1, 10] as const;
/** The steepest angle the chance is summed to, and in how many strips from the flattest that scores. */
const STEEPEST_DEG = 89;
const STRIPS = 300;
/** Beyond this many standard deviations a strip no longer counts. */
const REACH = 6;
/** Where the search for the best speed looks first, in standard deviations of the angle, and the parts of that for the best angle. */
const LOOKS = [-2, -1, 0, 1, 2] as const;
const PARTS = 20;
/** The angles of the page's curve, degrees: from, to, and the step. */
export const CURVE_DEG = [30, 80, 1.25] as const;
const MOST_THROWS = 1000;

const GOLDEN = (Math.sqrt(5) - 1) / 2;
const RAD = Math.PI / 180;

/** The engine's `Place`: from where the ball is thrown. */
export interface Place {
  height_m: number;
  distance_m: number;
}

/** The engine's `Hand`: how steady it is, one standard deviation of the angle, degrees, and of the speed, per cent. */
export interface Hand {
  angle_error_deg: number;
  speed_error_pct: number;
}

/** The engine's `Aim`: what the thrower means to do. */
export interface Aim {
  angle_deg: number;
  speed_m_s: number;
}

/** The engine's `Basket`: the slowest and the fastest speed that count, in strips of angle from the flattest throw that scores. */
export interface Basket {
  flattest_deg: number;
  slow: readonly number[];
  fast: readonly number[];
}

/** The engine's `Best`: the best speed at an angle, or the best throw of all. */
export interface Best {
  angle_deg: number;
  speed_m_s: number;
  chance: number;
}

/** The engine's `Throw`: what the hand made of one throw. */
export interface Throw {
  angle_deg: number;
  speed_m_s: number;
  scores: boolean;
}

/** The engine's `ThrowFigures`. */
export interface ThrowFigures {
  outcome: "clean" | "back" | "short" | "long";
  slow_m_s: number | null;
  clean_m_s: number | null;
  fast_m_s: number | null;
  flattest_deg: number;
  slowest_deg: number;
  slowest_m_s: number;
  top_m: number;
  descent_deg: number | null;
  slit_m: number | null;
}

/** The engine's refusals. */
function within(value: number, [least, most]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && value >= least && value <= most)) throw new Error(says);
}

function checkPlace(place: Place): void {
  within(place.height_m, HEIGHT_M, "the ball leaves the hand 1.2 to 2.8 m up");
  within(place.distance_m, DISTANCE_M, "the ring's middle is 1.5 to 9 m away");
}

function checkHand(hand: Hand): void {
  within(hand.angle_error_deg, ANGLE_ERROR_DEG, "the angle's error is 0.1 to 5 degrees");
  within(hand.speed_error_pct, SPEED_ERROR_PCT, "the speed's error is 0.1 to 10 per cent");
}

function checkAim(aim: Aim): void {
  within(aim.angle_deg, ANGLE_DEG, "the throw leaves at 20 to 85 degrees");
  within(aim.speed_m_s, SPEED_M_S, "the ball is thrown at 3 to 20 m/s");
}

/** The `k` of the parabola that leaves with slope `tan` and runs through `(x, y)`. */
const bend = (place: Place, tan: number, x: number, y: number) => (place.height_m + x * tan - y) / (x * x);

/** The `k` at which the ball grazes a ring's edge at `edgeX`, from above (`side` 1) or from below (−1). */
function touching(place: Place, tan: number, edgeX: number, side: 1 | -1): number {
  let low = 0;
  let high = Math.PI / 2;
  for (let i = 0; i < 50; i++) {
    const phi = (low + high) / 2;
    const x = edgeX + side * BALL_M * Math.sin(phi);
    const k = bend(place, tan, x, RIM_M + side * BALL_M * Math.cos(phi));
    if ((2 * k * x - tan) * Math.cos(phi) > Math.sin(phi)) low = phi;
    else high = phi;
  }
  const phi = (low + high) / 2;
  return bend(place, tan, edgeX + side * BALL_M * Math.sin(phi), RIM_M + side * BALL_M * Math.cos(phi));
}

const speedOf = (k: number, angle: number) => (k > 0 ? Math.sqrt(G / (2 * k)) / Math.cos(angle) : Infinity);

/** The slowest speed that clears the front edge, the fastest that still counts, and the fastest that touches nothing. */
const front = (place: Place, angle: number) =>
  speedOf(touching(place, Math.tan(angle), place.distance_m - RING_M, 1), angle);
const back = (place: Place, angle: number) =>
  speedOf(bend(place, Math.tan(angle), place.distance_m + RING_M - BALL_M, RIM_M), angle);
const clean = (place: Place, angle: number) =>
  speedOf(touching(place, Math.tan(angle), place.distance_m + RING_M, -1), angle);

function flattestDeg(place: Place): number {
  let low = 0;
  let high = STEEPEST_DEG;
  for (let i = 0; i < 50; i++) {
    const angle = (low + high) / 2;
    const tan = Math.tan(angle * RAD);
    const over = touching(place, tan, place.distance_m - RING_M, 1);
    if (over < bend(place, tan, place.distance_m + RING_M - BALL_M, RIM_M)) low = angle;
    else high = angle;
  }
  return high;
}

const stripWidth = (b: Basket) => (STEEPEST_DEG - b.flattest_deg) / STRIPS;

/** The middle of each strip of angle, degrees. */
export function stripsDeg(b: Basket): number[] {
  return b.slow.map((_, i) => b.flattest_deg + (i + 0.5) * stripWidth(b));
}

export function basket(place: Place): Basket {
  checkPlace(place);
  const flattest = flattestDeg(place);
  const width = (STEEPEST_DEG - flattest) / STRIPS;
  const middles = Array.from({ length: STRIPS }, (_, i) => (flattest + (i + 0.5) * width) * RAD);
  return {
    flattest_deg: flattest,
    slow: middles.map((a) => front(place, a)),
    fast: middles.map((a) => back(place, a)),
  };
}

const phi = (x: number) => (1 + erf(x / Math.SQRT2)) / 2;

function chanceAt(b: Basket, angleDeg: number, speed: number, hand: Hand): number {
  const width = stripWidth(b);
  const spread = (hand.speed_error_pct / 100) * speed;
  let total = 0;
  for (let i = 0; i < STRIPS; i++) {
    const low = (b.flattest_deg + i * width - angleDeg) / hand.angle_error_deg;
    const high = low + width / hand.angle_error_deg;
    if (high < -REACH || low > REACH) continue;
    total += (phi(high) - phi(low)) * (phi((b.fast[i] - speed) / spread) - phi((b.slow[i] - speed) / spread));
  }
  return total;
}

/** The share of many throws at `aim` that count, the angle and the speed each normally distributed about it. */
export function chance(b: Basket, aim: Aim, hand: Hand): number {
  checkAim(aim);
  checkHand(hand);
  return chanceAt(b, aim.angle_deg, aim.speed_m_s, hand);
}

/** Where `value` is greatest, to within `near`: the best of `points`, which rise, then the golden section between its neighbours. */
function topOf(value: (x: number) => number, points: readonly number[], near: number): number {
  const at = points.map(value);
  const first = at.indexOf(Math.max(...at));
  let low = points[Math.max(0, first - 1)];
  let high = points[Math.min(points.length - 1, first + 1)];
  let a = high - GOLDEN * (high - low);
  let b = low + GOLDEN * (high - low);
  let atA = value(a);
  let atB = value(b);
  while (high - low > near) {
    if (atA < atB) {
      [low, a, atA] = [a, b, atB];
      b = low + GOLDEN * (high - low);
      atB = value(b);
    } else {
      [high, b, atB] = [b, a, atA];
      a = high - GOLDEN * (high - low);
      atA = value(a);
    }
  }
  return (low + high) / 2;
}

/** The best speed for a throw meant at `angleDeg`. */
export function bestAt(b: Basket, angleDeg: number, hand: Hand): Best {
  checkHand(hand);
  const strips = LOOKS.map((n) => {
    const at = (angleDeg + n * hand.angle_error_deg - b.flattest_deg) / stripWidth(b);
    return Math.min(STRIPS - 1, Math.max(0, Math.trunc(at)));
  });
  const ends = strips.flatMap((i) => [b.slow[i], b.fast[i]]).sort((x, y) => x - y);
  const spread = hand.speed_error_pct / 100;
  const between = ends.slice(1).map((end, i) => (ends[i] + end) / 2);
  const points = [ends[0] * (1 - spread), ...between, ends[ends.length - 1] * (1 + spread)];
  const speed = topOf((v) => chanceAt(b, angleDeg, v, hand), points, 1e-3);
  return { angle_deg: angleDeg, speed_m_s: speed, chance: chanceAt(b, angleDeg, speed, hand) };
}

/** The angle and the speed with which `hand` scores most often. */
export function bestAim(b: Basket, hand: Hand): Best {
  const low = Math.max(ANGLE_DEG[0], b.flattest_deg);
  const points = Array.from({ length: PARTS + 1 }, (_, i) => low + (i * (ANGLE_DEG[1] - low)) / PARTS);
  const angle = topOf((at) => bestAt(b, at, hand).chance, points, 1e-2);
  return bestAt(b, angle, hand);
}

/** The best that can be had at each angle of `CURVE_DEG`. */
export function curve(b: Basket, hand: Hand): Best[] {
  const [start, stop, step] = CURVE_DEG;
  return Array.from({ length: Math.round((stop - start) / step) + 1 }, (_, i) => bestAt(b, start + i * step, hand));
}

/** Pairs of standard normals from `seed`: Mulberry32 and Marsaglia's polar method, as the engine's `brownian.normals`. */
function pairs(seed: number): () => [number, number] {
  let state = seed >>> 0;
  const draw = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => {
    for (;;) {
      const u = 2 * draw() - 1;
      const v = 2 * draw() - 1;
      const s = u * u + v * v;
      if (s > 0 && s < 1) {
        const f = Math.sqrt((-2 * Math.log(s)) / s);
        return [u * f, v * f];
      }
    }
  };
}

/** `count` single throws at `aim` from `seed`: what the hand made of each, and whether it counts. */
export function throws(place: Place, aim: Aim, hand: Hand, count: number, seed: number): Throw[] {
  checkPlace(place);
  checkAim(aim);
  checkHand(hand);
  if (!(Number.isInteger(count) && count >= 1 && count <= MOST_THROWS)) {
    throw new Error(`a series has 1 to ${MOST_THROWS} throws`);
  }
  const next = pairs(seed);
  return Array.from({ length: count }, () => {
    const [zAngle, zSpeed] = next();
    const angle = aim.angle_deg + hand.angle_error_deg * zAngle;
    const speed = aim.speed_m_s * (1 + (hand.speed_error_pct / 100) * zSpeed);
    const a = angle * RAD;
    const scores = angle > 0 && angle < STEEPEST_DEG && front(place, a) <= speed && speed <= back(place, a);
    return { angle_deg: angle, speed_m_s: speed, scores };
  });
}

/** The page's numbers for one throw exactly as meant. */
export function figures(place: Place, aim: Aim): ThrowFigures {
  checkPlace(place);
  checkAim(aim);
  const angle = aim.angle_deg * RAD;
  const v = aim.speed_m_s;
  const [slow, untouched, fast] = [front(place, angle), clean(place, angle), back(place, angle)];
  const rise = RIM_M - place.height_m;
  const away = Math.hypot(place.distance_m, rise);
  const up = v * Math.sin(angle);
  const left = up * up - 2 * G * rise;
  const descent = left >= 0 ? Math.atan2(Math.sqrt(left), v * Math.cos(angle)) : null;
  const counts = slow <= fast && fast < Infinity;
  return {
    outcome: v < slow ? "short" : v <= untouched ? "clean" : v <= fast ? "back" : "long",
    slow_m_s: counts ? slow : null,
    clean_m_s: slow <= untouched && untouched < Infinity ? untouched : null,
    fast_m_s: counts ? fast : null,
    flattest_deg: flattestDeg(place),
    slowest_deg: (Math.PI / 2 + Math.atan2(rise, place.distance_m)) / 2 / RAD,
    slowest_m_s: Math.sqrt(G * (rise + away)),
    top_m: place.height_m + (up * up) / (2 * G),
    descent_deg: descent === null ? null : descent / RAD,
    slit_m: descent === null ? null : 2 * RING_M * Math.sin(descent),
  };
}
