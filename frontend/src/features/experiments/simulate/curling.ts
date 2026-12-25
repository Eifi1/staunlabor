/**
 * The curling stone and the glass, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/curling_stone.py` — the friction's shares round the ring, the sum of its
 * pushes, the run by Runge and Kutta's steps and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the path follows every slider at once and the thing slides along it before the reader's eyes. A change to
 * the model is made in Python first.
 */

export const G0 = 9.80665;
export const STONE_R_M = 0.065;
export const STONE_INERTIA = 0.15 / (18.53 * STONE_R_M ** 2);
export const STONE_HEIGHT_M = 0.057;
export const SHOT_M = 28.0;
export const SHOT_S = 25.0;
export const STONE_FRICTION = (2 * SHOT_M) / (G0 * SHOT_S ** 2);
export const GLASS_R_M = 0.03;
export const GLASS_INERTIA = 0.9;
export const GLASS_FRICTION = 0.2;
export const GLASS_WAY_M = 1.0;
type Pair = readonly [number, number];
export const CURL_M: Pair = [0.7, 1.3];
export const CURL_TURNS = 12.0;
export const STONE_RPM: Pair = [0.0, 30.0];
export const GLASS_RPM: Pair = [0.0, 300.0];
export const HEIGHT_MM: Pair = [0.0, 50.0];
export const POINTS = 24;
export const STEP = 0.04;
export const END = 1e-3;

/** The engine's `Share`: a point's share of the friction, and the cosine and sine of its angle from the front. */
type Share = readonly [number, number, number];

/** The engine's `Setup`. */
export interface Setup {
  thing: "stone" | "glass";
  way: "cw" | "ccw";
  rpm: number;
  grip: "ring" | "point";
  back: number;
  height_mm: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t_s: number;
  forward_m: number;
  right_m: number;
  angle: number;
}

/** The engine's `CurlingFigures`. */
export interface CurlingFigures {
  speed_ms: number;
  friction: number;
  time_s: number;
  turns: number;
  right_m: number;
  rim_m: number;
  rim_share: number;
  lean: number;
  push: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!["stone", "glass"].includes(s.thing)) throw new Error("a stone or a glass slides");
  if (!["cw", "ccw"].includes(s.way)) throw new Error("it turns cw or ccw");
  if (!["ring", "point"].includes(s.grip)) throw new Error("the ice grips the ring or a point");
  const bounded: readonly (readonly [number, Pair, string])[] = [
    [s.rpm, s.thing === "stone" ? STONE_RPM : GLASS_RPM, "the turns a minute"],
    [s.back, [-1, 1], "the grip's shift to the back"],
    [s.height_mm, HEIGHT_MM, "the middle's height in millimetres"],
  ];
  for (const [value, [low, high], name] of bounded) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(`${name}: ${low} to ${high}`);
  }
}

/** The ring's radius, the inertia over m·r², the friction and the way of a run without turning. */
function body(s: Setup): readonly [number, number, number, number] {
  return s.thing === "stone"
    ? [STONE_R_M, STONE_INERTIA, STONE_FRICTION, SHOT_M]
    : [GLASS_R_M, GLASS_INERTIA, GLASS_FRICTION, GLASS_WAY_M];
}

function lean(s: Setup): number {
  const [r, , mu] = body(s);
  const height = s.thing === "stone" ? STONE_HEIGHT_M : s.height_mm / 1000;
  return (2 * mu * height) / r;
}

export function shares(s: Setup): Share[] {
  if (s.thing === "stone" && s.grip === "point") return [[1, -1, 0]];
  const a = s.thing === "stone" ? s.back : -lean(s);
  return Array.from({ length: POINTS }, (_, k) => {
    const t = ((k + 0.5) * 2 * Math.PI) / POINTS;
    return [(1 - a * Math.cos(t)) / POINTS, Math.cos(t), Math.sin(t)] as const;
  });
}

/** Against the motion, to the turn's side, and the torque against the turning, over μ·m·g (and r). */
export function friction(ring: readonly Share[], rim: number, v: number): readonly [number, number, number] {
  let [against, side, torque] = [0, 0, 0];
  for (const [share, cos, sin] of ring) {
    const ahead = v - rim * sin;
    const across = rim * cos;
    const part = share / Math.hypot(ahead, across);
    against += part * ahead;
    side -= part * across;
    torque += part * (across * cos - ahead * sin);
  }
  return [against, side, torque];
}

/** The speed that stops at the way's end without turning, m/s, and the turning, rad/s. */
function startOf(s: Setup): readonly [number, number] {
  const [, , mu, way] = body(s);
  return [Math.sqrt(2 * mu * G0 * way), (s.rpm * 2 * Math.PI) / 60];
}

export function track(s: Setup): Moment[] {
  checkSetup(s);
  const [r, inertia, mu] = body(s);
  const ring = shares(s);
  const g = mu * G0;
  const sign = s.way === "cw" ? 1 : -1;
  const rates = ([v, heading, w]: readonly number[]): number[] => {
    const [against, side, torque] = friction(ring, r * w, v);
    return [
      -g * against,
      (g * side) / v,
      (-g * torque) / (inertia * r),
      v * Math.cos(heading),
      v * Math.sin(heading),
      w,
    ];
  };
  const [v0, w0] = startOf(s);
  // Speed, heading to the turn's side, turning, forwards, to the turn's side, angle.
  let y = [v0, 0, w0, 0, 0, 0];
  let t = 0;
  const out: Moment[] = [{ t_s: 0, forward_m: 0, right_m: 0, angle: 0 }];
  while (y[0] > END * v0) {
    const from = y;
    const dt = (STEP * from[0]) / g;
    const moved = (k: readonly number[], by: number) => from.map((a, i) => a + by * k[i]);
    const k1 = rates(from);
    const k2 = rates(moved(k1, dt / 2));
    const k3 = rates(moved(k2, dt / 2));
    const k4 = rates(moved(k3, dt));
    y = from.map((a, i) => a + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    t += dt;
    out.push({ t_s: t, forward_m: y[3], right_m: sign * y[4], angle: sign * y[5] });
  }
  return out;
}

export function figures(s: Setup, run: readonly Moment[]): CurlingFigures {
  const [r, , mu] = body(s);
  const [v0, w0] = startOf(s);
  const end = run[run.length - 1];
  const rim = r * Math.abs(end.angle);
  const side = friction(shares(s), r * w0, v0)[1];
  return {
    speed_ms: v0,
    friction: mu,
    time_s: end.t_s,
    turns: Math.abs(end.angle) / (2 * Math.PI),
    right_m: end.right_m,
    rim_m: rim,
    rim_share: s.rpm > 0 ? Math.abs(end.right_m) / rim : 0,
    lean: lean(s),
    push: s.way === "cw" ? side : -side,
  };
}
