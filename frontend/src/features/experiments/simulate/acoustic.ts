/**
 * Floating in sound, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/acoustic_levitation.py` — the air's
 * speed of sound and density, the wavelength, the level and its amplitude, the
 * bead's contrast, weight and the sound's strongest push, the wave, the push and
 * Gor'kov's potential at a height, where the bead hangs and how fast it
 * trembles, the least amplitude that carries it, the nodes and the beads, and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the level, the tone, the bead and the air, and
 * the beads, the wave and the potential follow at once. Closed forms, no time
 * loop: the wave's motion on the page is drawn slowed down, a picture of the
 * engine's `p₀·cos(kz)`, not a computation of its own. Not ported: the page's
 * start, which the page takes from the defaults. A change to the model is made
 * in Python first.
 */

export type Material = "eps" | "water" | "sugar" | "silica" | "iridium";

export const GAS_J_MOL_K = 8.31446261815324;
export const MOLAR_KG_MOL = 0.0289647;
export const GAMMA = 1.4;
export const AIR_PA = 101_325.0;
export const KELVIN = 273.15;
export const G0 = 9.80665;
export const REF_PA = 20e-6;

/** The beads, kg/m³. */
export const MATERIALS: Record<Material, number> = {
  eps: 21.5,
  water: 1000.0,
  sugar: 1500.0,
  silica: 2200.0,
  iridium: 22_560.0,
};
export const BEADS = Object.keys(MATERIALS) as Material[];

export const GAP_M = 0.04;
export const GORKOV_SHARE = 0.1;
export const LOWEST_HZ = 15_000.0;
export const HIGHEST_HZ = 200_000.0;
export const QUIETEST_DB = 60.0;
export const LOUDEST_DB = 190.0;
export const SMALLEST_M = 1e-4;
export const LARGEST_M = 0.02;
export const COLDEST_C = -40.0;
export const HOTTEST_C = 60.0;

/** The engine's `Levitator`: the tone, Hz; the level, dB; the bead across, m; its stuff; the air, °C. */
export interface Levitator {
  frequency_hz: number;
  level_db: number;
  diameter_m: number;
  material: Material;
  temp_c: number;
}

