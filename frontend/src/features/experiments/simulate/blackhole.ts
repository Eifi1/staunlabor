/**
 * Light past a black hole, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/black_hole_orbits.py` — a ray's path
 * and what becomes of it, how close it came, the dark disc's size and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the ray follows the finger. A change to the model is made in Python
 * first; what it leaves out stands there.
 */

export const GM_SUN = 1.3271244e20;
export const LIGHT_M_S = 299_792_458.0;
export const PARSEC_M = 3.0856775814913673e16;
export const MICROARCSEC = (180 * 3600 * 1e6) / Math.PI;
export const CRITICAL = Math.sqrt(27) / 2;
export const CIRCLE = 1.5;
export const MOST_AIM = 8.0;
export const STEP = 0.01;
export const FAR = 14.0;
export const TURNS = 3;
/** The mass in suns, the distance in parsecs, the measured ring across and its error, microarcseconds. */
export const HOLES = {
  sgra: [4.297e6, 8277.0, 51.8, 2.3],
  m87: [6.2e9, 16.8e6, 42.0, 3.0],
} as const;

export type Hole = keyof typeof HOLES;
type Fate = "away" | "in" | "round";
type Point = [number, number];

/** The engine's `Setup`. */
export interface Setup {
  /** How far from the hole's middle the ray would pass if it ran straight, its radii. */
  aim: number;
  hole: Hole;
}

/** The engine's `Ray`: what becomes of it, by how much it is turned (radians), its path. */
export interface Ray {
  fate: Fate;
  turn: number | null;
  path: Point[];
}

/** The engine's `BlackholeFigures`. */
export interface BlackholeFigures {
  fate: Fate;
  /** By how much the ray is turned, degrees. */
  turn_deg: number | null;
  /** How close it came, the hole's radii. */
  nearest: number | null;
  /** The horizon's radius, million km; the dark disc and the measured ring, microarcseconds across. */
  horizon_gm: number;
  shadow_uas: number;
  ring_uas: number;
  ring_error_uas: number;
}

/** One Runge–Kutta step of `u'' = 1.5u² − u`. */
function step(u: number, v: number, h: number): Point {
  const k1 = (1.5 * u - 1) * u;
  const u2 = u + (h / 2) * v;
  const v2 = v + (h / 2) * k1;
  const k2 = (1.5 * u2 - 1) * u2;
  const u3 = u + (h / 2) * v2;
  const v3 = v + (h / 2) * k2;
  const k3 = (1.5 * u3 - 1) * u3;
  const u4 = u + h * v3;
  const v4 = v + h * k3;
  const k4 = (1.5 * u4 - 1) * u4;
  return [u + (h / 6) * (v + 2 * v2 + 2 * v3 + v4), v + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)];
}

const place = (phi: number, u: number): Point => [-Math.cos(phi) / u, Math.sin(phi) / u];

/** The ray aimed at the edge itself, by its closed form. */
function circling(): Ray {
  const start = 2 * Math.atanh(Math.sqrt(1 / 3));
  const path: Point[] = [];
  const last = Math.round((TURNS * 2 * Math.PI) / STEP);
  for (let i = 1; i <= last; i++) {
    const u = Math.tanh((i * STEP + start) / 2) ** 2 - 1 / 3;
    if (u * FAR >= 1) path.push(place(i * STEP, u));
  }
  return { fate: "round", turn: null, path };
}

/** The path of a ray aimed `aim` beside the hole's middle, and what becomes of it. */
export function ray(aim: number): Ray {
  if (aim === 0) {
    return {
      fate: "in",
      turn: null,
      path: [
        [-FAR, 0],
        [-1, 0],
      ],
    };
  }
  if (Math.abs(aim - CRITICAL) < 1e-9) return circling();
  const h = Math.min(STEP, aim / 50);
  let phi = 0;
  let u = 0;
  let v = 1 / aim;
  const path: Point[] = [];
  for (;;) {
    const was = u;
    [u, v] = step(u, v, h);
    if (u >= 1) {
      path.push(place(phi + (h * (1 - was)) / (u - was), 1));
      return { fate: "in", turn: null, path };
    }
    if (u <= 0) return { fate: "away", turn: phi + (h * was) / (was - u) - Math.PI, path };
    phi += h;
    if (u * FAR >= 1) path.push(place(phi, u));
  }
}

/** How close a ray that gets away comes to the hole's middle. */
function nearest(aim: number): number {
  return ((2 * aim) / Math.sqrt(3)) * Math.cos(Math.acos(-CRITICAL / aim) / 3);
}

function checked({ aim, hole }: Setup): void {
  if (!(aim >= 0 && aim <= MOST_AIM)) throw new Error(`the ray is aimed 0 to ${MOST_AIM} radii from the middle`);
  if (!Object.hasOwn(HOLES, hole)) throw new Error(`the hole is one of ${Object.keys(HOLES).join(", ")}`);
}

/** The page's numbers for one ray and one hole. */
export function figures(setup: Setup): BlackholeFigures {
  checked(setup);
  const { aim } = setup;
  const found = ray(aim);
  const [suns, parsecs, ring, error] = HOLES[setup.hole];
  const horizon = (2 * GM_SUN * suns) / (LIGHT_M_S * LIGHT_M_S);
  const close = { away: () => nearest(aim), round: () => CIRCLE, in: () => null }[found.fate]();
  return {
    fate: found.fate,
    turn_deg: found.turn === null ? null : (found.turn * 180) / Math.PI,
    nearest: close,
    horizon_gm: horizon / 1e9,
    shadow_uas: ((2 * CRITICAL * horizon) / (parsecs * PARSEC_M)) * MICROARCSEC,
    ring_uas: ring,
    ring_error_uas: error,
  };
}
