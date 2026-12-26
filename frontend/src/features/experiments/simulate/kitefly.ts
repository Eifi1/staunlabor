/**
 * A kite on its line, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/kite_equilibrium.py` — the
 * balance of lift, drag, weight and the line's pull, and the way there in small steps — held to it by `simulate.test.ts`.
 *
 * Why here: the wind, the kite and the hand on the reel change while the kite flies, and the picture answers at 60 frames a second. A
 * change to the model is made in Python first.
 */

const GRAVITY = 9.80665;
const AIR_KG_M3 = 1.229;
const AREA_M2 = 0.5;
const ASPECT = 2;
const PLATE_DRAG = 1.28;
const SPREAD = 0.7;
const LINE_N_M = 200;
const LINE_N_S_M = 4;
export const LINE_M = [10, 60] as const;
export const STEP_S = 0.005;
export const WIND_M_S = [1, 12] as const;
export const TILT_DEG = [5, 20] as const;
export const MASS_KG = [0.05, 0.5] as const;
export const REEL_M_S = [0.5, 2] as const;

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Setup`: the wind, how steeply the kite stands to it, its mass, and the hand's pace on the line. */
export interface Setup {
  wind_m_s: number;
  tilt_deg: number;
  mass_kg: number;
  reel_m_s: number;
}

/** The engine's `KiteflyFigures`: the kite at rest in this wind. */
export interface KiteflyFigures {
  lift_n: number;
  drag_n: number;
  weight_n: number;
  flies: boolean;
  angle_deg: number;
  pull_n: number;
  limit_deg: number;
  least_wind_m_s: number;
}

/** The engine's `State`: where the kite is, seen from the hand, how it moves, and the line that is out. */
export interface State {
  x_m: number;
  y_m: number;
  vx_m_s: number;
  vy_m_s: number;
  line_m: number;
}

/** The engine's `Moment`: the wind the kite feels, the forces and the line's angle at one moment. */
export interface Moment {
  felt_m_s: number;
  felt_deg: number;
  lift_n: number;
  drag_n: number;
  pull_n: number;
  angle_deg: number;
}

type Rates = readonly [number, number, number, number];

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (!within(setup.wind_m_s, WIND_M_S)) throw new Error("a wind of 1 to 12 m/s");
  if (!within(setup.tilt_deg, TILT_DEG)) throw new Error("a tilt of 5 to 20 degrees");
  if (!within(setup.mass_kg, MASS_KG)) throw new Error("a kite of 50 to 500 g");
  if (!within(setup.reel_m_s, REEL_M_S)) throw new Error("a reel of 0.5 to 2 m/s");
}

/** Lift and drag of the plate at `tiltDeg`. */
function coefficients(tiltDeg: number): readonly [number, number] {
  const tilt = radians(tiltDeg);
  const short = 2 / ASPECT;
  const lift = (2 * Math.PI * tilt) / (Math.sqrt(1 + short ** 2) + short);
  return [lift, PLATE_DRAG * Math.sin(tilt) + lift ** 2 / (SPREAD * Math.PI * ASPECT)];
}

/** The balance: `tan β = (L − W)/D`. */
export function figures(setup: Setup): KiteflyFigures {
  check(setup);
  const [liftC, dragC] = coefficients(setup.tilt_deg);
  const push = (AIR_KG_M3 / 2) * setup.wind_m_s ** 2 * AREA_M2;
  const lift = push * liftC;
  const drag = push * dragC;
  const weight = setup.mass_kg * GRAVITY;
  const spare = Math.max(0, lift - weight);
  return {
    lift_n: lift,
    drag_n: drag,
    weight_n: weight,
    flies: lift > weight,
    angle_deg: degrees(Math.atan2(spare, drag)),
    pull_n: Math.hypot(spare, drag),
    limit_deg: degrees(Math.atan2(liftC, dragC)),
    least_wind_m_s: Math.sqrt((2 * weight) / (AIR_KG_M3 * AREA_M2 * liftC)),
  };
}

/** The kite where it stays, the line stretched by its own pull. */
export function atRest(setup: Setup, lineM: number): State {
  const f = figures(setup);
  const far = lineM + f.pull_n / LINE_N_M;
  const angle = radians(f.angle_deg);
  return { x_m: far * Math.cos(angle), y_m: far * Math.sin(angle), vx_m_s: 0, vy_m_s: 0, line_m: lineM };
}

/** The kite let go at the end of a line just taut. */
export function letGo(lineM: number, angleDeg: number): State {
  const angle = radians(angleDeg);
  return { x_m: lineM * Math.cos(angle), y_m: lineM * Math.sin(angle), vx_m_s: 0, vy_m_s: 0, line_m: lineM };
}

/** The forces at `state` while the line grows by `reelMS` (below naught: is pulled in). */
export function moment(setup: Setup, state: State, reelMS: number): Moment {
  const [liftC, dragC] = coefficients(setup.tilt_deg);
  const along = setup.wind_m_s - state.vx_m_s;
  const up = -state.vy_m_s;
  const felt = Math.hypot(along, up);
  const push = (AIR_KG_M3 / 2) * felt ** 2 * AREA_M2;
  const far = Math.max(1e-9, Math.hypot(state.x_m, state.y_m));
  const away = (state.x_m * state.vx_m_s + state.y_m * state.vy_m_s) / far;
  const stretch = far - state.line_m;
  return {
    felt_m_s: felt,
    felt_deg: degrees(Math.atan2(up, along)),
    lift_n: push * liftC,
    drag_n: push * dragC,
    pull_n: stretch > 0 ? Math.max(0, LINE_N_M * stretch + LINE_N_S_M * (away - reelMS)) : 0,
    angle_deg: degrees(Math.atan2(state.y_m, state.x_m)),
  };
}

/** How fast place and speed change: Newton's law with the four forces. */
function ratesOf(setup: Setup, state: State, reelMS: number): Rates {
  const now = moment(setup, state, reelMS);
  const felt = radians(now.felt_deg);
  const line = radians(now.angle_deg);
  const fx = now.drag_n * Math.cos(felt) - now.lift_n * Math.sin(felt) - now.pull_n * Math.cos(line);
  const fy = now.drag_n * Math.sin(felt) + now.lift_n * Math.cos(felt) - now.pull_n * Math.sin(line);
  return [state.vx_m_s, state.vy_m_s, fx / setup.mass_kg, fy / setup.mass_kg - GRAVITY];
}

/** One Runge-Kutta step; the reel stops at its ends, and the ground stops the kite. */
function step(setup: Setup, state: State, reelMS: number): State {
  const line = Math.min(LINE_M[1], Math.max(LINE_M[0], state.line_m + reelMS * STEP_S));
  const reel = (line - state.line_m) / STEP_S;
  const shifted = (rates: Rates, by: number): State => ({
    x_m: state.x_m + by * rates[0],
    y_m: state.y_m + by * rates[1],
    vx_m_s: state.vx_m_s + by * rates[2],
    vy_m_s: state.vy_m_s + by * rates[3],
    line_m: state.line_m + by * reel,
  });
  const a = ratesOf(setup, state, reel);
  const b = ratesOf(setup, shifted(a, STEP_S / 2), reel);
  const c = ratesOf(setup, shifted(b, STEP_S / 2), reel);
  const d = ratesOf(setup, shifted(c, STEP_S), reel);
  const mean = (k: 0 | 1 | 2 | 3) => (a[k] + 2 * b[k] + 2 * c[k] + d[k]) / 6;
  const x = state.x_m + STEP_S * mean(0);
  const y = state.y_m + STEP_S * mean(1);
  const vx = state.vx_m_s + STEP_S * mean(2);
  const vy = state.vy_m_s + STEP_S * mean(3);
  if (y > 0) return { x_m: x, y_m: y, vx_m_s: vx, vy_m_s: vy, line_m: line };
  return { x_m: x, y_m: 0, vx_m_s: vx, vy_m_s: Math.max(0, vy), line_m: line };
}

/** `steps` steps on, the line growing by `reelMS` all the while. */
export function advance(setup: Setup, state: State, reelMS: number, steps: number): State {
  if (Math.abs(reelMS) > REEL_M_S[1] || steps < 0) {
    throw new Error("the reel turns at 2 m/s at most, and time runs forward");
  }
  let now = state;
  for (let k = 0; k < steps; k++) now = step(setup, now, reelMS);
  return now;
}
