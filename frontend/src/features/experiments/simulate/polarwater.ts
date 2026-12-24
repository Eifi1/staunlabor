/**
 * The jet that bends, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/jet_deflection.py` — the page's three
 * liquids, the share of the charge that runs down the thread in time, the drops'
 * way beside the comb and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: every slider bends the jet at once. A change to the model is made in
 * Python first.
 */

const EPS0 = 8.8541878188e-12;
const COULOMB = 1 / (4 * Math.PI * EPS0);
const E_CHARGE = 1.602176634e-19;
const BOLTZMANN = 1.380649e-23;
const FARADAY = 96_485.33212;
const G = 9.81;
const ROOM_K = 293.15;

const THREAD_RADIUS_M = 1e-3;
export const THREAD_M = 0.03;
const NOZZLE_M_S = 1.0;
export const COMB_BELOW_M = 0.07;
export const FLOOR_M = 0.3;

const STEP_S = 2e-4;
export const KEEP = 10;

export const MOST_CHARGE_NC = 20.0;
export const LEAST_DISTANCE_CM = 3.0;
export const MOST_DISTANCE_CM = 15.0;
export const LEAST_LOG_SIGMA = -12.0;
export const MOST_LOG_SIGMA = -1.0;

/** Relative permittivity, density, kg/m³, and conductivity, S/m. */
const LIQUIDS = {
  tap: [80.1, 1000, 1e-2],
  pure: [80.1, 1000, 5.49e-6],
  kerosene: [2, 800, 1e-11],
} as const;
export const LIQUID_NAMES = ["tap", "pure", "kerosene"] as const;
export type LiquidName = (typeof LIQUID_NAMES)[number];

const PLATE_V = 700;
const PLATE_GAP_M = 0.02;
const PLATE_INSIDE_M = 0.045;
const PLATE_BELOW_M = 0.2;
const PLATE_SHIFT_M = 0.016;

function plateCharge(): number {
  const inside = Math.sqrt((2 * PLATE_INSIDE_M) / G);
  const after = Math.sqrt((2 * (PLATE_INSIDE_M + PLATE_BELOW_M)) / G) - inside;
  return PLATE_SHIFT_M / (inside ** 2 / 2 + inside * after) / (PLATE_V / PLATE_GAP_M);
}

const COUPLING = (plateCharge() * LIQUIDS.tap[1]) / (PLATE_V / PLATE_GAP_M);

/** The engine's `Setup`. */
export interface Setup {
  eps: number;
  density: number;
  log_sigma: number;
  charge_nc: number;
  distance_cm: number;
  shielded: boolean;
}

/** The engine's `JetFigures`. */
export interface JetFigures {
  share: number;
  charge_uc_kg: number;
  ions_mol_l: number;
  field_kv_m: number;
  charge_pull: number;
  dipole_pull: number;
  ratio: number | null;
  shift_cm: number;
  dipole_shift_cm: number;
  bjerrum_nm: number;
}

/** x towards the comb, y down from the nozzle, cm. */
export type Point = readonly [number, number];

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: readonly (readonly [string, number, number, number, string])[] = [
    ["a permittivity", s.eps, 1, 200, ""],
    ["a density", s.density, 700, 2000, " kg/m³"],
    ["the conductivity's power of ten", s.log_sigma, LEAST_LOG_SIGMA, MOST_LOG_SIGMA, ""],
    ["the comb's charge", s.charge_nc, -MOST_CHARGE_NC, MOST_CHARGE_NC, " nC"],
    ["the comb's distance", s.distance_cm, LEAST_DISTANCE_CM, MOST_DISTANCE_CM, " cm"],
  ];
  for (const [name, value, low, high, unit] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) {
      throw new Error(`${name} is ${low} to ${high}${unit}`);
    }
  }
}

/** The engine's `liquid`, with its defaults for the comb. */
export function liquid(name: LiquidName): Setup {
  const [eps, density, sigma] = LIQUIDS[name];
  return { eps, density, log_sigma: Math.log10(sigma), charge_nc: -20, distance_cm: 4, shielded: false };
}

export function share(logSigma: number): number {
  const falling = (Math.sqrt(NOZZLE_M_S ** 2 + 2 * G * THREAD_M) - NOZZLE_M_S) / G;
  const slow =
    (2 * EPS0 * THREAD_M ** 2) / (THREAD_RADIUS_M ** 2 * Math.log(THREAD_M / THREAD_RADIUS_M) * 10 ** logSigma);
  return falling / (falling + slow);
}

function bjerrumNm(eps: number): number {
  return (1e9 * COULOMB * E_CHARGE ** 2) / (eps * BOLTZMANN * ROOM_K);
}

function fieldAt(s: Setup, r: number): number {
  return (COULOMB * Math.abs(s.charge_nc) * 1e-9) / r ** 2;
}

function breakM(s: Setup): number {
  return Math.hypot(s.distance_cm / 100, COMB_BELOW_M - THREAD_M);
}

function chargeOf(s: Setup): number {
  return s.shielded ? 0 : (share(s.log_sigma) * COUPLING * fieldAt(s, breakM(s))) / s.density;
}

function pullAt(s: Setup, r: number): number {
  return (((6 * EPS0 * (s.eps - 1)) / (s.eps + 2)) * fieldAt(s, r) ** 2) / (r * s.density);
}

export function fall(s: Setup): Point[] {
  checkSetup(s);
  const [charge, side] = [chargeOf(s), s.distance_cm / 100];
  const push = (x: number, y: number): Point => {
    const [dx, dy] = [side - x, COMB_BELOW_M - y];
    const r = Math.hypot(dx, dy);
    const a = (charge * fieldAt(s, r) + pullAt(s, r)) / r;
    return [a * dx, a * dy + G];
  };
  let [x, y, vx, vy] = [0, THREAD_M, 0, Math.sqrt(NOZZLE_M_S ** 2 + 2 * G * THREAD_M)];
  let [ax, ay] = push(x, y);
  const path: Point[] = [[0, 100 * THREAD_M]];
  for (let step = 1; ; step += 1) {
    vx += (ax * STEP_S) / 2;
    vy += (ay * STEP_S) / 2;
    const [newX, newY] = [x + vx * STEP_S, y + vy * STEP_S];
    if (newY >= FLOOR_M) {
      path.push([100 * (x + ((FLOOR_M - y) / (newY - y)) * (newX - x)), 100 * FLOOR_M]);
      return path;
    }
    [x, y] = [newX, newY];
    [ax, ay] = push(x, y);
    vx += (ax * STEP_S) / 2;
    vy += (ay * STEP_S) / 2;
    if (step % KEEP === 0) path.push([100 * x, 100 * y]);
  }
}

const endOf = (path: readonly Point[]) => path[path.length - 1][0];

export function figures(s: Setup): JetFigures {
  checkSetup(s);
  const [charge, near] = [chargeOf(s), s.distance_cm / 100];
  const [byCharge, byDipoles] = [charge * fieldAt(s, near), pullAt(s, near)];
  return {
    share: s.shielded ? 0 : share(s.log_sigma),
    charge_uc_kg: 1e6 * charge,
    ions_mol_l: (charge * s.density) / FARADAY / 1000,
    field_kv_m: s.shielded ? 0 : fieldAt(s, breakM(s)) / 1000,
    charge_pull: byCharge,
    dipole_pull: byDipoles,
    ratio: byDipoles > 0 ? byCharge / byDipoles : null,
    shift_cm: endOf(fall(s)),
    dipole_shift_cm: endOf(fall({ ...s, shielded: true })),
    bjerrum_nm: bjerrumNm(s.eps),
  };
}
