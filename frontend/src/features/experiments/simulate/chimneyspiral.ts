/**
 * The chimney with the spiral, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/vortex_lock_in.py` (the steady swings, the time loop and the page's figures), held to it
 * by `simulate.test.ts`.
 *
 * Why here: the chimney sways at 60 frames a second and the reader moves the wind while it does. A change to the model is made
 * in Python first.
 */

import { rk4 } from "./numerics";

export const DIAMETER_M = 0.5;
const WALL_M = 0.005;
const STEEL_KG_M3 = 7850;
const MASS_KG_M = 80;
const STEEL_BEAT = 1000;
const AIR_KG_M3 = 1.25;
export const STROUHAL = 0.2;
const LIFT = 0.3;
const DRAG = 2;
const COUPLING = 12;
const GROWTH = 0.3;
const BEND_PUSH = 5 / 3;
const BEND_PULL = 3 / 5;
/** The top's sway in diameters and its speed, the wake's `q` and its speed, a second. */
export type State = readonly [number, number, number, number];
/** A vortex street behind a chimney at rest. */
export const CALM: State = [0, 0, 2, 0];
const STEP_S = 0.005;
const HALVINGS = 60;
/** A range narrower than this is none, m/s. */
export const LEAST_BAND_M_S = 0.001;

/** The engine's `Setup`: the wind, the share of the height with a spiral, the steel's damping and the height. */
export interface Setup {
  wind_m_s: number;
  spiral_pct: number;
  decrement: number;
  height_m: number;
}

/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<keyof Setup, [number, number]> = {
  wind_m_s: [1, 4.5],
  spiral_pct: [0, 50],
  decrement: [0.012, 0.1],
  height_m: [16, 25],
};

