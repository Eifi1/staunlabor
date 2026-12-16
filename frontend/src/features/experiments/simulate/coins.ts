/**
 * The coin sorter, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/eddy_sorter.py` — Reitz's lift and
 * drag on a thin plate under a dipole, the coin's run under the magnet in
 * closed form (its speed halved out of `G`, the run's time, the lift's push),
 * and its flight onto the tray — held to it by `simulate.test.ts`.
 *
 * Why here: the slider answers at once, the chart asks for every coin at many
 * sweeps, and the flight is drawn frame by frame; every figure is a closed form
 * or a halving. There is no route; a change to the physics is made in Python
 * first.
 */
import { G } from "./constants";

/** The magnetic constant, N/A² (CODATA 2022). */
export const MU0 = 1.25663706127e-6;

/** The magnet: remanence T, diameter and height m; the track between its face and the coin, m (assumed). */
export const REMANENCE_T = 1.3;
export const MAGNET_DIAMETER_M = 0.01;
export const MAGNET_HEIGHT_M = 0.01;
export const TRACK_M = 0.001;

/** The coins: flat discs of the 20-Rappen piece's diameter and thickness, m. */
export const COIN_DIAMETER_M = 0.02105;
export const COIN_THICKNESS_M = 0.00165;

/** How far below the track's end the coins land, m (assumed). */
export const DROP_M = 0.2;

/** The sweep's speed's range, m/s; its start (10 m/s) is the server's
 *  defaults', not the port's. */
export const SWEEP_MIN_M_S = 5.0;
export const SWEEP_MAX_M_S = 40.0;

/** Halvings of the relative speed the coin leaves with. */
export const HALVINGS = 64;

export type CoinName = "aluminium" | "copper" | "silver" | "brass" | "cupronickel" | "steel";

/** The engine's `Metal`: its name, resistivity Ω·m, density kg/m³; a magnetic one is pulled, not thrown. */
export interface Metal {
  name: CoinName;
  resistivity_ohm_m: number;
  density_kg_m3: number;
  magnetic: boolean;
}

/** The coins on the track, in the page's order. */
export const METALS: readonly Metal[] = [
  { name: "aluminium", resistivity_ohm_m: 26.5e-9, density_kg_m3: 2700.0, magnetic: false },
  { name: "copper", resistivity_ohm_m: 16.78e-9, density_kg_m3: 8960.0, magnetic: false },
  { name: "silver", resistivity_ohm_m: 15.87e-9, density_kg_m3: 10490.0, magnetic: false },
  { name: "brass", resistivity_ohm_m: 5.99e-8, density_kg_m3: 8500.0, magnetic: false },
  { name: "cupronickel", resistivity_ohm_m: 34e-8, density_kg_m3: 8950.0, magnetic: false },
  { name: "steel", resistivity_ohm_m: 96.1e-9, density_kg_m3: 7874.0, magnetic: true },
];

/** The coins a sweep throws: every one but the magnetic. */
export const THROWN: readonly Metal[] = METALS.filter((m) => !m.magnetic);

export function metal(name: string): Metal {
  const found = METALS.find((m) => m.name === name);
  if (!found) throw new Error(`no coin of '${name}'`);
  return found;
}

/** The engine's `Sorter`: how fast the magnet sweeps under the coins, m/s. */
export interface Sorter {
  sweep_m_s: number;
}

/** The engine's `Sorter(...)`, its bounds checked as `__post_init__` checks them. */
export function makeSorter(s: Sorter): Sorter {
  if (!(s.sweep_m_s >= SWEEP_MIN_M_S && s.sweep_m_s <= SWEEP_MAX_M_S))
    throw new Error("the magnet sweeps at 5 to 40 m/s");
  return { ...s };
}

/** The engine's `Throw`: one coin thrown by one sweep. */
export interface Throw {
  speed_m_s: number;
  up_m_s: number;
  pass_s: number;
  rise_m: number;
  landing_m: number;
}

