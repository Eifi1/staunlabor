/**
 * The club that takes the swing, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/golf_swing.py`, two pendulums, the arms and the club, with the wrists as their
 * hinge, and Rod White's coasting swing, held to it by `simulate.test.ts`.
 *
 * Why here: the drawing, the charts and the figures follow the sliders at once, and the page lets the swing run through
 * the states a run returns. A change to the model is made in Python first.
 */

import { G } from "./constants";
import { rk4, STEP_S } from "./numerics";
import { degrees, radians } from "./python";

const ARM_KG = 7.312;
export const ARM_M = 0.615;
const ARM_CENTRE_M = 0.326;
const ARM_INERTIA = 1.15;
const CLUB_KG = 0.394;
export const CLUB_M = 1.105;
const CLUB_CENTRE_M = 0.753;
const CLUB_INERTIA = 0.077;
const PLANE_DEG = 60.0;
export const START_DEG = 90.0;
const IMPACT_DEG = 270.0;
const COAST_ARM_KG = 3.0;
const COAST_HEAD_KG = 0.2;
const COAST_ARM_M = 0.67;
const COAST_CLUB_M = 1.0;
export const COCKS_DEG: readonly [number, number] = [60.0, 150.0];
export const SHOULDERS_NM: readonly [number, number] = [60.0, 160.0];
export const PUSHES_NM: readonly [number, number] = [0.0, 20.0];
export const PUSH_FROM_DEG: readonly [number, number] = [0.0, 180.0];
const MOST_S = 3.0;
const HALVINGS = 40;

const CLUB_ABOUT_WRIST = CLUB_INERTIA + CLUB_KG * CLUB_CENTRE_M ** 2;
const COUPLING = CLUB_KG * CLUB_CENTRE_M * ARM_M;
const ALL_ABOUT_SHOULDER = ARM_INERTIA + CLUB_ABOUT_WRIST + CLUB_KG * ARM_M ** 2;
const PULL = G * Math.sin(radians(PLANE_DEG));
const ARM_WEIGHT = PULL * (ARM_KG * ARM_CENTRE_M + CLUB_KG * ARM_M);
const CLUB_WEIGHT = PULL * CLUB_KG * CLUB_CENTRE_M;

/** The engine's `State`: θ₁, its rate, θ₂, its rate, in radians and seconds. */
export type State = readonly number[];

/** The engine's `Swing`. */
export interface Swing {
  cock_deg: number;
  shoulder_nm: number;
  push_nm: number;
  push_from_deg: number;
}

/** The engine's `Downswing`. */
export interface Downswing {
  times_s: number[];
  states: State[];
  release: number;
  pushed_rad: number;
}

/** The engine's `SwingFigures`. */
export interface SwingFigures {
  speed_ms: number;
  hands_top_ms: number;
  hands_ms: number;
  time_s: number;
  release_s: number;
  release_deg: number;
  turn_deg: number;
  wrist_deg: number;
  arm_j: number;
  club_j: number;
  shoulder_j: number;
  wrist_j: number;
  gravity_j: number;
  free_ms: number;
  stiff_ms: number;
  coast_share: number;
  stop_kg: number;
}

/** The engine's `Swing.__post_init__`: the same bounds, the same refusals. */
function checkSwing(swing: Swing): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the angle between arms and club in degrees", swing.cock_deg, COCKS_DEG],
    ["the shoulders' torque in newton metres", swing.shoulder_nm, SHOULDERS_NM],
    ["the wrists' push in newton metres", swing.push_nm, PUSHES_NM],
    ["the arms' turn at the push in degrees", swing.push_from_deg, PUSH_FROM_DEG],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(Number.isFinite(value) && value >= least && value <= most)) {
      throw new Error(`${name} is ${least} to ${most}`);
    }
  }
}

function heldRate(swing: Swing, [arm, , wrist]: State): number {
  const weight = CLUB_WEIGHT * Math.cos(arm + wrist) + ARM_WEIGHT * Math.cos(arm);
  return (swing.shoulder_nm - weight) / (ALL_ABOUT_SHOULDER + 2 * COUPLING * Math.cos(wrist));
}

function holdingNm(swing: Swing, y: State): number {
  const [arm, rate, wrist] = y;
  const turning = (CLUB_ABOUT_WRIST + COUPLING * Math.cos(wrist)) * heldRate(swing, y);
  return turning + COUPLING * Math.sin(wrist) * rate ** 2 + CLUB_WEIGHT * Math.cos(arm + wrist);
}

function freeRates(swing: Swing, push: number, [arm, rate, wrist, opening]: State): number[] {
  const bend = COUPLING * Math.sin(wrist);
  const a = ALL_ABOUT_SHOULDER + 2 * COUPLING * Math.cos(wrist);
  const b = CLUB_ABOUT_WRIST + COUPLING * Math.cos(wrist);
  const d = CLUB_ABOUT_WRIST;
  const clubWeight = CLUB_WEIGHT * Math.cos(arm + wrist);
  const first = swing.shoulder_nm + (2 * rate + opening) * opening * bend - clubWeight - ARM_WEIGHT * Math.cos(arm);
  const second = push - bend * rate ** 2 - clubWeight;
  const whole = a * d - b * b;
  return [rate, (first * d - b * second) / whole, opening, (a * second - b * first) / whole];
}

