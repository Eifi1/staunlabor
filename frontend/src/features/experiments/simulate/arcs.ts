/**
 * The jumping water arcs, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/water_arcs.py` — Torricelli's speed,
 * each parcel's place, speed and the jet's radius there, the range, the top and
 * the flight, a piece's centre and how far it lies under the arc, the Reynolds
 * numbers at the nozzle and in the calming straws, the thermal ripple, how long
 * a jet stays whole, Rayleigh's wavelength and the drops, the narrowest nozzle
 * whose jet lands whole, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the head, the angle and the nozzle, and the arcs,
 * the pieces flying along them and the chart follow at once. Closed forms; the
 * time loop is only the page's clock, each parcel placed by its age. Not
 * ported: the exhibit's jet, which the page takes from the defaults. A change
 * to the model is made in Python first.
 */

export const G = 9.80665;
export const WATER_KG_M3 = 998.2;
export const WATER_PA_S = 1.0016e-3;
export const WATER_N_M = 0.0728;
export const WATER_NU = WATER_PA_S / WATER_KG_M3;
export const BOLTZMANN_J_K = 1.380649e-23;
export const ROOM_K = 293.15;
export const FASTEST = 9.02;
export const TANK_M = 0.15;
export const STRAW_M = 0.005;
export const LAMINAR_RE = 500.0;
export const TURBULENT_RE = 2000.0;
export const NOZZLE_LOWEST_M = 0.001;
export const NOZZLE_HIGHEST_M = 0.02;
export const HALVINGS = 60;

/** The engine's `Jet`: the head, m; the angle, °; the nozzle's bore, m; the valve's open time a piece, s. */
export interface Jet {
  head_m: number;
  angle_deg: number;
  nozzle_m: number;
  open_s: number;
}

