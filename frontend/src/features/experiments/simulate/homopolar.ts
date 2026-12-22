/**
 * The simplest motor, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/homopolar_motor.py` — Bulirsch's
 * complete elliptic integral, the magnet's flux through a circle about its axis
 * (the finite solenoid's vector potential), the frame of wire, the circuit, the
 * push and the back-voltage, the friction and the air, the spin-up in closed
 * form, the ring that stops it and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader closes the circuit and moves the sliders, and the wire,
 * its speed and the chart follow at once, the angle from the closed form at
 * every frame. Not ported: the page's start, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */

export const G = 9.80665;
export const CELL_V = 1.5;
export const CELL_OHM = 0.15;
export const CELL_LENGTH_M = 0.0505;
export const CELL_RADIUS_M = 0.00725;
export const MAGNET_OHM = 0.3;
export const REMANENCE_T = 1.3;
export const COPPER_OHM_M = 1.68e-8;
export const COPPER_KG_M3 = 8935.0;
export const WIRE_M = 0.001;
export const GAP_M = 0.003;
export const PIVOT_M = 0.0005;
export const FRICTION = 0.36;
export const AIR_KG_M3 = 1.2041;
export const DRAG = 1.2;
export const RISE = 0.9;
export const CEL_TOLERANCE = 1e-8;
export const RING_SEARCH_M = 0.01;
export const HALVINGS = 40;
export const DIAMETER_M = [0.005, 0.03] as const;
export const THICKNESS_M = [0.001, 0.04] as const;
export const RING_M = [0.0, 0.01] as const;
export const PRESS_N = [0.0, 0.05] as const;
export const CELL_OHM_RANGE = [0.05, 5.0] as const;

/** The engine's `Motor`: the magnet's diameter and thickness, a ring's wall, a leg's press, the cell's resistance. */
export interface Motor {
  diameter_m: number;
  thickness_m: number;
  ring_m: number;
  press_n: number;
  cell_ohm: number;
}

/** The engine's `Frame`. */
export interface Frame {
  half_width_m: number;
  top_m: number;
  arm_m: number;
  mass_kg: number;
  inertia_kg_m2: number;
  air_n_m_s2: number;
  resistance_ohm: number;
}

/** The engine's `Rise`. */
export interface Rise {
  runs: boolean;
  steady_rad_s: number;
  rate_per_s: number;
  shape: number;
}

/** The engine's `HomopolarFigures`. */
export interface HomopolarFigures {
  centre_field_t: number;
  flux_wb: number;
  flux_over_even: number;
  start_current_a: number;
  start_push_n_m: number;
  terminal_v: number;
  friction_n_m: number;
  runs: boolean;
  steady_rad_s: number;
  rise_s: number | null;
  steady_current_a: number;
  back_emf_v: number;
  air_n_m: number;
  free_rad_s: number;
  cell_w: number;
  heat_w: number;
  push_w: number;
  share: number;
  mass_kg: number;
  inertia_kg_m2: number;
  stopping_ring_m: number | null;
}

const finite = (x: number) => Number.isFinite(x);

function within(value: number, bounds: readonly [number, number], message: string): void {
  if (!(finite(value) && bounds[0] <= value && value <= bounds[1])) throw new Error(message);
}

/** The engine's `Motor.__post_init__`: the same bounds, the same refusals. */
function checkMotor(m: Motor): void {
  within(m.diameter_m, DIAMETER_M, "the magnet is 5 to 30 mm across");
  within(m.thickness_m, THICKNESS_M, "the magnet is 1 to 40 mm thick");
  within(m.ring_m, RING_M, "the ring's wall is naught to 10 mm");
  within(m.press_n, PRESS_N, "a leg presses with naught to 50 mN");
  within(m.cell_ohm, CELL_OHM_RANGE, "the cell's resistance is 0.05 to 5 Ω");
}

/** Bulirsch's general complete elliptic integral, for `p > 0`. */
export function cel(kcIn: number, pIn: number, aIn: number, bIn: number): number {
  if (kcIn === 0 || !(pIn > 0)) {
    throw new Error("cel is taken here with kc other than naught and p above naught");
  }
  let kc = Math.abs(kcIn);
  let p = Math.sqrt(pIn);
  let a = aIn;
  let b = bIn / p;
  let e = kc;
  let em = 1.0;
  for (;;) {
    const f = a;
    a += b / p;
    let g = e / p;
    b = 2 * (b + f * g);
    p += g;
    g = em;
    em += kc;
    if (Math.abs(g - kc) <= g * CEL_TOLERANCE) return ((Math.PI / 2) * (b + a * em)) / (em * (em + p));
    kc = 2 * Math.sqrt(e);
    e = kc * em;
  }
}

