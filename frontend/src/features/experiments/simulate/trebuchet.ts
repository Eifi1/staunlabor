/**
 * The falling weight that throws, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/trebuchet.py` — the three pendulums of beam, weight and
 * sling, the hook that lets go, the energy's four places, the flight without and with air, the best
 * hook, the same machine without a sling — held to it by `simulate.test.ts`.
 *
 * Why here: the throw is drawn as it runs, and every slider throws anew at once. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";
import { degrees, radians } from "./python";

export const STEP_S = 1e-3;
export const MOST_THROW_S = 5.0;
export const MOST_HOOK_DEG = 90.0;
export const HOOK_STEP_DEG = 0.5;
export const DRAG = 0.5;
export const AIR = 1.225;
export const STONE = 2700.0;
export const FLIGHT_STEP_S = 0.01;
export const MOST_SWING_S = 60.0;

/** θ, ψ, φ and their rates: the beam from hanging straight down, the weight's arm from the vertical,
 *  the sling from the horizontal. */
export type State = readonly [theta: number, psi: number, phi: number, w: number, u: number, v: number];

/** The engine's `Machine`, its beam a thin even rod: the two arms and the weight's arm, m, the beam's
 *  mass, kg, its angle to the vertical at the start. */
interface Machine {
  long_m: number;
  short_m: number;
  hanger_m: number;
  beam_kg: number;
  start_deg: number;
}

/** The engine's `Setup`: the weight and the ball, kg, the sling, m, the hook's angle to the beam, °. */
export interface Setup {
  weight_kg: number;
  ball_kg: number;
  sling_m: number;
  hook_deg: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t: number;
  y: State;
  sliding: boolean;
}

/** The engine's `Energies`, J. */
export interface Energies {
  to_fall: number;
  weight: number;
  beam: number;
  ball: number;
}

/** The engine's `ThrowFigures`. */
export interface ThrowFigures {
  release_s: number;
  range_m: number;
  air_range_m: number;
  speed: number;
  climb_deg: number;
  height_m: number;
  flight_s: number;
  efficiency: number;
  ball_kj: number;
  fell_m: number;
  weight_top: number;
  weight_speed: number;
  pull: number;
  best_hook_deg: number;
  best_range_m: number;
}

/** The page's machine; the engine's functions take any, the port's this one. */
export const MACHINE: Machine = {
  long_m: 4.72,
  short_m: 0.85,
  hanger_m: (2 / 3) * 4.72 * Math.cos(radians(30.0)) - 0.85,
  beam_kg: 242.0,
  start_deg: 30.0,
};
const { long_m: L1, short_m: L2, hanger_m: L3, beam_kg: BEAM } = MACHINE;
/** The axle's height, the beam's balance point and its inertia about the axle. */
export const HEIGHT_M = L1 * Math.cos(radians(MACHINE.start_deg));
const BALANCE = (L1 - L2) / 2;
const INERTIA = (BEAM * (L1 ** 2 - L1 * L2 + L2 ** 2)) / 3;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ weight_kg, ball_kg, sling_m, hook_deg }: Setup): void {
  if (!(weight_kg > 0 && weight_kg <= 1e6 && ball_kg > 0 && ball_kg <= 1e5))
    throw new RangeError("the weight and the ball have a mass above naught");
  if (!(sling_m > 0 && sling_m <= 50)) throw new RangeError("the sling is above naught and 50 m at most");
  if (!(hook_deg >= 0 && hook_deg <= MOST_HOOK_DEG))
    throw new RangeError(`the hook stands at 0 to ${MOST_HOOK_DEG} degrees to the beam`);
}

