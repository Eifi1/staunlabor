/**
 * Always at a right angle, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/oblique_collision.py` — a puck striking another at rest off centre, the two
 * angles, the speeds, the shares of the energy, and where both pucks are — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing asks where both pucks are at every frame, and the sliders are answered at once. Closed forms,
 * no time loop. A change to the model is made in Python first.
 */

export const RADIUS_M = 0.04;
export const RUN_M = 0.4;
export const OFFSETS: readonly [number, number] = [0, 0.95];
export const RATIOS: readonly [number, number] = [0.2, 5];
export const RESTITUTIONS: readonly [number, number] = [0.5, 1];
export const SPEEDS_M_S: readonly [number, number] = [0.2, 1];
const STILL = 1e-12;
const SQUARE_DEG = 0.05;

/** The engine's `Hit`: the offset over both radii, the masses' ratio, the restitution, the speed. */
export interface Hit {
  offset: number;
  ratio: number;
  restitution: number;
  speed_m_s: number;
}

/** The engine's `RightangleFigures`. */
export interface RightangleFigures {
  outcome: "stops" | "ahead" | "back" | "right" | "narrow" | "wide";
  pushed_deg: number | null;
  struck_deg: number;
  between_deg: number | null;
  pushed_m_s: number;
  struck_m_s: number;
  pushed_energy: number;
  struck_energy: number;
  lost_energy: number;
  circle: number;
  weighed: number | null;
}

function within(value: number, ends: readonly [number, number], what: string): void {
  if (!(value >= ends[0] && value <= ends[1])) throw new Error(`${what} is ${ends[0]} to ${ends[1]}`);
}

/** The engine's `Hit.__post_init__`: the same bounds, the same refusals. */
function checkHit(hit: Hit): void {
  within(hit.offset, OFFSETS, "the offset, over both radii,");
  within(hit.ratio, RATIOS, "the masses' ratio");
  within(hit.restitution, RESTITUTIONS, "the restitution");
  within(hit.speed_m_s, SPEEDS_M_S, "the speed, m/s,");
}

const degrees = (radians: number) => (radians * 180) / Math.PI;
const radians = (deg: number) => (deg * Math.PI) / 180;

function velocities(hit: Hit): [number, number, number, number] {
  const across = hit.offset;
  const along = Math.sqrt(1 - across ** 2);
  const push = ((1 + hit.restitution) * along) / (1 + hit.ratio);
  return [1 - hit.ratio * push * along, -hit.ratio * push * across, push * along, push * across];
}

function weighed(pushedDeg: number, struckDeg: number): number {
  const phi = radians(pushedDeg);
  return Math.sin(phi) / Math.sin(2 * radians(struckDeg) + phi);
}

function outcomeOf(offset: number, forwards: number, between: number | null): RightangleFigures["outcome"] {
  if (between === null) return "stops";
  if (offset === 0) return forwards > 0 ? "ahead" : "back";
  if (Math.abs(between - 90) < SQUARE_DEG) return "right";
  return between < 90 ? "narrow" : "wide";
}

export function figures(hit: Hit): RightangleFigures {
  checkHit(hit);
  const [x1, y1, x2, y2] = velocities(hit);
  const first = Math.hypot(x1, y1);
  const second = Math.hypot(x2, y2);
  const pushed = first < STILL ? null : Math.abs(degrees(Math.atan2(y1, x1)));
  const struck = degrees(Math.asin(hit.offset));
  const between = pushed === null ? null : pushed + struck;
  return {
    outcome: outcomeOf(hit.offset, x1, between),
    pushed_deg: pushed,
    struck_deg: struck,
    between_deg: between,
    pushed_m_s: first * hit.speed_m_s,
    struck_m_s: second * hit.speed_m_s,
    pushed_energy: first ** 2,
    struck_energy: hit.ratio * second ** 2,
    lost_energy: (((1 - hit.restitution ** 2) * hit.ratio) / (1 + hit.ratio)) * (1 - hit.offset ** 2),
    circle: ((1 + hit.restitution) * hit.ratio) / (1 + hit.ratio),
    weighed: pushed === null || hit.offset === 0 ? null : weighed(pushed, struck),
  };
}

/** The engine's `place`: both middles `t` seconds after the hit, m from the struck puck's place at rest. */
export function place(hit: Hit, t: number): [number, number, number, number] {
  checkHit(hit);
  const x1 = -2 * RADIUS_M * Math.sqrt(1 - hit.offset ** 2);
  const y1 = -2 * RADIUS_M * hit.offset;
  const way = hit.speed_m_s * t;
  if (t < 0) return [x1 + way, y1, 0, 0];
  const [a, b, c, d] = velocities(hit);
  return [x1 + a * way, y1 + b * way, c * way, d * way];
}