function potentialTerm(radius: number, rho: number, zeta: number): number {
  if (zeta === 0) return 0.0;
  const n = (4 * radius * rho) / (radius + rho) ** 2;
  const s = (radius + rho) ** 2 + zeta ** 2;
  const m = (4 * radius * rho) / s;
  const kc = Math.sqrt((radius - rho) ** 2 + zeta ** 2) / Math.sqrt(s);
  const kM = cel(kc, 1, 1, 1);
  const eM = cel(kc, 1, 1, kc * kc);
  let bracket = ((m + n - m * n) / (m * n)) * kM - eM / m;
  if (n < 1) bracket += ((n - 1) / n) * cel(kc, 1 - n, 1, 1);
  return (bracket * zeta) / Math.sqrt(s);
}

/** `Φ = 2πρ·A_φ`: the magnet's flux through a circle about its axis. */
export function fluxWb(m: Motor, radiusM: number, heightM: number): number {
  if (!(finite(radiusM) && radiusM > 0 && finite(heightM))) {
    throw new Error("a circle about the axis has a radius above naught");
  }
  const r = m.diameter_m / 2;
  const half = m.thickness_m / 2;
  const ends = potentialTerm(r, radiusM, heightM + half) - potentialTerm(r, radiusM, heightM - half);
  return 2 * radiusM * r * REMANENCE_T * ends;
}

function centreFieldT(m: Motor): number {
  const half = m.thickness_m / 2;
  const r = m.diameter_m / 2;
  return (REMANENCE_T * half) / Math.hypot(half, r);
}

/** Where the legs touch: the magnet's rim, or the ring's outside. */
export function contactM(m: Motor): number {
  return m.diameter_m / 2 + m.ring_m;
}

/** The wire bent for `m`: two arms, out along the cell's top, down, in to the contact. */
export function frame(m: Motor): Frame {
  const rc = contactM(m);
  const a = Math.max(rc, CELL_RADIUS_M) + GAP_M;
  const top = m.thickness_m / 2 + CELL_LENGTH_M;
  const arm = a + top + (a - rc);
  const section = (Math.PI * WIRE_M ** 2) / 4;
  const perM = COPPER_KG_M3 * section;
  const inertia = 2 * perM * (a ** 3 / 3 + a * a * top + (a ** 3 - rc ** 3) / 3);
  const air = AIR_KG_M3 * DRAG * WIRE_M * (a ** 4 / 4 + a ** 3 * top + (a ** 4 - rc ** 4) / 4);
  return {
    half_width_m: a,
    top_m: top,
    arm_m: arm,
    mass_kg: 2 * perM * arm,
    inertia_kg_m2: inertia,
    air_n_m_s2: air,
    resistance_ohm: (COPPER_OHM_M * arm) / section / 2,
  };
}

function resistanceOhm(m: Motor): number {
  return m.cell_ohm + MAGNET_OHM + frame(m).resistance_ohm;
}

function pushConstant(m: Motor): number {
  return fluxWb(m, contactM(m), 0.0) / (2 * Math.PI);
}

function speedOk(omega: number): void {
  if (!(finite(omega) && omega >= 0)) throw new Error("the wire turns at naught or more");
}

function currentA(m: Motor, omega: number): number {
  speedOk(omega);
  return (CELL_V - backEmfV(m, omega)) / resistanceOhm(m);
}

/** `ε = Φ·ω/(2π)`. */
export function backEmfV(m: Motor, omega: number): number {
  speedOk(omega);
  return pushConstant(m) * omega;
}

/** `τ = I·Φ/(2π)`: the magnet's push on the wire. */
export function pushNM(m: Motor, omega: number): number {
  checkMotor(m);
  return pushConstant(m) * currentA(m, omega);
}

/** `τ_f = μ·(2·N·r_c + m·g·r_p)`. */
export function frictionNM(m: Motor): number {
  checkMotor(m);
  return FRICTION * (2 * m.press_n * contactM(m) + frame(m).mass_kg * G * PIVOT_M);
}

