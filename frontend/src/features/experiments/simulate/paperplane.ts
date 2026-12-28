/**
 * The paper plane and its nose weight, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/paper_plane.py` —
 * lift, drag and the centre of lift over the wind's angle, the flight from the hand to the ground in steps of 2 ms, the balance of the
 * steady glide and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the flight and the figures follow at once. Not ported: the slope of a glide and the time
 * of a wave, which only the checks use. A change to the model is made in Python first.
 */

const G = 9.81;
const AIR_KG_M3 = 1.2;
const CHORD_M = 0.0508;
const SPAN_M = 0.1524;
const PAPER_KG = 0.59e-3;
export const HAND_M = 2.0;
export const STALL_DEG = 14.0;
const BLEND_DEG = 6.0;
const LIFT = 5.2;
const LIFT_TORN = 0.95;
const FRICTION = 0.1;
const DRAG = 5.0;
const DRAG_TORN = 1.9;
const TURNING = 1.1;
const AHEAD = 0.3;
const AHEAD_LOSS = 3.5;
const AHEAD_TORN = 0.2;
export const STEP_S = 0.002;
const MOST_S = 8.0;
const DIVE_S = 1.3;
const OVER_DEG = 150.0;

type Kind = "tumble" | "over" | "dive" | "stall" | "glide";

/** The engine's `Throw`: the clip on the front edge, g; how fast the hand lets go, m/s; which way, degrees above the level. */
export interface Throw {
  clip_g: number;
  speed_m_s: number;
  launch_deg: number;
}

/** The engine's `Moment`: time, place, pitch, the angle of the wind, speed, the centre of lift in chords ahead of the middle. */
export interface Moment {
  t: number;
  x: number;
  y: number;
  pitch_deg: number;
  wind_deg: number;
  speed_m_s: number;
  lift_at: number;
}

/** The engine's `Glide`. */
interface Glide {
  wind_deg: number;
  ratio: number;
  speed_m_s: number;
}

/** The engine's `Figures`. */
export interface PlaneFigures {
  mass_at: number;
  wind_deg: number;
  ratio: number;
  steady_m_s: number;
  kind: Kind;
  reach_m: number;
  time_s: number;
  most_deg: number;
  turns: number;
}

/** The place (two), the pitch, the speed along the plate and across it, and the pitch's rate. */
type State = readonly [number, number, number, number, number, number];

const within = (v: number, lowest: number, highest: number) => Number.isFinite(v) && v >= lowest && v <= highest;
const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(p: Throw): void {
  if (!within(p.clip_g, 0, 1.5)) throw new Error("clip_g must be 0 to 1.5");
  if (!within(p.speed_m_s, 1, 5)) throw new Error("speed_m_s must be 1 to 5");
  if (!within(p.launch_deg, -30, 30)) throw new Error("launch_deg must be -30 to 30");
}

/** `r = ½·m_c/(m_p + m_c)`: the centre of mass, in chords ahead of the middle. */
export function massAhead(clipG: number): number {
  const clip = clipG / 1000;
  return (0.5 * clip) / (PAPER_KG + clip);
}

/** Lift, drag and the centre of lift at the wind's angle `wind`, −π to π. */
export function air(wind: number): readonly [number, number, number] {
  let a = Math.abs(wind);
  const rear = a > Math.PI / 2;
  if (rear) a = Math.PI - a;
  const held = (1 - Math.tanh((a - radians(STALL_DEG)) / radians(BLEND_DEG))) / 2;
  const torn = 1 - held;
  const s = Math.sin(a);
  const lift = held * LIFT * s + torn * LIFT_TORN * Math.sin(2 * a);
  const drag = held * (FRICTION + DRAG * s * s) + torn * DRAG_TORN * s * s;
  const ahead = held * (AHEAD - AHEAD_LOSS * a * a) + torn * AHEAD_TORN * (1 - a / (Math.PI / 2));
  return [wind >= 0 !== rear ? lift : -lift, drag, rear ? -ahead : ahead];
}

/** The middle's speed across the plate, its whole speed, and the angle of its way to the plate. */
function windOf(state: State, backM: number): readonly [number, number, number] {
  const [, , , along, across, turning] = state;
  const middle = across - turning * backM;
  return [middle, Math.hypot(along, middle), Math.atan2(middle, along)];
}

