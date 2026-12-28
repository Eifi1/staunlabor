/**
 * The magnetic pendulum, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/magnet_pendulum.py` — which magnet
 * catches a ball, its whole way, its place at any time, the page's figures and how often a start's precision suffices — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the map asks some ten thousand starts, and the balls move at 60 frames a second. Only sums, products, quotients and square
 * roots are used on the way, in the engine's order, so every bit is the engine's although the motion is chaotic: do not reorder a sum.
 * A change to the model is made in Python first.
 */

const SPACING_M = 0.1;
const LENGTH_M = 2.0;
const G = 9.81;
const OMEGA = 0.5;
const TAU_S = OMEGA * Math.sqrt(LENGTH_M / G);
/** A unit of length, cm. */
export const CM = 100 * SPACING_M;

const REACH = 1 / Math.sqrt(3);
/** The magnets A, B and C, in units of their distance. */
export const MAGNETS: readonly (readonly [number, number])[] = [
  [REACH, 0],
  [-REACH / 2, -0.5],
  [-REACH / 2, 0.5],
];

const STEP = 0.08;
const LONGEST = 400;
const REST = 0.01;
const SETTLED = 1e-4;
const STILL = 1e-8;
const MARGIN = 1e-9;
const PARTED_CM = 2;

export const STARTS = 400;
/** Half the width of the square the precision's starts lie in, cm. */
export const SQUARE_CM = 20;
const SPREAD = [0.7548776662466927, 0.5698402909980532] as const;
/** The precisions the page compares, mm. */
export const NUDGES_MM: readonly number[] = [10, 1, 0.1, 0.01];

/** The engine's `Setup`: where the ball is let go, cm; the friction α; the height over the magnets, cm; the second ball's shift, mm. */
export interface Setup {
  x_cm: number;
  y_cm: number;
  damping: number;
  height_cm: number;
  nudge_mm: number;
}

/** The engine's `Moment`. */
interface Moment {
  t_s: number;
  x_cm: number;
  y_cm: number;
  vx_cm_s: number;
  vy_cm_s: number;
}

/** The engine's `Path`: the magnets as 0, 1, 2 for A, B, C. */
export interface Path {
  moments: readonly Moment[];
  winner: number | null;
  caught_s: number | null;
  rest_s: number | null;
  settled_s: number | null;
  changes: number;
}

/** The engine's `Figures`. */
export interface MagnetpendulumFigures {
  winner: number | null;
  twin: number | null;
  caught_s: number | null;
  twin_caught_s: number | null;
  rest_s: number | null;
  settled_s: number | null;
  rest_cm: number;
  changes: number;
  parted_s: number | null;
  half_s: number | null;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("x_cm", s.x_cm, -40, 40);
  within("y_cm", s.y_cm, -40, 40);
  within("damping", s.damping, 0.15, 0.4);
  within("height_cm", s.height_cm, 2.5, 3.5);
  within("nudge_mm", s.nudge_mm, 0.01, 10);
}

type Triple = readonly [number, number, number];

/** The ball's acceleration, and its squared distance to the nearest magnet. */
function pulls(x: number, y: number, u: number, v: number, alpha: number, d2: number): Triple {
  let ax = -OMEGA * OMEGA * x - alpha * u;
  let ay = -OMEGA * OMEGA * y - alpha * v;
  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 3; i++) {
    const a = MAGNETS[i][0] - x;
    const b = MAGNETS[i][1] - y;
    const q = a * a + b * b + d2;
    const c = 1 / (q * Math.sqrt(q));
    ax += a * c;
    ay += b * c;
    if (q < nearest) nearest = q;
  }
  return [ax, ay, nearest];
}

/** One Runge-Kutta step from the accelerations `first`: the new place and speed, and the step's length. */
function step(
  x: number,
  y: number,
  u: number,
  v: number,
  alpha: number,
  d2: number,
  first: Triple,
): readonly [number, number, number, number, number] {
  const a1 = first[0];
  const b1 = first[1];
  const h = STEP * Math.sqrt(first[2]);
  const k = h / 2;
  const u2 = u + k * a1;
  const v2 = v + k * b1;
  const p2 = pulls(x + k * u, y + k * v, u2, v2, alpha, d2);
  const a2 = p2[0];
  const b2 = p2[1];
  const u3 = u + k * a2;
  const v3 = v + k * b2;
  const p3 = pulls(x + k * u2, y + k * v2, u3, v3, alpha, d2);
  const a3 = p3[0];
  const b3 = p3[1];
  const u4 = u + h * a3;
  const v4 = v + h * b3;
  const p4 = pulls(x + h * u3, y + h * v3, u4, v4, alpha, d2);
  const a4 = p4[0];
  const b4 = p4[1];
  const s = h / 6;
  return [
    x + s * (u + 2 * u2 + 2 * u3 + u4),
    y + s * (v + 2 * v2 + 2 * v3 + v4),
    u + s * (a1 + 2 * a2 + 2 * a3 + a4),
    v + s * (b1 + 2 * b2 + 2 * b3 + b4),
    h,
  ];
}

