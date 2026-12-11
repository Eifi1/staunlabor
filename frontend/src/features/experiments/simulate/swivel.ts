/**
 * The chair and the wheel, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/swivel.py` — the wheel's spin
 * `I_w·ω`, what turns with the chair `I_c(θ)`, the kept vertical part
 * `L_z = I_c·Ω + I_w·ω·cos θ`, the hands' torque and the chair's push, the
 * bearing's friction and the hands' turn of the axle, a frame's step, the run
 * and the figures — held to it by `simulate.test.ts`.
 *
 * Why here: the chair has to answer the reader's hand on the axle sixty times
 * a second, and the bearing's slow toll is a time loop; there is no route, and
 * a change to the model is made in Python first.
 */

import { degrees, radians, roundHalfEven } from "./python";

export const STEP_S = 1 / 60;
export const TILT_RATE_RAD_S = Math.PI;
export const MAX_DURATION_S = 120.0;
export const REACH_M: readonly [number, number] = [0.45, 0.7];
export const REPLAY: readonly (readonly [number, number])[] = [
  [1.0, 180.0],
  [11.0, 0.0],
];
export const REPLAY_S = 30.0;

/** The engine's `Wheel`. */
export interface Wheel {
  rim_kg: number;
  radius_m: number;
  turns_per_s: number;
}

/** The engine's `Chair`. */
export interface Chair {
  seated_kg_m2: number;
  arm_kg: number;
  shoulder_m: number;
  reach_m: number;
  friction_n_m: number;
}

export function makeWheel(rim_kg: number, radius_m: number, turns_per_s: number): Wheel {
  if (!(rim_kg >= 0.2 && rim_kg <= 10.0)) throw new Error("the rim weighs between 0.2 and 10 kg");
  if (!(radius_m >= 0.1 && radius_m <= 0.5)) throw new Error("the wheel's radius is between 10 and 50 cm");
  if (!(turns_per_s >= 0.0 && turns_per_s <= 10.0)) throw new Error("the wheel spins between 0 and 10 turns a second");
  return { rim_kg, radius_m, turns_per_s };
}

export function makeChair(c: Chair): Chair {
  if (!(c.seated_kg_m2 >= 0.5 && c.seated_kg_m2 <= 10.0))
    throw new Error("the chair and the seated person have between 0.5 and 10 kg·m²");
  if (!(c.arm_kg >= 0.0 && c.arm_kg <= 10.0)) throw new Error("an arm weighs between 0 and 10 kg");
  if (!(c.shoulder_m >= 0.0 && c.shoulder_m <= 0.4)) throw new Error("a shoulder is between 0 and 40 cm to the side");
  if (!(c.reach_m >= REACH_M[0] && c.reach_m <= REACH_M[1]))
    throw new Error(`the hands hold the hub between ${REACH_M[0]} and ${REACH_M[1]} m in front`);
  if (!(c.friction_n_m >= 0.0 && c.friction_n_m <= 2.0))
    throw new Error("the bearing's friction is between 0 and 2 N·m");
  return { ...c };
}

/** `I_w = m·r²`. */
export const spinInertiaKgM2 = (w: Wheel) => w.rim_kg * w.radius_m ** 2;

/** `m·r²/2`. */
export const acrossInertiaKgM2 = (w: Wheel) => (w.rim_kg * w.radius_m ** 2) / 2;

/** `ω = 2π·n`. */
export const spinRadS = (w: Wheel) => 2 * Math.PI * w.turns_per_s;

/** `I_w·ω`, kg·m²/s. */
export const spinMomentum = (w: Wheel) => spinInertiaKgM2(w) * spinRadS(w);

/** Both arms, `m_a·(s² + d²)/3` each. */
export const armsKgM2 = (c: Chair) => (2 * c.arm_kg * (c.shoulder_m ** 2 + c.reach_m ** 2)) / 3;

/** `I_c(θ)`. */
export const chairInertiaKgM2 = (c: Chair, w: Wheel, tilt: number) =>
  c.seated_kg_m2 + armsKgM2(c) + w.rim_kg * c.reach_m ** 2 + acrossInertiaKgM2(w) * Math.sin(tilt) ** 2;

/** `I_c·Ω = L_z − I_w·ω·cos θ`. */
export const chairShare = (w: Wheel, momentum: number, tilt: number) => momentum - spinMomentum(w) * Math.cos(tilt);

/** `Ω`, rad/s. */
export const chairRateRadS = (c: Chair, w: Wheel, momentum: number, tilt: number) =>
  chairShare(w, momentum, tilt) / chairInertiaKgM2(c, w, tilt);

/** `Ω = I_w·ω·(1 − cos θ)/I_c(θ)`: from rest upright, without loss. */
export const fromRestRadS = (c: Chair, w: Wheel, tilt: number) => chairRateRadS(c, w, spinMomentum(w), tilt);

/** `I_w·ω·|θ̇|`. */
export const handsTorqueNm = (w: Wheel, tiltRate: number) => spinMomentum(w) * Math.abs(tiltRate);

/** The push over a step: the wheel's upright part given up, over the step's time. */
export function pushNm(w: Wheel, before: number, after: number, dt: number): number {
  if (dt <= 0) throw new Error("a step takes time");
  return (spinMomentum(w) * (Math.cos(before) - Math.cos(after))) / dt;
}

