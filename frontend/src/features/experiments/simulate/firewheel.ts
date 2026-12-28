/**
 * The Catherine wheel, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/rocket_wheel.py`, held to it by
 * `simulate.test.ts`: how fast the wheel turns at any moment, the torques on it, and the figures of one setting.
 *
 * Why here: the drawing and the charts follow the run frame by frame. The sources and what the model leaves out stand in the engine's
 * docstring. A change to the model is made in Python first.
 */

const IMPULSE_NS = 8.82;
const POWDER_KG = 0.0108;
const CASE_KG = 0.0094;
const EXHAUST_M_S = IMPULSE_NS / POWDER_KG;
const FACE_M2 = (Math.PI * 0.018 ** 2) / 4;
const DRAG = 1.15;
const WOOD_KG_M3 = 500;

/** The engine's `Setup`: the burning rockets, one's thrust and time, the wheel's radius and bar, the pin's friction, the air's density. */
export interface Setup {
  rockets: number;
  thrust_n: number;
  burn_s: number;
  radius_m: number;
  bar_mm: number;
  friction_mnm: number;
  air_kg_m3: number;
}

/** The engine's `Moment`: turns a second, the rim's speed, and the three torques, N·m. */
export interface Moment {
  turns_s: number;
  rim_m_s: number;
  push_nm: number;
  air_nm: number;
  pin_nm: number;
}

/** The engine's `WheelFigures`; the top speeds are naught without air, `stop_s` is naught where the wheel never comes to rest. */
export interface WheelFigures {
  push_nm: number;
  air_nms2: number;
  powder_g: number;
  top_turns_s: number;
  top_m_s: number;
  out_turns_s: number;
  out_m_s: number;
  out_w: number;
  stop_s: number;
}

function checked(s: Setup) {
  if (s.rockets !== 1 && s.rockets !== 2) throw new Error("rockets must be 1 or 2");
  const within = (name: keyof Setup, least: number, most: number) => {
    if (!(s[name] >= least && s[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  };
  within("thrust_n", 0.1, 5);
  within("burn_s", 1, 12);
  within("radius_m", 0.1, 1);
  within("bar_mm", 0, 30);
  within("friction_mnm", 0, 200);
  within("air_kg_m3", 0, 1.3);
}

/** `k` in the air's torque `k·ω²`: both rockets' faces at the rim, and the bar strip by strip. */
const airOf = (s: Setup) =>
  s.air_kg_m3 * DRAG * (FACE_M2 * s.radius_m ** 3 + ((s.bar_mm / 1000) * s.radius_m ** 4) / 4);

/** One rocket's powder, kg. */
const powderOf = (s: Setup) => (s.thrust_n * s.burn_s) / EXHAUST_M_S;

function inertiaOf(s: Setup, t: number): number {
  const bar = ((WOOD_KG_M3 * Math.PI * (s.bar_mm / 1000) ** 2) / 4) * 2 * s.radius_m;
  const left = 2 - s.rockets * Math.min(t / s.burn_s, 1);
  return (bar / 3 + 2 * CASE_KG + left * powderOf(s)) * s.radius_m ** 2;
}

/** rad/s, `t` seconds after the lighting, while the rockets burn. */
function burning(s: Setup, t: number): number {
  const net = s.rockets * s.thrust_n * s.radius_m - s.friction_mnm / 1000;
  if (net <= 0) return 0;
  const rate = ((s.rockets * s.thrust_n) / EXHAUST_M_S) * s.radius_m ** 2;
  const passed = Math.log(inertiaOf(s, 0) / inertiaOf(s, t)) / rate;
  const air = airOf(s);
  return air > 0 ? Math.sqrt(net / air) * Math.tanh(Math.sqrt(net * air) * passed) : net * passed;
}

/** rad/s, `t` seconds after the rockets went out at `first`. */
function coasting(s: Setup, first: number, t: number): number {
  const air = airOf(s);
  const pin = s.friction_mnm / 1000;
  const inertia = inertiaOf(s, s.burn_s);
  if (pin === 0) return first / (1 + (air * first * t) / inertia);
  if (air === 0) return Math.max(first - (pin * t) / inertia, 0);
  const angle = Math.atan(first * Math.sqrt(air / pin)) - (Math.sqrt(air * pin) * t) / inertia;
  return angle > 0 ? Math.sqrt(pin / air) * Math.tan(angle) : 0;
}

/** The wheel `t` seconds after the rockets were lit. */
export function moment(s: Setup, t: number): Moment {
  checked(s);
  if (!(t >= 0 && t < Infinity)) throw new Error("t must be a time from the lighting on");
  const burns = t < s.burn_s;
  const omega = burns ? burning(s, t) : coasting(s, burning(s, s.burn_s), t - s.burn_s);
  const push = burns ? s.rockets * s.thrust_n * s.radius_m : 0;
  const pin = s.friction_mnm / 1000;
  return {
    turns_s: omega / (2 * Math.PI),
    rim_m_s: omega * s.radius_m,
    push_nm: push,
    air_nm: airOf(s) * omega ** 2,
    pin_nm: omega > 0 ? pin : Math.min(pin, push),
  };
}

/** The wheel's numbers at one setting. */
export function figures(s: Setup): WheelFigures {
  checked(s);
  const push = s.rockets * s.thrust_n * s.radius_m;
  const pin = s.friction_mnm / 1000;
  const air = airOf(s);
  const top = air > 0 ? Math.sqrt(Math.max(push - pin, 0) / air) : 0;
  const out = burning(s, s.burn_s);
  const inertia = inertiaOf(s, s.burn_s);
  let stop = 0;
  if (out > 0 && pin > 0) {
    const coast =
      air === 0 ? (inertia * out) / pin : (inertia * Math.atan(out * Math.sqrt(air / pin))) / Math.sqrt(air * pin);
    stop = s.burn_s + coast;
  }
  return {
    push_nm: push,
    air_nms2: air,
    powder_g: 1000 * powderOf(s),
    top_turns_s: top / (2 * Math.PI),
    top_m_s: top * s.radius_m,
    out_turns_s: out / (2 * Math.PI),
    out_m_s: out * s.radius_m,
    out_w: push * out,
    stop_s: stop,
  };
}
