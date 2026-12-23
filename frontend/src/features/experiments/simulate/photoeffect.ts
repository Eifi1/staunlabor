/**
 * Light knocks electrons out, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/photoelectric.py` — one quantum of the
 * light, the metal's edge, the stopping voltage, the quanta and electrons a
 * second, the current past a braking voltage, the wait an even wave would mean,
 * an electron's energy and way across the tube, and the page's figures — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader changes colour, brightness and voltage by hand, and the
 * tube, the energy picture and the curve follow at once. Closed forms, no time
 * loop. Not ported: the page's start, which comes with the defaults. A change to
 * the model is made in Python first.
 */

const PLANCK_J_S = 6.62607015e-34;
const LIGHT_M_S = 299_792_458.0;
const CHARGE_C = 1.602176634e-19;
const ELECTRON_KG = 9.1093837139e-31;

/** The page's metals and their work functions, eV. */
export const METALS = { caesium: 2.1, sodium: 2.28, zinc: 4.3, copper: 4.7 } as const;

const YIELD_PER_EV2 = 1e-3;
const SPOT_M2 = 1e-4;
const ATOM_M = 1e-10;

/** The page's two lamps, nm and mW. */
export const RED_NM = 650.0;
export const RED_MW = 100.0;
export const UV_NM = 253.7;
export const UV_MW = 0.001;

const LEAST_WORK = 1.0;
const MOST_WORK = 12.0;
const LEAST_NM = 100.0;
const MOST_NM = 1000.0;
const LEAST_MW = 1e-6;
const MOST_MW = 1e4;
const MOST_BRAKE = 20.0;

/** Millikan's sodium of 1916: the line's wavelength, Å, and the voltage at which the current ended. */
export const MILLIKAN: readonly (readonly [number, number])[] = [
  [5461.0, -2.04],
  [4339.0, -1.49],
  [4047.0, -1.3],
  [3650.0, -0.92],
  [3125.0, -0.38],
  [2535.0, 0.52],
];
const MILLIKAN_CONTACT_V = 2.51;
export const MILLIKAN_EDGE_THZ = 439.0;

/** The engine's `Tube`: the work function, eV, the light's wavelength, nm, and power, mW, the braking voltage, V. */
export interface Tube {
  work_ev: number;
  wavelength_nm: number;
  power_mw: number;
  brake_v: number;
}

/** The engine's `PhotoeffectFigures`. */
export interface PhotoeffectFigures {
  frequency_thz: number;
  quantum_ev: number;
  edge_nm: number;
  over_ev: number;
  frees: boolean;
  stop_v: number;
  speed_km_s: number;
  quanta_per_s: number;
  yield_share: number;
  freed_per_s: number;
  current_a: number;
  full_current_a: number;
  wave_wait_s: number;
}

/** The engine's `Tube.__post_init__`: the same bounds, the same refusals. */
function checkTube(tube: Tube): void {
  if (!(tube.work_ev >= LEAST_WORK && tube.work_ev <= MOST_WORK)) {
    throw new Error(`the work function is ${LEAST_WORK} to ${MOST_WORK} eV`);
  }
  if (!(tube.wavelength_nm >= LEAST_NM && tube.wavelength_nm <= MOST_NM)) {
    throw new Error(`the wavelength is ${LEAST_NM} to ${MOST_NM} nm`);
  }
  if (!(tube.power_mw >= LEAST_MW && tube.power_mw <= MOST_MW)) {
    throw new Error("the light's power is a nanowatt to ten watts");
  }
  if (!(tube.brake_v >= 0 && tube.brake_v <= MOST_BRAKE)) {
    throw new Error(`the braking voltage is naught to ${MOST_BRAKE} V`);
  }
}

export function frequencyThz(wavelengthNm: number): number {
  return (LIGHT_M_S / wavelengthNm) * 1e-3;
}

export function quantumEv(wavelengthNm: number): number {
  return (PLANCK_J_S * LIGHT_M_S) / (wavelengthNm * 1e-9) / CHARGE_C;
}

export function edgeNm(workEv: number): number {
  return ((PLANCK_J_S * LIGHT_M_S) / (workEv * CHARGE_C)) * 1e9;
}

export function stopV(workEv: number, wavelengthNm: number): number {
  return Math.max(0, quantumEv(wavelengthNm) - workEv);
}

function quantaPerS(tube: Tube): number {
  return (tube.power_mw * 1e-3) / (quantumEv(tube.wavelength_nm) * CHARGE_C);
}

function yieldShare(overEv: number): number {
  return Math.min(1, YIELD_PER_EV2 * Math.max(0, overEv) ** 2);
}

export function currentA(tube: Tube): number {
  const over = stopV(tube.work_ev, tube.wavelength_nm) - tube.brake_v;
  return CHARGE_C * quantaPerS(tube) * yieldShare(over);
}

function waveWaitS(workEv: number, powerMw: number): number {
  return (workEv * CHARGE_C) / (((powerMw * 1e-3) / SPOT_M2) * ATOM_M ** 2);
}

/** The energy of the electron a draw `chance` from 0 to 1 picks, eV. */
export function leavesWithEv(mostEv: number, chance: number): number {
  if (!(chance >= 0 && chance <= 1)) throw new Error("a chance is from 0 to 1");
  return mostEv * (1 - Math.sqrt(chance));
}

/** How long an electron is under way, in the time an unbraked one of 1 eV needs to cross. */
export function flight(energyEv: number, brakeV: number): number {
  if (!(energyEv > 0)) throw new Error("an electron under way has some energy");
  if (energyEv >= brakeV) return 2 / (Math.sqrt(energyEv) + Math.sqrt(energyEv - brakeV));
  return (4 * Math.sqrt(energyEv)) / brakeV;
}

/** How far across an electron is after `clock`, from the plate's 0 to the collector's 1. */
export function place(energyEv: number, brakeV: number, clock: number): number {
  return Math.sqrt(energyEv) * clock - (brakeV * clock ** 2) / 4;
}

/** A reading of Millikan's with the contact voltage taken off. */
export function millikanV(readingV: number): number {
  return readingV + MILLIKAN_CONTACT_V;
}

export function figures(tube: Tube): PhotoeffectFigures {
  checkTube(tube);
  const quantum = quantumEv(tube.wavelength_nm);
  const over = quantum - tube.work_ev;
  const most = Math.max(0, over);
  const quanta = quantaPerS(tube);
  const freed = quanta * yieldShare(over);
  return {
    frequency_thz: frequencyThz(tube.wavelength_nm),
    quantum_ev: quantum,
    edge_nm: edgeNm(tube.work_ev),
    over_ev: over,
    frees: over > 0,
    stop_v: most,
    speed_km_s: Math.sqrt((2 * most * CHARGE_C) / ELECTRON_KG) / 1000,
    quanta_per_s: quanta,
    yield_share: yieldShare(over),
    freed_per_s: freed,
    current_a: currentA(tube),
    full_current_a: CHARGE_C * freed,
    wave_wait_s: waveWaitS(tube.work_ev, tube.power_mw),
  };
}