/** The engine's `CoinFigures`; a magnetic coin has only its name and mass. */
export interface CoinFigures {
  name: CoinName;
  magnetic: boolean;
  mass_g: number;
  per_density: number | null;
  own_speed_m_s: number | null;
  lift_n: number | null;
  drag_n: number | null;
  slow_m_s: number | null;
  speed_m_s: number | null;
  up_m_s: number | null;
  landing_m: number | null;
  pass_ms: number | null;
  rise_mm: number | null;
}

export interface SorterFigures {
  moment_a_m2: number;
  depth_m: number;
  image_force_n: number;
  coins: CoinFigures[];
}

/** `m = B_r·V/μ₀`, the magnet's moment. */
export function momentAM2(): number {
  const volume = Math.PI * (MAGNET_DIAMETER_M / 2) ** 2 * MAGNET_HEIGHT_M;
  return (REMANENCE_T * volume) / MU0;
}

/** From the dipole, at the magnet's middle, to the coin's middle. */
export const depthM = () => MAGNET_HEIGHT_M / 2 + TRACK_M + COIN_THICKNESS_M / 2;

/** `F_I = 3μ₀m²/(32πh⁴)`: the mirror image's push, `2h` away. */
export function imageForceN(): number {
  const m = momentAM2();
  const h = depthM();
  return (3 * MU0 * m * m) / (32 * Math.PI * (h * h) * (h * h));
}

export const radiusM = () => COIN_DIAMETER_M / 2;

export const massKg = (coin: Metal) => coin.density_kg_m3 * Math.PI * radiusM() ** 2 * COIN_THICKNESS_M;

function plate(coin: Metal): Metal {
  if (coin.magnetic) throw new Error(`${coin.name} is magnetic: it is pulled, not thrown`);
  return coin;
}

/** `σ/ρ`, S·m²/kg. */
export function perDensity(coin: Metal): number {
  const c = plate(coin);
  return 1 / (c.resistivity_ohm_m * c.density_kg_m3);
}

/** `w = 2/(μ₀σd)`. */
export const ownSpeedMS = (coin: Metal) => (2 * plate(coin).resistivity_ohm_m) / (MU0 * COIN_THICKNESS_M);

function checkSpeed(v: number): number {
  if (!(Number.isFinite(v) && v > 0)) throw new Error("the magnet moves: a speed above naught");
  return v;
}

/** `F_L = F_I·x²/(r(1 + r))`, `x = v/w`, `r = √(1 + x²)`. */
export function liftN(coin: Metal, v: number): number {
  const x = checkSpeed(v) / ownSpeedMS(coin);
  const r = Math.sqrt(1 + x * x);
  return (imageForceN() * x * x) / (r * (1 + r));
}

/** `F_D = (w/v)·F_L`. */
export function dragN(coin: Metal, v: number): number {
  const x = checkSpeed(v) / ownSpeedMS(coin);
  const r = Math.sqrt(1 + x * x);
  return (imageForceN() * x) / (r * (1 + r));
}

/** The speed a slow sweep gives the coin, `F_I·a/(m·w)`. */
export const slowMS = (coin: Metal) => (imageForceN() * radiusM()) / (massKg(coin) * ownSpeedMS(coin));

/** `G(x) = ½·[x + x³/3 + ½(x√(1 + x²) + arsinh x)]`. */
export function sweepArea(x: number): number {
  const r = Math.sqrt(1 + x * x);
  return (x + (x * x * x) / 3 + (x * r + Math.asinh(x)) / 2) / 2;
}

/** `K(x₀) − K(x₁)`. */
function timeSpan(x0: number, x1: number): number {
  const r0 = Math.sqrt(1 + x0 * x0);
  const r1 = Math.sqrt(1 + x1 * x1);
  const squares = x0 * x0 - x1 * x1;
  const roots = squares / (r0 + r1);
  return 2 * Math.log(x0 / x1) + squares / 2 + roots - Math.log1p(roots / (1 + r1));
}

