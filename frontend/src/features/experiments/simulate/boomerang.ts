/**
 * The boomerang that comes back, in the browser: a line-for-line port of the engine's
 * `boomerang_flight.py`, held to it by `engine-cases.json` (`simulate.test.ts`). The page asks this
 * file, not a route: every slider step is a whole flight, stepped in a few milliseconds. What the
 * model is, where it comes from and what it leaves out stands in the engine's docstring.
 *
 * Not ported: the engine's `World`, which only its tests change.
 */

export const AIR_KG_M3 = 1.225;
export const GRAVITY_MS2 = 9.80665;
export const RADIUS_M = 0.15;
export const SLOPE = 0.6;
export const DRAG = 0.015;
export const AHEAD = 0.04;
export const HAND_M = 1.7;
export const REACH_M = 2.0;
export const REACH_UP_M = 2.5;
export const AWAY_M = 3.0;
export const STEP_S = 0.005;
export const KEEP = 4;
export const LONGEST_S = 20.0;

export const SPEED_MS = [10, 30] as const;
export const SPIN_REV_S = [10, 30] as const;
export const LEAN_DEG = [0, 90] as const;
export const CLIMB_DEG = [0, 20] as const;
export const MASS_G = [50, 120] as const;
export const LIFT = [0, 0.25] as const;

/** The engine's `Throw`: speed, spin, lean outwards, upwards, mass and lift coefficient. */
export interface Throw {
  speed_ms: number;
  spin_rev_s: number;
  lean_deg: number;
  climb_deg: number;
  mass_g: number;
  lift: number;
}

/** One moment of a flight: ahead of the thrower, to his left and above the ground. */
export interface Moment {
  t_s: number;
  x_m: number;
  y_m: number;
  z_m: number;
  speed_ms: number;
  spin_rev_s: number;
  /** 0 upright, 90 flat with the lifting side up. */
  lean_deg: number;
  /** Which way the axis points, seen from above. */
  axis_x: number;
  axis_y: number;
  lift_n: number;
}

export interface Flight {
  moments: Moment[];
  ended: "caught" | "landed" | "aloft";
  farthest_m: number;
  highest_m: number;
  miss_m: number;
}

