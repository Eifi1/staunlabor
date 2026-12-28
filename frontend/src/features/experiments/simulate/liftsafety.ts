/**
 * The wedge that holds the lift, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/safety_brake.py` — how hard
 * a wedge presses, where the falling car is at any moment and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the car falls at the screen's pace and the reader turns the wedge. Closed forms, no time loop. Not ported: the exhibit's
 * start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const G = 9.80665;
const CAR_KG = 1000;
const GAP_M = 0.003;
const SQUEEZE_M = 0.002;
export const PULL_N = 250;
const FACES = 4;
export const SHAFT_M = 3;
const FOOT_M = 0.3048;

/** The engine's `Setup`. */
export interface Setup {
  trip_m_s: number;
  angle_deg: number;
  mu: number;
  spring_kn: number;
  load_kg: number;
}

/** The engine's `Figures`. */
export interface Figures {
  grip_deg: number;
  grips: boolean;
  press_kn: number;
  brake_kn: number;
  weight_kn: number;
  drop_m: number;
  touch_m: number;
  full_m: number;
  slide_m: number;
  total_m: number;
  trip_s: number;
  end_s: number;
  end_m_s: number;
  stops: boolean;
  felt: number;
  least_m: number;
  most_m: number;
}

/** The engine's `Moment`. */
export interface Moment {
  depth_m: number;
  speed_m_s: number;
  closed: number;
  squeezed: number;
  felt: number;
}

const BOUNDS: readonly (readonly [keyof Setup, number, number])[] = [
  ["trip_m_s", 0.9, 3.2],
  ["angle_deg", 3, 20],
  ["mu", 0.05, 0.4],
  ["spring_kn", 10, 80],
  ["load_kg", 0, 800],
];

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  for (const [name, lowest, highest] of BOUNDS) {
    if (!(s[name] >= lowest && s[name] <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
}

const slopeOf = (angle_deg: number) => Math.tan((angle_deg * Math.PI) / 180);

/** How hard a wedge is pressed on the rail, N: the spring's force where it holds itself, else what the governor's rope can hold it with. */
export function pressN(angle_deg: number, mu: number, spring_n: number): number {
  const spare = slopeOf(angle_deg) - mu;
  return spare * spring_n <= PULL_N ? spring_n : PULL_N / spare;
}

const feetAMinute = (m_s: number) => (m_s * 60) / FOOT_M;

/** The engine's `_way`: the fall in its three pieces. */
function wayOf(s: Setup) {
  const mass = CAR_KG + s.load_kg;
  const slope = slopeOf(s.angle_deg);
  const brake = FACES * s.mu * pressN(s.angle_deg, s.mu, 1000 * s.spring_kn);
  const touch = s.trip_m_s ** 2 / (2 * G) + GAP_M / slope;
  const speed = Math.sqrt(2 * G * touch);
  const reach = SQUEEZE_M / slope;
  const rate = Math.sqrt(brake / (mass * reach));
  const middle = G / rate ** 2;
  const swing = Math.hypot(middle, speed / rate);
  const phase = Math.atan2(middle, speed / rate);
  // Against a strong spring the car is held before the wedge is all the way in.
  const bite = Math.min(reach, middle + swing);
  const biteS = (Math.asin(Math.max(-1, Math.min(1, (bite - middle) / swing))) + phase) / rate;
  const biteV = bite === reach ? Math.sqrt(Math.max(0, speed ** 2 + 2 * G * bite - (rate * bite) ** 2)) : 0;
  const gain = G - brake / mass;
  const left = SHAFT_M - touch - bite;
  const endV = Math.sqrt(Math.max(0, biteV ** 2 + 2 * gain * left));
  const on = endV > 0 ? left : -(biteV ** 2) / (2 * gain);
  const onS = biteV + endV > 0 ? (2 * on) / (biteV + endV) : 0;
  const touchS = speed / G;
  const endM = endV > 0 ? SHAFT_M : touch + bite + on;
  const endS = touchS + biteS + onS;
  return { touch, touchS, reach, rate, middle, swing, phase, bite, biteS, biteV, gain, endM, endS, endV };
}

/** The car `t` seconds after the ropes went; after the end it stays as it is there. */
export function moment(s: Setup, t: number): Moment {
  checkSetup(s);
  if (!(t >= 0)) throw new Error("t_s must be naught or more");
  const w = wayOf(s);
  const squeezed = w.bite / w.reach;
  const full = 1 - w.gain / G;
  if (t >= w.endS) {
    return { depth_m: w.endM, speed_m_s: w.endV, closed: 1, squeezed, felt: w.endV > 0 ? full : 1 };
  }
  if (t < w.touchS) {
    const drop = s.trip_m_s ** 2 / (2 * G);
    const depth = (G * t ** 2) / 2;
    const closed = Math.max(0, (depth - drop) / (w.touch - drop));
    return { depth_m: depth, speed_m_s: G * t, closed, squeezed: 0, felt: 0 };
  }
  const since = t - w.touchS;
  if (since < w.biteS) {
    const angle = w.rate * since - w.phase;
    const way = w.middle + w.swing * Math.sin(angle);
    const speed_m_s = w.swing * w.rate * Math.cos(angle);
    return { depth_m: w.touch + way, speed_m_s, closed: 1, squeezed: way / w.reach, felt: way / w.middle };
  }
  const on = since - w.biteS;
  const depth_m = w.touch + w.bite + w.biteV * on + (w.gain * on ** 2) / 2;
  return { depth_m, speed_m_s: w.biteV + w.gain * on, closed: 1, squeezed, felt: full };
}

/** The page's numbers for `s`. */
export function figures(s: Setup): Figures {
  checkSetup(s);
  const w = wayOf(s);
  const press = pressN(s.angle_deg, s.mu, 1000 * s.spring_kn);
  return {
    grip_deg: (Math.atan(s.mu) * 180) / Math.PI,
    grips: slopeOf(s.angle_deg) <= s.mu,
    press_kn: press / 1000,
    brake_kn: (FACES * s.mu * press) / 1000,
    weight_kn: ((CAR_KG + s.load_kg) * G) / 1000,
    drop_m: s.trip_m_s ** 2 / (2 * G),
    touch_m: w.touch,
    full_m: w.touch + w.bite,
    slide_m: w.endM - w.touch,
    total_m: w.endM,
    trip_s: s.trip_m_s / G,
    end_s: w.endS,
    end_m_s: w.endV,
    stops: w.endV === 0,
    felt: w.bite / w.middle,
    // Title 8's shortest and longest way to a stop, reckoned in feet.
    least_m: (feetAMinute(s.trip_m_s) ** 2 / 231840) * FOOT_M,
    most_m: (feetAMinute(s.trip_m_s) ** 2 / 81144 + 0.84) * FOOT_M,
  };
}