/** `θ″, ψ″, φ″` and the trough's push on the ball, N. */
function accelerations(s: Setup, y: readonly number[], sliding: boolean): [number, number, number, number] {
  const [theta, psi, phi, w, u, v] = y;
  const { weight_kg: big, ball_kg: m, sling_m: l4 } = s;
  const cd = Math.cos(theta - psi);
  const sd = Math.sin(theta - psi);
  const pa = (L2 * cd) / L3;
  const pb = (-L2 * sd * w * w - G * Math.sin(psi)) / L3;
  const sf = Math.sin(phi - theta);
  const cf = Math.cos(phi - theta);
  let fa = (-L1 * sf) / l4;
  let fb = (L1 * cf * w * w + G * Math.cos(phi)) / l4;
  let na = 0;
  let nb = 0;
  if (sliding) {
    const runUp = l4 * Math.cos(phi);
    fa = (L1 * Math.sin(theta)) / runUp;
    fb = (L1 * Math.cos(theta) * w * w + l4 * Math.sin(phi) * v * v) / runUp;
    na = (-m * (L1 * sf + l4 * fa)) / Math.cos(phi);
    nb = (m * (G * Math.cos(phi) + L1 * cf * w * w - l4 * fb)) / Math.cos(phi);
  }
  const lever = L1 * Math.sin(theta);
  const inertia = INERTIA + big * L2 * (L2 - L3 * cd * pa) + m * L1 * (L1 + l4 * sf * fa) - na * lever;
  const turning =
    (big * L2 - BEAM * BALANCE) * G * Math.sin(theta) +
    big * L2 * L3 * (sd * u * u + cd * pb) -
    m * G * lever -
    m * L1 * l4 * (cf * v * v + sf * fb) +
    nb * lever;
  const a = turning / inertia;
  return [a, pa * a + pb, fa * a + fb, na * a + nb];
}

const step = (s: Setup, y: State, h: number, sliding: boolean): State =>
  rk4(
    (_t, z) => {
      const a = accelerations(s, z, sliding);
      return [z[3], z[4], z[5], a[0], a[1], a[2]];
    },
    0,
    y,
    h,
  ) as unknown as State;

/** Where the ball is, m from the axle towards the target and over the ground, and its speeds, m/s. */
export function ballAt(s: Setup, y: State): [x: number, height: number, u: number, v: number] {
  const [theta, , phi, w, , v] = y;
  const l4 = s.sling_m;
  return [
    l4 * Math.cos(phi) - L1 * Math.sin(theta),
    HEIGHT_M - L1 * Math.cos(theta) - l4 * Math.sin(phi),
    -l4 * Math.sin(phi) * v - L1 * Math.cos(theta) * w,
    L1 * Math.sin(theta) * w - l4 * Math.cos(phi) * v,
  ];
}

/** Where the weight is, and its speeds, as {@link ballAt}. */
export function weightAt(y: State): [x: number, height: number, u: number, v: number] {
  const [theta, psi, , w, u] = y;
  return [
    L2 * Math.sin(theta) - L3 * Math.sin(psi),
    HEIGHT_M + L2 * Math.cos(theta) - L3 * Math.cos(psi),
    L2 * Math.cos(theta) * w - L3 * Math.cos(psi) * u,
    L3 * Math.sin(psi) * u - L2 * Math.sin(theta) * w,
  ];
}

/** The sling's pull on the ball, N. */
function pullN(s: Setup, y: State, sliding: boolean): number {
  const [theta, , phi, w, , v] = y;
  const [a, , , push] = accelerations(s, y, sliding);
  const inwards = L1 * (Math.sin(phi - theta) * w * w + Math.cos(phi - theta) * a) + s.sling_m * v * v;
  return s.ball_kg * inwards + Math.sin(phi) * (s.ball_kg * G - push);
}

