/**
 * Three knobs hold the speed, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/pid_control.py`: a car
 * with cruise control meets a hill, run through once for the reader's three gains, held to the engine by `simulate.test.ts`.
 *
 * Why here: the sliders answer at once and the car drives at the reader's pace. A change to the model is made in Python first.
 */

const MASS_KG = 1600;
const GRAVITY = 9.8;
const ROLLING = 0.01;
const AIR_KG_M3 = 1.3;
const DRAG = 0.32;
const FRONT_M2 = 2.4;
const TORQUE_NM = 190;
const BEST_RAD_S = 420;
const FALLS = 0.4;
const GEAR = 12;
export const SET_M_S = 20;
const LEAST_M_S = 40 / 3.6;
export const FOOT_S = 5;
export const BEND_S = 1;
const UNWIND = 2;
export const RUN_S = 60;
const STEP_S = 0.02;
const EVERY = 5;
export const NEAR_KMH = 1;
const TAIL_S = 30;
const SAME_KMH = 0.05;
type Range = readonly [number, number];
export const P: Range = [0, 1.5];
export const I: Range = [0, 0.5];
export const D: Range = [0, 2];
export const SLOPE_DEG: Range = [1, 6];
export const LAG_S: Range = [0.1, 2];

const KMH = 3.6;

/** The engine's `Cruise`: the three gains, the hill, degrees, the engine's lag, s, and whether the integral part is held back. */
export interface Cruise {
  p: number;
  i: number;
  d: number;
  slope_deg: number;
  lag_s: number;
  capped: boolean;
}

/** The engine's `Sample`: a moment of the run, what each part asks of the throttle, and the throttle itself. */
export interface Sample {
  t_s: number;
  speed_m_s: number;
  way_m: number;
  p: number;
  i: number;
  d: number;
  throttle: number;
}

/** The engine's `Figures`. */
export interface CruiseFigures {
  level: number;
  need: number;
  gain: number;
  fade: number;
  edge_i: number;
  below_kmh: number;
  above_kmh: number;
  end_kmh: number;
  tail_kmh: [number, number];
  sides: number;
  back_s: number | null;
  regain_s: number | null;
  full_s: number;
  out_s: number | null;
}

export interface Drive {
  samples: Sample[];
  figures: CruiseFigures;
}