/** The engine's `AcousticFigures`. */
export interface AcousticFigures {
  speed_m_s: number;
  air_kg_m3: number;
  wavelength_m: number;
  spacing_m: number;
  amplitude_pa: number;
  mass_kg: number;
  weight_n: number;
  dipole: number;
  contrast: number;
  most_push_n: number;
  carry: number;
  fits: boolean;
  floats: boolean;
  sag_m: number | null;
  trap_hz: number | null;
  threshold_pa: number;
  threshold_db: number;
  size_share: number;
  gorkov: boolean;
  beads_m: number[];
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Levitator.__post_init__`: the same bounds, the same refusals. */
export function checkLevitator(lev: Levitator): void {
  if (!(finite(lev.frequency_hz) && lev.frequency_hz >= LOWEST_HZ && lev.frequency_hz <= HIGHEST_HZ)) {
    throw new Error("the tone is 15 kHz to 200 kHz");
  }
  if (!(finite(lev.level_db) && lev.level_db >= QUIETEST_DB && lev.level_db <= LOUDEST_DB)) {
    throw new Error("the level is 60 dB to 190 dB");
  }
  if (!(finite(lev.diameter_m) && lev.diameter_m >= SMALLEST_M && lev.diameter_m <= LARGEST_M)) {
    throw new Error("a bead is 0.1 mm to 20 mm across");
  }
  if (!(lev.material in MATERIALS)) throw new Error("a bead is foam, water, sugar, silica or iridium");
  if (!(finite(lev.temp_c) && lev.temp_c >= COLDEST_C && lev.temp_c <= HOTTEST_C)) {
    throw new Error("the air is between −40 °C and 60 °C");
  }
}

function airOk(tempC: number): void {
  if (!(finite(tempC) && tempC >= COLDEST_C && tempC <= HOTTEST_C)) {
    throw new Error("the air is between −40 °C and 60 °C");
  }
}

function heightOk(zM: number): void {
  if (!finite(zM)) throw new Error("a height is a finite number");
}

export function speedMS(tempC: number): number {
  airOk(tempC);
  return Math.sqrt((GAMMA * GAS_J_MOL_K * (tempC + KELVIN)) / MOLAR_KG_MOL);
}

export function airKgM3(tempC: number): number {
  airOk(tempC);
  return (AIR_PA * MOLAR_KG_MOL) / (GAS_J_MOL_K * (tempC + KELVIN));
}

export function wavelengthM(lev: Levitator): number {
  return speedMS(lev.temp_c) / lev.frequency_hz;
}

export function wavenumber(lev: Levitator): number {
  return (2 * Math.PI) / wavelengthM(lev);
}

export function amplitudePa(levelDbValue: number): number {
  if (!finite(levelDbValue)) throw new Error("a level is a finite number");
  return Math.sqrt(2) * REF_PA * 10 ** (levelDbValue / 20);
}

export function levelDb(amplitude: number): number {
  if (!(finite(amplitude) && amplitude > 0)) throw new Error("an amplitude is more than naught");
  return 20 * Math.log10(amplitude / (Math.sqrt(2) * REF_PA));
}

export function dipole(lev: Levitator): number {
  const ratio = MATERIALS[lev.material] / airKgM3(lev.temp_c);
  return (2 * (ratio - 1)) / (2 * ratio + 1);
}

export function contrast(lev: Levitator): number {
  return 1 / 3 + dipole(lev) / 2;
}

export function volumeM3(lev: Levitator): number {
  return (Math.PI * lev.diameter_m ** 3) / 6;
}

export function weightN(lev: Levitator): number {
  return (MATERIALS[lev.material] - airKgM3(lev.temp_c)) * volumeM3(lev) * G0;
}

export function mostPushN(lev: Levitator): number {
  const stiff = airKgM3(lev.temp_c) * speedMS(lev.temp_c) ** 2;
  const energy = amplitudePa(lev.level_db) ** 2 / (4 * stiff);
  return 4 * Math.PI * contrast(lev) * wavenumber(lev) * (lev.diameter_m / 2) ** 3 * energy;
}

export function pressurePa(lev: Levitator, zM: number): number {
  heightOk(zM);
  return amplitudePa(lev.level_db) * Math.cos(wavenumber(lev) * zM);
}

export function pushN(lev: Levitator, zM: number): number {
  heightOk(zM);
  return mostPushN(lev) * Math.sin(2 * wavenumber(lev) * zM);
}

export function potentialJ(lev: Levitator, zM: number): number {
  heightOk(zM);
  const stiff = airKgM3(lev.temp_c) * speedMS(lev.temp_c) ** 2;
  const kz = wavenumber(lev) * zM;
  const scale = (Math.PI * (lev.diameter_m / 2) ** 3 * amplitudePa(lev.level_db) ** 2) / stiff;
  const sound = scale * (Math.cos(kz) ** 2 / 3 - (dipole(lev) / 2) * Math.sin(kz) ** 2);
  return sound + weightN(lev) * zM;
}

export function fits(lev: Levitator): boolean {
  return lev.diameter_m <= wavelengthM(lev) / 2;
}

export function floats(lev: Levitator): boolean {
  return fits(lev) && weightN(lev) <= mostPushN(lev);
}

export function sagM(lev: Levitator): number | null {
  if (!floats(lev)) return null;
  return Math.asin(weightN(lev) / mostPushN(lev)) / (2 * wavenumber(lev));
}

export function trapHz(lev: Levitator): number | null {
  const sag = sagM(lev);
  if (sag === null) return null;
  const k = wavenumber(lev);
  const spring = 2 * k * mostPushN(lev) * Math.cos(2 * k * sag);
  const mass = MATERIALS[lev.material] * volumeM3(lev);
  return Math.sqrt(spring / mass) / (2 * Math.PI);
}

export function thresholdPa(lev: Levitator): number {
  const stiff = airKgM3(lev.temp_c) * speedMS(lev.temp_c) ** 2;
  const heavier = MATERIALS[lev.material] - airKgM3(lev.temp_c);
  return Math.sqrt((4 * heavier * G0 * stiff) / (3 * contrast(lev) * wavenumber(lev)));
}

export function nodesM(lev: Levitator): number[] {
  const half = wavelengthM(lev) / 2;
  const most = Math.floor(GAP_M / 2 / half - 0.5);
  const out: number[] = [];
  for (let n = -most - 1; n < most + 1; n += 1) out.push((n + 0.5) * half);
  return out;
}

export function beadsM(lev: Levitator): number[] {
  const sag = sagM(lev);
  if (sag === null) return [];
  const radius = lev.diameter_m / 2;
  return nodesM(lev)
    .filter((z) => Math.abs(z - sag) + radius <= GAP_M / 2)
    .map((z) => z - sag);
}

export function figures(lev: Levitator): AcousticFigures {
  checkLevitator(lev);
  const lam = wavelengthM(lev);
  const weight = weightN(lev);
  const push = mostPushN(lev);
  const low = thresholdPa(lev);
  const share = lev.diameter_m / 2 / lam;
  return {
    speed_m_s: speedMS(lev.temp_c),
    air_kg_m3: airKgM3(lev.temp_c),
    wavelength_m: lam,
    spacing_m: lam / 2,
    amplitude_pa: amplitudePa(lev.level_db),
    mass_kg: MATERIALS[lev.material] * volumeM3(lev),
    weight_n: weight,
    dipole: dipole(lev),
    contrast: contrast(lev),
    most_push_n: push,
    carry: push / weight,
    fits: fits(lev),
    floats: floats(lev),
    sag_m: sagM(lev),
    trap_hz: trapHz(lev),
    threshold_pa: low,
    threshold_db: levelDb(low),
    size_share: share,
    gorkov: share <= GORKOV_SHARE,
    beads_m: beadsM(lev),
  };
}