/** `c·ω²`: the air on the whole frame. */
export function airNM(m: Motor, omega: number): number {
  speedOk(omega);
  return frame(m).air_n_m_s2 * omega ** 2;
}

/** The closed form's steady speed, `λ` and `q`; the wire stands where the push at rest is not more than the friction. */
export function rise(m: Motor): Rise {
  const f = frame(m);
  const k = pushConstant(m);
  const r = resistanceOhm(m);
  const alpha = ((k * CELL_V) / r - frictionNM(m)) / f.inertia_kg_m2;
  if (alpha <= 0) return { runs: false, steady_rad_s: 0.0, rate_per_s: 0.0, shape: 0.0 };
  const beta = (k * k) / (r * f.inertia_kg_m2);
  const gamma = f.air_n_m_s2 / f.inertia_kg_m2;
  const lam = Math.sqrt(beta * beta + 4 * alpha * gamma);
  return {
    runs: true,
    steady_rad_s: (2 * alpha) / (beta + lam),
    rate_per_s: lam,
    shape: (4 * alpha * gamma) / (beta + lam) ** 2,
  };
}

function timeOk(t: number): void {
  if (!(finite(t) && t >= 0)) throw new Error("a time is naught or more");
}

/** `ω(t) = ω∞·(1 − e^{−λt})/(1 + q·e^{−λt})`, from rest. */
export function speedRadS(m: Motor, t: number): number {
  timeOk(t);
  const up = rise(m);
  if (!up.runs) return 0.0;
  const x = Math.exp(-up.rate_per_s * t);
  return (up.steady_rad_s * -Math.expm1(-up.rate_per_s * t)) / (1 + up.shape * x);
}

function logShare(q: number, x: number): number {
  return q === 0 ? x : Math.log1p(q * x) / q;
}

/** `θ(t) = ω∞·t − ω∞·(1 + q)/λ·(G(1) − G(e^{−λt}))`: the angle turned since the circuit closed. */
export function turnedRad(m: Motor, t: number): number {
  timeOk(t);
  const up = rise(m);
  if (!up.runs) return 0.0;
  const x = Math.exp(-up.rate_per_s * t);
  const lost = ((1 + up.shape) / up.rate_per_s) * (logShare(up.shape, 1.0) - logShare(up.shape, x));
  return up.steady_rad_s * (t - lost);
}

function riseS(m: Motor): number | null {
  const up = rise(m);
  if (!up.runs) return null;
  return Math.log((1 + RISE * up.shape) / (1 - RISE)) / up.rate_per_s;
}

function stoppingRingM(m: Motor): number | null {
  const starts = (ring: number) => rise({ ...m, ring_m: ring }).runs;
  if (!starts(0.0)) return 0.0;
  if (starts(RING_SEARCH_M)) return null;
  let lo = 0.0;
  let hi = RING_SEARCH_M;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (starts(mid)) lo = mid;
    else hi = mid;
  }
  return hi;
}

/** The page's numbers for `m`. */
export function figures(m: Motor): HomopolarFigures {
  checkMotor(m);
  const f = frame(m);
  const k = pushConstant(m);
  const flux = 2 * Math.PI * k;
  const r = resistanceOhm(m);
  const up = rise(m);
  const omega = up.steady_rad_s;
  const start = currentA(m, 0.0);
  const steady = currentA(m, omega);
  const rMagnet = m.diameter_m / 2;
  return {
    centre_field_t: centreFieldT(m),
    flux_wb: flux,
    flux_over_even: flux / (centreFieldT(m) * Math.PI * rMagnet ** 2),
    start_current_a: start,
    start_push_n_m: k * start,
    terminal_v: CELL_V - start * m.cell_ohm,
    friction_n_m: frictionNM(m),
    runs: up.runs,
    steady_rad_s: omega,
    rise_s: riseS(m),
    steady_current_a: steady,
    back_emf_v: k * omega,
    air_n_m: airNM(m, omega),
    free_rad_s: CELL_V / k,
    cell_w: CELL_V * steady,
    heat_w: steady * steady * r,
    push_w: k * steady * omega,
    share: (k * omega) / CELL_V,
    mass_kg: f.mass_kg,
    inertia_kg_m2: f.inertia_kg_m2,
    stopping_ring_m: stoppingRingM(m),
  };
}
