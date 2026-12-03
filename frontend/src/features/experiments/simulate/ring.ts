/**
 * The jumping ring, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ring.py` — the ring and the core,
 * the held ring's phasors and its float height, the two circuits and the
 * ring's flight stepped together, the switch, and the figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page steps the circuits every frame while a press or a held
 * switch drives them, 200 steps a cycle of the mains, and a hand must be
 * answered at once. There is no route; a change to the physics is made in
 * Python first. Not ported: the engine's `run` (the page steps its frames with
 * `advance`, which `simulate.test.ts` replays the engine's runs through, with
 * its sampling and the force it samples), the ring held at a height (the
 * checks' alone), and the bounds the server takes.
 */

import { G, RESISTANCE_FADE_M_S } from "./constants";
import { TO_DEG, TO_RAD } from "./python";

/** The magnetic constant, H/m. */
export const MU0 = 4e-7 * Math.PI;

export type Material = "aluminium" | "copper";

/** Resistivity at 293 K and at 80 K (Ω·m), and density (kg/m³): the pure metals'. */
export const MATERIALS: Record<Material, [number, number, number]> = {
  aluminium: [26.5e-9, 2.45e-9, 2700.0],
  copper: [16.78e-9, 2.15e-9, 8960.0],
};

/** The core raises the ring's own inductance threefold. */
export const ON_CORE = 3.0;
/** The ring's rub on the core, a share of its weight against its motion: assumed. */
export const RUB = 0.02;
/** The time step, s: 200 steps a cycle of 50 Hz. */
export const STEP_S = 1e-4;
/** How long a press holds the switch closed, s. */
export const PRESS_S = 0.2;
/** How long a held switch takes to turn the voltage up, s. */
export const RAMP_S = 2.0;
/** The voltage's phase as the switch closes: its peak. */
export const SWITCH_PHASE_DEG = 90.0;
/** The longest run, s. */
export const MAX_DURATION_S = 30.0;
/** The float height's bisection stops at this width, m. */
export const FLOAT_TOLERANCE_M = 1e-12;

/** The engine's `Coil`: the coil on its core, and the mains. */
export interface Coil {
  voltage_v: number;
  frequency_hz: number;
  inductance_h: number;
  resistance_ohm: number;
  coupling: number;
  reach_m: number;
}

/** The engine's `Ring`. */
export interface Ring {
  material: Material;
  cold: boolean;
  slit: boolean;
  mean_radius_m: number;
  width_m: number;
  height_m: number;
}

/** Round the ring once, as if it were not cut, Ω. */
export function resistanceOhm(ring: Ring): number {
  const [warm, cold] = MATERIALS[ring.material];
  return ((ring.cold ? cold : warm) * 2 * Math.PI * ring.mean_radius_m) / (ring.width_m * ring.height_m);
}

export function massKg(ring: Ring): number {
  return MATERIALS[ring.material][2] * 2 * Math.PI * ring.mean_radius_m * ring.width_m * ring.height_m;
}

/** The loop formula for a round wire of the ring's cross-section, times `ON_CORE`, H. */
export function selfInductanceH(ring: Ring): number {
  const r = Math.sqrt((ring.width_m * ring.height_m) / Math.PI);
  const a = ring.mean_radius_m;
  return ON_CORE * MU0 * a * (Math.log((8 * a) / r) - 1.75);
}

/** `M(z) = k·√(L₁·L₂)·e^{−z/ℓ}`, H. */
export function mutualH(coil: Coil, ring: Ring, zM: number): number {
  return coil.coupling * Math.sqrt(coil.inductance_h * selfInductanceH(ring)) * Math.exp(-zM / coil.reach_m);
}

/** How far the ring's current lags its EMF, degrees; `null` for a slit ring. */
export function lagDeg(coil: Coil, ring: Ring): number | null {
  if (ring.slit) return null;
  const omega = 2 * Math.PI * coil.frequency_hz;
  return Math.atan2(omega * selfInductanceH(ring), resistanceOhm(ring)) * TO_DEG;
}

/** The ring held at a height: the rms currents and the force's average over a cycle. */
export interface Steady {
  coil_a: number;
  ring_a: number;
  force_n: number;
}

type Complex = [number, number];
const times = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c];
const over = ([a, b]: Complex, [c, d]: Complex): Complex => {
  const n = c * c + d * d;
  return [(a * c + b * d) / n, (b * c - a * d) / n];
};

