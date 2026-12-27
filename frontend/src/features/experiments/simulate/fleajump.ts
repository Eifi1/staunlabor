/**
 * The flea that draws a spring, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/flea_jump.py`, held to it by `simulate.test.ts`: the push with the spring and with
 * muscles alone, the power each would take, and both flights through the air.
 *
 * Why here: the drawings and the figures answer the sliders at once. Closed forms, and two hundred Runge–Kutta steps a flight.
 * Not ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

const G = 9.80665;
const FLEA_MG = 0.7;
const FLEA_MM = 1.8;
const DRAG_PER_M = 2.0235;
const DRAG_MG = 0.4;
const STEPS = 200;

export const SPEED_M_S = [0.5, 2] as const;
export const PUSH_MM = [0.3, 10] as const;
export const LOAD_MS = [10, 500] as const;
export const MUSCLE_W_KG = [60, 500] as const;
export const SHARE = [0.1, 0.3] as const;
export const ANGLE_DEG = [20, 90] as const;
export const MASS_MG = [0.2, 1.5] as const;

/** The engine's `Setup`: the take-off speed with the spring, the push, the time to load the spring, the most power of a kilogram
 *  of muscle, the share of the body that is jumping muscle, the angle, the flea's mass, and whether there is air. */
export interface Setup {
  speed_m_s: number;
  push_mm: number;
  load_ms: number;
  muscle_w_kg: number;
  share: number;
  angle_deg: number;
  mass_mg: number;
  air: boolean;
}

/** The engine's `Flight`: how far and high, m, how long, s, and the way there as time, s, distance and height, m. */
export interface Flight {
  range_m: number;
  height_m: number;
  time_s: number;
  path: [number, number, number][];
}

/** The engine's `FleaFigures`. */
export interface FleaFigures {
  push_ms: number;
  direct_w_kg: number;
  load_w_kg: number;
  loads: boolean;
  muscle_m_s: number;
  muscle_ms: number;
  enough_mm: number;
  spring: Flight;
  muscle: Flight;
  lengths: number;
  height_left: number;
}

type State = [number, number, number, number];

function between(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup(setup: Setup): void {
  between(setup.speed_m_s, SPEED_M_S, "the flea takes off at 0.5 to 2 m/s");
  between(setup.push_mm, PUSH_MM, "the push is 0.3 to 10 mm long");
  between(setup.load_ms, LOAD_MS, "the spring is loaded in 10 to 500 ms");
  between(setup.muscle_w_kg, MUSCLE_W_KG, "muscle gives 60 to 500 W/kg");
  between(setup.share, SHARE, "a tenth to three tenths of the body is jumping muscle");
  between(setup.angle_deg, ANGLE_DEG, "the flea takes off at 20 to 90 degrees");
  between(setup.mass_mg, MASS_MG, "the flea has 0.2 to 1.5 mg");
}

/** `(3φPs)^(1/3)`: the speed after a push of this length at the muscles' greatest power throughout, m/s. */
export function muscleSpeed(setup: Setup, pushMm: number): number {
  return ((3 * setup.share * setup.muscle_w_kg * pushMm) / 1000) ** (1 / 3);
}

function dragPerM(setup: Setup): number {
  return setup.air ? DRAG_PER_M * (DRAG_MG / setup.mass_mg) ** (1 / 3) : 0;
}

/** One step of classical Runge–Kutta for distance, height and the two speeds. */
function step(state: State, drag: number, dt: number): State {
  const slope = (at: State): State => {
    const slowing = drag * Math.hypot(at[2], at[3]);
    return [at[2], at[3], -slowing * at[2], -G - slowing * at[3]];
  };
  const ahead = (by: State, h: number) => state.map((p, i) => p + h * by[i]) as State;
  const a = slope(state);
  const b = slope(ahead(a, dt / 2));
  const c = slope(ahead(b, dt / 2));
  const d = slope(ahead(c, dt));
  return state.map((p, i) => p + (dt / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i])) as State;
}

/** The height where the climb ends within a step: the cubic through both heights and climbing speeds. */
function top(before: State, after: State, dt: number): number {
  const u = before[3] / (before[3] - after[3]);
  const w = 1 - u;
  return w * w * (1 + 2 * u) * before[1] + u * u * (1 + 2 * w) * after[1] + u * w * dt * (w * before[3] - u * after[3]);
}

/** The flight from this take-off speed until it is back on the ground. */
function fly(setup: Setup, speed: number): Flight {
  const drag = dragPerM(setup);
  const angle = (setup.angle_deg * Math.PI) / 180;
  let state: State = [0, 0, speed * Math.cos(angle), speed * Math.sin(angle)];
  const dt = (2 * state[3]) / G / STEPS;
  const path: Flight["path"] = [[0, 0, 0]];
  let height = 0;
  for (let k = 0; k < STEPS; k += 1) {
    const after = step(state, drag, dt);
    if (state[3] > 0 && after[3] <= 0) height = top(state, after, dt);
    // Without air the last step ends on the ground but for rounding: it counts as the landing.
    if (after[1] <= 0 || k === STEPS - 1) {
      const part = Math.min(1, state[1] / (state[1] - after[1]));
      path.push([(k + part) * dt, state[0] + part * (after[0] - state[0]), 0]);
      break;
    }
    path.push([(k + 1) * dt, after[0], after[1]]);
    state = after;
  }
  const [time, range] = path[path.length - 1];
  return { range_m: range, height_m: height, time_s: time, path };
}

/** The engine's `figures`: what the page shows. */
export function figures(setup: Setup): FleaFigures {
  checkSetup(setup);
  const v = setup.speed_m_s;
  const pushS = (2 * setup.push_mm) / 1000 / v;
  const work = (v * v) / 2 / setup.share;
  const alone = muscleSpeed(setup, setup.push_mm);
  const spring = fly(setup, v);
  const climb = v * Math.sin((setup.angle_deg * Math.PI) / 180);
  const lengthM = (FLEA_MM / 1000) * (setup.mass_mg / FLEA_MG) ** (1 / 3);
  const load = work / (setup.load_ms / 1000);
  return {
    push_ms: pushS * 1000,
    direct_w_kg: work / pushS,
    load_w_kg: load,
    loads: load <= setup.muscle_w_kg,
    muscle_m_s: alone,
    muscle_ms: (1.5 * setup.push_mm) / alone,
    enough_mm: (v ** 3 / (3 * setup.share * setup.muscle_w_kg)) * 1000,
    spring,
    muscle: fly(setup, alone),
    lengths: spring.range_m / lengthM,
    height_left: spring.height_m / ((climb * climb) / (2 * G)),
  };
}
