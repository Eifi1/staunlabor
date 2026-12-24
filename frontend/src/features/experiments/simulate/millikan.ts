/**
 * The oil drop, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/oil_drop.py` (the forces on a drop, what a
 * voltage and a time tell of its charge, the helping all charges share, the drops
 * drawn from a seed), held to it by `simulate.test.ts`.
 *
 * Why here: the drop drifts as the voltage moves and falls frame by frame. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export type Air = "1936" | "1913";

export const E_C = 1.602176634e-19;
export const OIL_KG_M3 = 919.9;
export const GAP_M = 0.016;
export const WAY_M = 0.01021;
export const AIR_KG_M3 = 1.192;
export const GRAVITY = 9.80665;
export const SLIP_M = 0.0006254 / 76 / 100;
export const AIRS: Record<Air, number> = { "1936": 1.8347e-5, "1913": 1.824e-5 };
export const KT_J = 1.380649e-23 * 296.15;
export const VOLTS = [0.0, 5300.0] as const;
export const VOLT_STEP = 10.0;
export const RADII_UM = [1.0, 2.5] as const;
export const UNITS = [1, 20] as const;
export const DRAWN_UM = [1.0, 1.8] as const;
export const DRAWN_UNITS = 9;
export const DRAWN_VOLTS = [1000.0, 5000.0] as const;
export const STILL = 0.01;
export const MISS = 0.025;
export const MOST = 12;
export const DROPS = 10;
export const SEED = 17;

const PULL = (OIL_KG_M3 - AIR_KG_M3) * GRAVITY;

/** The engine's `Drop`: the radius, µm, the helpings it carries, where its fall's time lies in the scatter. */
export interface Drop {
  radius_um: number;
  units: number;
  jitter: number;
}

/** The engine's `Setup`: the drop, the voltage and the viscosity reckoned with. */
export interface Setup {
  radius_um: number;
  units: number;
  volts: number;
  air: Air;
}

/** The engine's `DropFigures`. */
export interface DropFigures {
  weight_n: number;
  pull_n: number;
  balance_v: number;
  still: boolean;
  fall_m_s: number;
  rise_m_s: number;
  fall_s: number;
}

/** The engine's `Note`: the voltage that held a drop and its fall's time. */
export interface Note {
  volts: number;
  fall_s: number;
}

/** The engine's `Reckoning`. */
export interface Reckoning {
  radius_m: number;
  weight_n: number;
  charge_c: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ radius_um, units, volts, air }: Setup): void {
  if (!(radius_um >= RADII_UM[0] && radius_um <= RADII_UM[1])) throw new Error("a drop's radius is 1 to 2.5 µm");
  if (!(Number.isInteger(units) && units >= UNITS[0] && units <= UNITS[1])) {
    throw new Error("a drop carries 1 to 20 elementary charges");
  }
  if (!(volts >= VOLTS[0] && volts <= VOLTS[1])) throw new Error("the voltage is 0 to 5300 V");
  if (!(air in AIRS)) throw new Error("the viscosity is that of 1936 or of 1913");
}

function weightN(radiusM: number): number {
  return (4 / 3) * Math.PI * radiusM ** 3 * PULL;
}

function fallMS(radiusM: number): number {
  return ((2 * radiusM ** 2 * PULL) / (9 * AIRS["1936"])) * (1 + SLIP_M / radiusM);
}

function balanceV(radiusM: number, units: number): number {
  return (weightN(radiusM) * GAP_M) / (units * E_C);
}

export function figures(setup: Setup): DropFigures {
  checkSetup(setup);
  const radius = setup.radius_um * 1e-6;
  const weight = weightN(radius);
  const held = balanceV(radius, setup.units);
  const fall = fallMS(radius);
  const share = setup.volts / held;
  return {
    weight_n: weight,
    pull_n: share * weight,
    balance_v: held,
    still: Math.abs(share - 1) <= STILL,
    fall_m_s: fall,
    rise_m_s: (share - 1) * fall,
    fall_s: WAY_M / fall,
  };
}

export function reckon(note: Note, air: Air, slip = true): Reckoning {
  if (!(note.volts > 0 && note.fall_s > 0)) throw new Error("a charge needs a voltage and a time above naught");
  const square = (9 * AIRS[air] * (WAY_M / note.fall_s)) / (2 * PULL);
  const half = slip ? SLIP_M / 2 : 0;
  const radius = Math.sqrt(half * half + square) - half;
  const weight = weightN(radius);
  return { radius_m: radius, weight_n: weight, charge_c: (weight * GAP_M) / note.volts };
}

export function helpingC(charges: readonly number[]): number | null {
  if (charges.length === 0) return null;
  const least = Math.min(...charges);
  const total = charges.reduce((sum, q) => sum + q, 0);
  for (let parts = 1; parts <= MOST; parts += 1) {
    const counts = charges.map((q) => Math.max(1, Math.floor((q * parts) / least + 0.5)));
    const helping = total / counts.reduce((sum, n) => sum + n, 0);
    if (charges.every((q, i) => Math.abs(q - counts[i] * helping) <= MISS * q)) return helping;
  }
  return null;
}

/** Mulberry32 from `seed`: the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function drops(seed: number): Drop[] {
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  const draw = mulberry(seed);
  return Array.from({ length: DROPS }, () => {
    const across = DRAWN_UM[0] + (DRAWN_UM[1] - DRAWN_UM[0]) * draw();
    const radius_um = Math.floor(100 * across + 0.5) / 100;
    const single = balanceV(radius_um * 1e-6, 1);
    const fewest = Math.ceil(single / DRAWN_VOLTS[1]);
    const most = Math.min(DRAWN_UNITS, Math.floor(single / DRAWN_VOLTS[0]));
    const units = fewest + Math.floor(draw() * (most - fewest + 1));
    return { radius_um, units, jitter: Math.sqrt(3) * (2 * draw() - 1) };
  });
}

export function readingS(drop: Drop): number {
  const radius = drop.radius_um * 1e-6;
  const fall = fallMS(radius);
  const time = WAY_M / fall;
  const spread = Math.sqrt(((2 * KT_J * fall) / weightN(radius)) * time);
  return time * (1 + (drop.jitter * spread) / WAY_M);
}

export function held(drop: Drop): Note {
  const volts = VOLT_STEP * Math.floor(balanceV(drop.radius_um * 1e-6, drop.units) / VOLT_STEP + 0.5);
  return { volts, fall_s: readingS(drop) };
}
