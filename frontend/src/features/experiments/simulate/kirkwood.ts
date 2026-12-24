/**
 * Gaps that Jupiter sweeps: the port of `backend/staunlabor/domain/experiments/kirkwood_gaps.py`,
 * where the model, its sources and what it leaves out are written down.
 *
 * Why here: 121 bodies are carried on fifty years at a time while the reader watches. The run uses only
 * `+ − · /` and square roots, in the engine's order: a chaotic path stays the same path in both only if
 * every step is rounded alike, so an expression here is changed together with the engine's or not at all.
 */

/** The Sun's pull, au³ a year². */
const SUN = 4 * Math.PI * Math.PI;
/** Jupiter's semi-major axis and eccentricity, and its mass in Suns. */
export const JUPITER_AU = 5.202887;
export const JUPITER_E = 0.04838624;
const JUPITER_MASS = 126_712_764.1 / 132_712_440_041.279;
/** Mars's farthest point from the Sun and Jupiter's nearest. */
export const MARS_FAR_AU = 1.52371034 * (1 + 0.0933941);
const JUPITER_NEAR_AU = JUPITER_AU * (1 - JUPITER_E);

/** The test bodies, one every hundredth of an au. */
export const FIRST_HUNDREDTH = 210;
export const LAST_HUNDREDTH = 330;
const STEPS_YEAR = 4;
export const LEAP_YEARS = 50;
export const RUN_YEARS = 10_000;

/** The gaps the page marks: rounds of the asteroid to rounds of Jupiter. */
export const GAPS: readonly (readonly [number, number])[] = [
  [3, 1],
  [5, 2],
  [7, 3],
  [2, 1],
];

/** The bodies counted as round 3:1, in hundredths of an au. */
const GAP_FIRST = 245;
const GAP_LAST = 255;

/** Numbered asteroids by semi-major axis, from 2.00 au in bins of 0.01 au (JPL, 24 December 2026). */
export const COUNTS_FROM = 200;
// prettier-ignore
export const COUNTS: readonly number[] = [
  250, 139, 86, 47, 30, 21, 27, 27, 41, 70,
  124, 214, 376, 633, 985, 1554, 2094, 2650, 3275, 3947,
  4414, 5010, 5528, 5834, 6344, 6460, 7227, 7887, 8464, 8915,
  9416, 9884, 10032, 10227, 10773, 10828, 11091, 10890, 11243, 10748,
  9730, 9728, 8608, 7562, 6785, 5781, 4555, 3485, 2138, 396,
  158, 2561, 5869, 8308, 10051, 11042, 11679, 12762, 12436, 12344,
  12526, 12746, 12671, 12286, 12705, 11275, 11387, 11298, 11179, 10921,
  9083, 10076, 10277, 10191, 10376, 10402, 11269, 10713, 9947, 8431,
  7143, 3872, 388, 2244, 2966, 3818, 5284, 3827, 3048, 2943,
  3201, 3206, 3187, 2969, 2715, 1582, 4475, 5941, 6517, 7030,
  7271, 7315, 6883, 7862, 9250, 9817, 10510, 10107, 11071, 11825,
  11748, 11972, 12058, 11796, 11694, 11555, 12576, 11395, 8933, 7567,
  6241, 4903, 3700, 2618, 1772, 834, 261, 77, 66, 61,
  78, 97, 116, 136, 152, 185, 241, 251, 217, 240,
  251, 224, 277, 270, 220, 182, 151, 97, 82, 90,
];

export type Side = "across" | "same";

export interface Setup {
  start_e: number;
  side: Side;
  mass: number;
  follow_au: number;
}

type State = readonly [x: number, y: number, u: number, v: number];

interface Body {
  x: number;
  y: number;
  u: number;
  v: number;
  e: number;
  top_e: number;
  lost: number | null;
}

export interface Swarm {
  years: number;
  jupiter: State;
  bodies: readonly Body[];
}

/** A body's ellipse at the moment; (`ex`, `ey`) points to its nearest point and is as long as `e`. */
export interface Path {
  a_au: number;
  e: number;
  ex: number;
  ey: number;
}

