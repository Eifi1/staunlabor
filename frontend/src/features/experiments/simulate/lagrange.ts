/**
 * The five Lagrange points in the browser: the engine's probe beside a point (`lagrange_points.py`),
 * ported function for function and held to it by `engine-cases.json` (`simulate.test.ts`). The page
 * asks this file, not a route. What the model is and what it leaves out stands in the engine's
 * docstring. Lengths are in the distance of the two bodies, angles of their turn in radians; the
 * centre of mass is at naught, the smaller body to the right, the turn anticlockwise.
 */

export type Pair = "earth" | "jupiter" | "moon";
export type Point = "L1" | "L2" | "L3" | "L4" | "L5";

interface Bodies {
  /** How many times heavier the larger body is. */
  ratio: number;
  /** How far apart they are. */
  distance_km: number;
  /** The time of one turn. */
  turn_d: number;
}

export const PAIRS: Record<Pair, Bodies> = {
  earth: { ratio: 332_946.0487, distance_km: 149.598e6, turn_d: 365.256 },
  jupiter: { ratio: 1047.35, distance_km: 778.34e6, turn_d: 4332.59 },
  moon: { ratio: 81.3005678, distance_km: 384_400, turn_d: 27.321661 },
};
const DAY_S = 86_400;
export const POINTS = ["L1", "L2", "L3", "L4", "L5"] as const;

/** The bounds: the ratio of the masses, and how far beside its point the probe starts, in hundredths. */
export const RATIOS = [10, 1e6] as const;
export const MOST_OFFSET = 20;
const HALVINGS = 80;
const STEPS_A_TURN = 120;
const LEAST_STEPS = 2400;
const MOST_POINTS = 600;
const GROWTHS = 12;
const LOOPS = 2;
const MOST_TURNS = 60;

export interface Setup {
  pair: Pair;
  /** How many times heavier the larger body is: the pair's own, or another. */
  ratio: number;
  point: Point;
  /** How far beside the point the probe starts, in hundredths of the point's distance from the smaller body. */
  offset_pct: number;
}

type Place = readonly [number, number];

/** Throws what the engine's `Setup` refuses. */
function check(s: Setup): void {
  if (!(s.pair in PAIRS)) throw new RangeError("the two bodies are sun and earth, sun and Jupiter, or earth and moon");
  if (!(Number.isFinite(s.ratio) && s.ratio >= RATIOS[0] && s.ratio <= RATIOS[1]))
    throw new RangeError("the larger body is 10 to 1,000,000 times as heavy as the smaller");
  if (!POINTS.includes(s.point)) throw new RangeError("the points are L1 to L5");
  if (!(Number.isFinite(s.offset_pct) && s.offset_pct >= 0 && s.offset_pct <= MOST_OFFSET))
    throw new RangeError("the probe starts naught to 20 hundredths beside its point");
}

/** `μ = M₂/(M₁ + M₂)`: the smaller body's share of the mass. */
export const share = (ratio: number) => 1 / (1 + ratio);

/** Pulls less centrifugal push on the line, positive on the smaller `u`'s side of the balance. */
function lineBalance(mu: number, point: Point, u: number): number {
  if (point === "L1") return mu / u ** 2 - (1 - mu) / (1 - u) ** 2 + (1 - mu - u);
  if (point === "L2") return mu / u ** 2 + (1 - mu) / (1 + u) ** 2 - (1 - mu + u);
  return (1 - mu) / u ** 2 + mu / (1 + u) ** 2 - (mu + u);
}