function checkCruise(cruise: Cruise): void {
  const bounds: ["p" | "i" | "d" | "slope_deg" | "lag_s", Range][] = [
    ["p", P],
    ["i", I],
    ["d", D],
    ["slope_deg", SLOPE_DEG],
    ["lag_s", LAG_S],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(cruise[name] >= low && cruise[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

const clampShare = (share: number) => Math.min(1, Math.max(0, share));
const radians = (deg: number) => (deg * Math.PI) / 180;

/** The engine's torque at full throttle, N·m. */
const torque = (speed: number) => TORQUE_NM * (1 - FALLS * ((GEAR * speed) / BEST_RAD_S - 1) ** 2);

/** What holds the car back, N: the wheels' rolling, the air, the hill (radians). */
const against = (speed: number, slope: number) =>
  MASS_KG * GRAVITY * (ROLLING + Math.sin(slope)) + (AIR_KG_M3 * DRAG * FRONT_M2 * speed * speed) / 2;

/** The throttle that keeps this speed on this slope. */
const needOf = (speed: number, slope: number) => against(speed, slope) / (GEAR * torque(speed));

const LEVEL = needOf(SET_M_S, 0);

/** The run's state: the speed, m/s, the pull as a share of full throttle's, the integral part, the way, m. */
type State = readonly [number, number, number, number];

/** How the state changes, and what the controller asks of the throttle, which may be more than there is. */
function rates(cruise: Cruise, t_s: number, state: State): [State, number] {
  const [speed, pull, total] = state;
  const slope = radians(cruise.slope_deg) * clampShare((t_s - FOOT_S) / BEND_S);
  const faster = (GEAR * pull * torque(speed) - against(speed, slope)) / MASS_KG;
  const short = SET_M_S - speed;
  const asked = LEVEL + cruise.p * short + total - cruise.d * faster;
  const given = clampShare(asked);
  // Without an integral part there is nothing to bring back.
  const unwind = cruise.capped && cruise.i > 0 ? UNWIND * (given - asked) : 0;
  return [[faster, (given - pull) / cruise.lag_s, cruise.i * short + unwind, speed], asked];
}

const ahead = (state: State, by: State, h: number): State => [
  state[0] + h * by[0],
  state[1] + h * by[1],
  state[2] + h * by[2],
  state[3] + h * by[3],
];

/** One step of Runge and Kutta. */
function stepped(cruise: Cruise, t_s: number, state: State): State {
  const h = STEP_S;
  const [a] = rates(cruise, t_s, state);
  const [b] = rates(cruise, t_s + h / 2, ahead(state, a, h / 2));
  const [c] = rates(cruise, t_s + h / 2, ahead(state, b, h / 2));
  const [d] = rates(cruise, t_s + h, ahead(state, c, h));
  const mean = (k: 0 | 1 | 2 | 3) => (a[k] + 2 * b[k] + 2 * c[k] + d[k]) / 6;
  return ahead(state, [mean(0), mean(1), mean(2), mean(3)], h);
}

/** What is noted at every step of a run. */
interface Watch {
  below: number;
  above: number;
  low: number;
  high: number;
  side: number;
  sides: number;
  far_s: number;
  regain_s: number | null;
  full: number;
}

function note(watch: Watch, t_s: number, off_kmh: number, asked: number): void {
  watch.below = Math.max(watch.below, -off_kmh);
  watch.above = Math.max(watch.above, off_kmh);
  if (t_s >= RUN_S - TAIL_S) {
    watch.low = Math.min(watch.low, off_kmh);
    watch.high = Math.max(watch.high, off_kmh);
  }
  if (Math.abs(off_kmh) > NEAR_KMH) {
    watch.far_s = t_s;
    const side = off_kmh > 0 ? 1 : -1;
    if (side !== watch.side) watch.sides += 1;
    watch.side = side;
  }
  // "Again": the car has first to be slower.
  if (watch.regain_s === null && watch.below > 2 * SAME_KMH && off_kmh >= -SAME_KMH) watch.regain_s = t_s - FOOT_S;
  if (asked >= 1) watch.full += 1;
}

function sampleAt(cruise: Cruise, t_s: number, state: State): [Sample, number] {
  const [[faster], asked] = rates(cruise, t_s, state);
  const sample = {
    t_s,
    speed_m_s: state[0],
    way_m: state[3],
    p: cruise.p * (SET_M_S - state[0]),
    i: state[2],
    d: -cruise.d * faster,
    throttle: clampShare(asked),
  };
  return [sample, asked];
}

/** The integral gain at which small swings neither grow nor die away. */
function edgeOf(cruise: Cruise, fade: number, gain: number): number {
  const brake = 1 + fade * cruise.lag_s + gain * cruise.d;
  return Math.max(0, (brake * (fade + gain * cruise.p)) / (cruise.lag_s * gain));
}

/** The run up the hill, and the page's numbers. */
export function drive(cruise: Cruise): Drive {
  checkCruise(cruise);
  let state: State = [SET_M_S, LEVEL, 0, 0];
  const watch: Watch = { below: 0, above: 0, low: 0, high: 0, side: 0, sides: 0, far_s: 0, regain_s: null, full: 0 };
  const samples = [sampleAt(cruise, 0, state)[0]];
  let out: number | null = null;
  const steps = Math.round(RUN_S / STEP_S);
  for (let k = 1; k <= steps && out === null; k++) {
    state = stepped(cruise, (k - 1) * STEP_S, state);
    const t_s = k * STEP_S;
    const [now, asked] = sampleAt(cruise, t_s, state);
    note(watch, t_s, KMH * (state[0] - SET_M_S), asked);
    if (state[0] < LEAST_M_S) out = t_s - FOOT_S;
    if (k % EVERY === 0 || out !== null) samples.push(now);
  }
  const need = needOf(SET_M_S, radians(cruise.slope_deg));
  const gain = (GEAR * torque(SET_M_S)) / MASS_KG;
  const steeper = ((2 * FALLS * TORQUE_NM) / BEST_RAD_S) * (1 - (GEAR * SET_M_S) / BEST_RAD_S);
  const fade = (AIR_KG_M3 * DRAG * FRONT_M2 * SET_M_S - need * GEAR ** 2 * steeper) / MASS_KG;
  const end = KMH * (state[0] - SET_M_S);
  return {
    samples,
    figures: {
      level: LEVEL,
      need,
      gain,
      fade,
      edge_i: edgeOf(cruise, fade, gain),
      below_kmh: watch.below,
      above_kmh: watch.above,
      end_kmh: end,
      tail_kmh: [watch.low, watch.high],
      sides: watch.sides,
      back_s: Math.abs(end) > NEAR_KMH ? null : Math.max(0, watch.far_s - FOOT_S),
      regain_s: watch.regain_s,
      full_s: watch.full * STEP_S,
      out_s: out,
    },
  };
}
