/**
 * Sound becomes voltage, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/condenser_microphone.py`, the skin's travel under a tone, its resonance, the voltage
 * the held charge makes of it and the microphone's own hiss, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the tone, the skin and the plate, and the drawing, the traces and the chart follow at once.
 * Closed forms, no time loop. A change to the model is made in Python first.
 */

const CAVITY_M5_N = 2.83e-12;
const MASS_KG_M4 = 896.0;
const DRAG_NS_M5 = 56.2e6;
const CAPACITANCE_F = 17e-12;
const TYPICAL_GAP_UM = 20.0;
const RADIUS_M = 4.5e-3;
const REFERENCE_PA = 20e-6;
const BOLTZMANN_J_K = 1.380649e-23;
const ROOM_K = 293.15;
const BAND_HZ = 20_000.0;
/** One atom's width in nickel, nm. */
export const ATOM_NM = 0.35241 / Math.sqrt(2);
export const LEVEL_DB: readonly [number, number] = [0, 140];
export const TONE_HZ: readonly [number, number] = [10, 100_000];
export const TENSION_N_M: readonly [number, number] = [500, 4000];
export const GAP_UM: readonly [number, number] = [15, 30];
export const VOLTS: readonly [number, number] = [0, 200];
export const RESISTOR_GOHM: readonly [number, number] = [0.001, 10];

/** The engine's `Setup`: the sound's level and tone, the skin's tension, the gap, the voltage and its resistor. */
export interface Setup {
  level_db: number;
  tone_hz: number;
  tension_n_m: number;
  gap_um: number;
  volts: number;
  resistor_gohm: number;
}

/** The engine's `Figures`: the travel is the skin's mean at most, pressure and output are root mean squares. */
export interface MicrophoneFigures {
  pressure_pa: number;
  travel_nm: number;
  atoms: number;
  gain: number;
  lag_rad: number;
  resonance_hz: number;
  quality: number;
  charge_nc: number;
  cutoff_hz: number;
  kept: number;
  lead_rad: number;
  output_mv: number;
  sensitivity_mv_pa: number;
  hiss_db: number;
}

function within(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(says);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  within(setup.level_db, LEVEL_DB, "the sound has 0 to 140 dB");
  within(setup.tone_hz, TONE_HZ, "the tone lies between 10 and 100000 Hz");
  within(setup.tension_n_m, TENSION_N_M, "the skin is stretched by 500 to 4000 N/m");
  within(setup.gap_um, GAP_UM, "the gap is 15 to 30 µm");
  within(setup.volts, VOLTS, "the voltage is 0 to 200 V");
  within(setup.resistor_gohm, RESISTOR_GOHM, "the resistor has 0.001 to 10 GΩ");
}

export function figures(setup: Setup): MicrophoneFigures {
  checkSetup(setup);
  const skin = (Math.PI * RADIUS_M ** 4) / (8 * setup.tension_n_m);
  const compliance = (skin * CAVITY_M5_N) / (skin + CAVITY_M5_N);
  const resonance = 1 / (2 * Math.PI * Math.sqrt(MASS_KG_M4 * compliance));
  const quality = Math.sqrt(MASS_KG_M4 / compliance) / DRAG_NS_M5;
  const ratio = setup.tone_hz / resonance;
  const spring = 1 - ratio ** 2;
  const drag = ratio / quality;
  const gain = 1 / Math.hypot(spring, drag);
  const pressure = REFERENCE_PA * 10 ** (setup.level_db / 20);
  const give = compliance / (Math.PI * RADIUS_M ** 2);
  const travel = Math.sqrt(2) * pressure * give * gain * 1e9;
  const capacitance = (CAPACITANCE_F * TYPICAL_GAP_UM) / setup.gap_um;
  const cutoff = 1 / (2 * Math.PI * setup.resistor_gohm * 1e9 * capacitance);
  const kept = 1 / Math.hypot(1, cutoff / setup.tone_hz);
  const sensitivity = ((setup.volts * give) / (setup.gap_um * 1e-6)) * 1e3;
  const hiss = Math.sqrt(4 * BOLTZMANN_J_K * ROOM_K * DRAG_NS_M5 * BAND_HZ);
  return {
    pressure_pa: pressure,
    travel_nm: travel,
    atoms: travel / ATOM_NM,
    gain,
    lag_rad: Math.atan2(drag, spring),
    resonance_hz: resonance,
    quality,
    charge_nc: capacitance * setup.volts * 1e9,
    cutoff_hz: cutoff,
    kept,
    lead_rad: Math.atan2(cutoff, setup.tone_hz),
    output_mv: pressure * sensitivity * gain * kept,
    sensitivity_mv_pa: sensitivity,
    hiss_db: 20 * Math.log10(hiss / REFERENCE_PA),
  };
}
