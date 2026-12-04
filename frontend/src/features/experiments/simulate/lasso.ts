/**
 * The lasso chain, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lasso.py`, held to it by
 * `simulate.test.ts`.
 *
 * The chain of 80 beads runs round its wheel and is drawn as it runs, a tap
 * and a throw answered within the frame, so it is stepped here, some forty
 * Runge–Kutta steps a frame at real time; the pull, the hanging shape and a
 * kink's drift are asked of this port too: no route. A change to the physics
 * is made in Python first.
 */

import { G } from "./constants";
import { pyMod, roundHalfEven } from "./python";

export const BEADS = 80;
export const LENGTH_M = 2.4;
export const WHEEL_M = 0.3;
export const AXLE_M = 1.5;
export const MAX_SPEED_M_S = 10.0;
export const STRETCH = 0.04;
export const LINK_DAMPING = 0.3;
export const RIM_DAMPING = 1.0;
export const TEETH_M = 0.03;
export const GRIP_PER_S = 200.0;
export const STEP_S = 5e-4;
export const TAP_M_S = 4.0;
export const TAP_REACH = 4;
export const TAP_NEAR_M = 0.15;
export const TAP_X_M = 0.36;
export const TAP_Y_M = -0.2;
export const THROW_X_M_S = 2.0;
export const THROW_Y_M_S = 2.0;
const SEARCH_STEPS = 200;

/** The engine's `Lasso`. */
export interface Lasso {
  speed_m_s: number;
  density_kg_m: number;
  gravity_m_s2: number;
  drag_per_s: number;
}

/** Earth's gravity, for the page's switch. */
export const EARTH_M_S2 = G;

/** `T = λv²` (Biggins and Warner's Eq. 0.1). */
export function pullN(lasso: Lasso): number {
  return lasso.density_kg_m * lasso.speed_m_s * lasso.speed_m_s;
}

/** `√(T/λ)`: a wave's speed along the chain, against the chain itself. */
export function waveSpeedMS(tensionN: number, densityKgM: number): number {
  return Math.sqrt(tensionN / densityKgM);
}

/** The engine's `Hanging`. */
export interface Hanging {
  leave_rad: number;
  catenary_m: number;
  bottom_m: number;
  depth_m: number;
}

/** The loop hung over the wheel as a still chain hangs: the rim's upper part
 *  and a catenary that leaves the rim along it. */
export function hanging(totalM: number): Hanging {
  if (!(Math.PI * WHEEL_M < totalM && totalM <= 10 * LENGTH_M))
    throw new RangeError("the loop is longer than half the rim and at most 24 m");
  const catenary = (phi: number) => (WHEEL_M * Math.cos(phi)) / Math.asinh(Math.cos(phi) / Math.sin(phi));
  const surplus = (phi: number) => {
    const c = catenary(phi);
    return 2 * c * Math.sinh((WHEEL_M * Math.cos(phi)) / c) - (totalM - WHEEL_M * (Math.PI + 2 * phi));
  };
  let lo = 1e-9;
  let hi = Math.PI / 2 - 1e-9;
  for (let k = 0; k < SEARCH_STEPS; k++) {
    const mid = (lo + hi) / 2;
    if (surplus(mid) > 0) lo = mid;
    else hi = mid;
  }
  const phi = (lo + hi) / 2;
  const c = catenary(phi);
  const leaveY = -WHEEL_M * Math.sin(phi);
  const bottom = leaveY - c * Math.cosh((WHEEL_M * Math.cos(phi)) / c) + c;
  return { leave_rad: phi, catenary_m: c, bottom_m: bottom, depth_m: leaveY - bottom };
}

export function beadKg(lasso: Lasso): number {
  return (lasso.density_kg_m * LENGTH_M) / BEADS;
}

export function restM(): number {
  return LENGTH_M / BEADS;
}

export function linkNM(lasso: Lasso): number {
  return (lasso.density_kg_m * MAX_SPEED_M_S * MAX_SPEED_M_S) / (STRETCH * restM());
}