/** The engine's `ArcsFigures`. */
export interface ArcsFigures {
  speed_m_s: number;
  flow_l_s: number;
  range_m: number;
  apex_m: number;
  flight_s: number;
  best_range_m: number;
  apex_radius_m: number;
  thicker: number;
  piece_m: number;
  piece_apex_m: number;
  sag_m: number;
  reynolds: number;
  straw_reynolds: number;
  weber: number;
  ohnesorge: number;
  ripple_m: number;
  log_factor: number;
  growth_s: number;
  breakup_s: number;
  breakup_m: number;
  wavelength_m: number;
  drop_m: number;
  whole: boolean;
  breaks_at: [number, number] | null;
  whole_from_m: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Jet.__post_init__`: the same bounds, the same refusals. */
function checkJet(jet: Jet): void {
  if (!(finite(jet.head_m) && jet.head_m >= 0.1 && jet.head_m <= 5)) throw new Error("a head of 0.1 to 5 m");
  if (!(finite(jet.angle_deg) && jet.angle_deg >= 5 && jet.angle_deg <= 85)) {
    throw new Error("a nozzle aimed 5° to 85° above the level");
  }
  if (!(finite(jet.nozzle_m) && jet.nozzle_m >= NOZZLE_LOWEST_M && jet.nozzle_m <= NOZZLE_HIGHEST_M)) {
    throw new Error("a nozzle of 1 to 20 mm");
  }
  if (!(finite(jet.open_s) && jet.open_s >= 0.01 && jet.open_s <= 2))
    throw new Error("a valve open 0.01 to 2 s a piece");
}

function checkAge(age: number): void {
  if (!(finite(age) && age >= 0)) throw new Error("a parcel's age is naught or more");
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** `v₀ = √(2g·h)`: Torricelli's speed at the nozzle. */
export function speedMS(jet: Jet): number {
  checkJet(jet);
  return Math.sqrt(2 * G * jet.head_m);
}

/** The speed's level and upward parts at the nozzle. */
function parts(jet: Jet): [number, number] {
  const v = speedMS(jet);
  const theta = radians(jet.angle_deg);
  return [v * Math.cos(theta), v * Math.sin(theta)];
}

/** Where the water that left the nozzle `age` seconds ago is: `[x, y]` from the nozzle, `y` up. */
export function position(jet: Jet, age: number): [number, number] {
  checkAge(age);
  const [vx, vy] = parts(jet);
  return [vx * age, vy * age - (G * age ** 2) / 2];
}

/** `|v|` of that water. */
export function speedAt(jet: Jet, age: number): number {
  checkAge(age);
  const [vx, vy] = parts(jet);
  return Math.hypot(vx, vy - G * age);
}

/** `a = a₀·√(v₀/v)`: the jet's radius there. */
export function radiusAt(jet: Jet, age: number): number {
  return (jet.nozzle_m / 2) * Math.sqrt(speedMS(jet) / speedAt(jet, age));
}

/** `R = v₀²·sin 2θ/g`. */
export function rangeM(jet: Jet): number {
  return (speedMS(jet) ** 2 * Math.sin(2 * radians(jet.angle_deg))) / G;
}

/** `H = v₀²·sin²θ/(2g)`. */
export function apexM(jet: Jet): number {
  return (speedMS(jet) * Math.sin(radians(jet.angle_deg))) ** 2 / (2 * G);
}

/** `T = 2·v₀·sin θ/g`. */
export function flightS(jet: Jet): number {
  return (2 * speedMS(jet) * Math.sin(radians(jet.angle_deg))) / G;
}

/** `Q = π·a₀²·v₀`. */
function flowM3S(jet: Jet): number {
  return Math.PI * (jet.nozzle_m / 2) ** 2 * speedMS(jet);
}

/** The centre of mass of a piece whose front left `age` seconds ago, the whole piece out. */
export function centre(jet: Jet, age: number): [number, number] {
  checkAge(age);
  if (age < jet.open_s) throw new Error("the piece is not yet all out of the nozzle");
  const [vx, vy] = parts(jet);
  const tau = age - jet.open_s / 2;
  return [vx * tau, vy * tau - (G * (tau ** 2 + jet.open_s ** 2 / 12)) / 2];
}

/** `g·Δt²/24`: how far the piece's centre flies under the jet's arc. */
function sagM(jet: Jet): number {
  return (G * jet.open_s ** 2) / 24;
}

/** `Re = v₀·D/ν` at the nozzle. */
function reynolds(jet: Jet): number {
  return (speedMS(jet) * jet.nozzle_m) / WATER_NU;
}

/** `Re` in a straw of the calming tank. */
function strawReynolds(jet: Jet): number {
  return ((flowM3S(jet) / ((Math.PI * TANK_M ** 2) / 4)) * STRAW_M) / WATER_NU;
}

/** `We = ρ·v₀²·D/σ`. */
function weber(jet: Jet): number {
  return (WATER_KG_M3 * speedMS(jet) ** 2 * jet.nozzle_m) / WATER_N_M;
}

/** `Z = μ/√(ρ·σ·D)`. */
export function ohnesorge(nozzleM: number): number {
  return WATER_PA_S / Math.sqrt(WATER_KG_M3 * WATER_N_M * nozzleM);
}

/** `δ₀ = √(k_B·T/(√8·π²·σ))`: the surface's thermal ripple. */
export function rippleM(): number {
  return Math.sqrt((BOLTZMANN_J_K * ROOM_K) / (Math.sqrt(8) * Math.PI ** 2 * WATER_N_M));
}

/** `√(ρD³/σ)·(1 + 3Z)`: the time in which a ripple grows `e`-fold. */
export function growthS(nozzleM: number): number {
  return Math.sqrt((WATER_KG_M3 * nozzleM ** 3) / WATER_N_M) * (1 + 3 * ohnesorge(nozzleM));
}

/** `t_b = ln(a/δ₀)·√(ρD³/σ)·(1 + 3Z)`: how long a jet of that nozzle stays whole. */
export function breakupS(nozzleM: number): number {
  return Math.log(nozzleM / 2 / rippleM()) * growthS(nozzleM);
}

/** `λ = 9.02·a₀`. */
function wavelengthM(jet: Jet): number {
  return (FASTEST * jet.nozzle_m) / 2;
}

/** `d = (6·a₀²·λ)^(1/3)`. */
function dropM(jet: Jet): number {
  return (6 * (jet.nozzle_m / 2) ** 2 * wavelengthM(jet)) ** (1 / 3);
}

/** The narrowest nozzle whose jet arrives whole, by halving between 1 and 20 mm, as the engine. */
function wholeFromM(jet: Jet): number {
  const flight = flightS(jet);
  if (breakupS(NOZZLE_LOWEST_M) >= flight) return NOZZLE_LOWEST_M;
  let low = NOZZLE_LOWEST_M;
  let high = NOZZLE_HIGHEST_M;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (breakupS(middle) >= flight) high = middle;
    else low = middle;
  }
  return high;
}

/** The page's numbers for `jet`, as the engine's `figures`. */
export function figures(jet: Jet): ArcsFigures {
  const v = speedMS(jet);
  const flight = flightS(jet);
  const broken = breakupS(jet.nozzle_m);
  const whole = broken >= flight;
  const top = radiusAt(jet, flight / 2);
  return {
    speed_m_s: v,
    flow_l_s: flowM3S(jet) * 1000,
    range_m: rangeM(jet),
    apex_m: apexM(jet),
    flight_s: flight,
    best_range_m: (v * v) / G,
    apex_radius_m: top,
    thicker: top / (jet.nozzle_m / 2),
    piece_m: v * jet.open_s,
    piece_apex_m: parts(jet)[0] * jet.open_s,
    sag_m: sagM(jet),
    reynolds: reynolds(jet),
    straw_reynolds: strawReynolds(jet),
    weber: weber(jet),
    ohnesorge: ohnesorge(jet.nozzle_m),
    ripple_m: rippleM(),
    log_factor: Math.log(jet.nozzle_m / 2 / rippleM()),
    growth_s: growthS(jet.nozzle_m),
    breakup_s: broken,
    breakup_m: v * broken,
    wavelength_m: wavelengthM(jet),
    drop_m: dropM(jet),
    whole,
    breaks_at: whole ? null : position(jet, broken),
    whole_from_m: wholeFromM(jet),
  };
}
