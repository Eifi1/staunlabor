/**
 * Two weights stop the satellite, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/yoyo_despin.py` (J. V. Fedor's two phases: the cords unwinding, in closed
 * form, and swinging outwards, stepped by Runge and Kutta), held to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows the clock and the sliders at once. A change to the model is made in Python first.
 */

/** The engine's `Setup`: the spin, rpm, a cord, m, one weight, kg, the moment of inertia, kg·m², the radius, m. */
export interface Setup {
  spin_rpm: number;
  cord_m: number;
  weight_kg: number;
  inertia_kg_m2: number;
  radius_m: number;
}

export type Phase = "wound" | "unwinding" | "swinging" | "released";
export type Ends = "still" | "onward" | "backwards";

/** The engine's `Moment`. */
export interface Moment {
  phase: Phase;
  angle_rad: number;
  spin_rpm: number;
  free_m: number;
  cord_rad: number;
  x_m: number;
  y_m: number;
}

/** The engine's `DespinFigures`. */
export interface DespinFigures {
  reach_m: number;
  stop_cord_m: number;
  unwound_rpm: number;
  left_rpm: number;
  ends: Ends;
  windings: number;
  unwind_s: number;
  release_s: number;
  weight_m_s: number;
  momentum_share: number;
  energy_share: number;
}

export const SPIN_RPM: readonly [number, number] = [15, 600];
export const CORD_M: readonly [number, number] = [0.5, 15];
export const WEIGHT_KG: readonly [number, number] = [0.03, 3];
export const INERTIA_KG_M2: readonly [number, number] = [2, 500];
export const RADIUS_M: readonly [number, number] = [0.3, 1];

const RPM = (2 * Math.PI) / 60;
const STILL_RPM = 0.05;
const SWING_STEPS = 60;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the spin, rpm,", s.spin_rpm, SPIN_RPM],
    ["a cord, m,", s.cord_m, CORD_M],
    ["a weight, kg,", s.weight_kg, WEIGHT_KG],
    ["the moment of inertia, kg·m²,", s.inertia_kg_m2, INERTIA_KG_M2],
    ["the radius, m,", s.radius_m, RADIUS_M],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`${name} is ${low} to ${high}`);
    }
  }
}

const reachM = (s: Setup) => Math.sqrt(s.inertia_kg_m2 / (2 * s.weight_kg) + s.radius_m ** 2);

/** The satellite's rate and the cord's against it, rad/s, the cord `u` rad past the tangent. */
function swinging(s: Setup, u: number): readonly [rate: number, against: number] {
  const start = s.spin_rpm * RPM;
  const far = reachM(s);
  const a = s.radius_m;
  const cord = s.cord_m;
  const k = a * cord * Math.sin(u);
  const against = start * far * Math.sqrt((1 + (2 * k) / cord ** 2) / (far ** 2 - (a * Math.sin(u)) ** 2));
  return [(far ** 2 * start - (cord ** 2 + k) * against) / (far ** 2 + cord ** 2 + 2 * k), against];
}

const unwindS = (s: Setup) => s.cord_m / (s.radius_m * s.spin_rpm * RPM);

/** From the tangent to straight out, by Simpson's rule. */
function swingS(s: Setup): number {
  const h = Math.PI / 2 / SWING_STEPS;
  let sum = 0;
  for (let i = 0; i <= SWING_STEPS; i++) {
    const weight = i === 0 || i === SWING_STEPS ? 1 : i % 2 ? 4 : 2;
    sum += weight / swinging(s, i * h)[1];
  }
  return (h / 3) * sum;
}

/** The cord's angle past the tangent and the satellite's turn, rad, `seconds` into the swing: Runge and Kutta. */
function swung(s: Setup, seconds: number): readonly [u: number, turned: number] {
  const h = seconds / SWING_STEPS;
  let u = 0;
  let turned = 0;
  for (let i = 0; i < SWING_STEPS; i++) {
    const [w1, k1] = swinging(s, u);
    const [w2, k2] = swinging(s, u + (h / 2) * k1);
    const [w3, k3] = swinging(s, u + (h / 2) * k2);
    const [w4, k4] = swinging(s, u + h * k3);
    turned += (h / 6) * (w1 + 2 * w2 + 2 * w3 + w4);
    u += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  return [u, turned];
}

/** The moment with its weight: at the end of `free` metres of cord that leave the rim at the point unwound to. */
function placed(s: Setup, phase: Phase, turned: number, rate: number, free: number, cord: number): Moment {
  const rim = turned + free / s.radius_m;
  return {
    phase,
    angle_rad: turned,
    spin_rpm: rate / RPM,
    free_m: free,
    cord_rad: cord,
    x_m: s.radius_m * Math.cos(rim) + free * Math.cos(cord),
    y_m: s.radius_m * Math.sin(rim) + free * Math.sin(cord),
  };
}

export function moment(s: Setup, t: number): Moment {
  checkSetup(s);
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time is naught or later");
  const start = s.spin_rpm * RPM;
  const far = reachM(s);
  const a = s.radius_m;
  const off = unwindS(s);
  if (t < off) {
    const free = a * start * t;
    const share = (free / far) ** 2;
    const turned = ((2 * far) / a) * Math.atan(free / far) - start * t;
    const rate = (start * (1 - share)) / (1 + share);
    return placed(s, t > 0 ? "unwinding" : "wound", turned, rate, free, turned + free / a - Math.PI / 2);
  }
  const turned = ((2 * far) / a) * Math.atan(s.cord_m / far) - start * off;
  const fixed = s.cord_m / a;
  const swing = swingS(s);
  if (t < off + swing) {
    const [u, more] = swung(s, t - off);
    const now = turned + more;
    return placed(s, "swinging", now, swinging(s, u)[0], s.cord_m, now + fixed - Math.PI / 2 + u);
  }
  // Off its hook: the satellite turns on as it was left, the weight flies straight on.
  const after = t - off - swing;
  const [rate, against] = swinging(s, Math.PI / 2);
  const left = turned + swung(s, swing)[1];
  const out = left + fixed;
  const speed = (a + s.cord_m) * rate + s.cord_m * against;
  return {
    phase: "released",
    angle_rad: left + rate * after,
    spin_rpm: rate / RPM,
    free_m: s.cord_m,
    cord_rad: out,
    x_m: (a + s.cord_m) * Math.cos(out) - speed * after * Math.sin(out),
    y_m: (a + s.cord_m) * Math.sin(out) + speed * after * Math.cos(out),
  };
}

export function figures(s: Setup): DespinFigures {
  checkSetup(s);
  const start = s.spin_rpm * RPM;
  const far = reachM(s);
  const a = s.radius_m;
  const [rate, against] = swinging(s, Math.PI / 2);
  const left = rate / RPM;
  const all = 2 * s.weight_kg * far ** 2;
  const speed = (a + s.cord_m) * rate + s.cord_m * against;
  const off = unwindS(s);
  return {
    reach_m: far,
    stop_cord_m: far - a,
    unwound_rpm: swinging(s, 0)[0] / RPM,
    left_rpm: left,
    ends: Math.abs(left) < STILL_RPM ? "still" : left > 0 ? "onward" : "backwards",
    windings: s.cord_m / (2 * Math.PI * a),
    unwind_s: off,
    release_s: off + swingS(s),
    weight_m_s: speed,
    momentum_share: (2 * s.weight_kg * speed * (a + s.cord_m)) / (all * start),
    energy_share: (2 * s.weight_kg * speed ** 2) / (all * start ** 2),
  };
}
