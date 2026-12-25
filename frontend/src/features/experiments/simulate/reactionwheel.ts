/**
 * The telescope that turns by turning a wheel, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/reaction_wheel.py` — the wheel's turns for one of the telescope's, the fastest
 * turn from rest to rest, a star held against a torque from outside, with and without the magnetic rods, telescope and
 * wheel at any moment and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows the clock sixty times a second and the sliders at once. Closed forms, no time loop.
 * Not ported: the exhibit's own setting, which the page takes from the defaults. A change to the model is made in
 * Python first.
 */

export type Scene = "turn" | "hold";
type Phase = "blocked" | "still" | "turning" | "done" | "level" | "loading" | "lost" | "unloading" | "empty";

export const MOST_RPM = 3000;
const RODS_NM = 0.34;
export const ANGLE_DEG: readonly [number, number] = [-180, 180];
export const TORQUE_NM: readonly [number, number] = [0.1, 1];
export const LOAD_NM: readonly [number, number] = [0, 0.4];
export const WHEEL_KG_M2: readonly [number, number] = [0.2, 3];
export const CRAFT_KG_M2: readonly [number, number] = [10_000, 150_000];
const RPM = (2 * Math.PI) / 60;
/** How far a lost telescope is watched, rad, and how long one where nothing changes any more, s. */
const DRIFT_RAD = Math.PI / 2;
const WATCH_S = 600;

/** The engine's `Setup`. */
export interface Setup {
  scene: Scene;
  angle_deg: number;
  torque_nm: number;
  start_rpm: number;
  load_nm: number;
  rods: boolean;
  wheel_kg_m2: number;
  craft_kg_m2: number;
}

/** The engine's `Moment`: angles in rad, anticlockwise; the wheel's speed against the telescope. */
export interface Moment {
  phase: Phase;
  angle_rad: number;
  rate_rad_s: number;
  wheel_rpm: number;
}

/** The engine's `WheelFigures`. */
export interface WheelFigures {
  turns_per_turn: number;
  wheel_turns: number;
  turn_s: number | null;
  peak_deg_min: number;
  peak_rpm: number;
  most_nms: number;
  full_s: number | null;
  empty_s: number | null;
}