/** `I₁ = U/(Z₁ + (ωM)²/Z₂)`, `I₂ = −jωM·I₁/Z₂`, `⟨F⟩ = Re(I₁·I₂*)·M'`. */
export function steady(coil: Coil, ring: Ring, zM: number): Steady {
  const omega = 2 * Math.PI * coil.frequency_hz;
  const z1: Complex = [coil.resistance_ohm, omega * coil.inductance_h];
  if (ring.slit) {
    const i1 = over([coil.voltage_v, 0], z1);
    return { coil_a: Math.hypot(i1[0], i1[1]), ring_a: 0.0, force_n: 0.0 };
  }
  const m = mutualH(coil, ring, zM);
  const z2: Complex = [resistanceOhm(ring), omega * selfInductanceH(ring)];
  const reflected = over([(omega * m) ** 2, 0], z2);
  const i1 = over([coil.voltage_v, 0], [z1[0] + reflected[0], z1[1] + reflected[1]]);
  const i2 = over(times([0, -omega * m], i1), z2);
  const product = i1[0] * i2[0] + i1[1] * i2[1];
  return { coil_a: Math.hypot(i1[0], i1[1]), ring_a: Math.hypot(i2[0], i2[1]), force_n: product * (-m / coil.reach_m) };
}

/** Where the held ring's average push carries its weight, m; `null` where it cannot lift it. */
export function floatHeightM(coil: Coil, ring: Ring): number | null {
  const weight = massKg(ring) * G;
  if (steady(coil, ring, 0.0).force_n <= weight) return null;
  let lo = 0.0;
  let hi = coil.reach_m;
  while (steady(coil, ring, hi).force_n > weight) {
    lo = hi;
    hi = 2 * hi;
  }
  while (hi - lo > FLOAT_TOLERANCE_M) {
    const mid = (lo + hi) / 2;
    if (steady(coil, ring, mid).force_n > weight) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The engine's `State`: the ring and both currents, the switch, and the energy so far. */
export interface State {
  z_m: number;
  v_m_s: number;
  coil_a: number;
  ring_a: number;
  closed: boolean;
  opening: boolean;
  since_s: number;
  ramp_s: number;
  phase_rad: number;
  supplied_j: number;
  coil_heat_j: number;
  ring_heat_j: number;
  rubbed_j: number;
  landed_j: number;
  switched_j: number;
}

/** The ring at rest on the coil, the switch open. */
export function rest(): State {
  return {
    z_m: 0.0,
    v_m_s: 0.0,
    coil_a: 0.0,
    ring_a: 0.0,
    closed: false,
    opening: false,
    since_s: 0.0,
    ramp_s: 0.0,
    phase_rad: 0.0,
    supplied_j: 0.0,
    coil_heat_j: 0.0,
    ring_heat_j: 0.0,
    rubbed_j: 0.0,
    landed_j: 0.0,
    switched_j: 0.0,
  };
}

/** The switch closes now; the voltage comes up over `rampS`. */
export function close(state: State, rampS = 0.0, phaseDeg = SWITCH_PHASE_DEG): State {
  return { ...state, closed: true, opening: false, since_s: 0.0, ramp_s: rampS, phase_rad: phaseDeg * TO_RAD };
}

/** The button let go: the switch opens at the coil current's next zero. */
export function letGo(state: State): State {
  return { ...state, opening: state.closed };
}

/** The mains through the switch, `sinceS` after it closed, V. */
export function voltageV(coil: Coil, state: State, sinceS: number): number {
  if (!state.closed) return 0.0;
  const up = state.ramp_s === 0 || sinceS >= state.ramp_s ? 1.0 : sinceS / state.ramp_s;
  return up * Math.sqrt(2) * coil.voltage_v * Math.sin(2 * Math.PI * coil.frequency_hz * sinceS + state.phase_rad);
}

function rates(coil: Coil, ring: Ring, state: State, t: number, y: readonly number[]): number[] {
  const [z, v, i1, i2] = y;
  const r2 = resistanceOhm(ring);
  const m = mutualH(coil, ring, z);
  const dm = -m / coil.reach_m;
  const u = voltageV(coil, state, t);
  let di1: number;
  let di2: number;
  if (ring.slit) {
    di1 = state.closed ? (u - coil.resistance_ohm * i1) / coil.inductance_h : 0.0;
    di2 = 0.0;
  } else if (state.closed) {
    const l1 = coil.inductance_h;
    const l2 = selfInductanceH(ring);
    const a = u - coil.resistance_ohm * i1 - dm * v * i2;
    const b = -r2 * i2 - dm * v * i1;
    const det = l1 * l2 - m * m;
    di1 = (l2 * a - m * b) / det;
    di2 = (l1 * b - m * a) / det;
  } else {
    di1 = 0.0;
    di2 = (-r2 * i2) / selfInductanceH(ring);
  }
  const mass = massKg(ring);
  const rub = (RUB * G * v) / Math.sqrt(v * v + RESISTANCE_FADE_M_S ** 2);
  const accel = (i1 * i2 * dm) / mass - G - rub;
  // Resting on the coil's top while the push is less than the weight.
  const resting = z <= 0 && v <= 0 && accel <= 0;
  const dz = resting ? 0.0 : v;
  return [dz, resting ? 0.0 : accel, di1, di2, u * i1, coil.resistance_ohm * i1 * i1, r2 * i2 * i2, mass * rub * dz];
}

/** One step of `STEP_S`: Runge–Kutta over both circuits and the ring; then a
 *  landing on the coil, and the switch opening at a zero of the coil's current. */
export function advance(coil: Coil, ring: Ring, state: State): State {
  const h = STEP_S;
  const t = state.since_s;
  const y = [
    state.z_m,
    state.v_m_s,
    state.coil_a,
    state.ring_a,
    state.supplied_j,
    state.coil_heat_j,
    state.ring_heat_j,
    state.rubbed_j,
  ];
  const k1 = rates(coil, ring, state, t, y);
  const k2 = rates(
    coil,
    ring,
    state,
    t + h / 2,
    y.map((x, i) => x + (h / 2) * k1[i]),
  );
  const k3 = rates(
    coil,
    ring,
    state,
    t + h / 2,
    y.map((x, i) => x + (h / 2) * k2[i]),
  );
  const k4 = rates(
    coil,
    ring,
    state,
    t + h,
    y.map((x, i) => x + h * k3[i]),
  );
  const n = y.map((x, i) => x + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  let [z, v, i1, i2] = n;
  let { landed_j: landed, switched_j: switched, closed, opening } = state;
  if (z < 0) {
    // Down on the coil's top: it stops there.
    landed += massKg(ring) * ((v * v) / 2 + G * z);
    z = 0.0;
    v = 0.0;
  }
  if (closed && opening && state.coil_a * i1 <= 0) {
    // The coil's current has passed zero: the switch opens, and the ring's
    // flux M·i₁ + L₂·i₂ carries over into its current.
    if (ring.slit) {
      switched += (coil.inductance_h * i1 * i1) / 2;
    } else {
      const m = mutualH(coil, ring, z);
      const l2 = selfInductanceH(ring);
      switched += (i1 * i1 * (coil.inductance_h - (m * m) / l2)) / 2;
      i2 += (m * i1) / l2;
    }
    i1 = 0.0;
    closed = false;
    opening = false;
  }
  return {
    ...state,
    z_m: z,
    v_m_s: v,
    coil_a: i1,
    ring_a: i2,
    closed,
    opening,
    since_s: t + h,
    supplied_j: n[4],
    coil_heat_j: n[5],
    ring_heat_j: n[6],
    rubbed_j: n[7],
    landed_j: landed,
    switched_j: switched,
  };
}

/** How high a press throws the ring, m. */
export function launchHeightM(coil: Coil, ring: Ring, phaseDeg = SWITCH_PHASE_DEG): number {
  let state = close(rest(), 0.0, phaseDeg);
  let peak = 0.0;
  let n = 0;
  while (n * STEP_S < MAX_DURATION_S) {
    if (n * STEP_S >= PRESS_S && state.closed && !state.opening) state = letGo(state);
    state = advance(coil, ring, state);
    n += 1;
    peak = Math.max(peak, state.z_m);
    if (!state.closed && state.v_m_s <= 0 && (state.z_m < peak || state.z_m === 0)) break;
  }
  return peak;
}

/** The engine's `RingFigures`. */
export interface RingFigures {
  mass_kg: number;
  self_inductance_h: number;
  resistance_ohm: number | null;
  lag_deg: number | null;
  time_constant_s: number | null;
  coil_a: number;
  ring_a: number;
  push_per_weight: number;
  float_height_m: number | null;
  launch_height_m: number;
}

export function figures(coil: Coil, ring: Ring): RingFigures {
  const atTop = steady(coil, ring, 0.0);
  const weight = massKg(ring) * G;
  const r2 = ring.slit ? null : resistanceOhm(ring);
  return {
    mass_kg: massKg(ring),
    self_inductance_h: selfInductanceH(ring),
    resistance_ohm: r2,
    lag_deg: lagDeg(coil, ring),
    time_constant_s: r2 === null ? null : selfInductanceH(ring) / r2,
    coil_a: atTop.coil_a,
    ring_a: atTop.ring_a,
    push_per_weight: atTop.force_n / weight,
    float_height_m: floatHeightM(coil, ring),
    launch_height_m: launchHeightM(coil, ring),
  };
}