/** The engine's `ChimneyFigures`. */
export interface ChimneyFigures {
  own_hz: number;
  vortex_hz: number;
  beat_hz: number;
  critical_m_s: number;
  sway_mm: number;
  other_mm: number | null;
  locked: boolean;
  lowest_m_s: number;
  highest_m_s: number;
  push: number;
  scruton: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  for (const name of Object.keys(BOUNDS) as (keyof Setup)[]) {
    const [low, high] = BOUNDS[name];
    const value = setup[name];
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

function ownHz(setup: Setup): number {
  const steel = Math.PI * DIAMETER_M * WALL_M * STEEL_KG_M3;
  return ((STEEL_BEAT * DIAMETER_M) / setup.height_m ** 2) * Math.sqrt(steel / MASS_KG_M);
}

const heaviness = () => MASS_KG_M / (AIR_KG_M3 * DIAMETER_M ** 2);

/** What the part without the spiral still pushes at the top. */
export const pushShare = (spiralPct: number) => (1 - spiralPct / 100) ** 3;

const massNumber = (setup: Setup) =>
  ((BEND_PUSH * LIFT) / (16 * Math.PI ** 2 * STROUHAL ** 2 * heaviness())) * pushShare(setup.spiral_pct);

/** How strongly the top's acceleration drags the wake along. */
const couplingOf = (setup: Setup) => COUPLING * BEND_PULL * (1 - setup.spiral_pct / 100) ** 2;

const dragOf = (setup: Setup, delta: number) =>
  (setup.decrement / Math.PI) * delta + DRAG / (4 * Math.PI * STROUHAL) / heaviness();

/** The roots `W` of the beat's cubic in ascending order, halved between its turning points. */
function beats(setup: Setup, wind: number): number[] {
  const stiff = ((ownHz(setup) * DIAMETER_M) / (STROUHAL * wind)) ** 2;
  const pull = couplingOf(setup) * massNumber(setup);
  const side = dragOf(setup, Math.sqrt(stiff)) ** 2 - 2 * stiff;
  const a = side - 1 + pull;
  const b = stiff * stiff - side - pull * stiff;
  const c = -stiff * stiff;
  const cubic = (w: number) => ((w + a) * w + b) * w + c;
  const last = 1 + Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
  const turn = a * a - 3 * b;
  const turns = turn > 0 ? [(-a - Math.sqrt(turn)) / 3, (-a + Math.sqrt(turn)) / 3] : [];
  const edges = [0, ...turns.filter((w) => w > 0 && w < last), last];
  const found: number[] = [];
  for (let i = 1; i < edges.length; i++) {
    let low = edges[i - 1];
    let high = edges[i];
    const rising = cubic(high) > 0;
    if (cubic(low) > 0 === rising) continue;
    for (let k = 0; k < HALVINGS; k++) {
      const middle = (low + high) / 2;
      if (cubic(middle) > 0 === rising) high = middle;
      else low = middle;
    }
    found.push((low + high) / 2);
  }
  return found;
}

/** Every steady swing in this wind, the widest first: the top's sway in diameters and the beat's `W`. */
function swings(setup: Setup, wind: number): [number, number][] {
  const delta = (ownHz(setup) * DIAMETER_M) / (STROUHAL * wind);
  const mass = massNumber(setup);
  const drag = dragOf(setup, delta);
  return beats(setup, wind)
    .map((w): [number, number] => {
      const size = (delta * delta - w) ** 2 + drag * drag * w;
      const lift = 2 * Math.sqrt(1 + (couplingOf(setup) * mass * drag * w) / (GROWTH * size));
      return [(mass * lift) / Math.sqrt(size), w];
    })
    .sort((one, other) => other[0] - one[0]);
}

/** Whether the widest swing's beat lies nearer to the chimney's own than to the vortices'. */
function isLocked(setup: Setup, wind: number): boolean {
  const stiff = ((ownHz(setup) * DIAMETER_M) / (STROUHAL * wind)) ** 2;
  const beat = swings(setup, wind)[0][1];
  return Math.abs(beat - stiff) <= Math.abs(beat - 1) + 1e-9;
}

/** The wind at which the lock ends between one that has it and one that has not. */
function edge(setup: Setup, inside: number, outside: number): number {
  let [locked, free] = [inside, outside];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (locked + free) / 2;
    if (isLocked(setup, middle)) locked = middle;
    else free = middle;
  }
  return (locked + free) / 2;
}

/** The widest steady swing of the top to either side, mm. */
export const swayMm = (setup: Setup) => 1000 * DIAMETER_M * swings(setup, setup.wind_m_s)[0][0];

/** The page's numbers for `setup`. */
export function figures(setup: Setup): ChimneyFigures {
  checkSetup(setup);
  const own = ownHz(setup);
  const critical = (DIAMETER_M * own) / STROUHAL;
  const vortex = (STROUHAL * setup.wind_m_s) / DIAMETER_M;
  const steady = swings(setup, setup.wind_m_s);
  const lowest = edge(setup, critical, critical / 2);
  const highest = edge(setup, critical, critical * 2);
  return {
    own_hz: own,
    vortex_hz: vortex,
    beat_hz: vortex * Math.sqrt(steady[0][1]),
    critical_m_s: critical,
    sway_mm: swayMm(setup),
    other_mm: steady.length > 1 ? 1000 * DIAMETER_M * steady[steady.length - 1][0] : null,
    locked: highest - lowest > LEAST_BAND_M_S && isLocked(setup, setup.wind_m_s),
    lowest_m_s: lowest,
    highest_m_s: highest,
    push: pushShare(setup.spiral_pct),
    scruton: 2 * setup.decrement * heaviness(),
  };
}

/** The chimney and its wake `seconds` later, stepped by Runge–Kutta. */
export function advance(setup: Setup, state: State, seconds: number): State {
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("time only runs on");
  const own = 2 * Math.PI * ownHz(setup);
  const wake = (2 * Math.PI * STROUHAL * setup.wind_m_s) / DIAMETER_M;
  const drag = dragOf(setup, own / wake) * wake;
  const push = wake * wake * massNumber(setup);
  const coupling = couplingOf(setup);
  const rhs = (_t: number, [y, v, q, r]: readonly number[]) => {
    const a = push * q - drag * v - own * own * y;
    return [v, a, r, coupling * a - GROWTH * wake * (q * q - 1) * r - wake * wake * q];
  };
  const steps = Math.ceil(seconds / STEP_S);
  let now = state;
  for (let i = 0; i < steps; i++) {
    const [y, v, q, r] = rk4(rhs, 0, now, seconds / steps);
    now = [y, v, q, r];
  }
  return now;
}

/** How far the top swings out to either side just now, mm. */
export const reachMm = (setup: Setup, [y, v]: State) =>
  1000 * DIAMETER_M * Math.hypot(y, v / (2 * Math.PI * ownHz(setup)));