export interface KirkwoodFigures {
  period_years: number;
  ratio: number;
  meeting_deg: number;
  real: number;
  path: Path;
  near_au: number;
  top_e: number;
  lost_year: number | null;
  lost: number;
  lost_gap: number;
}

function checkSetup(setup: Setup): void {
  const { start_e, side, mass, follow_au } = setup;
  if (!(start_e >= 0 && start_e <= 0.2)) throw new Error("a path starts with an eccentricity from 0 to 0.2");
  if (side !== "across" && side !== "same") {
    throw new Error("the nearest point lies across from Jupiter's or on the same side");
  }
  if (!(mass >= 0 && mass <= 2)) throw new Error("Jupiter has 0 to 2 times its mass");
  bodyOf(follow_au);
}

/** Jupiter's year by Kepler's third law. */
function jupiterYear(): number {
  return Math.sqrt(JUPITER_AU ** 3 / (1 + JUPITER_MASS));
}

/** Where a body goes round `rounds` times to Jupiter's `jupiterRounds`. */
export function resonanceAu(rounds: number, jupiterRounds: number): number {
  return ((jupiterYear() * jupiterRounds) / rounds) ** (2 / 3);
}

/** The number of the body that starts at `aAu`. */
function bodyOf(aAu: number): number {
  const k = Math.round(aAu * 100) - FIRST_HUNDREDTH;
  if (!(k >= 0 && k <= LAST_HUNDREDTH - FIRST_HUNDREDTH) || Math.abs(aAu * 100 - FIRST_HUNDREDTH - k) > 1e-6) {
    throw new Error("the bodies start at every hundredth of an au from 2.10 to 3.30");
  }
  return k;
}

/** Place and velocity at the nearest point, on the x axis on the side of `sign`. */
function atNearest(a: number, e: number, pull: number, sign: number): State {
  const r = a * (1 - e);
  return [sign * r, 0, 0, sign * Math.sqrt((pull * (1 + e)) / r)];
}

/** Every body at its nearest point to the Sun, and Jupiter at its own. */
export function begin(setup: Setup): Swarm {
  checkSetup(setup);
  const sign = setup.side === "across" ? -1 : 1;
  const pull = SUN * (1 + JUPITER_MASS * setup.mass);
  const e = setup.start_e;
  const bodies = Array.from({ length: LAST_HUNDREDTH - FIRST_HUNDREDTH + 1 }, (_, i): Body => {
    const [x, y, u, v] = atNearest((FIRST_HUNDREDTH + i) / 100, e, SUN, sign);
    return { x, y, u, v, e, top_e: e, lost: null };
  });
  return { years: 0, jupiter: atNearest(JUPITER_AU, JUPITER_E, pull, 1), bodies };
}

/** `t` years along the Kepler ellipse, without a sine: Newton's rule for the universal variable `z`. */
function drift([x, y, u, v]: State, pull: number, t: number): State {
  const r0 = Math.sqrt(x * x + y * y);
  const out = x * u + y * v;
  const beta = (2 * pull) / r0 - (u * u + v * v);
  let z = (t / r0) * (1 - (out * t) / (2 * r0 * r0));
  let [g1, g2, g3, r] = [0, 0, 0, r0];
  for (let k = 0; k < 12; k++) {
    const q = beta * z * z;
    const c2 = (1 - (q / 12) * (1 - (q / 30) * (1 - (q / 56) * (1 - (q / 90) * (1 - (q / 132) * (1 - q / 182)))))) / 2;
    const c3 = (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - (q / 156) * (1 - q / 210)))))) / 6;
    g1 = z * (1 - q * c3);
    g2 = z * z * c2;
    g3 = z * z * z * c3;
    r = r0 * (1 - q * c2) + out * g1 + pull * g2;
    const miss = (r0 * g1 + out * g2 + pull * g3 - t) / r;
    z -= miss;
    if (-1e-13 * z <= miss && miss <= 1e-13 * z) break;
  }
  const f = 1 - (pull * g2) / r0;
  const g = t - pull * g3;
  const fd = (-pull * g1) / (r0 * r);
  const gd = 1 - (pull * g2) / r;
  return [f * x + g * u, f * y + g * v, fd * x + gd * u, fd * y + gd * v];
}