/** The throw from the loaded machine to the hook's angle, a moment a step, the last one the release. */
export function run(s: Setup): Moment[] {
  checkSetup(s);
  const target = radians(s.hook_deg);
  let y: State = [radians(MACHINE.start_deg), 0, 0, 0, 0, 0];
  let t = 0;
  let sliding = true;
  const out: Moment[] = [{ t, y, sliding }];
  while (t < MOST_THROW_S) {
    let after = step(s, y, STEP_S, sliding);
    let h = STEP_S;
    let lifts = false;
    if (sliding) {
      const before = Math.max(accelerations(s, y, true)[3], 0);
      const then = accelerations(s, after, true)[3];
      lifts = then <= 0;
      if (lifts) h = (STEP_S * before) / (before - then);
    }
    const gap = target - (y[2] - y[0]);
    const rest = target - (after[2] - after[0]);
    const released = gap > 0 && rest <= 0 && (STEP_S * gap) / (gap - rest) <= h;
    if (released) h = (STEP_S * gap) / (gap - rest);
    if (h < STEP_S) after = step(s, y, h, sliding);
    y = after;
    t += h;
    sliding = sliding && !lifts;
    out.push({ t, y, sliding });
    if (released) return out;
    if (pullN(s, y, sliding) <= 0) throw new RangeError("the sling goes slack: this machine does not throw");
  }
  throw new RangeError("the hook never lets go: this machine does not throw");
}

/** What pulls a beam and a weight round without a sling: `extra` kg at the long arm's end. */
function swingRates(s: Setup, extra: number, z: readonly number[]): number[] {
  const [theta, psi, w, u] = z;
  const big = s.weight_kg;
  const cd = Math.cos(theta - psi);
  const sd = Math.sin(theta - psi);
  const pa = (L2 * cd) / L3;
  const pb = (-L2 * sd * w * w - G * Math.sin(psi)) / L3;
  const turning =
    (big * L2 - BEAM * BALANCE - extra * L1) * G * Math.sin(theta) + big * L2 * L3 * (sd * u * u + cd * pb);
  const a = turning / (INERTIA + extra * L1 * L1 + big * L2 * (L2 - L3 * cd * pa));
  return [w, u, a, pa * a + pb];
}

/** The machine `seconds` after it let go; the sling's angle stays as it was. */
export function swing(s: Setup, released: State, seconds: number): State {
  if (!(seconds >= 0 && seconds <= MOST_SWING_S))
    throw new RangeError(`the machine swings on for naught to ${MOST_SWING_S} s`);
  const steps = Math.max(1, Math.ceil(seconds / STEP_S - 1e-9));
  let y: number[] = [released[0], released[1], released[3], released[4]];
  for (let i = 0; i < steps; i++) y = rk4((_t, z) => swingRates(s, 0, z), 0, y, seconds / steps);
  return [y[0], y[1], released[2], y[2], y[3], 0];
}

/** `ΔU = (M·L₂ − m_b·L_CM)·g·(1 + cos θ_i)`, J: the most a ball can take. */
const investedJ = (s: Setup) => (s.weight_kg * L2 - BEAM * BALANCE) * G * (1 + Math.cos(radians(MACHINE.start_deg)));

/** The energy's four places, J; their sum stays what it was at the start. */
export function energies(s: Setup, y: State): Energies {
  const [, weightY, weightU, weightV] = weightAt(y);
  const [, ballY, ballU, ballV] = ballAt(s, y);
  const raised = BALANCE * (Math.cos(radians(MACHINE.start_deg)) - Math.cos(y[0]));
  return {
    to_fall: s.weight_kg * G * (weightY - (HEIGHT_M - L2 - L3)),
    weight: 0.5 * s.weight_kg * (weightU * weightU + weightV * weightV),
    beam: 0.5 * INERTIA * y[3] ** 2 + BEAM * G * raised,
    ball: 0.5 * s.ball_kg * (ballU * ballU + ballV * ballV) + s.ball_kg * G * ballY,
  };
}

/** How long a ball flies that starts `height` over the ground at `up` m/s. */
const flightS = (height: number, up: number) => (up + Math.sqrt(up * up + 2 * G * Math.max(height, 0))) / G;

/** Where the ball lands if the sling lets go now, m from the axle, without air. */
function rangeM(s: Setup, y: State): number {
  const [x, height, u, v] = ballAt(s, y);
  return x + u * flightS(height, v);
}

