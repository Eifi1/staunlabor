/**
 * The swing ride, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/swing_ride.py` — the lean at which a
 * swing stays, its circle and speed, the time of a turn, and the forces on a child and a grown-up — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the drawing follows at 60 frames a second. No time loop; the drawing's own clock is the
 * page's. A change to the model is made in Python first.
 */

const G = 9.80665;
/** How often the interval of the angle is halved. */
const HALVINGS = 60;

/** The engine's `Setup`: turns a minute, the hook's distance from the axis, the chain, the two riders with their seats. */
export interface Setup {
  turns_min: number;
  arm_m: number;
  chain_m: number;
  child_kg: number;
  adult_kg: number;
}

/** The engine's `SwingFigures`. */
export interface SwingFigures {
  angle_deg: number;
  circle_m: number;
  speed_kmh: number;
  turn_s: number;
  felt_g: number;
  meet_m: number;
  child_weight_n: number;
  child_inward_n: number;
  child_pull_n: number;
  adult_weight_n: number;
  adult_inward_n: number;
  adult_pull_n: number;
}

const BOUNDS = {
  turns_min: [0, 30],
  arm_m: [0, 20],
  chain_m: [0.5, 20],
  child_kg: [1, 500],
  adult_kg: [1, 500],
} as const;

/** The engine's refusals. */
function checkSetup(s: Setup): void {
  for (const name of ["turns_min", "arm_m", "chain_m", "child_kg", "adult_kg"] as const) {
    const [least, most] = BOUNDS[name];
    if (!(s[name] >= least && s[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** The lean at which a swing stays, radians. No mass is asked for. */
function angleAt(omega: number, armM: number, chainM: number): number {
  let low = 0;
  let high = Math.PI / 2;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    const outwards = omega ** 2 * (armM + chainM * Math.sin(middle)) * Math.cos(middle);
    if (outwards > G * Math.sin(middle)) low = middle;
    else high = middle;
  }
  return low;
}

/** The ride at one setting, its swings settled. */
export function figures(s: Setup): SwingFigures {
  checkSetup(s);
  const omega = (2 * Math.PI * s.turns_min) / 60;
  const angle = angleAt(omega, s.arm_m, s.chain_m);
  const circle = s.arm_m + s.chain_m * Math.sin(angle);
  const child = s.child_kg * G;
  const adult = s.adult_kg * G;
  return {
    angle_deg: (angle * 180) / Math.PI,
    circle_m: circle,
    speed_kmh: 3.6 * omega * circle,
    turn_s: s.turns_min > 0 ? 60 / s.turns_min : 0,
    felt_g: 1 / Math.cos(angle),
    meet_m: angle > 0 ? G / omega ** 2 : 0,
    child_weight_n: child,
    child_inward_n: child * Math.tan(angle),
    child_pull_n: child / Math.cos(angle),
    adult_weight_n: adult,
    adult_inward_n: adult * Math.tan(angle),
    adult_pull_n: adult / Math.cos(angle),
  };
}
