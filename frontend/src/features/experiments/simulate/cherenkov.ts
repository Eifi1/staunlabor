/**
 * The blue glow in the water, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cherenkov_light.py` (the speeds, the
 * cone, the photons, the waves on their way, the glow's power), held to it by
 * `simulate.test.ts`; the glow's colour follows from the power by `colour.ts`.
 *
 * Why here: the waves run out frame by frame and the figures follow the sliders
 * at once. Closed forms, no time loop. A change to the model is made in Python
 * first.
 */
import { WAVELENGTHS_NM, linearRgb, onScreen, tristimulus, type Rgb } from "./colour";

export const ELECTRON_MEV = 0.51099895;
export const ALPHA = 1 / 137.035999;
export const WATER = 1.33;
export const ENERGIES_MEV = [0.05, 5.0] as const;
export const INDICES = [1.3, 2.0] as const;
export const VISIBLE_NM = [400.0, 700.0] as const;
export const FRONTS = 10;
export const REFERENCE_NM = 550.0;

/** The engine's `Setup`: the electron's energy, the refractive index, the share of the drawn time passed. */
export interface Setup {
  energy_mev: number;
  index: number;
  passed: number;
}

/** The engine's `CherenkovFigures`. */
export interface CherenkovFigures {
  beta: number;
  light: number;
  lead: number;
  threshold_mev: number;
  angle_deg: number | null;
  photons_cm: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ energy_mev, index, passed }: Setup): void {
  if (!(energy_mev >= ENERGIES_MEV[0] && energy_mev <= ENERGIES_MEV[1])) {
    throw new Error("the electron has 0.05 to 5 MeV");
  }
  if (!(index >= INDICES[0] && index <= INDICES[1])) throw new Error("the refractive index is 1.3 to 2");
  if (!(passed >= 0 && passed <= 1)) throw new Error("the time passed is a share from 0 to 1");
}

export function figures(setup: Setup): CherenkovFigures {
  checkSetup(setup);
  const factor = 1 + setup.energy_mev / ELECTRON_MEV;
  const beta = Math.sqrt(1 - 1 / factor ** 2);
  const light = 1 / setup.index;
  const lead = beta * setup.index;
  const fast = lead > 1;
  const sin2 = fast ? 1 - 1 / lead ** 2 : 0;
  const perNm = 1 / VISIBLE_NM[0] - 1 / VISIBLE_NM[1];
  return {
    beta,
    light,
    lead,
    threshold_mev: ELECTRON_MEV * (1 / Math.sqrt(1 - light ** 2) - 1),
    angle_deg: fast ? (Math.acos(1 / lead) * 180) / Math.PI : null,
    photons_cm: 2 * Math.PI * ALPHA * sin2 * perNm * 1e7,
  };
}

/** `[where it set off, how far it has run]` for every wave on its way. */
export function fronts(setup: Setup): [number, number][] {
  const shown = figures(setup);
  return Array.from({ length: FRONTS }, (_, k) => k / FRONTS)
    .filter((s) => s < setup.passed)
    .map((s) => [shown.beta * s, shown.light * (setup.passed - s)]);
}

export function power(nm: number): number {
  if (!(nm > 0 && Number.isFinite(nm))) throw new Error("a wavelength is above zero");
  return (REFERENCE_NM / nm) ** 3;
}

/** The colour of the whole visible glow, as a screen shows it. */
export function glowRgb(): Rgb {
  return onScreen(linearRgb(tristimulus(WAVELENGTHS_NM.map(power))));
}
