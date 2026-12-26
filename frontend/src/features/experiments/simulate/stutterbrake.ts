/**
 * Braking without a skid (the page `stutterbrake`), in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/abs_brake.py` — the grip and how braking and steering share it, the wheel under its
 * brake, the antilock's valve, the driver who steers out and back, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the sliders move both cars at once. A whole run is some twelve thousand Runge–Kutta steps, some tens of milliseconds at most.
 * The asphalts' constants come from the port of the page `brakes`, as in the engine. A change to the model is made in Python
 * first.
 */

import { ROADS as ASPHALT } from "./brakes";

const G0 = 9.80665;
const KMH = 3.6;
const ROADS = {
  dry: ASPHALT.dry,
  wet: ASPHALT.wet,
  gravel: [14.0, 1.0, 0.6, 0.0],
} as const;
const QUARTER_KG = 400.0;
const INERTIA = 1.0;
const RADIUS_M = 0.3;
const UP_RATE = 12000.0;
const DOWN_RATE = 24000.0;
const TORQUE_MOST = 3000.0;
export const SLIP_HIGH = 0.18;
export const SLIP_LOW = 0.1;
const OFF_KMH = 6.0;
const LANE_M = 3.0;
const TURN_DEG = 12.0;
const CLEAR_M = 2.0;
const STEP_S = 0.00025;
const SAMPLE = 20;
const STAND_M_S = 0.01;
const SPEED_LEAST = 20.0;
const SPEED_MOST = 130.0;
const STEER_MOST = 10.0;
const AHEAD_LEAST = 5.0;
const AHEAD_MOST = 150.0;

export type Road = keyof typeof ROADS;

/** The engine's `Drive`: the speed as the pedal goes down, the angle steered, how far ahead the obstacle stands, the road. */
export interface Drive {
  speed_kmh: number;
  steer_deg: number;
  ahead_m: number;
  road: Road;
}

/** The engine's `Moment`. */
export interface Moment {
  time_s: number;
  along_m: number;
  side_m: number;
  turn: number;
  car_kmh: number;
  rim_kmh: number;
  torque_nm: number;
  steer: number;
}

export type Outcome = "stops" | "passes" | "hits";

/** The engine's `Run`. */
export interface Run {
  trace: Moment[];
  stop_m: number;
  stop_s: number;
  side_m: number;
  reach_s: number | null;
  reach_kmh: number;
  outcome: Outcome;
  lock_s: number;
  releases: number;
  per_second: number;
}

/** The engine's `BrakeFigures`. */
export interface BrakeFigures {
  locked: Run;
  antilock: Run;
  longer_pc: number;
  hold_nm: number;
  side_grip: number;
  brake_grip: number;
  side_locked: number;
  brake_locked: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;
const radians = (deg: number) => deg * (Math.PI / 180);

/** The engine's `Drive.__post_init__`: the same bounds, the same refusals. */
function checkDrive(c: Drive): void {
  if (!within(c.speed_kmh, SPEED_LEAST, SPEED_MOST)) throw new Error("the cars do 20 to 130 km/h");
  if (!within(c.steer_deg, 0, STEER_MOST)) throw new Error("the driver steers by naught to 10 degrees");
  if (!within(c.ahead_m, AHEAD_LEAST, AHEAD_MOST)) throw new Error("the obstacle stands 5 to 150 metres ahead");
  if (!(c.road in ROADS)) throw new Error("the road is dry, wet or gravel");
}

function grip(road: Road, slip: number): number {
  const [b, c, d, e] = ROADS[road];
  const x = b * slip;
  return d * Math.sin(c * Math.atan(x - e * (x - Math.atan(x))));
}

/** The engine's `shares`: the grip along the way and across it; `rim` is the rim's speed over the car's. */
export function shares(road: Road, steer: number, rim: number): [number, number] {
  const along = 1 - rim * Math.cos(steer);
  const across = rim * Math.sin(steer);
  const slip = Math.min(1, Math.sqrt(along * along + across * across));
  if (slip < 1e-12) return [0, 0];
  const mu = grip(road, slip);
  return [(mu * along) / slip, (mu * across) / slip];
}

/** v, the direction of travel, ω, along, across. */
type State = [number, number, number, number, number];

function rates(road: Road, steer: number, torque: number, [v, turn, omega]: State): State {
  const [braking, steering] = shares(road, steer, (omega * RADIUS_M) / v);
  const driving = RADIUS_M * QUARTER_KG * G0 * (braking * Math.cos(steer) - steering * Math.sin(steer));
  let spin = (driving - torque) / INERTIA;
  if (omega <= 0 && spin < 0) spin = 0;
  return [-G0 * braking, (G0 * steering) / v, spin, v * Math.cos(turn), v * Math.sin(turn)];
}

const moved = (s: State, k: State, by: number): State => [
  Math.max(STAND_M_S / 10, s[0] + by * k[0]),
  s[1] + by * k[1],
  Math.max(0, s[2] + by * k[2]),
  s[3] + by * k[3],
  s[4] + by * k[4],
];

/** One step of classical Runge–Kutta, the torque running evenly from `first` to `last`. */
function step(road: Road, steer: number, first: number, last: number, state: State): State {
  const middle = (first + last) / 2;
  const k1 = rates(road, steer, first, state);
  const k2 = rates(road, steer, middle, moved(state, k1, STEP_S / 2));
  const k3 = rates(road, steer, middle, moved(state, k2, STEP_S / 2));
  const k4 = rates(road, steer, last, moved(state, k3, STEP_S));
  const sum = (i: number) => k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i];
  return moved(state, [sum(0), sum(1), sum(2), sum(3), sum(4)], STEP_S / 6);
}

