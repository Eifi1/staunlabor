/**
 * The wall that is suddenly gone, in the browser: a port of `backend/staunlabor/domain/experiments/dam_break.py` — Ritter's water behind a dam
 * that vanishes at once, the blunt tip the ground's drag makes of its front, the front, the dip and the water at a pole at any moment, and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the water runs while the reader watches and moves the sliders. Closed forms and a bisection, no time loop. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in Python first.
 */

const G = 9.81;
export const DEPTH_M: readonly [number, number] = [10, 50];
export const DRAG: readonly [number, number] = [0, 0.01];
export const PLACE_M: readonly [number, number] = [20, 200];
export const FIELD_M = 400;
const HALVINGS = 60;

/** The engine's `Setup`: the lake's depth, m, the ground's drag, and the pole's distance from the wall, m. */
export interface Setup {
  depth_m: number;
  drag: number;
  place_m: number;
}

/** The engine's `Moment`. */
export interface Moment {
  front_m: number;
  ideal_front_m: number;
  join_m: number;
  dip_m: number;
  front_m_s: number;
  place_depth_m: number;
  place_m_s: number;
}

/** The engine's `DamFigures`. */
export interface DamFigures {
  wave_m_s: number;
  ideal_front_m_s: number;
  wall_depth_m: number;
  wall_m_s: number;
  flow_m2_s: number;
  arrival_s: number;
  ideal_arrival_s: number;
  end_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds = [
    ["depth_m", s.depth_m, DEPTH_M],
    ["drag", s.drag, DRAG],
    ["place_m", s.place_m, PLACE_M],
  ] as const;
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

const waveMs = (s: Setup) => Math.sqrt(G * s.depth_m);
const endS = (s: Setup) => FIELD_M / (2 * waveMs(s));

function checkTime(s: Setup, t: number): void {
  if (!(t >= 0 && t <= endS(s) * (1 + 1e-12))) throw new Error("t must be a time from the break to the run's end");
}

/** The `v` between 0 and 2 with `(2 − v)³·(½ + ¾·v)^power = short·v²`. */
function halved(short: number, power: number): number {
  let low = 0;
  let high = 2;
  for (let i = 0; i < HALVINGS; i += 1) {
    const v = (low + high) / 2;
    if ((2 - v) ** 3 * (0.5 + 0.75 * v) ** power > short * v * v) low = v;
    else high = v;
  }
  return (low + high) / 2;
}

/** The water's speed in the tip, in units of `c`. */
function tipSpeed(s: Setup, t: number): number {
  return s.drag === 0 || t === 0 ? 2 : halved(24 * s.drag * t * Math.sqrt(G / s.depth_m), 0);
}

const frontSpeed = (v: number) => (3 * v * v + 4 * v + 4) / (2 * (v + 4));

function arrivalS(s: Setup): number {
  const v = s.drag === 0 ? 2 : halved((24 * s.drag * s.place_m) / s.depth_m, 1);
  return s.place_m / ((0.5 + 0.75 * v) * waveMs(s));
}

/** The water's depth `x` m from where the wall stood, `t` s after it went. */
export function depthAt(s: Setup, x: number, t: number): number {
  checkTime(s, t);
  const c = waveMs(s);
  if (x <= -c * t) return s.depth_m;
  const v = tipSpeed(s, t);
  if (x <= (1.5 * v - 1) * c * t) return (s.depth_m / 9) * (2 - x / (c * t)) ** 2;
  const ahead = (0.5 + 0.75 * v) * c * t - x;
  return ahead > 0 ? Math.sqrt(2 * s.drag * v * v * s.depth_m * ahead) : 0;
}

function speedAt(s: Setup, x: number, t: number): number {
  const c = waveMs(s);
  const v = tipSpeed(s, t);
  if (x <= -c * t || x > (0.5 + 0.75 * v) * c * t) return 0;
  return Math.min((2 / 3) * (c + x / t), v * c);
}

export function moment(s: Setup, t: number): Moment {
  checkSetup(s);
  checkTime(s, t);
  const c = waveMs(s);
  const v = tipSpeed(s, t);
  return {
    front_m: (0.5 + 0.75 * v) * c * t,
    ideal_front_m: 2 * c * t,
    join_m: (1.5 * v - 1) * c * t,
    dip_m: -c * t,
    front_m_s: frontSpeed(v) * c,
    place_depth_m: depthAt(s, s.place_m, t),
    place_m_s: speedAt(s, s.place_m, t),
  };
}

export function figures(s: Setup): DamFigures {
  checkSetup(s);
  const c = waveMs(s);
  return {
    wave_m_s: c,
    ideal_front_m_s: 2 * c,
    wall_depth_m: (4 / 9) * s.depth_m,
    wall_m_s: (2 / 3) * c,
    flow_m2_s: (8 / 27) * s.depth_m * c,
    arrival_s: arrivalS(s),
    ideal_arrival_s: s.place_m / (2 * c),
    end_s: endS(s),
  };
}
