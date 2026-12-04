/**
 * The hot-air organ, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rijke.py` — the tube's tone, its
 * standing wave, the chimney's draft, the drive by Rayleigh's criterion, where
 * the tube sounds, and the drawn swing growing and dying — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader slides the grid and turns the heat with a finger, and
 * the drive, the sound and the chart follow every millimetre; the swing grows
 * frame by frame at the drive's rate. Closed forms and bisections; there is no
 * route, and a change to the physics is made in Python first.
 */

export const SOUND_0C_M_S = 331.3;
export const KELVIN = 273.15;
export const GAMMA = 1.4;
export const GAS_J_KG_K = 287.05;
export const HEAT_J_KG_K = (GAMMA * GAS_J_KG_K) / (GAMMA - 1);
export const ATMOSPHERE_PA = 101325.0;
export const G = 9.81;
export const DISCHARGE = 0.65;
export const END = 0.6133;
export const LIGHTHILL = 0.2;
export const WIRE_M = 0.0005;
export const KING = 0.5;
export const LEAST_K = 20.0;
export const MOST_K = 800.0;
export const HIGHEST = 0.75;
export const HUSH = 1e-3;

const HALVINGS = 100;

/** The engine's `Tube`. */
export interface Tube {
  length_m: number;
  diameter_m: number;
  air_c: number;
  losses_per_s: number;
}

function place(tube: Tube, xM: number): void {
  if (!(xM >= 0 && xM <= HIGHEST * tube.length_m)) {
    throw new Error("the grid sits in the lower three quarters of the tube");
  }
}

function warmth(warmingK: number): void {
  if (!(warmingK === 0 || (warmingK >= LEAST_K && warmingK <= MOST_K))) {
    throw new Error(`the grid is cold or warms the air by ${LEAST_K} to ${MOST_K} K`);
  }
}

export function soundMS(celsius: number): number {
  if (celsius <= -KELVIN) throw new Error("no air is colder than absolute zero");
  return SOUND_0C_M_S * Math.sqrt(1 + celsius / KELVIN);
}

export function endM(tube: Tube): number {
  return (END * tube.diameter_m) / 2;
}

export function acousticM(tube: Tube): number {
  return tube.length_m + 2 * endM(tube);
}

export function toneHz(tube: Tube): number {
  return soundMS(tube.air_c) / (2 * acousticM(tube));
}

function angle(tube: Tube, xM: number): number {
  return (Math.PI * (xM + endM(tube))) / acousticM(tube);
}

export function pressureShare(tube: Tube, xM: number): number {
  return Math.sin(angle(tube, xM));
}

export function motionShare(tube: Tube, xM: number): number {
  return Math.cos(angle(tube, xM));
}

export function rayleigh(tube: Tube, xM: number): number {
  return Math.sin(2 * angle(tube, xM));
}

function roomK(tube: Tube): number {
  return KELVIN + tube.air_c;
}

export function draftMS(tube: Tube, xM: number, warmingK: number): number {
  place(tube, xM);
  warmth(warmingK);
  const column = tube.length_m - xM;
  return DISCHARGE * Math.sqrt((2 * G * column * warmingK) / (roomK(tube) + warmingK));
}

export function powerW(tube: Tube, xM: number, warmingK: number): number {
  const rho = ATMOSPHERE_PA / (GAS_J_KG_K * roomK(tube));
  const area = Math.PI * (tube.diameter_m / 2) ** 2;
  return rho * HEAT_J_KG_K * area * draftMS(tube, xM, warmingK) * warmingK;
}

export function lagRad(tube: Tube, xM: number, warmingK: number): number {
  const speed = draftMS(tube, xM, warmingK);
  if (speed === 0) return Infinity;
  return (2 * Math.PI * toneHz(tube) * LIGHTHILL * WIRE_M) / speed;
}