/** The engine's `Turn`. */
interface Turn {
  peak_rad_s: number;
  ramp_s: number;
  coast_s: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.scene !== "turn" && s.scene !== "hold") throw new Error("the telescope turns or holds");
  const bounds: [string, number, readonly [number, number]][] = [
    ["the angle, degrees,", s.angle_deg, ANGLE_DEG],
    ["the motor's torque, N·m,", s.torque_nm, TORQUE_NM],
    ["the wheel's speed, rpm,", s.start_rpm, [-MOST_RPM, MOST_RPM]],
    ["the torque from outside, N·m,", s.load_nm, LOAD_NM],
    ["the wheel's moment of inertia, kg·m²,", s.wheel_kg_m2, WHEEL_KG_M2],
    ["the telescope's moment of inertia, kg·m²,", s.craft_kg_m2, CRAFT_KG_M2],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

function turnsPerTurn(s: Setup): number {
  return (s.craft_kg_m2 + s.wheel_kg_m2) / s.wheel_kg_m2;
}

function turn(s: Setup): Turn | null {
  const angle = Math.abs(radians(s.angle_deg));
  if (angle === 0) return { peak_rad_s: 0, ramp_s: 0, coast_s: 0 };
  // Turning anticlockwise, the telescope drives the wheel's speed down, clockwise up.
  const room = MOST_RPM + (s.angle_deg > 0 ? s.start_rpm : -s.start_rpm);
  if (room <= 0) return null;
  const speedsUp = s.torque_nm / s.craft_kg_m2;
  const fastest = (room * RPM) / turnsPerTurn(s);
  const straight = Math.sqrt(angle * speedsUp);
  if (straight <= fastest) return { peak_rad_s: straight, ramp_s: straight / speedsUp, coast_s: 0 };
  const ramp = fastest / speedsUp;
  return { peak_rad_s: fastest, ramp_s: ramp, coast_s: angle / fastest - ramp };
}

/** How the held wheel's momentum goes: legs before the last, and the last, each [N·m, seconds]. */
function legsOf(s: Setup): { before: [number, number][]; last: [number, number] } {
  const most = s.wheel_kg_m2 * MOST_RPM * RPM;
  let h = s.wheel_kg_m2 * s.start_rpm * RPM;
  const before: [number, number][] = [];
  if (s.rods && h !== 0) {
    // The rods push the wheel's momentum towards naught, with the load or against it.
    const rate = s.load_nm - Math.sign(h) * RODS_NM;
    if (rate * h < 0) {
      before.push([rate, -h / rate]);
      h = 0;
    }
  }
  // At naught the rods take up the load, as far as they reach.
  const rate = s.rods ? Math.max(0, s.load_nm - RODS_NM) : s.load_nm;
  return { before, last: [rate, rate > 0 ? (most - h) / rate : Infinity] };
}

const total = (legs: [number, number][]) => legs.reduce((sum, [, seconds]) => sum + seconds, 0);

export function lastsS(s: Setup): number {
  checkSetup(s);
  if (s.scene === "turn") {
    const plan = turn(s);
    return plan === null ? 0 : 2 * plan.ramp_s + plan.coast_s;
  }
  const { before, last } = legsOf(s);
  const [rate, seconds] = last;
  const done = total(before);
  if (seconds === Infinity) return done + WATCH_S;
  return done + seconds + Math.sqrt((2 * DRIFT_RAD * (s.craft_kg_m2 + s.wheel_kg_m2)) / rate);
}

function turning(s: Setup, t: number): Moment {
  const plan = turn(s);
  if (plan === null) return { phase: "blocked", angle_rad: 0, rate_rad_s: 0, wheel_rpm: s.start_rpm };
  if (plan.peak_rad_s === 0) return { phase: "still", angle_rad: 0, rate_rad_s: 0, wheel_rpm: s.start_rpm };
  const angle = Math.abs(radians(s.angle_deg));
  const speedsUp = s.torque_nm / s.craft_kg_m2;
  const left = 2 * plan.ramp_s + plan.coast_s - t;
  let rate = plan.peak_rad_s;
  let gone = plan.peak_rad_s * (t - plan.ramp_s / 2);
  if (left <= 0) {
    rate = 0;
    gone = angle;
  } else if (t < plan.ramp_s) {
    rate = speedsUp * t;
    gone = (speedsUp * t * t) / 2;
  } else if (left < plan.ramp_s) {
    rate = speedsUp * left;
    gone = angle - (speedsUp * left * left) / 2;
  }
  const way = s.angle_deg > 0 ? 1 : -1;
  return {
    phase: left <= 0 ? "done" : "turning",
    angle_rad: way * gone,
    rate_rad_s: way * rate,
    wheel_rpm: s.start_rpm - (way * rate * turnsPerTurn(s)) / RPM,
  };
}

function holding(s: Setup, since: number): Moment {
  let t = since;
  let h = s.wheel_kg_m2 * s.start_rpm * RPM;
  const { before, last } = legsOf(s);
  const still = (phase: Phase, momentum: number): Moment => ({
    phase,
    angle_rad: 0,
    rate_rad_s: 0,
    wheel_rpm: momentum / s.wheel_kg_m2 / RPM,
  });
  for (const [rate, seconds] of before) {
    if (t < seconds) return still("unloading", h + rate * t);
    t -= seconds;
    h = 0;
  }
  const [rate, seconds] = last;
  if (t < seconds) return still(rate > 0 ? "loading" : s.rods && h === 0 ? "empty" : "level", h + rate * t);
  // The wheel at its limit: telescope and wheel turn as one body.
  const speedsUp = rate / (s.craft_kg_m2 + s.wheel_kg_m2);
  const adrift = t - seconds;
  return {
    phase: "lost",
    angle_rad: (speedsUp * adrift * adrift) / 2,
    rate_rad_s: speedsUp * adrift,
    wheel_rpm: MOST_RPM,
  };
}

export function moment(s: Setup, t: number): Moment {
  checkSetup(s);
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time is naught or later");
  return s.scene === "turn" ? turning(s, t) : holding(s, t);
}

export function figures(s: Setup): WheelFigures {
  checkSetup(s);
  const plan = turn(s);
  const peak = plan?.peak_rad_s ?? 0;
  const ratio = turnsPerTurn(s);
  const { before, last } = legsOf(s);
  const done = total(before);
  return {
    turns_per_turn: ratio,
    wheel_turns: (Math.abs(s.angle_deg) / 360) * ratio,
    turn_s: plan && 2 * plan.ramp_s + plan.coast_s,
    peak_deg_min: ((peak * 180) / Math.PI) * 60,
    peak_rpm: s.start_rpm - ((s.angle_deg < 0 ? -peak : peak) * ratio) / RPM,
    most_nms: s.wheel_kg_m2 * MOST_RPM * RPM,
    full_s: last[1] === Infinity ? null : done + last[1],
    empty_s: before.length > 0 ? done : null,
  };
}
