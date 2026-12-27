/**
 * The heavy wall, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/mass_law.py` (what one leaf
 * and two take from a tone, the slit at the foot, and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the waves, the tiles and both charts follow at once. Closed forms, no time loop.
 * A change to the model is made in Python first.
 */

const AIR_KG_M3 = 1.2;
export const SOUND_M_S = 343.0;
export const FALLS_DB = 80.0;
const ZERO_PA = 2e-5;
export const HIGH_M = 2.5;
const LOSS = 0.1;
const CONCRETE_KG_MM = 2.3;

export const MASS_KG_M2 = [5.0, 1000.0] as const;
export const GAP_MM = [5.0, 300.0] as const;
export const SLIT_MM = [0.0, 10.0] as const;
export const TONE_HZ = [50.0, 5000.0] as const;

/** The engine's `Setup`: a square metre of the whole wall in kg, its leaves, the gap and the slit in mm, the tone in Hz. */
export interface Setup {
  mass_kg_m2: number;
  leaves: number;
  gap_mm: number;
  slit_mm: number;
  tone_hz: number;
}

/** The engine's `HeavywallFigures`. */
export interface HeavywallFigures {
  wall_db: number;
  single_db: number;
  loss_db: number;
  limit_db: number | null;
  behind_db: number;
  gain_db: number;
  by_slit: number;
  resonance_hz: number | null;
  swing_nm: number;
  concrete_mm: number;
}

function check(setup: Setup): void {
  if (setup.leaves !== 1 && setup.leaves !== 2) throw new Error("the wall has one leaf or two");
  const bounds: [number, readonly [number, number], string][] = [
    [setup.mass_kg_m2, MASS_KG_M2, "a square metre of the wall weighs 5 to 1000 kg"],
    [setup.gap_mm, GAP_MM, "the gap is 5 to 300 mm"],
    [setup.slit_mm, SLIT_MM, "the slit is 0 to 10 mm wide"],
    [setup.tone_hz, TONE_HZ, "the tone has 50 to 5000 Hz"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

function oneDb(mass: number, hz: number): number {
  const drive = (Math.PI * hz * mass) / (AIR_KG_M3 * SOUND_M_S);
  return 10 * Math.log10(1 + drive ** 2);
}

/** The engine's complex sum, its real and imaginary parts written out. */
function twoDb(mass: number, gapM: number, hz: number): number {
  const drive = (Math.PI * hz * mass) / 2 / (AIR_KG_M3 * SOUND_M_S);
  const way = (2 * Math.PI * hz * gapM) / SOUND_M_S;
  const lost = LOSS * way;
  const echo = drive ** 2 * Math.exp(-lost);
  const real = (1 - drive ** 2) * Math.exp(lost) + echo * Math.cos(2 * way);
  const imaginary = 2 * drive * Math.exp(lost) - echo * Math.sin(2 * way);
  return 20 * Math.log10(Math.hypot(real, imaginary));
}

function wallDb(setup: Setup, mass: number, hz: number): number {
  return setup.leaves === 1 ? oneDb(mass, hz) : twoDb(mass, setup.gap_mm / 1000, hz);
}

function withSlitDb(wall: number, slitMm: number): number {
  const share = slitMm / 1000 / HIGH_M;
  return share === 0 ? wall : -10 * Math.log10((1 - share) * 10 ** (-wall / 10) + share);
}

/** What this kind of wall with this slit takes from a tone, dB, were it of another mass: a point of the page's two charts. */
export function lossDb(setup: Setup, massKgM2: number, toneHz: number): number {
  if (!(Number.isFinite(massKgM2) && massKgM2 > 0 && Number.isFinite(toneHz) && toneHz > 0)) {
    throw new Error("a mass and a pitch are more than 0");
  }
  return withSlitDb(wallDb(setup, massKgM2, toneHz), setup.slit_mm);
}

/** The page's numbers for one wall and one tone. */
export function figures(setup: Setup): HeavywallFigures {
  check(setup);
  const { mass_kg_m2: mass, tone_hz: hz } = setup;
  const wall = wallDb(setup, mass, hz);
  const taken = lossDb(setup, mass, hz);
  const share = setup.slit_mm / 1000 / HIGH_M;
  const leftPa = Math.sqrt(2) * ZERO_PA * 10 ** ((FALLS_DB - wall) / 20);
  const spring = (AIR_KG_M3 * SOUND_M_S ** 2) / (setup.gap_mm / 1000);
  return {
    wall_db: wall,
    single_db: oneDb(mass, hz),
    loss_db: taken,
    limit_db: share === 0 ? null : -10 * Math.log10(share),
    behind_db: FALLS_DB - taken,
    gain_db: lossDb(setup, 2 * mass, hz) - taken,
    by_slit: share * 10 ** (taken / 10),
    resonance_hz: setup.leaves === 1 ? null : Math.sqrt((spring * 4) / mass) / (2 * Math.PI),
    swing_nm: (1e9 * leftPa) / (AIR_KG_M3 * SOUND_M_S * 2 * Math.PI * hz),
    concrete_mm: mass / CONCRETE_KG_MM,
  };
}
