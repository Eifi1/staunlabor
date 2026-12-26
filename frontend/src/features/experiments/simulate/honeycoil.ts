/**
 * Honey that coils itself up, in the browser: a port of `backend/staunlabor/domain/experiments/liquid_rope.py`: the falling thread
 * followed from its foot up to the opening, the speed at which it lands, the three rates of coiling joined to one, the kind of
 * coiling, and the curve of turns against height; held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the curve follow the sliders at once. A change to the model is made in Python first.
 */

export type Kind = "none" | "push" | "weight" | "hop" | "inertia";

export const VISCOSITY_CM2_S: readonly [number, number] = [5.0, 2000.0];
export const FLOW_ML_S: readonly [number, number] = [0.002, 2.0];
export const OPENING_MM: readonly [number, number] = [0.5, 50.0];
export const HEIGHT_CM: readonly [number, number] = [0.3, 30.0];
const GRAVITY = 981.0;
const PUSH = 1.36;
const WEIGHT = 0.43;
const INERTIA = 0.18;
const THICKER = 1.2;
const HOP: readonly [number, number] = [0.7, 2.0];
const STEP = 0.1;
const POINTS = 60;

/** The engine's `Setup`: the kinematic viscosity, the flow, the opening's width and the height of the fall. */
export interface Setup {
  viscosity_cm2_s: number;
  flow_ml_s: number;
  opening_mm: number;
  height_cm: number;
}

/** The engine's `HoneycoilFigures`. */
export interface HoneycoilFigures {
  start_cm_s: number;
  landing_cm_s: number;
  hanging_mm: number;
  thread_mm: number;
  coil_mm: number | null;
  turns_s: number | null;
  kind: Kind;
}

/** ln of the speed, its slope down the thread (1/cm), the height above the foot (cm). */
type Point = readonly [number, number, number];

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checked(s: Setup): Setup {
  const within = (value: number, [low, high]: readonly [number, number]) =>
    Number.isFinite(value) && low <= value && value <= high;
  if (!within(s.viscosity_cm2_s, VISCOSITY_CM2_S)) {
    throw new Error("the liquid's kinematic viscosity is 5 to 2000 cm²/s");
  }
  if (!within(s.flow_ml_s, FLOW_ML_S)) throw new Error("0.002 to 2 mL flow a second");
  if (!within(s.opening_mm, OPENING_MM)) throw new Error("the opening is 0.5 to 50 mm across");
  if (!within(s.height_cm, HEIGHT_CM)) throw new Error("the thread falls 0.3 to 30 cm");
  return s;
}

const startSpeed = (s: Setup) => s.flow_ml_s / ((Math.PI * (s.opening_mm / 10) ** 2) / 4);

function slopes([logSpeed, slope]: Point, viscous: number, rate: number): Point {
  const speed = Math.exp(logSpeed);
  const length = 1 / (Math.abs(slope) + rate);
  return [-slope * length, (-(speed * speed * slope - GRAVITY) / (viscous * speed)) * length, length];
}

const moved = (at: Point, by: Point, step: number): Point => [
  at[0] + step * by[0],
  at[1] + step * by[1],
  at[2] + step * by[2],
];