/** A link's length in the running chain without gravity, `k(ℓ − a)·ℓ = m·v²`. */
export function spacingM(lasso: Lasso): number {
  const a = restM();
  const k = linkNM(lasso);
  const m = beadKg(lasso);
  const v = lasso.speed_m_s;
  return (a + Math.sqrt(a * a + (4 * m * v * v) / k)) / 2;
}

/** The loop hanging and running: positions and velocities, `[x₀, y₀, …]`,
 *  the axle at the origin, `y` up, the chain running clockwise. */
export function start(lasso: Lasso): [number[], number[]] {
  const gap = spacingM(lasso);
  const shape = hanging(gap * BEADS);
  const phi = shape.leave_rad;
  const c = shape.catenary_m;
  const leaveX = WHEEL_M * Math.cos(phi);
  const base = shape.bottom_m - c;
  const arc = WHEEL_M * (Math.PI + 2 * phi);
  const half = c * Math.sinh(leaveX / c);
  const v = lasso.speed_m_s;
  const x: number[] = [];
  const u: number[] = [];
  for (let i = 0; i < BEADS; i++) {
    const along = i * gap;
    if (along < arc) {
      const angle = Math.PI + phi - along / WHEEL_M;
      x.push(WHEEL_M * Math.cos(angle), WHEEL_M * Math.sin(angle));
      u.push(v * Math.sin(angle), -v * Math.cos(angle));
    } else {
      const s = half - (along - arc);
      const root = Math.sqrt(c * c + s * s);
      x.push(c * Math.asinh(s / c), base + root);
      u.push((-v * c) / root, (-v * s) / root);
    }
  }
  return [x, u];
}

/** `a(x, u)` of every bead: gravity and drag, the links, and on the wheel its
 *  rim and its teeth. */
export function accelerations(
  lasso: Lasso,
  onWheel: boolean,
): (x: readonly number[], u: readonly number[]) => number[] {
  const n = BEADS;
  const m = beadKg(lasso);
  const inverse = 1 / m;
  const rest = restM();
  const stiff = linkNM(lasso);
  const damper = LINK_DAMPING * 2 * Math.sqrt((stiff * m) / 2);
  const rimDamper = RIM_DAMPING * 2 * Math.sqrt(stiff * m);
  const g = lasso.gravity_m_s2;
  const drag = lasso.drag_per_s;
  const speed = lasso.speed_m_s;
  const reach = WHEEL_M + TEETH_M;
  return (x, u) => {
    const out = new Array<number>(2 * n).fill(0.0);
    for (let i = 0; i < n; i++) {
      out[2 * i] = -drag * u[2 * i];
      out[2 * i + 1] = -drag * u[2 * i + 1] - g;
    }
    for (let i = 0; i < n; i++) {
      const j = i + 1 < n ? i + 1 : 0;
      const dx = x[2 * j] - x[2 * i];
      const dy = x[2 * j + 1] - x[2 * i + 1];
      const length = Math.sqrt(dx * dx + dy * dy);
      if (length > rest) {
        const ex = dx / length;
        const ey = dy / length;
        const pull =
          stiff * (length - rest) + damper * ((u[2 * j] - u[2 * i]) * ex + (u[2 * j + 1] - u[2 * i + 1]) * ey);
        if (pull > 0) {
          const fx = pull * ex * inverse;
          const fy = pull * ey * inverse;
          out[2 * i] += fx;
          out[2 * i + 1] += fy;
          out[2 * j] -= fx;
          out[2 * j + 1] -= fy;
        }
      }
    }
    if (onWheel) {
      for (let i = 0; i < n; i++) {
        const px = x[2 * i];
        const py = x[2 * i + 1];
        const r = Math.sqrt(px * px + py * py);
        if (r >= reach || r === 0) continue;
        let teeth = 0.0;
        if (py > 0) teeth = Math.min(1.0, py / TEETH_M) * Math.min(1.0, (2 * (reach - r)) / TEETH_M);
        if (teeth === 0 && r >= WHEEL_M) continue;
        const nx = px / r;
        const ny = py / r;
        const radial = stiff * (WHEEL_M - r) - rimDamper * (u[2 * i] * nx + u[2 * i + 1] * ny);
        const push = r < WHEEL_M ? (1 - teeth) * Math.max(radial, 0.0) + teeth * radial : teeth * radial;
        const grip = -teeth * GRIP_PER_S * (u[2 * i] * ny - u[2 * i + 1] * nx - speed);
        out[2 * i] += push * nx * inverse + grip * ny;
        out[2 * i + 1] += push * ny * inverse - grip * nx;
      }
    }
    return out;
  };
}