/** The bearing over `dt`: towards naught, never past it. */
export function frictionStep(share: number, frictionNm: number, dt: number): number {
  if (share > 0) return Math.max(0.0, share - frictionNm * dt);
  return Math.min(0.0, share + frictionNm * dt);
}

/** The hands over `dt`: towards the wish, at most `TILT_RATE_RAD_S`. */
export function tiltStep(tilt: number, target: number, dt: number): number {
  if (!(target >= 0.0 && target <= Math.PI && tilt >= 0.0 && tilt <= Math.PI))
    throw new Error("the axle is tilted between upright and upside down");
  const reach = TILT_RATE_RAD_S * dt;
  if (Math.abs(target - tilt) <= reach + 1e-9) return target;
  return tilt + Math.sign(target - tilt) * reach;
}

/** The engine's `State`. */
export interface State {
  tilt_rad: number;
  momentum: number;
  turned_rad: number;
  rate_rad_s: number;
}

/** At rest, the wheel upright. */
export const rest = (w: Wheel): State => ({
  tilt_rad: 0.0,
  momentum: spinMomentum(w),
  turned_rad: 0.0,
  rate_rad_s: 0.0,
});

/** One frame: `L_z` changes by what the bearing took and nothing else. */
export function step(c: Chair, w: Wheel, s: State, target: number, dt: number): State {
  if (!(dt > 0 && dt <= 1)) throw new Error("a step lasts between 0 and 1 s");
  const tilt = tiltStep(s.tilt_rad, target, dt);
  const share = s.momentum - spinMomentum(w) * Math.cos(tilt);
  const kept = frictionStep(share, c.friction_n_m, dt);
  const rate = kept / chairInertiaKgM2(c, w, tilt);
  return {
    tilt_rad: tilt,
    momentum: s.momentum - (share - kept),
    turned_rad: s.turned_rad + rate * dt,
    rate_rad_s: rate,
  };
}

export interface SwivelRun {
  t: number[];
  tilt_deg: number[];
  turns_per_s: number[];
  momentum: number[];
  torque_n_m: number[];
  push_n_m: number[];
}

/** From rest upright, the loop under the reader's wishes `[at_s, tilt_deg]`. */
export function run(c: Chair, w: Wheel, moves: readonly (readonly [number, number])[], durationS: number): SwivelRun {
  if (!(durationS > 0 && durationS <= MAX_DURATION_S)) throw new Error(`a run lasts between 0 and ${MAX_DURATION_S} s`);
  const wishes = [...moves].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let s = rest(w);
  let target = 0.0;
  const out: SwivelRun = { t: [], tilt_deg: [], turns_per_s: [], momentum: [], torque_n_m: [], push_n_m: [] };
  const sample = (t: number, torque: number, push: number) => {
    out.t.push(t);
    out.tilt_deg.push(degrees(s.tilt_rad));
    out.turns_per_s.push(s.rate_rad_s / (2 * Math.PI));
    out.momentum.push(s.momentum);
    out.torque_n_m.push(torque);
    out.push_n_m.push(push);
  };
  sample(0.0, 0.0, 0.0);
  const steps = roundHalfEven(durationS / STEP_S);
  for (let n = 1; n <= steps; n++) {
    for (const [atS, tiltDeg] of wishes) if (atS < n * STEP_S) target = radians(tiltDeg);
    const before = s.tilt_rad;
    s = step(c, w, s, target, STEP_S);
    sample(n * STEP_S, handsTorqueNm(w, (s.tilt_rad - before) / STEP_S), pushNm(w, before, s.tilt_rad, STEP_S));
  }
  return out;
}

export interface SwivelFigures {
  wheel_inertia_kg_m2: number;
  wheel_momentum: number;
  chair_inertia_kg_m2: number;
  level_inertia_kg_m2: number;
  flip_turns_per_s: number;
  level_turns_per_s: number;
  flip_ratio: number;
  flip_torque_n_m: number;
  flip_energy_j: number;
  stops_after_s: number | null;
  back_turns_per_s: number;
}

export function figures(c: Chair, w: Wheel): SwivelFigures {
  const lW = spinMomentum(w);
  const upright = chairInertiaKgM2(c, w, 0.0);
  const flip = fromRestRadS(c, w, Math.PI);
  const level = fromRestRadS(c, w, Math.PI / 2);
  const replay = run(c, w, REPLAY, REPLAY_S);
  const backAt = replay.t.findIndex((t, n) => t > REPLAY[1][0] && replay.tilt_deg[n] === 0.0);
  return {
    wheel_inertia_kg_m2: spinInertiaKgM2(w),
    wheel_momentum: lW,
    chair_inertia_kg_m2: upright,
    level_inertia_kg_m2: chairInertiaKgM2(c, w, Math.PI / 2),
    flip_turns_per_s: flip / (2 * Math.PI),
    level_turns_per_s: level / (2 * Math.PI),
    flip_ratio: level > 0 ? flip / level : 0.0,
    flip_torque_n_m: handsTorqueNm(w, TILT_RATE_RAD_S),
    flip_energy_j: (upright * flip * flip) / 2,
    stops_after_s: c.friction_n_m > 0 && lW > 0 ? (2 * lW) / c.friction_n_m : null,
    back_turns_per_s: replay.turns_per_s[backAt],
  };
}