/** The ellipse the body would keep to if Jupiter let go now. */
function pathOf({ x, y, u, v }: Pick<Body, "x" | "y" | "u" | "v">): Path {
  const r = Math.sqrt(x * x + y * y);
  const turn = x * v - y * u;
  const ex = (v * turn) / SUN - x / r;
  const ey = (-u * turn) / SUN - y / r;
  const a = 1 / (2 / r - (u * u + v * v) / SUN);
  return { a_au: a, e: Math.sqrt(ex * ex + ey * ey), ex, ey };
}

/** Jupiter through a leap: its place at each kick, what the kick takes off for the Sun's own fall, and
 *  where it stands afterwards. */
function pulls(start: State, mass: number) {
  const dt = 1 / STEPS_YEAR;
  const pull = SUN * (1 + JUPITER_MASS * mass);
  const kick = SUN * JUPITER_MASS * mass * dt;
  const kicks: State[] = [];
  let jupiter = drift(start, pull, dt / 2);
  for (let k = 0; k < LEAP_YEARS * STEPS_YEAR; k++) {
    if (k) jupiter = drift(jupiter, pull, dt);
    const [x, y] = jupiter;
    const r2 = x * x + y * y;
    const whole = kick / (r2 * Math.sqrt(r2));
    kicks.push([x, y, whole * x, whole * y]);
  }
  return { kicks, kick, jupiter: drift(jupiter, pull, dt / 2) };
}

/** One body through a leap. */
function carry(body: Body, kicks: readonly State[], kick: number, year: number): Body {
  const dt = 1 / STEPS_YEAR;
  let at = drift([body.x, body.y, body.u, body.v], SUN, dt / 2);
  for (let k = 0; k < kicks.length; k++) {
    if (k) at = drift(at, SUN, dt);
    const [px, py, sx, sy] = kicks[k];
    const [x, y, u, v] = at;
    const dx = px - x;
    const dy = py - y;
    const d2 = dx * dx + dy * dy;
    const near = kick / (d2 * Math.sqrt(d2));
    at = [x, y, u + (near * dx - sx), v + (near * dy - sy)];
  }
  const [x, y, u, v] = drift(at, SUN, dt / 2);
  const path = pathOf({ x, y, u, v });
  const out = path.a_au * (1 - path.e) <= MARS_FAR_AU || path.a_au * (1 + path.e) >= JUPITER_NEAR_AU;
  return { x, y, u, v, e: path.e, top_e: Math.max(body.top_e, path.e), lost: out ? year : null };
}

/** The swarm `LEAP_YEARS` years on. */
export function leap(swarm: Swarm, mass: number): Swarm {
  const { kicks, kick, jupiter } = pulls(swarm.jupiter, mass);
  const years = swarm.years + LEAP_YEARS;
  return { years, jupiter, bodies: swarm.bodies.map((b) => (b.lost !== null ? b : carry(b, kicks, kick, years))) };
}

/** The page's numbers for the followed body and for all. */
export function figures(setup: Setup, swarm: Swarm): KirkwoodFigures {
  checkSetup(setup);
  const k = bodyOf(setup.follow_au);
  const body = swarm.bodies[k];
  const path = pathOf(body);
  const period = Math.sqrt(setup.follow_au ** 3);
  const ratio = jupiterYear() / period;
  const at = FIRST_HUNDREDTH + k - COUNTS_FROM;
  const out = swarm.bodies.flatMap((b, i) => (b.lost !== null ? [FIRST_HUNDREDTH + i] : []));
  return {
    period_years: period,
    ratio,
    meeting_deg: 360 / (ratio - 1),
    real: COUNTS[at - 1] + COUNTS[at],
    path,
    near_au: path.a_au * (1 - path.e),
    top_e: body.top_e,
    lost_year: body.lost,
    lost: out.length,
    lost_gap: out.filter((i) => GAP_FIRST <= i && i <= GAP_LAST).length,
  };
}