export interface BoomerangFigures {
  radius_m: number | null;
  lift_n: number;
  weight_n: number;
  couple_nm: number;
  turn_rad_s: number;
  circle_spin_rev_s: number;
  top_ms: number;
  bottom_ms: number;
  top_share: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Throws what the engine's `Throw` refuses. */
function check(t: Throw): void {
  const bounds = [
    [t.speed_ms, SPEED_MS, "a boomerang is thrown at 10 to 30 m/s"],
    [t.spin_rev_s, SPIN_REV_S, "a boomerang spins 10 to 30 times a second"],
    [t.lean_deg, LEAN_DEG, "a boomerang leans 0 to 90 degrees"],
    [t.climb_deg, CLIMB_DEG, "a boomerang is thrown 0 to 20 degrees upwards"],
    [t.mass_g, MASS_G, "a boomerang weighs 50 to 120 grams"],
    [t.lift, LIFT, "the lift coefficient is 0 to 0.25"],
  ] as const;
  for (const [value, [low, high], words] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new RangeError(words);
  }
}

const inertia = (t: Throw) => ((t.mass_g / 1000) * RADIUS_M ** 2) / 3;

/** The disc's lift, drag, couple and brake: the engine's `loads`. */
function loads(lift: number, u: number, w: number, spin: number) {
  const a = RADIUS_M;
  const tip = a * spin;
  const disc = AIR_KG_M3 * Math.PI * a ** 2;
  return {
    lift_n: disc * ((lift * (u ** 2 + tip ** 2)) / 4 - (SLOPE * tip * w) / 3),
    drag_n: disc * ((DRAG * tip * u) / 3 + (lift * u * w) / 4),
    couple_nm: disc * a * ((lift * tip * u) / 4 - (SLOPE * u * w) / 6),
    brake_nm:
      disc * a * (DRAG * ((u * Math.min(u, tip)) / 6 + tip ** 2 / 5) + (lift * tip * w) / 4 - (SLOPE * w ** 2) / 3),
  };
}

/** Place, velocity, the axis towards the lifting side, and the spin in radians a second. */
function rates(s: readonly number[], t: Throw): number[] {
  const [, , , vx, vy, vz, lx, ly, lz, spin] = s;
  const m = t.mass_g / 1000;
  const j = inertia(t);
  const w = vx * lx + vy * ly + vz * lz;
  let [ex, ey, ez] = [vx - w * lx, vy - w * ly, vz - w * lz];
  const u = Math.sqrt(ex * ex + ey * ey + ez * ez);
  if (u > 0) [ex, ey, ez] = [ex / u, ey / u, ez / u];
  const f = loads(t.lift, u, w, spin);
  const turn = f.couple_nm / (j * spin);
  const over = (AHEAD * RADIUS_M * f.lift_n) / (j * spin);
  return [
    vx,
    vy,
    vz,
    (f.lift_n * lx - f.drag_n * ex) / m,
    (f.lift_n * ly - f.drag_n * ey) / m,
    (f.lift_n * lz - f.drag_n * ez) / m - GRAVITY_MS2,
    over * (ey * lz - ez * ly) - turn * ex,
    over * (ez * lx - ex * lz) - turn * ey,
    over * (ex * ly - ey * lx) - turn * ez,
    -f.brake_nm / j,
  ];
}

function start(t: Throw): number[] {
  const lean = rad(t.lean_deg);
  const climb = rad(t.climb_deg);
  return [
    0,
    0,
    HAND_M,
    t.speed_ms * Math.cos(climb),
    0,
    t.speed_ms * Math.sin(climb),
    -Math.sin(lean) * Math.sin(climb),
    Math.cos(lean),
    Math.sin(lean) * Math.cos(climb),
    2 * Math.PI * t.spin_rev_s,
  ];
}

/** Classical Runge–Kutta over `STEP_S`, the axis brought back to length one. */
function step(s: readonly number[], t: Throw): number[] {
  const along = (k: readonly number[], h: number) => s.map((x, i) => x + h * k[i]);
  const k1 = rates(s, t);
  const k2 = rates(along(k1, STEP_S / 2), t);
  const k3 = rates(along(k2, STEP_S / 2), t);
  const k4 = rates(along(k3, STEP_S), t);
  const n = s.map((x, i) => x + (STEP_S / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  const long = Math.sqrt(n[6] ** 2 + n[7] ** 2 + n[8] ** 2);
  return [...n.slice(0, 6), n[6] / long, n[7] / long, n[8] / long, n[9]];
}

function momentOf(i: number, s: readonly number[], t: Throw): Moment {
  const w = s[3] * s[6] + s[4] * s[7] + s[5] * s[8];
  const all = s[3] ** 2 + s[4] ** 2 + s[5] ** 2;
  return {
    t_s: i * STEP_S,
    x_m: s[0],
    y_m: s[1],
    z_m: Math.max(0, s[2]),
    speed_ms: Math.sqrt(all),
    spin_rev_s: s[9] / (2 * Math.PI),
    lean_deg: (Math.asin(Math.max(-1, Math.min(1, s[8]))) * 180) / Math.PI,
    axis_x: s[6],
    axis_y: s[7],
    lift_n: loads(t.lift, Math.sqrt(Math.max(0, all - w * w)), w, s[9]).lift_n,
  };
}

/** The throw stepped until it is within reach again, on the ground, or 20 s in the air. */
export function flight(t: Throw): Flight {
  check(t);
  let s = start(t);
  const moments = [momentOf(0, s, t)];
  let [farthest, highest, away] = [0, HAND_M, 0];
  let ended: Flight["ended"] = "aloft";
  const last = Math.round(LONGEST_S / STEP_S);
  for (let i = 1; i <= last; i += 1) {
    s = step(s, t);
    away = Math.sqrt(s[0] ** 2 + s[1] ** 2);
    farthest = Math.max(farthest, away);
    highest = Math.max(highest, s[2]);
    if (s[2] <= 0) ended = "landed";
    else if (farthest > AWAY_M && away < REACH_M && s[2] < REACH_UP_M) ended = "caught";
    if (i % KEEP === 0 || ended !== "aloft" || i === last) moments.push(momentOf(i, s, t));
    if (ended !== "aloft") break;
  }
  return { moments, ended, farthest_m: farthest, highest_m: highest, miss_m: away };
}

/** The page's numbers for the throw as it leaves the hand. */
export function figures(t: Throw): BoomerangFigures {
  check(t);
  const spin = 2 * Math.PI * t.spin_rev_s;
  const tip = RADIUS_M * spin;
  const f = loads(t.lift, t.speed_ms, 0, spin);
  return {
    radius_m: t.lift === 0 ? null : (4 * inertia(t)) / (AIR_KG_M3 * t.lift * Math.PI * RADIUS_M ** 4),
    lift_n: f.lift_n,
    weight_n: (t.mass_g / 1000) * GRAVITY_MS2,
    couple_nm: f.couple_nm,
    turn_rad_s: f.couple_nm / (inertia(t) * spin),
    circle_spin_rev_s: (Math.SQRT2 * t.speed_ms) / (2 * Math.PI * RADIUS_M),
    top_ms: t.speed_ms + tip,
    bottom_ms: Math.abs(t.speed_ms - tip),
    top_share: 0.5 + ((8 / (3 * Math.PI)) * t.speed_ms * tip) / (t.speed_ms ** 2 + tip ** 2),
  };
}
