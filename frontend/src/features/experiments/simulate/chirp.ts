/**
 * The tone of two black holes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gravitational_chirp.py` — the chirp
 * mass, Kepler's law both ways, the time and the waves still to come, the
 * wave's strength, where the two bodies touch and the page's figures — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, the pair circles at 60 frames a
 * second and the sound is made sample by sample. Closed forms, no time loop.
 * Not ported: the page's start, which comes with the defaults. A change to the
 * model is made in Python first.
 */

export const G = 6.6743e-11;
export const C = 299_792_458.0;
export const SUN_KG = 1.988416e30;
export const SUN_S = (G * SUN_KG) / C ** 3;
export const SUN_KM = (G * SUN_KG) / C ** 2 / 1000;
export const MLY_M = 1e6 * C * 365.25 * 86_400;
export const ARM_M = 4000.0;
export const AM = 1e-18;
export const PROTON_AM = 1681.5;
export const NEUTRON_SUN = 3.0;
export const NEUTRON_KM = 10.0;
export const MASS = [1.0, 100.0] as const;
export const DISTANCE = [50.0, 5000.0] as const;
export const LOWEST_HZ = 20.0;
export const TURNS_PER_S = 3.0;
export const RUN_S = 10.0;
export const SOUND_S = 3.0;
export const PAIRS = {
  gw150914: [39.2, 31.6, 1337.0],
  gw151226: [14.9, 8.4, 1468.0],
  gw170817: [1.47, 1.28, 130.0],
} as const;

/** The engine's `Setup`: the masses as the wave shows them here, in suns, the distance in
 *  millions of light-years, and the moment, told by the wave's tone. */
export interface Setup {
  mass_1_sun: number;
  mass_2_sun: number;
  distance_mly: number;
  hz: number;
}

/** The engine's `ChirpFigures`. */
export interface ChirpFigures {
  chirp_mass_sun: number;
  separation_km: number;
  contact_km: number;
  last_stable_hz: number;
  end_hz: number;
  left_s: number;
  waves_left: number;
  speed_share: number;
  strain: number;
  change_am: number;
  radiated_sun: number;
  rough: boolean;
  slow: number;
  run_hz: number;
  sound_hz: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  for (const mass of [s.mass_1_sun, s.mass_2_sun]) {
    if (!(mass >= MASS[0] && mass <= MASS[1])) throw new Error("a body has 1 to 100 suns' mass");
  }
  if (!(s.distance_mly >= DISTANCE[0] && s.distance_mly <= DISTANCE[1])) {
    throw new Error("the pair is 50 to 5000 million light-years away");
  }
  if (!(s.hz >= LOWEST_HZ && s.hz <= endHz(s.mass_1_sun, s.mass_2_sun) * 1.000001)) {
    throw new Error("the tone is 20 Hz up to the one at which the bodies touch");
  }
}

export function chirpMassSun(m1: number, m2: number): number {
  return (m1 * m2) ** 0.6 / (m1 + m2) ** 0.2;
}

export function separationKm(totalSun: number, hz: number): number {
  return SUN_KM * (Math.PI * hz * SUN_S * totalSun) ** (-2 / 3) * totalSun;
}

function waveHz(totalSun: number, km: number): number {
  return (km / (SUN_KM * totalSun)) ** -1.5 / (Math.PI * SUN_S * totalSun);
}

/** A neutron star's 10 km up to three suns, above it the hole's Schwarzschild radius. */
export function radiusKm(massSun: number): number {
  return massSun <= NEUTRON_SUN ? NEUTRON_KM : 2 * SUN_KM * massSun;
}

function contactKm(m1: number, m2: number): number {
  return radiusKm(m1) + radiusKm(m2);
}

/** The wave's tone as the bodies touch, where the model stops. */
export function endHz(m1: number, m2: number): number {
  return waveHz(m1 + m2, contactKm(m1, m2));
}

function lastStableHz(totalSun: number): number {
  return waveHz(totalSun, 6 * SUN_KM * totalSun);
}

/** Until two points would meet, s: `f^(−8/3)` falls to naught in a straight line. */
export function timeToZeroS(chirpSun: number, hz: number): number {
  return (5 / 256) * (Math.PI * hz) ** (-8 / 3) * (SUN_S * chirpSun) ** (-5 / 3);
}

/** The tone so many seconds before two points would meet. */
export function hzBefore(chirpSun: number, toZeroS: number): number {
  return ((256 / 5) * toZeroS * (SUN_S * chirpSun) ** (5 / 3)) ** (-3 / 8) / Math.PI;
}

/** The waves still to come until two points would meet, two a turn. */
export function wavesToZero(chirpSun: number, hz: number): number {
  return (Math.PI * hz * SUN_S * chirpSun) ** (-5 / 3) / (32 * Math.PI);
}

function strainOf(chirpSun: number, distanceMly: number, hz: number): number {
  const size = SUN_S * chirpSun;
  return ((4 * C * size) / (distanceMly * MLY_M)) * (Math.PI * hz * size) ** (2 / 3);
}

function slowMotion(m1: number, m2: number): number {
  return endHz(m1, m2) / 2 / TURNS_PER_S;
}

/** The tone `leftS` before the bodies touch, but never below 20 Hz. */
export function hzFromEnd(m1: number, m2: number, leftS: number): number {
  const chirp = chirpMassSun(m1, m2);
  return Math.max(LOWEST_HZ, hzBefore(chirp, timeToZeroS(chirp, endHz(m1, m2)) + leftS));
}

/** The page's numbers for this pair at this moment. */
export function figures(s: Setup): ChirpFigures {
  checkSetup(s);
  const { mass_1_sun: m1, mass_2_sun: m2, hz } = s;
  const total = m1 + m2;
  const chirp = chirpMassSun(m1, m2);
  const end = endHz(m1, m2);
  const last = lastStableHz(total);
  const apart = separationKm(total, hz);
  const slow = slowMotion(m1, m2);
  const h = strainOf(chirp, s.distance_mly, hz);
  return {
    chirp_mass_sun: chirp,
    separation_km: apart,
    contact_km: contactKm(m1, m2),
    last_stable_hz: last,
    end_hz: end,
    left_s: Math.max(0, timeToZeroS(chirp, hz) - timeToZeroS(chirp, end)),
    waves_left: Math.max(0, wavesToZero(chirp, hz) - wavesToZero(chirp, end)),
    speed_share: (Math.PI * hz * SUN_S * total) ** (1 / 3),
    strain: h,
    change_am: (h * ARM_M) / AM,
    radiated_sun: (m1 * m2 * SUN_KM) / (2 * apart),
    rough: hz > last,
    slow,
    run_hz: hzFromEnd(m1, m2, RUN_S / slow),
    sound_hz: hzFromEnd(m1, m2, SOUND_S),
  };
}
