/**
 * The coil that sings, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/loudspeaker_coil.py` (the driver's
 * figures and what follows from them, the box's air spring, the coil's own
 * brake, the steady motion under one tone and its sound), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the tone, the box and the magnet, and the drawing,
 * the curve and the figures follow at once. Closed forms, no time loop. A change
 * to the model is made in Python first.
 */

export const AIR_KG_M3 = 1.184;
export const SOUND_M_S = 346.1;
export const FREE_HZ = 36.0;
export const MECHANICAL_Q = 2.43;
export const ELECTRICAL_Q = 0.66;
export const SUSPENSION_L = 38.0;
export const COIL_OHM = 5.9;
export const CONE_M2 = 0.0129;
export const LIMIT_MM = 10.0;
export const SPRING_N_M = (AIR_KG_M3 * SOUND_M_S ** 2 * CONE_M2 ** 2) / (SUSPENSION_L / 1000);
export const MASS_KG = SPRING_N_M / (2 * Math.PI * FREE_HZ) ** 2;
export const LOSS_KG_S = (2 * Math.PI * FREE_HZ * MASS_KG) / MECHANICAL_Q;
export const FORCE_FACTOR = Math.sqrt((2 * Math.PI * FREE_HZ * MASS_KG * COIL_OHM) / ELECTRICAL_Q);
export const FLAT_Q = Math.sqrt(0.5);
export const QUIET_PA = 2e-5;
export const LEAST_V = 0.5;
export const MOST_V = 20.0;
export const LOWEST_HZ = 20.0;
export const HIGHEST_HZ = 500.0;
export const SMALLEST_L = 5.0;
export const LARGEST_L = 200.0;
export const WEAKEST = 0.4;
export const STRONGEST = 2.0;
export const MOUNTS = ["box", "wall"] as const;

export type Mount = (typeof MOUNTS)[number];

/** The engine's `Setup`: the amplifier's volts, the tone, the mount, the box's litres, the magnet against the driver's own. */
export interface Setup {
  volts: number;
  tone_hz: number;
  mount: Mount;
  box_l: number;
  magnet: number;
}

/** The engine's `LoudspeakerFigures`. */
export interface LoudspeakerFigures {
  current_a: number;
  current_phase: number;
  force_n: number;
  travel_mm: number;
  travel_phase: number;
  strikes: boolean;
  back_v: number;
  ohms: number;
  level_db: number;
  against_db: number;
  power_w: number;
  efficiency: number;
  resonance_hz: number;
  quality: number;
  corner_hz: number;
  hump_db: number;
  flat_box_l: number | null;
}

const within = (x: number, lo: number, hi: number) => x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.volts, LEAST_V, MOST_V)) throw new Error(`the amplifier gives ${LEAST_V} to ${MOST_V} volts`);
  if (!within(s.tone_hz, LOWEST_HZ, HIGHEST_HZ)) {
    throw new Error(`the tone lies between ${LOWEST_HZ} and ${HIGHEST_HZ} Hz`);
  }
  if (!MOUNTS.includes(s.mount)) throw new Error("the driver sits in a box or in a wall");
  if (!within(s.box_l, SMALLEST_L, LARGEST_L)) {
    throw new Error(`the box holds ${SMALLEST_L} to ${LARGEST_L} litres`);
  }
  if (!within(s.magnet, WEAKEST, STRONGEST)) {
    throw new Error(`the magnet has ${WEAKEST} to ${STRONGEST} times its field`);
  }
}

function stiffnessNM(s: Setup): number {
  return s.mount === "wall" ? SPRING_N_M : SPRING_N_M * (1 + SUSPENSION_L / s.box_l);
}

const dampingKgS = (magnet: number) => LOSS_KG_S + (FORCE_FACTOR * magnet) ** 2 / COIL_OHM;

function flatBoxL(magnet: number): number | null {
  const quality = Math.sqrt(SPRING_N_M * MASS_KG) / dampingKgS(magnet);
  const over = (FLAT_Q / quality) ** 2 - 1;
  return over > 0 ? SUSPENSION_L / over : null;
}

function cornerHz(resonanceHz: number, quality: number): number {
  const a = (1 / quality ** 2 - 2) / 2;
  return resonanceHz * Math.sqrt(a + Math.sqrt(a * a + 1));
}

function humpDb(quality: number): number {
  if (quality <= FLAT_Q) return 0;
  return 20 * Math.log10(quality ** 2 / Math.sqrt(quality ** 2 - 0.25));
}

/** The engine's `figures`: the page's numbers for one steady tone. */
export function figures(s: Setup): LoudspeakerFigures {
  checkSetup(s);
  const omega = 2 * Math.PI * s.tone_hz;
  const bl = FORCE_FACTOR * s.magnet;
  const stiffness = stiffnessNM(s);
  const damping = dampingKgS(s.magnet);
  // The mass's and the spring's reactance: below the resonance the spring rules, above it the mass.
  const reactance = omega * MASS_KG - stiffness / omega;
  const speed = (bl * s.volts) / (COIL_OHM * Math.hypot(damping, reactance));
  const lag = Math.atan2(reactance, damping);
  const current = (speed * Math.hypot(LOSS_KG_S, reactance)) / bl;
  const ahead = Math.atan2(reactance, LOSS_KG_S) - lag;
  const travel = (1000 * Math.sqrt(2) * speed) / omega;
  const pressure = (AIR_KG_M3 * CONE_M2 * omega * speed) / (2 * Math.PI);
  const plateau = (AIR_KG_M3 * CONE_M2 * bl * s.volts) / (2 * Math.PI * COIL_OHM * MASS_KG);
  const power = s.volts * current * Math.cos(ahead);
  // Through a half sphere of 1 m round the cone.
  const sound = (2 * Math.PI * pressure ** 2) / (AIR_KG_M3 * SOUND_M_S);
  const resonance = Math.sqrt(stiffness / MASS_KG) / (2 * Math.PI);
  const quality = Math.sqrt(stiffness * MASS_KG) / damping;
  return {
    current_a: current,
    current_phase: ahead,
    force_n: Math.sqrt(2) * bl * current,
    travel_mm: travel,
    travel_phase: -lag - Math.PI / 2,
    strikes: travel > LIMIT_MM,
    back_v: bl * speed,
    ohms: s.volts / current,
    level_db: 20 * Math.log10(pressure / QUIET_PA),
    against_db: 20 * Math.log10(pressure / plateau),
    power_w: power,
    efficiency: sound / power,
    resonance_hz: resonance,
    quality,
    corner_hz: cornerHz(resonance, quality),
    hump_db: humpDb(quality),
    flat_box_l: flatBoxL(s.magnet),
  };
}