export function drivePerS(tube: Tube, xM: number, warmingK: number): number {
  if (draftMS(tube, xM, warmingK) === 0) return 0.0;
  const lag = lagRad(tube, xM, warmingK);
  return ((KING * Math.sin(lag) * toneHz(tube) * warmingK) / roomK(tube)) * rayleigh(tube, xM);
}

export function growthPerS(tube: Tube, xM: number, warmingK: number): number {
  return drivePerS(tube, xM, warmingK) - tube.losses_per_s;
}

export function swell(share: number, growth: number, dtS: number): number {
  if (!(share >= 0 && share <= 1)) throw new Error("the swing is a share of its full size, 0 to 1");
  if (dtS < 0) throw new Error("time runs forwards");
  const a = Math.max(share, HUSH);
  if (growth <= 0) return Math.max(HUSH, a * Math.exp(growth * dtS));
  return 1 / Math.sqrt(1 + (1 / (a * a) - 1) * Math.exp(-2 * growth * dtS));
}

function slope(tube: Tube, xM: number, warmingK: number): number {
  const lag = lagRad(tube, xM, warmingK);
  const twice = 2 * angle(tube, xM);
  const lagSlope = lag / (2 * (tube.length_m - xM));
  return (
    Math.cos(lag) * lagSlope * Math.sin(twice) + ((Math.sin(lag) * 2 * Math.PI) / acousticM(tube)) * Math.cos(twice)
  );
}

function crossing(f: (x: number) => number, below: number, above: number): number {
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (below + above) / 2;
    if (f(mid) > 0) above = mid;
    else below = mid;
  }
  return (below + above) / 2;
}

export function bestM(tube: Tube, warmingK: number): number {
  warmth(warmingK);
  if (warmingK === 0) throw new Error("with the grid cold no place drives the tube");
  return crossing((x) => -slope(tube, x, warmingK), 0.0, tube.length_m / 2);
}

export function zoneM(tube: Tube, warmingK: number): [number, number] | null {
  warmth(warmingK);
  if (warmingK === 0) return null;
  const peak = bestM(tube, warmingK);
  const growth = (x: number) => growthPerS(tube, x, warmingK);
  if (growth(peak) <= 0) return null;
  const lowest = growth(0.0) > 0 ? 0.0 : crossing(growth, 0.0, peak);
  return [lowest, crossing(growth, tube.length_m / 2, peak)];
}

export function onsetK(tube: Tube, xM: number): number | null {
  place(tube, xM);
  const growth = (warming: number) => growthPerS(tube, xM, warming);
  if (growth(MOST_K) <= 0) return null;
  if (growth(LEAST_K) > 0) return LEAST_K;
  return crossing(growth, LEAST_K, MOST_K);
}

/** The engine's `RijkeFigures`. */
export interface RijkeFigures {
  tone_hz: number;
  sound_m_s: number;
  end_m: number;
  draft_m_s: number;
  power_w: number;
  lag_deg: number;
  drive_per_s: number;
  growth_per_s: number;
  tenfold_s: number | null;
  onset_k: number | null;
  onset_w: number | null;
  zone_m: [number, number] | null;
  best_m: number | null;
}

export function figures(tube: Tube, xM: number, warmingK: number): RijkeFigures {
  const growth = growthPerS(tube, xM, warmingK);
  const onset = onsetK(tube, xM);
  return {
    tone_hz: toneHz(tube),
    sound_m_s: soundMS(tube.air_c),
    end_m: endM(tube),
    draft_m_s: draftMS(tube, xM, warmingK),
    power_w: powerW(tube, xM, warmingK),
    lag_deg: warmingK > 0 ? lagRad(tube, xM, warmingK) * (180 / Math.PI) : 0.0,
    drive_per_s: drivePerS(tube, xM, warmingK),
    growth_per_s: growth,
    tenfold_s: growth > 0 ? Math.log(10) / growth : null,
    onset_k: onset,
    onset_w: onset !== null ? powerW(tube, xM, onset) : null,
    zone_m: zoneM(tube, warmingK),
    best_m: warmingK > 0 ? bestM(tube, warmingK) : null,
  };
}
