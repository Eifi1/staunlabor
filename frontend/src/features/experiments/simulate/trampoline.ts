/**
 * Higher with every jump, in the browser: a port of `backend/staunlabor/domain/experiments/trampoline.py` — the mat as a spring that
 * only pushes, the legs that stretch once in every contact, the share a bounce loses, the row of jumps this makes and the body at any
 * moment of it — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing moves at 60 frames a second and follows the sliders at once. Closed forms, no time loop. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";

const MAT_N_M = 5690;
export const FRAME_M = 1.15;
export const JUMPS = 20;

/** The engine's `Jumper`: the mass, how much the legs stretch, when in the contact (0 to 1), the share lost, the first fall's height. */
export interface Jumper {
  mass_kg: number;
  stretch_m: number;
  moment: number;
  loss: number;
  first_m: number;
}

/** The engine's `Jump`: from one highest point through the mat to the next. */
export interface Jump {
  from_m: number;
  touch_ms: number;
  leave_ms: number;
  push_depth_m: number;
  push_weights: number;
  work_j: number;
  lift_m: number;
  lost_m: number;
  next_m: number;
  lowest_m: number;
  lowest_s: number;
  peak: number;
  fall_s: number;
  before_s: number;
  after_s: number;
  rise_s: number;
}

/** The engine's `TrampolineFigures`. */
export interface TrampolineFigures {
  heights_m: number[];
  level_m: number | null;
  number: number;
  jump: Jump;
  floor: boolean;
  body_m: number;
  bent_m: number;
  mat_m: number;
  push: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Jumper.__post_init__`: the same bounds, the same refusals. */
function checkJumper(j: Jumper): void {
  if (!within(j.mass_kg, 40, 110)) throw new Error("the jumper weighs 40 to 110 kg");
  if (!within(j.stretch_m, 0, 0.2)) throw new Error("the legs stretch by naught to 0.2 m");
  if (!within(j.moment, 0, 1)) throw new Error("the legs stretch between touchdown and the mat's letting go");
  if (!within(j.loss, 0, 0.5)) throw new Error("a bounce loses naught to half of the energy");
  if (!within(j.first_m, 0.05, 5)) throw new Error("the first fall starts 0.05 to 5 m up");
}

const restM = (j: Jumper) => (j.mass_kg * G) / MAT_N_M;
const omegaOf = (j: Jumper) => Math.sqrt(MAT_N_M / j.mass_kg);

/** The mat's depth and the speed downwards `t` after they were `depth` and `down`. */
function swing(j: Jumper, depth: number, down: number, t: number): [number, number] {
  const [rest, omega] = [restM(j), omegaOf(j)];
  const [c, s] = [Math.cos(omega * t), Math.sin(omega * t)];
  return [rest + (depth - rest) * c + (down / omega) * s, down * c - omega * (depth - rest) * s];
}

/** The jump that begins `from` metres up. */
export function oneJump(j: Jumper, from: number): Jump {
  const [rest, omega, s] = [restM(j), omegaOf(j), j.stretch_m];
  const touch = Math.sqrt(2 * G * (from + s));
  const ahead = Math.atan2(rest, touch / omega);
  const before = (j.moment * (Math.PI + 2 * ahead)) / omega;
  const [reached, down] = swing(j, 0, touch, before);
  const depth = Math.max(0, reached);
  const reach = Math.hypot(depth + s - rest, down / omega);
  const phase = Math.atan2(down / omega, depth + s - rest);
  const after = Math.max(0, (phase + Math.acos(Math.max(-1, -rest / reach))) / omega);
  const falling = down >= 0;
  const lowest = falling ? rest + reach : Math.max(rest + Math.hypot(rest, touch / omega), depth + s);
  const lift = (s * (depth + s / 2)) / rest;
  const lost = j.loss * (from + lift);
  const high = from + lift - lost;
  return {
    from_m: from,
    touch_ms: touch,
    leave_ms: Math.sqrt(2 * G * high),
    push_depth_m: depth,
    push_weights: depth / rest,
    work_j: MAT_N_M * s * (depth + s / 2),
    lift_m: lift,
    lost_m: lost,
    next_m: high,
    lowest_m: lowest,
    lowest_s: falling ? before + phase / omega : (Math.PI / 2 + ahead) / omega,
    peak: lowest / rest,
    fall_s: touch / G,
    before_s: before,
    after_s: after,
    rise_s: Math.sqrt((2 * high) / G),
  };
}

/** The height a jump gives back exactly; `null` where nothing is lost. */
function levelM(j: Jumper): number | null {
  if (j.loss === 0) return null;
  const grows = (height: number) => oneJump(j, height).next_m > height;
  let [low, high] = [0, 1];
  while (grows(high)) [low, high] = [high, 2 * high];
  for (let k = 0; k < 60; k += 1) {
    const middle = (low + high) / 2;
    if (grows(middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** Up to `JUMPS` jumps in a row, the last the first whose mat would touch the floor. */
function row(j: Jumper): Jump[] {
  const jumps = [oneJump(j, j.first_m)];
  while (jumps.length < JUMPS && jumps[jumps.length - 1].lowest_m <= FRAME_M) {
    jumps.push(oneJump(j, jumps[jumps.length - 1].next_m));
  }
  return jumps;
}

/** The body's height, the legs' bend and the mat's depth when `share` of the jump's time is over. */
function momentOf(j: Jumper, jump: Jump, share: number): [number, number, number] {
  const s = j.stretch_m;
  const onMat = jump.before_s + jump.after_s;
  let t = share * (jump.fall_s + onMat + jump.rise_s);
  if (t <= jump.fall_s) return [jump.from_m - (G * t * t) / 2, s, 0];
  t -= jump.fall_s;
  if (t < jump.before_s) {
    const depth = Math.max(0, swing(j, 0, jump.touch_ms, t)[0]);
    return [-s - depth, s, depth];
  }
  if (t < onMat) {
    const down = swing(j, 0, jump.touch_ms, jump.before_s)[1];
    const depth = Math.max(0, swing(j, jump.push_depth_m + s, down, t - jump.before_s)[0]);
    return [-depth, 0, depth];
  }
  const left = Math.max(0, jump.rise_s - (t - onMat));
  return [jump.next_m - (G * left * left) / 2, s * (1 - left / jump.rise_s), 0];
}

export function figures(j: Jumper, at: number): TrampolineFigures {
  checkJumper(j);
  const jumps = row(j);
  if (!within(at, 0, jumps.length)) {
    throw new Error("the moment lies between the first highest point and the last");
  }
  const index = Math.min(Math.floor(at), jumps.length - 1);
  const jump = jumps[index];
  const [body, bent, mat] = momentOf(j, jump, at - index);
  return {
    heights_m: [j.first_m, ...jumps.map((one) => one.next_m)],
    level_m: levelM(j),
    number: index + 1,
    jump,
    floor: jump.lowest_m > FRAME_M,
    body_m: body,
    bent_m: bent,
    mat_m: mat,
    push: mat / restM(j),
  };
}
