/**
 * Light bounces like a ball, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/compton_scattering.py` — a quantum of light and an electron at rest, how much
 * longer the light's waves are afterwards, and the electron's kick, way and speed — held to it by `simulate.test.ts`.
 *
 * Why here: the sliders are answered at once and the chart asks for every angle. Closed forms, no time loop. A change to
 * the model is made in Python first.
 */

const PLANCK_J_S = 6.62607015e-34;
export const LIGHT_M_S = 299_792_458;
const CHARGE_C = 1.602176634e-19;
const ELECTRON_KG = 9.1093837139e-31;
const COMPTON_PM = (PLANCK_J_S / (ELECTRON_KG * LIGHT_M_S)) * 1e12;
const HC_EV_PM = ((PLANCK_J_S * LIGHT_M_S) / CHARGE_C) * 1e12;
const REST_EV = (ELECTRON_KG * LIGHT_M_S ** 2) / CHARGE_C;
export const CARBON_EV = 11.260288;
export const WAVES_PM: readonly [number, number] = [1.5, 750_000];
export const ANGLES_DEG: readonly [number, number] = [0, 180];

/** The engine's `Bounce`: the wavelength before, pm, and the angle the light is turned by. */
export interface Bounce {
  wave_pm: number;
  angle_deg: number;
}

/** The engine's `ComptonFigures`. */
export interface ComptonFigures {
  outcome: "straight" | "held" | "kicked";
  shift_pm: number;
  out_pm: number;
  longer: number;
  in_ev: number;
  out_ev: number;
  kick_ev: number;
  electron_deg: number | null;
  electron_c: number;
}

function within(value: number, ends: readonly [number, number], what: string): void {
  if (!(value >= ends[0] && value <= ends[1])) throw new Error(`${what} is ${ends[0]} to ${ends[1]}`);
}

/** The engine's `shift_pm`: how much longer the wave is, by the angle alone. */
export function shiftPm(angleDeg: number): number {
  return 2 * COMPTON_PM * Math.sin((angleDeg * Math.PI) / 360) ** 2;
}

export function figures(bounce: Bounce): ComptonFigures {
  within(bounce.wave_pm, WAVES_PM, "the wavelength, pm,");
  within(bounce.angle_deg, ANGLES_DEG, "the angle, degrees,");
  const shift = shiftPm(bounce.angle_deg);
  const out = bounce.wave_pm + shift;
  const energy = HC_EV_PM / bounce.wave_pm;
  // Not the difference of the two energies: for visible light only its last digits would be left.
  const kick = (energy * shift) / out;
  const half = (bounce.angle_deg * Math.PI) / 360;
  const lean = (1 + COMPTON_PM / bounce.wave_pm) * Math.sin(half);
  const touched = bounce.angle_deg > 0;
  return {
    outcome: !touched ? "straight" : kick < CARBON_EV ? "held" : "kicked",
    shift_pm: shift,
    out_pm: out,
    longer: shift / bounce.wave_pm,
    in_ev: energy,
    out_ev: HC_EV_PM / out,
    kick_ev: kick,
    electron_deg: touched ? (Math.atan2(Math.cos(half), lean) * 180) / Math.PI : null,
    electron_c: Math.sqrt(kick * (kick + 2 * REST_EV)) / (kick + REST_EV),
  };
}