/** One Runge–Kutta step of fourth order. */
function next(at: Point, step: number, viscous: number, rate: number): Point {
  const a = slopes(at, viscous, rate);
  const b = slopes(moved(at, a, step / 2), viscous, rate);
  const c = slopes(moved(at, b, step / 2), viscous, rate);
  const d = slopes(moved(at, c, step), viscous, rate);
  const mean = (i: 0 | 1 | 2) => (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6;
  return moved(at, [mean(0), mean(1), mean(2)], step);
}

/** The thread that lands at `landing` cm/s, from its foot up to where it is as slow as in the opening. */
function climb(s: Setup, landing: number): Point[] {
  const viscous = 3 * s.viscosity_cm2_s;
  const rate = Math.sqrt(GRAVITY / (viscous * landing)) + landing / viscous;
  const goal = Math.log(startSpeed(s));
  let at: Point = [Math.log(landing), 0, 0];
  const path = [at];
  if (at[0] <= goal) return path;
  for (;;) {
    const after = next(at, STEP, viscous, rate);
    if (after[0] <= goal) break;
    at = after;
    path.push(at);
  }
  let low = 0;
  let high = STEP;
  for (let n = 0; n < 50; n += 1) {
    const middle = (low + high) / 2;
    if (next(at, middle, viscous, rate)[0] <= goal) high = middle;
    else low = middle;
  }
  path.push(next(at, high, viscous, rate));
  return path;
}

/** How high the opening stands above the foot of a thread that lands at `landing` cm/s. */
function heightOf(s: Setup, landing: number): number {
  const path = climb(s, landing);
  return path[path.length - 1][2];
}

/** The speed at the foot: between that in the opening and that of free fall, by false position (Illinois). */
function landingSpeed(s: Setup, height: number): number {
  let low = startSpeed(s);
  let high = Math.sqrt(low * low + 2 * GRAVITY * height);
  let fLow = -height;
  let fHigh = heightOf(s, high) - height;
  let side = 0;
  let guess = high;
  for (let n = 0; n < 100; n += 1) {
    guess = (low * fHigh - high * fLow) / (fHigh - fLow);
    const miss = heightOf(s, guess) - height;
    if (Math.abs(miss) <= 1e-11 * height) break;
    if (miss > 0) {
      [high, fHigh] = [guess, miss];
      if (side === 1) fLow /= 2;
      side = 1;
    } else {
      [low, fLow] = [guess, miss];
      if (side === -1) fHigh /= 2;
      side = -1;
    }
  }
  return guess;
}

interface Turning {
  omega: number;
  push: number;
  weight: number;
  inertia: number;
}

/** The turning in 1/s, and the three rates it is joined from; `thread` is the radius in the coil, cm. */
function turning(s: Setup, height: number, thread: number): Turning {
  const { flow_ml_s: q, viscosity_cm2_s: nu } = s;
  const push = (PUSH * q) / (height * thread ** 2);
  const weight = WEIGHT * ((GRAVITY * q ** 3) / (nu * thread ** 8)) ** 0.25;
  const inertia = INERTIA * (q ** 4 / (nu * thread ** 10)) ** (1 / 3);
  const still = push ** 4 + weight ** 4;
  const along = inertia ** 3;
  let omega = still ** 0.25 + inertia;
  for (let n = 0; n < 100; n += 1) {
    const after = omega - (omega ** 4 - still - along * omega) / (4 * omega ** 3 - along);
    if (after >= omega) break;
    omega = after;
  }
  return { omega, push, weight, inertia };
}

function kindOf({ omega, push, weight, inertia }: Turning, coil: number, thread: number): Kind {
  if (coil <= thread) return "none";
  if (push >= weight && push ** 4 >= inertia ** 3 * omega) return "push";
  const ratio = inertia / INERTIA / (weight / WEIGHT);
  if (ratio < HOP[0]) return "weight";
  return ratio <= HOP[1] ? "hop" : "inertia";
}

/** The thread's radius in the coil and the circle's, cm, the turns a second, and the kind of coiling. */
function coilOf(s: Setup, height: number, landing: number) {
  const thread = THICKER * Math.sqrt(s.flow_ml_s / (Math.PI * landing));
  const rates = turning(s, height, thread);
  const coil = s.flow_ml_s / (Math.PI * thread ** 2) / rates.omega;
  return { thread, coil, turns: rates.omega / (2 * Math.PI), kind: kindOf(rates, coil, thread) };
}

/** The page's numbers. */
export function figures(setup: Setup): HoneycoilFigures {
  const s = checked(setup);
  const landing = landingSpeed(s, s.height_cm);
  const { thread, coil, turns, kind } = coilOf(s, s.height_cm, landing);
  return {
    start_cm_s: startSpeed(s),
    landing_cm_s: landing,
    hanging_mm: 20 * Math.sqrt(s.flow_ml_s / (Math.PI * landing)),
    thread_mm: 20 * thread,
    coil_mm: kind === "none" ? null : 20 * coil,
    turns_s: kind === "none" ? null : turns,
    kind,
  };
}

/** The hanging thread from its foot up: the height above the foot, cm, and the thickness, mm. */
export function hanging(s: Setup, landing: number): [number, number][] {
  return climb(s, landing).map(([u, , z]) => [z, 20 * Math.sqrt(s.flow_ml_s / (Math.PI * Math.exp(u)))]);
}

/** The turns a second against the height, cm, none where no coil is possible, with the kind of coiling. */
export function curve(s: Setup): [number, number | null, Kind][] {
  const start = startSpeed(s);
  const [low, high] = HEIGHT_CM.map((height) => Math.log(landingSpeed(s, height) / start - 1));
  return Array.from({ length: POINTS }, (_, n) => {
    const landing = start * (1 + Math.exp(low + ((high - low) * n) / (POINTS - 1)));
    const height = heightOf(s, landing);
    const { turns, kind } = coilOf(s, height, landing);
    return [height, kind === "none" ? null : turns, kind];
  });
}