export function run(swing: Swing): Downswing {
  checkSwing(swing);
  let y: State = [radians(START_DEG), 0, radians(swing.cock_deg - 180), 0];
  let t = 0;
  const times = [t];
  const states = [y];
  let held = true;
  let pushing = swing.push_from_deg <= 0;
  let release = 0;
  let pushedFrom = y[2];
  const pushAt = radians(START_DEG + swing.push_from_deg);
  const ball = radians(IMPACT_DEG);

  const happens = (at: State) =>
    (!pushing && at[0] >= pushAt) ||
    (held && holdingNm(swing, at) <= (pushing ? swing.push_nm : 0)) ||
    at[0] + at[2] >= ball;
  const rates = (_: number, at: State) =>
    held ? [at[1], heldRate(swing, at), 0, 0] : freeRates(swing, pushing ? swing.push_nm : 0, at);

  if (happens(y)) held = false;
  while (t < MOST_S) {
    let step = STEP_S;
    let next = rk4(rates, t, y, step);
    if (happens(next)) {
      let low = 0;
      for (let k = 0; k < HALVINGS; k += 1) {
        const middle = (low + step) / 2;
        if (happens(rk4(rates, t, y, middle))) step = middle;
        else low = middle;
      }
      next = rk4(rates, t, y, step);
    }
    t += step;
    y = next;
    times.push(t);
    states.push(y);
    if (!pushing && y[0] >= pushAt) {
      pushing = true;
      pushedFrom = y[2];
    }
    if (y[0] + y[2] >= ball) {
      return { times_s: times, states, release, pushed_rad: pushing ? y[2] - pushedFrom : 0 };
    }
    if (held && holdingNm(swing, y) <= (pushing ? swing.push_nm : 0)) {
      held = false;
      release = times.length - 1;
    }
  }
  throw new Error(`the club does not reach the ball within ${MOST_S} s`);
}

export function headVelocity([arm, rate, wrist, opening]: State): [number, number] {
  const hands = ARM_M * rate;
  const head = CLUB_M * (rate + opening);
  const onwards = -hands * Math.sin(arm) - head * Math.sin(arm + wrist);
  return [onwards, hands * Math.cos(arm) + head * Math.cos(arm + wrist)];
}

export function energiesJ([, rate, wrist, opening]: State): [number, number] {
  const whole = rate + opening;
  const club =
    CLUB_KG * (ARM_M * rate) ** 2 + CLUB_ABOUT_WRIST * whole ** 2 + 2 * COUPLING * Math.cos(wrist) * rate * whole;
  return [(ARM_INERTIA * rate ** 2) / 2, club / 2];
}

function gravityJ(y: State): number {
  return -ARM_WEIGHT * Math.sin(y[0]) - CLUB_WEIGHT * Math.sin(y[0] + y[2]);
}

function stiffMs(swing: Swing): number {
  const work = swing.shoulder_nm * Math.PI + 2 * (ARM_WEIGHT + CLUB_WEIGHT);
  return (ARM_M + CLUB_M) * Math.sqrt((2 * work) / (ALL_ABOUT_SHOULDER + 2 * COUPLING));
}

function coast(cockDeg: number): [number, number] {
  const opened = 1 + Math.cos(radians(cockDeg));
  const reach = (COAST_ARM_M + COAST_CLUB_M) ** 2;
  const arms = COAST_ARM_KG * COAST_ARM_M ** 2;
  const head = COAST_HEAD_KG * reach;
  const before = arms + COAST_HEAD_KG * (reach - 2 * COAST_ARM_M * COAST_CLUB_M * opened);
  const mean = before / (arms + head);
  const spin = mean + Math.sqrt((arms / head) * mean * (1 - mean));
  return [(head * spin ** 2) / before, (COAST_ARM_KG * COAST_ARM_M) / (2 * opened * COAST_CLUB_M)];
}

export function figures(swing: Swing): SwingFigures {
  const swung = run(swing);
  const { states, times_s: times, release } = swung;
  const start = states[0];
  const end = states[states.length - 1];
  const free = swing.push_nm > 0 ? run({ ...swing, push_nm: 0 }) : swung;
  const [arm_j, club_j] = energiesJ(end);
  const [coast_share, stop_kg] = coast(swing.cock_deg);
  return {
    speed_ms: headVelocity(end)[0],
    hands_top_ms: ARM_M * Math.max(...states.map((y) => y[1])),
    hands_ms: ARM_M * end[1],
    time_s: times[times.length - 1],
    release_s: times[release],
    release_deg: degrees(states[release][0]) - START_DEG,
    turn_deg: degrees(end[0]) - START_DEG,
    wrist_deg: degrees(end[2]),
    arm_j,
    club_j,
    shoulder_j: swing.shoulder_nm * (end[0] - start[0]),
    wrist_j: swing.push_nm * swung.pushed_rad,
    gravity_j: gravityJ(end) - gravityJ(start),
    free_ms: headVelocity(free.states[free.states.length - 1])[0],
    stiff_ms: stiffMs(swing),
    coast_share,
    stop_kg,
  };
}