/** The pull in the link from bead `i` to the next, N. */
export function linkN(lasso: Lasso, x: readonly number[], i: number): number {
  const j = i + 1 < BEADS ? i + 1 : 0;
  const dx = x[2 * j] - x[2 * i];
  const dy = x[2 * j + 1] - x[2 * i + 1];
  return Math.max(0.0, linkNM(lasso) * (Math.sqrt(dx * dx + dy * dy) - restM()));
}

/** The bead lowest down, the first of them if two are level. */
export function lowest(x: readonly number[]): number {
  let best = 0;
  for (let i = 1; i < BEADS; i++) if (x[2 * i + 1] < x[2 * best + 1]) best = i;
  return best;
}

/** The pull at the loop's bottom: the link from the lowest bead on. */
export function bottomN(lasso: Lasso, x: readonly number[]): number {
  return linkN(lasso, x, lowest(x));
}

/** The bead nearest the point, and how far it is, m. */
export function nearest(x: readonly number[], px: number, py: number): [number, number] {
  let best = 0;
  let far = Infinity;
  for (let i = 0; i < BEADS; i++) {
    const d = Math.sqrt((x[2 * i] - px) * (x[2 * i] - px) + (x[2 * i + 1] - py) * (x[2 * i + 1] - py));
    if (d < far) {
      best = i;
      far = d;
    }
  }
  return [best, far];
}

/** The velocities after a stick knocks the chain at the point. */
export function tap(x: readonly number[], u: readonly number[], px: number, py: number): number[] {
  const [hit, far] = nearest(x, px, py);
  if (far > TAP_NEAR_M) throw new RangeError(`a tap lands within ${TAP_NEAR_M * 100} cm of the chain`);
  const before = hit > 0 ? hit - 1 : BEADS - 1;
  const after = hit + 1 < BEADS ? hit + 1 : 0;
  const tx = x[2 * after] - x[2 * before];
  const ty = x[2 * after + 1] - x[2 * before + 1];
  const across = Math.sqrt(tx * tx + ty * ty);
  let nx = ty / across;
  let ny = -tx / across;
  if ((x[2 * hit] - px) * nx + (x[2 * hit + 1] - py) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const out = [...u];
  for (let d = -TAP_REACH; d <= TAP_REACH; d++) {
    const i = pyMod(hit + d, BEADS);
    const knock = TAP_M_S * (0.5 + 0.5 * Math.cos((Math.PI * d) / (TAP_REACH + 1)));
    out[2 * i] += knock * nx;
    out[2 * i + 1] += knock * ny;
  }
  return out;
}

/** The velocities after the hand throws the loop off the wheel. */
export function throwLoop(u: readonly number[]): number[] {
  const out = [...u];
  for (let i = 0; i < BEADS; i++) {
    out[2 * i] += THROW_X_M_S;
    out[2 * i + 1] += THROW_Y_M_S;
  }
  return out;
}

/** The centre of mass, every bead weighing the same. */
export function centreM(x: readonly number[]): [number, number] {
  let sx = 0.0;
  let sy = 0.0;
  for (let i = 0; i < BEADS; i++) {
    sx += x[2 * i];
    sy += x[2 * i + 1];
  }
  return [sx / BEADS, sy / BEADS];
}

/** Whether a bead has reached the floor. */
export function landed(x: readonly number[]): boolean {
  for (let i = 0; i < BEADS; i++) if (x[2 * i + 1] <= -AXLE_M) return true;
  return false;
}

/** The step before which an event at `timeS` happens. */
export function stepAt(timeS: number | null): number | null {
  return timeS === null ? null : roundHalfEven(timeS / STEP_S);
}