/** `P(x₀) − P(x₁)`, `P(x) = x²/2 + x⁴/4 + (1 + x²)^{3/2}/3`. */
function squareSpan(x0: number, x1: number): number {
  const r0 = Math.sqrt(1 + x0 * x0);
  const r1 = Math.sqrt(1 + x1 * x1);
  const squares = x0 * x0 - x1 * x1;
  const roots = squares / (r0 + r1);
  return squares / 2 + (squares * (x0 * x0 + x1 * x1)) / 4 + (roots * (r0 * r0 + r0 * r1 + r1 * r1)) / 3;
}

/** `u·(u_z + √(u_z² + 2gH))/g`. */
export const landingM = (speed: number, up: number) => (speed * (up + Math.sqrt(up * up + 2 * G * DROP_M))) / G;

function leavingX(x0: number, gap: number): number {
  const target = sweepArea(x0) - gap;
  if (target <= 0) throw new Error("the coin keeps up with the magnet: sweep faster");
  let lo = 0.0;
  let hi = x0;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (sweepArea(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The engine's `throw`: the coin after the magnet's axis has passed under it at `v`. */
export function throwCoin(coin: Metal, v: number): Throw {
  const w = ownSpeedMS(coin);
  const m = massKg(coin);
  const f = imageForceN();
  const x0 = checkSpeed(v) / w;
  const x1 = leavingX(x0, (f * radiusM()) / (m * w * w));
  const u = v - w * x1;
  const t = ((m * w) / f) * timeSpan(x0, x1);
  const up = (w * (x0 * x0 - x1 * x1)) / 2 - G * t;
  if (up <= 0) return { speed_m_s: u, up_m_s: 0.0, pass_s: t, rise_m: 0.0, landing_m: landingM(u, 0.0) };
  const rise = ((w * x0 * x0) / 2) * t - (w / 2) * ((m * w) / f) * squareSpan(x0, x1) - (G * t * t) / 2;
  return { speed_m_s: u, up_m_s: up, pass_s: t, rise_m: rise, landing_m: landingM(u, up) };
}

/** Where the coin is `afterS` after it left the track's end: forwards and up, m; on the tray once landed. */
export function placeM(t: Throw, afterS: number): [number, number] {
  if (afterS < 0) throw new Error("the flight starts as the coin leaves");
  const x = t.speed_m_s * afterS;
  if (x >= t.landing_m) return [t.landing_m, -DROP_M];
  return [x, t.up_m_s * afterS - (G * afterS * afterS) / 2];
}

const NONE = {
  per_density: null,
  own_speed_m_s: null,
  lift_n: null,
  drag_n: null,
  slow_m_s: null,
  speed_m_s: null,
  up_m_s: null,
  landing_m: null,
  pass_ms: null,
  rise_mm: null,
} as const;

export function figures(s: Sorter): SorterFigures {
  const v = s.sweep_m_s;
  const coins = METALS.map((coin): CoinFigures => {
    const grams = 1000 * massKg(coin);
    if (coin.magnetic) return { name: coin.name, magnetic: true, mass_g: grams, ...NONE };
    const thrown = throwCoin(coin, v);
    return {
      name: coin.name,
      magnetic: false,
      mass_g: grams,
      per_density: perDensity(coin),
      own_speed_m_s: ownSpeedMS(coin),
      lift_n: liftN(coin, v),
      drag_n: dragN(coin, v),
      slow_m_s: slowMS(coin),
      speed_m_s: thrown.speed_m_s,
      up_m_s: thrown.up_m_s,
      landing_m: thrown.landing_m,
      pass_ms: 1000 * thrown.pass_s,
      rise_mm: 1000 * thrown.rise_m,
    };
  });
  return { moment_a_m2: momentAM2(), depth_m: depthM(), image_force_n: imageForceN(), coins };
}