/** The ball's energy: of its motion, of its height on the string's arc and in the three magnets' pull. */
function energy(x: number, y: number, u: number, v: number, d2: number): number {
  let e = 0.5 * (u * u + v * v) + 0.5 * OMEGA * OMEGA * (x * x + y * y);
  for (let i = 0; i < 3; i++) {
    const a = MAGNETS[i][0] - x;
    const b = MAGNETS[i][1] - y;
    e -= 1 / Math.sqrt(a * a + b * b + d2);
  }
  return e;
}

/** Where on the line through the middle and magnet A the pulls cancel, between `from` and `to`: by halving. */
function balance(from: number, to: number, d2: number): number {
  let [low, high] = [from, to];
  const rising = pulls(low, 0, 0, 0, 0, d2)[0] > 0;
  for (let n = 0; n < 60; n++) {
    const mid = 0.5 * (low + high);
    if (pulls(mid, 0, 0, 0, 0, d2)[0] > 0 === rising) low = mid;
    else high = mid;
  }
  return 0.5 * (low + high);
}

/** How far from the middle the ball comes to rest. */
const restOf = (d2: number) => balance(0.2, 1, d2);

/** The energy on the pass between two magnets: under it, a ball stays with its magnet. */
const barrier = (d2: number) => energy(balance(-REACH / 2, -1e-3, d2), 0, 0, 0, d2);

function nearestOf(x: number, y: number): number {
  let best = 0;
  let least = Number.POSITIVE_INFINITY;
  MAGNETS.forEach(([mx, my], i) => {
    const q = (mx - x) * (mx - x) + (my - y) * (my - y);
    if (q < least) [best, least] = [i, q];
  });
  return best;
}

const stays = (u: number, v: number, a: number, b: number) =>
  u * u + v * v < STILL * STILL && a * a + b * b < STILL * STILL;

/** The magnet that catches a ball let go at rest at `(x, y)`, all in the paper's units; null where it stays between. */
export function winner(x0: number, y0: number, damping: number, height: number): number | null {
  const d2 = height * height;
  const under = barrier(d2) - MARGIN;
  let [x, y, u, v, t] = [x0, y0, 0, 0, 0];
  while (t < LONGEST) {
    const first = pulls(x, y, u, v, damping, d2);
    if (energy(x, y, u, v, d2) < under) return nearestOf(x, y);
    if (stays(u, v, first[0], first[1])) return null;
    // By index: taking the five apart by a pattern takes twice as long, and the map asks for ten thousand balls.
    const next = step(x, y, u, v, damping, d2, first);
    x = next[0];
    y = next[1];
    u = next[2];
    v = next[3];
    t += next[4];
  }
  return null;
}

/** The whole way of a ball let go at rest, until it has settled or stays between the magnets. */
function path(x_cm: number, y_cm: number, damping: number, height_cm: number): Path {
  const d2 = (height_cm / CM) * (height_cm / CM);
  const under = barrier(d2) - MARGIN;
  const away = restOf(d2);
  const places = MAGNETS.map(([mx, my]) => [(away * mx) / REACH, (away * my) / REACH]);
  let [x, y, u, v, t, h] = [x_cm / CM, y_cm / CM, 0, 0, 0, 0];
  const speed = CM / TAU_S;
  const moments: Moment[] = [];
  let caught: number | null = null;
  let caught_s: number | null = null;
  let rest_s: number | null = null;
  let settled_s: number | null = null;
  let changes = 0;
  let near = nearestOf(x, y);
  while (t < LONGEST) {
    moments.push({ t_s: t * TAU_S, x_cm: x * CM, y_cm: y * CM, vx_cm_s: u * speed, vy_cm_s: v * speed });
    const first = pulls(x, y, u, v, damping, d2);
    if (caught === null) {
      const now = nearestOf(x, y);
      if (now !== near) changes += 1;
      near = now;
      if (energy(x, y, u, v, d2) < under) [caught, caught_s] = [now, t * TAU_S];
      else if (stays(u, v, first[0], first[1])) break;
    }
    if (caught !== null) {
      const a = x - places[caught][0];
      const b = y - places[caught][1];
      const off = a * a + b * b + u * u + v * v;
      if (rest_s === null && off < REST * REST) rest_s = t * TAU_S;
      if (off < SETTLED * SETTLED) {
        settled_s = t * TAU_S;
        break;
      }
    }
    [x, y, u, v, h] = step(x, y, u, v, damping, d2, first);
    t += h;
  }
  return { moments, winner: caught, caught_s, rest_s, settled_s, changes };
}

