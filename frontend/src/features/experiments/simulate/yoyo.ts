/**
 * The reel pulled by its thread, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pulled_reel.py` (which way it goes, the
 * angle at which it turns round, the pull from which its rims slip, its
 * acceleration and spin, its time and speed over the page's 40 cm, the way per
 * thread drawn and where the thread's line meets the floor), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the thread and the reel follows at once. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export const RIM_M = 0.1;
export const MASS_KG = 1.0;
export const INERTIA = 0.5;
export const G = 9.81;
export const ANGLE_DEG = [0.0, 90.0] as const;
export const HUB_M = [0.01, 0.09] as const;
export const PULL_N = [0.5, 8.0] as const;
export const GRIP = [0.1, 1.0] as const;
export const REACH_M = 0.4;
export const NAUGHT = 1e-9;

/** The engine's `Setup`: the thread's angle, degrees; the hub's radius, m; the pull, N; the friction. */
export interface Setup {
  angle_deg: number;
  hub_m: number;
  pull_n: number;
  grip: number;
}

/** The engine's `YoyoFigures`. */
export interface YoyoFigures {
  way: "toward" | "away" | "still";
  slips: boolean;
  turning_deg: number;
  slip_pull_n: number;
  accel_m_s2: number;
  spin_rad_s2: number;
  reach_s: number | null;
  end_m_s: number | null;
  per_pull: number | null;
  meets_m: number | null;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const within = (x: number, [lowest, highest]: readonly [number, number]) => x >= lowest && x <= highest;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.angle_deg, ANGLE_DEG)) {
    throw new Error("the thread is pulled between flat and straight up, 0 to 90 degrees");
  }
  if (!within(s.hub_m, HUB_M)) throw new Error("the hub is 1 to 9 cm in radius");
  if (!within(s.pull_n, PULL_N)) throw new Error("the hand pulls with 0.5 to 8 newtons");
  if (!within(s.grip, GRIP)) throw new Error("the friction coefficient is 0.1 to 1");
}

export function turningDeg(hubM: number): number {
  return (Math.acos(hubM / RIM_M) * 180) / Math.PI;
}

function slipPullN(s: Setup): number {
  const angle = radians(s.angle_deg);
  const held = (INERTIA * Math.cos(angle) + s.hub_m / RIM_M) / (1 + INERTIA);
  return (s.grip * MASS_KG * G) / (held + s.grip * Math.sin(angle));
}

function meetsM(s: Setup): number | null {
  if (s.angle_deg === 0) return null;
  const angle = radians(s.angle_deg);
  const lever = s.hub_m / RIM_M - Math.cos(angle);
  return Math.abs(lever) < NAUGHT ? 0 : (RIM_M * lever) / Math.sin(angle);
}

export function figures(s: Setup): YoyoFigures {
  checkSetup(s);
  const angle = radians(s.angle_deg);
  const lever = Math.cos(angle) - s.hub_m / RIM_M;
  const limit = slipPullN(s);
  const slips = s.pull_n > limit;
  let accel: number;
  let spin: number;
  if (slips) {
    const friction = s.grip * (MASS_KG * G - s.pull_n * Math.sin(angle));
    accel = (s.pull_n * Math.cos(angle) - friction) / MASS_KG;
    spin = (s.pull_n * s.hub_m - friction * RIM_M) / (INERTIA * MASS_KG * RIM_M ** 2);
  } else {
    accel = Math.abs(lever) < NAUGHT ? 0 : (s.pull_n * lever) / ((1 + INERTIA) * MASS_KG);
    spin = accel === 0 ? 0 : -accel / RIM_M;
  }
  const still = Math.abs(accel) < NAUGHT;
  return {
    way: still ? "still" : accel > 0 ? "toward" : "away",
    slips,
    turning_deg: turningDeg(s.hub_m),
    slip_pull_n: limit,
    accel_m_s2: accel,
    spin_rad_s2: spin,
    reach_s: still ? null : Math.sqrt((2 * REACH_M) / Math.abs(accel)),
    end_m_s: still ? null : Math.sqrt(2 * REACH_M * Math.abs(accel)),
    per_pull: still || slips ? null : 1 / lever,
    meets_m: meetsM(s),
  };
}