/** The flight through the air, a point every hundredth of a second, the last one on the ground. */
export function airPath(s: Setup, y: State): [x: number, height: number][] {
  const [x, height, u, v] = ballAt(s, y);
  const radius = ((3 * s.ball_kg) / (4 * Math.PI * STONE)) ** (1 / 3);
  const k = (0.5 * DRAG * AIR * Math.PI * radius ** 2) / s.ball_kg;
  const rates = (_t: number, z: readonly number[]) => {
    const speed = Math.hypot(z[2], z[3]);
    return [z[2], z[3], -k * speed * z[2], -G - k * speed * z[3]];
  };
  let z: number[] = [x, Math.max(height, 0), u, v];
  const out: [number, number][] = [[z[0], z[1]]];
  while (z[1] > 0 || z[3] > 0) {
    const after = rk4(rates, 0, z, FLIGHT_STEP_S);
    if (after[1] <= 0) {
      const share = z[1] / (z[1] - after[1]);
      out.push([z[0] + share * (after[0] - z[0]), 0]);
      break;
    }
    z = after;
    out.push([z[0], z[1]]);
  }
  return out;
}

/** The hook's angle that throws farthest, in steps of half a degree, and that range, m; each angle counts
 *  where the sling first passes it. */
export function best(s: Setup): [hook: number, farthest: number] {
  let farthest = -Infinity;
  let hook = 0;
  let tried = 0;
  const moments = run({ ...s, hook_deg: MOST_HOOK_DEG });
  for (let i = 1; i < moments.length; i++) {
    const before = moments[i - 1].y;
    const after = moments[i].y;
    const from = before[2] - before[0];
    const to = after[2] - after[0];
    for (; tried * HOOK_STEP_DEG <= MOST_HOOK_DEG && radians(tried * HOOK_STEP_DEG) <= to; tried++) {
      const share = (radians(tried * HOOK_STEP_DEG) - from) / (to - from);
      const reach = rangeM(s, before.map((p, k) => p + share * (after[k] - p)) as unknown as State);
      if (reach > farthest) {
        farthest = reach;
        hook = tried * HOOK_STEP_DEG;
      }
    }
  }
  return [hook, farthest];
}

/** The farthest the same machine throws with the ball lying at the beam's end instead of in a sling, m. */
export function withoutSlingM(s: Setup): number {
  let farthest = -Infinity;
  let z: number[] = [radians(MACHINE.start_deg), 0, 0, 0];
  for (let i = 0; i < Math.round(MOST_THROW_S / STEP_S); i++) {
    z = rk4((_t, at) => swingRates(s, s.ball_kg, at), 0, z, STEP_S);
    const [theta, , w] = z;
    if (theta >= Math.PI || w <= 0) break;
    const height = HEIGHT_M - L1 * Math.cos(theta);
    const flight = flightS(height, L1 * Math.sin(theta) * w);
    farthest = Math.max(farthest, -L1 * Math.sin(theta) - L1 * Math.cos(theta) * w * flight);
  }
  return farthest;
}

/** The page's numbers for a throw already run. */
export function figures(s: Setup, moments: readonly Moment[]): ThrowFigures {
  const last = moments[moments.length - 1];
  const [, height, u, v] = ballAt(s, last.y);
  const speeds = moments.map(({ y }) => Math.hypot(weightAt(y)[2], weightAt(y)[3]));
  const { ball } = energies(s, last.y);
  const [hook, farthest] = best(s);
  const flown = airPath(s, last.y);
  return {
    release_s: last.t,
    range_m: rangeM(s, last.y),
    air_range_m: flown[flown.length - 1][0],
    speed: Math.hypot(u, v),
    climb_deg: degrees(Math.atan2(v, u)),
    height_m: height,
    flight_s: flightS(height, v),
    efficiency: ball / investedJ(s),
    ball_kj: ball / 1000,
    fell_m: weightAt(moments[0].y)[1] - weightAt(last.y)[1],
    weight_top: Math.max(...speeds),
    weight_speed: speeds[speeds.length - 1],
    pull: Math.max(...moments.map(({ y, sliding }) => pullN(s, y, sliding))) / (s.ball_kg * G),
    best_hook_deg: hook,
    best_range_m: farthest,
  };
}