/** The engine's `_Driver`: steers out, holds, steers back, straight on. */
class Driver {
  private phase = 0;
  private gained = 0;
  readonly steer: number;
  constructor(steer: number) {
    this.steer = steer;
  }

  angle(turn: number, side: number): number {
    if (this.phase === 0 && (side >= LANE_M / 2 || turn >= radians(TURN_DEG))) {
      this.phase = 1;
      this.gained = side;
    }
    if (this.phase === 1 && side >= LANE_M - this.gained) this.phase = 2;
    if (this.phase === 2 && turn <= 0) this.phase = 3;
    return [this.steer, 0, -this.steer, 0][this.phase];
  }
}

/** The engine's `_Antilock`: the valve, open for more brake or letting it go. */
class Antilock {
  releases = 0;
  private opening = true;
  private first = 0;
  private last = 0;
  private readonly works: boolean;
  constructor(works: boolean) {
    this.works = works;
  }

  rate(time: number, v: number, omega: number): number {
    const slip = 1 - (omega * RADIUS_M) / v;
    if (!this.works || v * KMH <= OFF_KMH) return UP_RATE;
    if (this.opening && slip > SLIP_HIGH) {
      this.opening = false;
      if (!this.releases) this.first = time;
      this.releases += 1;
      this.last = time;
    } else if (!this.opening && slip < SLIP_LOW) this.opening = true;
    return this.opening ? UP_RATE : -DOWN_RATE;
  }

  perSecond(): number {
    return this.releases > 1 ? (this.releases - 1) / (this.last - this.first) : 0;
  }
}

function outcomeOf(reached: boolean, side: number): Outcome {
  if (!reached) return "stops";
  return side >= CLEAR_M ? "passes" : "hits";
}

/** The engine's `brake`: one car from the pedal's stamp to its stand, step by step. */
function brake(c: Drive, antilock: boolean): Run {
  const start = c.speed_kmh / KMH;
  const driver = new Driver(radians(c.steer_deg));
  const valve = new Antilock(antilock);
  let state: State = [start, 0, (start * Math.cos(driver.steer)) / RADIUS_M, 0, 0];
  let torque = 0;
  let steps = 0;
  let lock = 0;
  let reached: { at: number; side: number; kmh: number } | null = null;
  const trace: Moment[] = [];
  while (state[0] > STAND_M_S) {
    const [v, turn, omega, x, y] = state;
    const time = steps * STEP_S;
    const steer = driver.angle(turn, y);
    if (steps % SAMPLE === 0) {
      trace.push({
        time_s: time,
        along_m: x,
        side_m: y,
        turn,
        car_kmh: v * KMH,
        rim_kmh: omega * RADIUS_M * KMH,
        torque_nm: torque,
        steer,
      });
    }
    const after = Math.min(TORQUE_MOST, Math.max(0, torque + valve.rate(time, v, omega) * STEP_S));
    state = step(c.road, steer, torque, after, state);
    torque = after;
    steps += 1;
    if (lock === 0 && state[2] <= 0) lock = steps * STEP_S;
    if (!reached && state[3] >= c.ahead_m) reached = { at: steps * STEP_S, side: state[4], kmh: state[0] * KMH };
  }
  const [, turn, , x, y] = state;
  const end = steps * STEP_S;
  trace.push({ time_s: end, along_m: x, side_m: y, turn, car_kmh: 0, rim_kmh: 0, torque_nm: torque, steer: 0 });
  const side = reached ? reached.side : y;
  return {
    trace,
    stop_m: x,
    stop_s: end,
    side_m: side,
    reach_s: reached ? reached.at : null,
    reach_kmh: reached ? reached.kmh : 0,
    outcome: outcomeOf(reached !== null, side),
    lock_s: lock,
    releases: valve.releases,
    per_second: valve.perSecond(),
  };
}

export function figures(c: Drive): BrakeFigures {
  checkDrive(c);
  const locked = brake(c, false);
  const antilock = brake(c, true);
  const steer = radians(c.steer_deg);
  const [brakeGrip, sideGrip] = shares(c.road, steer, 1 - (SLIP_LOW + SLIP_HIGH) / 2);
  const [brakeLocked, sideLocked] = shares(c.road, steer, 0);
  const most = ROADS[c.road][1] > 1 ? ROADS[c.road][2] : grip(c.road, 1);
  return {
    locked,
    antilock,
    longer_pc: 100 * (antilock.stop_m / locked.stop_m - 1),
    hold_nm: RADIUS_M * QUARTER_KG * G0 * most,
    side_grip: sideGrip,
    brake_grip: brakeGrip,
    side_locked: sideLocked,
    brake_locked: brakeLocked,
  };
}

/** When a car's film ends: at the obstacle if it hits it, else where it stands. */
export const endOf = (run: Run): number => (run.outcome === "hits" && run.reach_s !== null ? run.reach_s : run.stop_s);

/** The sample of the trace nearest to `time`, held at the film's end. */
export function momentAt(run: Run, time: number): Moment {
  if (run.outcome !== "hits" && time >= run.stop_s) return run.trace[run.trace.length - 1];
  const at = Math.round(Math.min(time, endOf(run)) / (SAMPLE * STEP_S));
  return run.trace[Math.min(run.trace.length - 1, Math.max(0, at))];
}
