/**
 * The squeaking chalk, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/chalk_squeak.py` — whether a chalk
 * squeaks, writes in dots or sticks fast, and the line it leaves — held to it
 * by `simulate.test.ts`.
 *
 * Why here: every move of a slider writes a new line, step by step. A change
 * to the model is made in Python first.
 */

const STICK_MU = 0.6;
const SLIDE_MU = 0.4;
const THICK_M = 0.009;
const YOUNG_PA = 12e9;
const DENSITY_KG_M3 = 1250;
const CLAMPED = 0.596864 * Math.PI;
const CHALK_ZETA = 0.01;
const ARM_N_M = 8000;
const ARM_KG = 0.04;
const ARM_ZETA = 0.1;
/** What a hand gives along the chalk before it gives up, N. */
export const GIVE_UP_N = 60;
/** The least of the line that is kept, m, and for how long at least it is written, s. */
export const KEPT_M = 0.15;
export const KEPT_S = 1;
const STEP_S = 5e-5;
const GAP_M = 0.0005;
/** How many places of the tip are kept, evenly in time. */
export const PLACES = 300;

export const ANGLES_DEG: readonly [number, number] = [20, 70];
export const PRESSES_N: readonly [number, number] = [1, 8];
export const SPEEDS_M_S: readonly [number, number] = [0.05, 0.5];
export const FREES_MM: readonly [number, number] = [15, 60];

export type Way = "pushed" | "dragged";
type State = "quiet" | "squeak" | "dots" | "stuck";

/** The engine's `Chalk`: which end leads, its angle to the board, the force towards the board, the hand's speed, and how
 *  much of it sticks out of the fingers. */
export interface Chalk {
  way: Way;
  angle_deg: number;
  press_n: number;
  speed_m_s: number;
  free_mm: number;
}

/** The engine's `Line`, m: where the chalk touched, where it stood still, and the tip's place and height. */
export interface Line {
  touches: [number, number][];
  stops: number[];
  tip: [number, number][];
}

/** The engine's `ChalkFigures`; null where the chalk does not do it. */
export interface ChalkFigures {
  state: State;
  board_n: number | null;
  arm_n: number | null;
  wedge_deg: number;
  own_hz: number;
  limit_m_s: number | null;
  hz: number | null;
  stick_s: number | null;
  slip_s: number | null;
  swing_m: number | null;
  pitch_mm: number | null;
  gap_mm: number | null;
  dots_hz: number | null;
}