/** The two balls: the first, and the one let go `nudge_mm` to its right. */
export function run(s: Setup): readonly [Path, Path] {
  checkSetup(s);
  return [path(s.x_cm, s.y_cm, s.damping, s.height_cm), path(s.x_cm + s.nudge_mm / 10, s.y_cm, s.damping, s.height_cm)];
}

/** The ball at any time, between two steps by the cubic through their places and speeds; held at both ends. */
export function at(p: Path, t_s: number): Moment {
  if (!Number.isFinite(t_s)) throw new Error("t_s must be a number");
  const m = p.moments;
  let [i, end] = [0, m.length];
  while (i < end) {
    const mid = (i + end) >> 1;
    if (t_s < m[mid].t_s) end = mid;
    else i = mid + 1;
  }
  if (i === 0) return m[0];
  if (i === m.length) return m[m.length - 1];
  const [a, b] = [m[i - 1], m[i]];
  const h = b.t_s - a.t_s;
  const k = (t_s - a.t_s) / h;
  const r = 1 - k;
  const p0 = r * r * (1 + 2 * k);
  const p1 = k * k * (3 - 2 * k);
  const q0 = k * r * r * h;
  const q1 = -k * k * r * h;
  return {
    t_s,
    x_cm: p0 * a.x_cm + p1 * b.x_cm + q0 * a.vx_cm_s + q1 * b.vx_cm_s,
    y_cm: p0 * a.y_cm + p1 * b.y_cm + q0 * a.vy_cm_s + q1 * b.vy_cm_s,
    vx_cm_s: r * a.vx_cm_s + k * b.vx_cm_s,
    vy_cm_s: r * a.vy_cm_s + k * b.vy_cm_s,
  };
}

const endOf = (p: Path) => p.moments[p.moments.length - 1];

function partedS(one: Path, other: Path): number | null {
  const clock = endOf(one).t_s >= endOf(other).t_s ? one : other;
  for (const { t_s } of clock.moments) {
    const [a, b] = [at(one, t_s), at(other, t_s)];
    const [x, y] = [a.x_cm - b.x_cm, a.y_cm - b.y_cm];
    if (x * x + y * y > PARTED_CM * PARTED_CM) return t_s;
  }
  return null;
}

/** How long the energy left over takes to halve, from `REST` to the end: from its first and last value there. */
function halfS(p: Path, height_cm: number): number | null {
  if (p.rest_s === null || p.settled_s === null) return null;
  const d2 = (height_cm / CM) * (height_cm / CM);
  const least = energy(restOf(d2), 0, 0, 0, d2);
  const speed = CM / TAU_S;
  const left = (m: Moment) => energy(m.x_cm / CM, m.y_cm / CM, m.vx_cm_s / speed, m.vy_cm_s / speed, d2) - least;
  return ((p.settled_s - p.rest_s) * Math.log(2)) / Math.log(left(at(p, p.rest_s)) / left(endOf(p)));
}

/** The page's numbers for the two balls of `run`. */
export function figures(s: Setup, balls: readonly [Path, Path]): MagnetpendulumFigures {
  const [one, other] = balls;
  const last = endOf(one);
  return {
    winner: one.winner,
    twin: other.winner,
    caught_s: one.caught_s,
    twin_caught_s: other.caught_s,
    rest_s: one.rest_s,
    settled_s: one.settled_s,
    rest_cm: Math.sqrt(last.x_cm * last.x_cm + last.y_cm * last.y_cm),
    changes: one.changes,
    parted_s: partedS(one, other),
    half_s: halfS(one, s.height_cm),
  };
}

/** How many of the starts `first` to `last` end elsewhere when moved to the left or the right by each of `NUDGES_MM`. */
export function doubtful(damping: number, height_cm: number, first = 1, last = STARTS): number[] {
  if (!(first >= 1 && last >= first && last <= STARTS)) throw new Error(`starts are counted from 1 to ${STARTS}`);
  const d = height_cm / CM;
  const half = SQUARE_CM / CM;
  const counts = NUDGES_MM.map(() => 0);
  for (let i = first; i <= last; i++) {
    const x = half * (2 * ((i * SPREAD[0]) % 1) - 1);
    const y = half * (2 * ((i * SPREAD[1]) % 1) - 1);
    const ends = winner(x, y, damping, d);
    NUDGES_MM.forEach((nudge, k) => {
      const e = nudge / 10 / CM;
      if (winner(x + e, y, damping, d) !== ends || winner(x - e, y, damping, d) !== ends) counts[k] += 1;
    });
  }
  return counts;
}
