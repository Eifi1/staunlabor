/**
 * Throttle in the air, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/throttle_in_air.py` — the flight, the
 * turning that wheel and bike share, the moment at which the action fits the landing and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader opens the throttle in mid-flight, at the screen's pace. Closed forms, no time loop. Not ported: the page's jump, which
 * comes with the defaults. A change to the model is made in Python first.
 */

const G0 = 9.80665;
const RADIUS_M = 0.297;

export type Action = "none" | "throttle" | "brake";
export const ACTIONS: readonly Action[] = ["none", "throttle", "brake"];

/** The engine's `Jump`: the take-off, m/s, degrees and degrees a second, what is done when, s, up to which rim speed, m/s, with which torque,
 *  N·m, the two moments of inertia, kg·m², and the landing's slope, degrees. */
export interface Jump {
  speed_m_s: number;
  ramp_deg: number;
  rate_deg_s: number;
  action: Action;
  at_s: number;
  top_m_s: number;
  torque_nm: number;
  wheel_kg_m2: number;
  body_kg_m2: number;
  slope_deg: number;
}

/** The engine's `Moment`. */
export interface Moment {
  x_m: number;
  y_m: number;
  pitch_deg: number;
  rate_deg_s: number;
  rim_m_s: number;
  turned_rad: number;
  wheel_nms: number;
  body_nms: number;
}

/** The engine's `JumpFigures`. */
export interface JumpFigures {
  flight_s: number;
  range_m: number;
  peak_m: number;
  spin_s: number;
  gain_deg_s: number;
  land_deg: number;
  untouched_deg: number;
  off_deg: number;
  match_s: number | null;
  total_nms: number;
}

const BOUNDS: readonly (readonly [Exclude<keyof Jump, "action">, number, number])[] = [
  ["speed_m_s", 5, 20],
  ["ramp_deg", 5, 40],
  ["rate_deg_s", -90, 90],
  ["at_s", 0, 3],
  ["top_m_s", 10, 60],
  ["torque_nm", 50, 5000],
  ["wheel_kg_m2", 0.1, 10],
  ["body_kg_m2", 10, 3000],
  ["slope_deg", 0, 40],
];

/** The engine's `Jump.__post_init__`: the same bounds, the same refusals. */
function checkJump(j: Jump): void {
  for (const [name, lowest, highest] of BOUNDS) {
    if (!(j[name] >= lowest && j[name] <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
  if (!ACTIONS.includes(j.action)) throw new Error(`action must be one of ${ACTIONS.join(", ")}`);
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** `2·v·sin α/g`: until the centre of mass is back at the height of the lip. */
function flightS(j: Jump): number {
  return (2 * j.speed_m_s * Math.sin(radians(j.ramp_deg))) / G0;
}

/** `Δω`: how much the wheel's speed, seen from the saddle, can change: up to the gear's end, or down to naught. */
function changeRadS(j: Jump): number {
  const start = j.speed_m_s / RADIUS_M + radians(j.rate_deg_s);
  if (j.action === "throttle") return Math.max(0, j.top_m_s / RADIUS_M - start);
  return j.action === "brake" ? -start : 0;
}

/** `Δq = J·Δω/(I + J)`. */
function fullGainRadS(j: Jump): number {
  return (j.wheel_kg_m2 * changeRadS(j)) / (j.body_kg_m2 + j.wheel_kg_m2);
}

/** `I·|Δq|/M`: how long the torque acts. */
function spinS(j: Jump): number {
  return (j.body_kg_m2 * Math.abs(fullGainRadS(j))) / j.torque_nm;
}

/** What the action has added by `t`: to the angle, rad, and to the turning, rad/s. */
function gained(j: Jump, t: number): [number, number] {
  const since = Math.max(0, t - j.at_s);
  const lasts = spinS(j);
  const gain = fullGainRadS(j);
  if (since >= lasts) return [gain * (since - lasts / 2), gain];
  const push = (Math.sign(gain) * j.torque_nm) / j.body_kg_m2;
  return [(push * since ** 2) / 2, push * since];
}

/** The bike `t` seconds after the lip. */
export function moment(j: Jump, t: number): Moment {
  if (!(t >= 0 && t <= flightS(j))) throw new Error("t_s must be within the flight");
  const ramp = radians(j.ramp_deg);
  const rate = radians(j.rate_deg_s);
  const [angle, faster] = gained(j, t);
  const ratio = j.body_kg_m2 / j.wheel_kg_m2;
  const start = j.speed_m_s / RADIUS_M;
  const spin = start + ratio * faster;
  return {
    x_m: j.speed_m_s * Math.cos(ramp) * t,
    y_m: j.speed_m_s * Math.sin(ramp) * t - (G0 * t ** 2) / 2,
    pitch_deg: degrees(ramp + rate * t + angle),
    rate_deg_s: degrees(rate + faster),
    rim_m_s: RADIUS_M * (spin + rate + faster),
    turned_rad: start * t + ratio * angle,
    wheel_nms: j.wheel_kg_m2 * spin,
    body_nms: -j.body_kg_m2 * (rate + faster),
  };
}

/** When the action has to begin for the bike to land as steep as the slope; `null` where no moment does. */
function matchS(j: Jump): number | null {
  const flight = flightS(j);
  const gain = fullGainRadS(j);
  const lasts = spinS(j);
  const need = radians(-j.slope_deg - j.ramp_deg - j.rate_deg_s * flight);
  if (need * gain <= 0) return null;
  const share = need / gain;
  const since = share >= lasts / 2 ? share + lasts / 2 : Math.sqrt(2 * lasts * share);
  return since <= flight ? flight - since : null;
}

/** The page's numbers for `j`. */
export function figures(j: Jump): JumpFigures {
  checkJump(j);
  const flight = flightS(j);
  const end = moment(j, flight);
  const over = end.pitch_deg + j.slope_deg + 180;
  return {
    flight_s: flight,
    range_m: end.x_m,
    peak_m: moment(j, flight / 2).y_m,
    spin_s: spinS(j),
    gain_deg_s: end.rate_deg_s - j.rate_deg_s,
    land_deg: end.pitch_deg,
    untouched_deg: j.ramp_deg + j.rate_deg_s * flight,
    off_deg: over - 360 * Math.floor(over / 360) - 180,
    match_s: matchS(j),
    total_nms: end.wheel_nms + end.body_nms,
  };
}