function check(c: Chalk): void {
  if (c.way !== "pushed" && c.way !== "dragged") throw new RangeError("the chalk is pushed or dragged");
  const bounds: [string, number, readonly [number, number]][] = [
    ["the angle, degrees,", c.angle_deg, ANGLES_DEG],
    ["the pressing force, N,", c.press_n, PRESSES_N],
    ["the speed, m/s,", c.speed_m_s, SPEEDS_M_S],
    ["the free length, mm,", c.free_mm, FREES_MM],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

/** The chalk's direction from hand to tip: along the board, positive with the movement, and towards it. */
function tilt(c: Chalk): { along: number; down: number } {
  // As Python's `radians`, to the last digit: a long run of hops makes much of a small difference.
  const a = c.angle_deg * (Math.PI / 180);
  return { along: c.way === "pushed" ? Math.cos(a) : -Math.cos(a), down: Math.sin(a) };
}

/** The force on the board while friction `mu` acts; null where the chalk wedges. */
function boardN(c: Chalk, mu: number): number | null {
  const { along, down } = tilt(c);
  const share = 1 - (mu * down) / along;
  return share > 1e-9 ? c.press_n / share : null;
}

/** The force along the chalk that just gets it loose; null where none does. */
function armN(c: Chalk): number | null {
  const board = boardN(c, STICK_MU);
  return board === null ? null : (STICK_MU * board) / Math.abs(tilt(c).along);
}

/** The chalk's speed along the board a step later while it touches: it stays put until the push beats sticking. */
function rubbed(u: number, push: number, board: number): number {
  if (u === 0 && Math.abs(push) <= STICK_MU * board) return 0;
  const way = Math.sign(u !== 0 ? u : push);
  const next = u + (STEP_S * (push - way * SLIDE_MU * board)) / ARM_KG;
  return u !== 0 && next * u <= 0 ? 0 : next;
}

/** The engine's `write`: the line of a chalk that does not wedge, the arm being the spring. */
export function write(c: Chalk): Line {
  check(c);
  const { along, down } = tilt(c);
  const damping = 2 * ARM_ZETA * Math.sqrt(ARM_N_M * ARM_KG);
  const first = Math.round(Math.max(KEPT_M / c.speed_m_s, KEPT_S) / STEP_S);
  const every = first / PLACES;
  let [x, u, y, w] = [0, 0, 0, 0];
  let [origin, since] = [0, 0];
  let [touching, still] = [true, false];
  const line: Line = { touches: [], stops: [], tip: [] };
  for (let i = 0; i < 2 * first; i++) {
    if (i === first) {
      origin = x;
      since = x;
    }
    if (i >= first && line.tip.length < (i - first) / every + 1) line.tip.push([x - origin, y]);
    const ahead = c.speed_m_s * STEP_S * i - x;
    const squeezed = ARM_N_M * (ahead * along + y * down) + damping * ((c.speed_m_s - u) * along + w * down);
    const push = squeezed * along;
    const board = c.press_n + squeezed * down;
    if (touching && board <= 0) {
      touching = false;
      if (i >= first) line.touches.push([since - origin, x - origin]);
    }
    if (!touching) {
      u += (STEP_S * push) / ARM_KG;
      w -= (STEP_S * board) / ARM_KG;
      y += STEP_S * w;
      if (y <= 0 && w < 0) {
        // The board stops the fall at once and rubs meanwhile; without rebound.
        u = Math.sign(u) * Math.max(0, Math.abs(u) + SLIDE_MU * w);
        [y, w, touching, since] = [0, 0, true, x + STEP_S * u];
      }
    } else u = rubbed(u, push, board);
    const nowStill = touching && u === 0;
    if (nowStill && !still && i >= first) line.stops.push(x - origin);
    still = nowStill;
    x += STEP_S * u;
  }
  if (touching) line.touches.push([since - origin, x - origin]);
  return line;
}

/** The mean distance from gap to gap and the mean gap, m, where at least two gaps can be seen. */
function dotsOf(c: Chalk): { pitch: number; gap: number } | null {
  const pieces = write(c).touches;
  const gaps = pieces
    .slice(1)
    .map(([from], i): [number, number] => [pieces[i][1], from])
    .filter(([a, b]) => b - a >= GAP_M);
  if (gaps.length < 2) return null;
  return {
    pitch: (gaps[gaps.length - 1][0] - gaps[0][0]) / (gaps.length - 1),
    gap: gaps.reduce((sum, [a, b]) => sum + b - a, 0) / gaps.length,
  };
}

/** The engine's `figures`: the page's numbers for one way of holding the chalk. */
export function figures(c: Chalk): ChalkFigures {
  check(c);
  const free = c.free_mm / 1000;
  const omega = (CLAMPED ** 2 * (THICK_M / 4) * Math.sqrt(YOUNG_PA / DENSITY_KG_M3)) / free ** 2;
  // The clamped beam's lowest swing, seen at its tip, has a quarter of its mass.
  const mass = (((DENSITY_KG_M3 * Math.PI * THICK_M ** 2) / 4) * free) / 4;
  const arm = armN(c);
  const board = boardN(c, SLIDE_MU);
  const stuck = arm === null || arm > GIVE_UP_N;
  const dots = stuck ? null : dotsOf(c);
  const drop = board === null ? 0 : (STICK_MU - SLIDE_MU) * board;
  const limit = drop / (Math.sqrt(4 * Math.PI * CHALK_ZETA) * mass * omega);
  const squeaks = !stuck && dots === null && c.speed_m_s < limit;
  const stick = (2 * drop) / (mass * omega ** 2 * c.speed_m_s);
  const slip = (2 * (Math.PI - Math.atan(drop / (c.speed_m_s * mass * omega)))) / omega;
  const slides = !stuck && dots === null;
  return {
    state: stuck ? "stuck" : dots ? "dots" : squeaks ? "squeak" : "quiet",
    board_n: slides ? board : null,
    arm_n: arm,
    wedge_deg: 90 - (Math.atan(STICK_MU) * 180) / Math.PI,
    own_hz: omega / (2 * Math.PI),
    limit_m_s: slides ? limit : null,
    hz: squeaks ? 1 / (stick + slip) : null,
    stick_s: squeaks ? stick : null,
    slip_s: squeaks ? slip : null,
    swing_m: squeaks ? Math.hypot(drop / (mass * omega ** 2), c.speed_m_s / omega) : null,
    pitch_mm: dots && 1000 * dots.pitch,
    gap_mm: dots && 1000 * dots.gap,
    dots_hz: dots && c.speed_m_s / dots.pitch,
  };
}
