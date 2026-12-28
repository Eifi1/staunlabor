/**
 * The hoop that comes back, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/backspin_hoop.py` — what
 * comes of the throw, and the body at any moment — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and throws, and the drawing and the charts follow at once. Closed forms, no time loop. Not
 * ported: the exhibit's throw, which the page takes from the defaults. A change to the model is made in Python first.
 */

/** The body's radius, m. */
export const RADIUS_M = 0.4;
const G = 9.80665;

/** The engine's `Throw`: the speed forwards, m/s, the turns backwards per second, the friction, the moment of inertia over `m·R²`. */
export interface Throw {
  speed_m_s: number;
  spin_per_s: number;
  friction: number;
  inertia: number;
}

/** The engine's `Outcome`; the last three are null if it does not come back or was not thrown. */
export interface Outcome {
  rim_m_s: number;
  grips_s: number;
  grips_m: number;
  roll_m_s: number;
  needed_per_s: number;
  out_m: number | null;
  home_s: number | null;
  home_m_s: number | null;
}

/** The engine's `Moment`. */
export interface Moment {
  x_m: number;
  speed_m_s: number;
  rim_m_s: number;
  turns: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(d: Throw): void {
  within("speed_m_s", d.speed_m_s, 0, 5);
  within("spin_per_s", d.spin_per_s, 0, 5);
  within("friction", d.friction, 0.1, 0.6);
  within("inertia", d.inertia, 0.4, 1);
}

/** The page's numbers for `d`. */
export function outcome(d: Throw): Outcome {
  checkThrow(d);
  const v = d.speed_m_s;
  const k = d.inertia;
  const rim = 2 * Math.PI * RADIUS_M * d.spin_per_s;
  const slows = d.friction * G;
  const gripsS = (v + rim) / (slows * (1 + 1 / k));
  const gripsM = v * gripsS - (slows * gripsS ** 2) / 2;
  const roll = (v - k * rim) / (1 + k);
  const returns = roll < 0 && v > 0;
  // Spun hard enough, it is home before it has stopped slipping: then as fast as it was thrown.
  const slipsHome = gripsM <= 0;
  return {
    rim_m_s: rim,
    grips_s: gripsS,
    grips_m: gripsM,
    roll_m_s: roll,
    needed_per_s: v / (k * 2 * Math.PI * RADIUS_M),
    out_m: returns ? v ** 2 / (2 * slows) : null,
    home_s: returns ? (slipsHome ? (2 * v) / slows : gripsS - gripsM / roll) : null,
    home_m_s: returns ? (slipsHome ? -v : roll) : null,
  };
}

/** The body `tS` seconds after the throw; it rolls on for ever, past the place of the throw too. */
export function moment(d: Throw, tS: number): Moment {
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("t_s must be nought or more");
  const end = outcome(d);
  const slips = Math.min(tS, end.grips_s);
  const rolls = tS - slips;
  const slows = d.friction * G;
  const rim = end.rim_m_s - (slows / d.inertia) * slips;
  const way = ((end.rim_m_s + rim) / 2) * slips - end.roll_m_s * rolls;
  return {
    x_m: d.speed_m_s * slips - (slows * slips ** 2) / 2 + end.roll_m_s * rolls,
    speed_m_s: d.speed_m_s - slows * slips,
    rim_m_s: rim,
    turns: way / (2 * Math.PI * RADIUS_M),
  };
}
