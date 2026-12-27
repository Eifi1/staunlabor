/**
 * The sprinkler in reverse, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/reverse_sprinkler.py` (the arms' turning as the pump starts, runs and stops, and
 * the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the pump, the arms and the bearing are the reader's, and every change is worked out anew. A change to the
 * model is made in Python first.
 */

import { rk4 } from "./numerics";

const WATER_KG_M3 = 1000;
export const BORE_M = 0.008;
export const OUTER_M = 0.01;
const ACRYLIC_KG_M3 = 1180;
export const TIP_M = 0.03;
const ARMS = 2;
const DRAG = 1.15;
const RAMP_S = 0.5;
export const ON_S = 20;
export const AFTER_S = 5;
export const STEP_S = 0.01;

export type Mode = "blow" | "suck";

/** The engine's `Run`. */
export interface Run {
  mode: Mode;
  flow_ml_s: number;
  arm_m: number;
  friction_unm: number;
  offset_mm: number;
}

/** The engine's `Track`: rad/s and rad, positive where the arms back away from the jets. */
export interface Track {
  speed: number[];
  angle: number[];
}

/** The engine's `SprinklerFigures`. */
export interface SprinklerFigures {
  water_ms: number;
  suction_pa: number;
  mouth_mn: number;
  jets_unm: number;
  inner_unm: number;
  blow_rpm: number;
  suck_rpm: number;
  slower: number | null;
  start_rpm: number;
  jerk_rpm: number;
  least_ml_s: number | null;
}

const within = (value: number, low: number, high: number) => value >= low && value <= high;

/** The engine's `Run.__post_init__`: the same bounds, the same refusals. */
function checkRun(run: Run): void {
  if (run.mode !== "blow" && run.mode !== "suck") throw new RangeError("the pump blows or sucks");
  if (!within(run.flow_ml_s, 10, 300)) throw new RangeError("the pump moves 10 to 300 mL/s");
  if (!within(run.arm_m, 0.05, 0.2)) throw new RangeError("an arm is 0.05 to 0.2 m long");
  if (!within(run.friction_unm, 0, 5000)) throw new RangeError("the bearing holds back with 0 to 5000 µN·m");
  if (!within(run.offset_mm, 0, 1)) throw new RangeError("the inner jets miss the middle by 0 to 1 mm");
}

/** The balance's coefficients in SI units, at full flow (the engine's `_Parts`). */
function parts(run: Run) {
  checkRun(run);
  const flow = run.flow_ml_s * 1e-6;
  const arm = run.arm_m;
  const bore = (Math.PI * BORE_M ** 2) / 4;
  const outer = (Math.PI * OUTER_M ** 2) / 4;
  const speed = flow / (ARMS * bore);
  const tube = ACRYLIC_KG_M3 * (outer - bore) + WATER_KG_M3 * bore;
  // Moved sideways, the arms take the water along that they displace; the tips move along themselves.
  const arms = ((tube + WATER_KG_M3 * outer) * arm ** 3) / 3;
  const tips = tube * (arm ** 2 * TIP_M + TIP_M ** 3 / 3);
  return {
    speed,
    jets: WATER_KG_M3 * flow * speed * arm,
    inner: WATER_KG_M3 * flow * speed * run.offset_mm * 1e-3,
    carried: WATER_KG_M3 * flow * (arm ** 2 + TIP_M ** 2),
    stream: WATER_KG_M3 * flow * arm * TIP_M,
    drag: (ARMS * WATER_KG_M3 * DRAG * OUTER_M * arm ** 4) / 8,
    friction: run.friction_unm * 1e-6,
    inertia: ARMS * (arms + tips),
  };
}

/** The arms every `STEP_S` from the pump's start. */
export function track(run: Run): Track {
  const p = parts(run);
  const sign = run.mode === "blow" ? 1 : -1;
  const ramp = Math.round(RAMP_S / STEP_S);
  const on = Math.round(ON_S / STEP_S);
  /** The pump's share of its full flow at a step's start, and how much it grows a second. */
  const pumpAt = (step: number): [number, number] => {
    if (step < ramp) return [step / ramp, 1 / RAMP_S];
    if (step < on) return [1, 0];
    const left = Math.max(0, 1 - (step - on) / ramp);
    return [left, left > 0 ? -1 / RAMP_S : 0];
  };
  const speed = [0];
  const angle = [0];
  for (let step = 0; step < on + Math.round(AFTER_S / STEP_S); step += 1) {
    const [share, grows] = pumpAt(step);
    /** Every torque but the bearing's, `t` seconds into the step. */
    const push = (t: number, turn: number) => {
      const q = share + grows * t;
      const through = sign > 0 ? q * q * p.jets - q * p.carried * turn : -q * q * p.inner;
      return sign * p.stream * grows + through - p.drag * turn * Math.abs(turn);
    };
    const turn = speed[step];
    const start = push(STEP_S / 2, 0);
    const way = (turn !== 0 ? turn : start) < 0 ? -1 : 1;
    let now = 0;
    if (turn !== 0 || Math.abs(start) > p.friction) {
      [now] = rk4((t, [y]) => [(push(t, y) - way * p.friction) / p.inertia], 0, [turn], STEP_S);
      // Friction stops the arms; it does not turn them round.
      if (now * way < 0) now = 0;
    }
    speed.push(now);
    angle.push(angle[step] + ((turn + now) / 2) * STEP_S);
  }
  return { speed, angle };
}

/** Radians a second as turns a minute. */
export const rpm = (radS: number) => (radS * 30) / Math.PI;

/** The page's numbers for one run, both ways of pumping whatever its `mode`. */
export function figures(run: Run): SprinklerFigures {
  const p = parts(run);
  const drive = p.jets - p.friction;
  const blow = drive > 0 ? (2 * drive) / (p.carried + Math.sqrt(p.carried ** 2 + 4 * p.drag * drive)) : 0;
  const suck = Math.sqrt(Math.max(0, p.inner - p.friction) / p.drag);
  const on = Math.round(ON_S / STEP_S);
  const sucked = track({ ...run, mode: "suck" });
  const pressure = WATER_KG_M3 * p.speed ** 2;
  return {
    water_ms: p.speed,
    suction_pa: pressure,
    mouth_mn: (1000 * pressure * Math.PI * BORE_M ** 2) / 4,
    jets_unm: 1e6 * p.jets,
    inner_unm: 1e6 * p.inner,
    blow_rpm: rpm(blow),
    suck_rpm: rpm(suck),
    slower: suck > 0 ? blow / suck : null,
    start_rpm: rpm(p.stream / p.inertia),
    jerk_rpm: rpm(Math.max(0, -Math.min(...sucked.speed.slice(0, on + 1)))),
    least_ml_s: p.inner > 0 ? run.flow_ml_s * Math.sqrt(p.friction / p.inner) : null,
  };
}