/** How far L1 or L2 is from the smaller body, L3 from the larger, by halving. */
function gap(mu: number, point: Point): number {
  let [low, high] = point === "L3" ? [0.5, 1.5] : [1e-6, 0.9];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (lineBalance(mu, point, middle) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** Where a point lies, from the centre of mass. */
export function place(mu: number, point: Point): Place {
  if (point === "L1") return [1 - mu - gap(mu, point), 0];
  if (point === "L2") return [1 - mu + gap(mu, point), 0];
  if (point === "L3") return [-mu - gap(mu, point), 0];
  return [0.5 - mu, Math.sqrt(0.75) * (point === "L4" ? 1 : -1)];
}

interface Rates {
  /** The fastest-growing root's real part, per radian of the turn; naught where none grows. */
  growth: number;
  /** The slowest swing's rate, per radian; naught where a deviation grows. */
  swing: number;
}

/** The roots of `λ⁴ + bλ² + c = 0` at a point. */
function rates(mu: number, point: Point): Rates {
  const [x, y] = place(mu, point);
  const [a, b] = [x + mu, x - 1 + mu];
  const [r1, r2] = [Math.hypot(a, y), Math.hypot(b, y)];
  const [far, near] = [(1 - mu) / r1 ** 3, mu / r2 ** 3];
  const xx = 1 - far - near + 3 * ((far * a * a) / r1 ** 2 + (near * b * b) / r2 ** 2);
  const yy = 1 - far - near + 3 * y * y * (far / r1 ** 2 + near / r2 ** 2);
  const xy = 3 * y * ((far * a) / r1 ** 2 + (near * b) / r2 ** 2);
  const half = (4 - xx - yy) / 2;
  const product = xx * yy - xy * xy;
  const inside = half * half - product;
  if (inside < 0) return { growth: Math.sqrt((Math.sqrt(product) - half) / 2), swing: 0 };
  // The root of the smaller size from the product, or it would drown in the rounding.
  const small = product / (-half - Math.sqrt(inside));
  return small > 0 ? { growth: Math.sqrt(small), swing: 0 } : { growth: 0, swing: Math.sqrt(-small) };
}

/** The mass ratio from which on L4 and L5 hold, by halving. */
function limitRatio(): number {
  let [low, high] = [10, 100];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (rates(share(middle), "L4").growth > 0) low = middle;
    else high = middle;
  }
  return high;
}

/** Where the probe is set down: on the line at L1 and L2, along the orbit at the others. */
function startOf(s: Setup, mu: number): Place {
  const [x, y] = place(mu, s.point);
  const beside = s.offset_pct / 100;
  if (s.point === "L1" || s.point === "L2") return [x + beside * (x - 1 + mu), 0];
  const turn = beside * Math.hypot(x - 1 + mu, y) * (s.point === "L5" ? -1 : 1);
  const a = x + mu;
  return [a * Math.cos(turn) - y * Math.sin(turn) - mu, a * Math.sin(turn) + y * Math.cos(turn)];
}

/** Place and velocity: x, y, x′, y′. */
type State = readonly [number, number, number, number];

/** How the state changes: both pulls, the centrifugal push and, with `twist` 2, the Coriolis force. */
function slope(mu: number, [x, y, u, v]: State, twist: number): State {
  const [a, b] = [x + mu, x - 1 + mu];
  const near = mu / (b * b + y * y) ** 1.5;
  const far = (1 - mu) / (a * a + y * y) ** 1.5;
  return [u, v, x - far * a - near * b + twist * v, y * (1 - far - near) - twist * u];
}

const moved = (q: State, k: State, dt: number): State => [
  q[0] + dt * k[0],
  q[1] + dt * k[1],
  q[2] + dt * k[2],
  q[3] + dt * k[3],
];

/** One step of Runge and Kutta's method. */
function step(mu: number, q: State, dt: number, twist: number): State {
  const k1 = slope(mu, q, twist);
  const k2 = slope(mu, moved(q, k1, dt / 2), twist);
  const k3 = slope(mu, moved(q, k2, dt / 2), twist);
  const k4 = slope(mu, moved(q, k3, dt), twist);
  const next = (i: 0 | 1 | 2 | 3) => q[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return [next(0), next(1), next(2), next(3)];
}

/** How many turns of the two bodies a run lasts at most. */
function turnsOf(mu: number, point: Point): number {
  const r = rates(mu, point);
  if (r.growth === 0) return LOOPS / r.swing;
  const turns = GROWTHS / r.growth / (2 * Math.PI);
  return point === "L4" || point === "L5" ? Math.min(turns, MOST_TURNS) : turns;
}

export interface Run {
  /** Turns since the start, and where the probe is. */
  path: (readonly [number, number, number])[];
  left: boolean;
  /** The turns until it left, or all that were reckoned. */
  turns: number;
  /** The farthest it was from its point. */
  farthest: number;
}

/** The probe's way until it has left its point or the time is up; without `sideways` the Coriolis force is left out. */
export function run(s: Setup, sideways = true): Run {
  check(s);
  const mu = share(s.ratio);
  const [px, py] = place(mu, s.point);
  const turns = turnsOf(mu, s.point);
  if (s.offset_pct === 0) {
    // On the point all pushes cancel; reckoned in steps, the last bit's rounding would grow.
    return {
      path: [
        [0, px, py],
        [turns, px, py],
      ],
      left: false,
      turns,
      farthest: 0,
    };
  }
  const steps = Math.max(LEAST_STEPS, Math.ceil(turns * STEPS_A_TURN));
  const every = Math.ceil(steps / MOST_POINTS);
  const dt = (2 * Math.PI * turns) / steps;
  const gone = Math.min(1, Math.hypot(px - 1 + mu, py));
  let state: State = [...startOf(s, mu), 0, 0];
  const path: Run["path"] = [[0, state[0], state[1]]];
  let farthest = Math.hypot(state[0] - px, state[1] - py);
  for (let n = 1; n <= steps; n++) {
    state = step(mu, state, dt, sideways ? 2 : 0);
    const away = Math.hypot(state[0] - px, state[1] - py);
    farthest = Math.max(farthest, away);
    const left = away > gone;
    if (left || n % every === 0 || n === steps) path.push([(n * turns) / steps, state[0], state[1]]);
    if (left) return { path, left, turns: (n * turns) / steps, farthest };
  }
  return { path, left: false, turns, farthest };
}

/** `cos φ − 1/(2·sin(φ/2))`: how high the turning frame's ground lies along the orbit, `φ` ahead of the smaller body. */
export function ground(angleRad: number): number {
  if (!(Number.isFinite(angleRad) && angleRad > 0 && angleRad < 2 * Math.PI))
    throw new RangeError("the angle lies between the smaller body and once round");
  return Math.cos(angleRad) - 1 / (2 * Math.sin(angleRad / 2));
}

export interface LagrangeFigures {
  smaller_km: number;
  larger_km: number;
  start_km: number;
  farthest_km: number;
  growth_d: number | null;
  loop_d: number | null;
  left: boolean;
  time_d: number;
  limit_ratio: number;
  hill_d: number | null;
  hill_m_s: number;
}

/** The page's numbers for a probe set down as `s` says; `way` its run, where the page has it already. */
export function figures(s: Setup, way: Run = run(s)): LagrangeFigures {
  check(s);
  const bodies = PAIRS[s.pair];
  const mu = share(s.ratio);
  const [x, y] = place(mu, s.point);
  const [x0, y0] = startOf(s, mu);
  const r = rates(mu, s.point);
  const radianD = bodies.turn_d / (2 * Math.PI);
  const slide = s.point === "L4" || s.point === "L5" ? run(s, false) : null;
  return {
    smaller_km: Math.hypot(x - 1 + mu, y) * bodies.distance_km,
    larger_km: Math.hypot(x + mu, y) * bodies.distance_km,
    start_km: Math.hypot(x0 - x, y0 - y) * bodies.distance_km,
    farthest_km: way.farthest * bodies.distance_km,
    growth_d: r.growth > 0 ? radianD / r.growth : null,
    loop_d: r.swing > 0 ? bodies.turn_d / r.swing : null,
    left: way.left,
    time_d: way.turns * bodies.turn_d,
    limit_ratio: limitRatio(),
    hill_d: slide?.left ? slide.turns * bodies.turn_d : null,
    hill_m_s:
      ((1000 * bodies.distance_km) / (radianD * DAY_S)) * Math.sqrt(2 * mu * (ground(Math.PI / 3) - ground(Math.PI))),
  };
}