/** The equations of motion, a metre of span at a time. */
function change(state: State, clipG: number): State {
  const [, , pitch, along, across, turning] = state;
  const clip = clipG / 1000;
  const back = massAhead(clipG) * CHORD_M;
  const mass = (PAPER_KG + clip) / SPAN_M;
  const inertia = (PAPER_KG * (CHORD_M ** 2 / 12 + back ** 2) + clip * (CHORD_M / 2 - back) ** 2) / SPAN_M;
  const carried = (Math.PI * AIR_KG_M3 * CHORD_M ** 2) / 4;
  const share = (2 * back) / CHORD_M;
  const carriedTurn = (Math.PI * AIR_KG_M3 * CHORD_M ** 4 * (1 + 8 * share ** 2)) / 128;
  const [middle, speed, angle] = windOf(state, back);
  const [lift, drag, ahead] = air(angle);
  const push = 0.5 * AIR_KG_M3 * CHORD_M;
  const lifting = push * (lift * speed - CHORD_M * TURNING * turning);
  const dragging = push * drag * speed;
  const pressing = -push * speed * (lift * along + drag * middle);
  const ends = (share + 1) ** 4 + (share - 1) ** 4;
  const holding = (AIR_KG_M3 * CHORD_M ** 4 * DRAG_TORN * turning * Math.abs(turning) * ends) / 128;
  const spin = (pressing * (ahead * CHORD_M - back) - holding) / (inertia + carriedTurn);
  const forceAlong = lifting * middle - dragging * along - mass * G * Math.sin(pitch);
  const forceAcross = -lifting * along - dragging * middle - mass * G * Math.cos(pitch);
  return [
    along * Math.cos(pitch) - across * Math.sin(pitch),
    along * Math.sin(pitch) + across * Math.cos(pitch),
    turning,
    ((mass + carried) * turning * across - carried * turning ** 2 * back + forceAlong) / mass,
    (-mass * turning * along + carried * spin * back + forceAcross) / (mass + carried),
    spin,
  ];
}

function on(s: State, r: State, dt: number): State {
  return [s[0] + dt * r[0], s[1] + dt * r[1], s[2] + dt * r[2], s[3] + dt * r[3], s[4] + dt * r[4], s[5] + dt * r[5]];
}

/** One step of Runge and Kutta. */
function step(state: State, clipG: number): State {
  const k1 = change(state, clipG);
  const k2 = change(on(state, k1, STEP_S / 2), clipG);
  const k3 = change(on(state, k2, STEP_S / 2), clipG);
  const k4 = change(on(state, k3, STEP_S), clipG);
  let next = on(state, k1, STEP_S * (1 / 6));
  next = on(next, k2, STEP_S * (1 / 3));
  next = on(next, k3, STEP_S * (1 / 3));
  return on(next, k4, STEP_S * (1 / 6));
}

function momentOf(t: number, state: State, backM: number): Moment {
  const [, speed, angle] = windOf(state, backM);
  return {
    t,
    x: state[0],
    y: state[1],
    pitch_deg: degrees(state[2]),
    wind_deg: -degrees(angle),
    speed_m_s: speed,
    lift_at: air(angle)[2],
  };
}

/** The whole flight, a moment every 2 ms from the hand to the ground; the last one lies on the ground, between two steps. */
export function flight(thrown: Throw): Moment[] {
  checkThrow(thrown);
  const back = massAhead(thrown.clip_g) * CHORD_M;
  let state: State = [0, HAND_M, radians(thrown.launch_deg), thrown.speed_m_s, 0, 0];
  const way = [momentOf(0, state, back)];
  const steps = Math.round(MOST_S / STEP_S);
  for (let n = 1; n <= steps; n += 1) {
    const before = state;
    state = step(state, thrown.clip_g);
    if (state[1] <= 0) {
      const part = before[1] / (before[1] - state[1]);
      way.push(momentOf((n - 1 + part) * STEP_S, on(before, on(state, before, -1), part), back));
      break;
    }
    way.push(momentOf(n * STEP_S, state, back));
  }
  return way;
}

/** Where the plane would be in balance: the smallest angle at which the centre of lift lies on the centre of mass. */
export function balance(clipG: number): Glide {
  const goal = massAhead(clipG);
  let [low, high] = [0, 0];
  if (air(0)[2] > goal) {
    while (air(high)[2] > goal) [low, high] = [high, high + Math.PI / 1800];
    for (let i = 0; i < 60; i += 1) {
      const half = (low + high) / 2;
      if (air(half)[2] > goal) low = half;
      else high = half;
    }
  }
  const [lift, drag] = air(high);
  const weight = (PAPER_KG + clipG / 1000) * G;
  const speed = Math.sqrt((2 * weight) / (AIR_KG_M3 * CHORD_M * SPAN_M * Math.hypot(lift, drag)));
  return { wind_deg: degrees(high), ratio: lift / drag, speed_m_s: speed };
}

function kindOf(turnedDeg: number, mostDeg: number, timeS: number): Kind {
  if (turnedDeg >= 360) return "tumble";
  if (turnedDeg > OVER_DEG) return "over";
  if (timeS < DIVE_S) return "dive";
  return mostDeg > STALL_DEG ? "stall" : "glide";
}

/** The page's numbers for a throw whose flight is `way`. */
export function figures(thrown: Throw, way: readonly Moment[] = flight(thrown)): PlaneFigures {
  checkThrow(thrown);
  const steady = balance(thrown.clip_g);
  const turned = way.reduce((most, m) => Math.max(most, Math.abs(m.pitch_deg - thrown.launch_deg)), 0);
  const most = way.reduce((so, m) => Math.max(so, Math.abs(m.wind_deg)), 0);
  const end = way[way.length - 1];
  return {
    mass_at: massAhead(thrown.clip_g),
    wind_deg: steady.wind_deg,
    ratio: steady.ratio,
    steady_m_s: steady.speed_m_s,
    kind: kindOf(turned, most, end.t),
    reach_m: end.x,
    time_s: end.t,
    most_deg: most,
    turns: Math.floor(turned / 360),
  };
}
