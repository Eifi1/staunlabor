/**
 * When all atoms do the same, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bose_einstein_gas.py` — the onset's
 * temperature, the atoms in the lowest state summed step by step, ordinary atoms'
 * share, the room in the higher states, the picture's profile, the chart's curve
 * and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader cools the gas and the peak grows at once. A figure looks
 * some fifty times through some hundreds or thousands of steps: a millisecond or
 * so; the chart's curve takes sixty of them and depends on the atoms' number
 * alone. A change to the model is made in Python first.
 */

export const PLANCK = 6.62607015e-34;
export const BOLTZMANN = 1.380649e-23;
export const UNIT_KG = 1.66053906892e-27;
export const RUBIDIUM_U = 86.909180527;
export const ZETA_3 = 1.2020569031595942;

export const CUT = 30.0;
export const HALVINGS = 48;
export const LEAST_GROUND = 1e-12;

export const BLUR = 0.3;
export const REACH = 3.0;
export const POINTS = 90;
export const TERMS = 60;

export const CURVE = 60;
export const CURVE_TO = 1.5;

export const ATOMS: readonly [number, number] = [1000, 1_000_000];
export const TRAP_HZ: readonly [number, number] = [50.0, 200.0];
export const TEMPERATURE_NK: readonly [number, number] = [5.0, 1000.0];

/** The engine's `Gas`: the atoms, the trap's swings a second, the temperature in nK. */
export interface Gas {
  atoms: number;
  trap_hz: number;
  temperature_nk: number;
}

/** The engine's `GasFigures`. */
export interface GasFigures {
  onset_nk: number;
  step_nk: number;
  ground: number;
  share: number;
  ordinary: number;
  wave_um: number;
  edge_mm_s: number;
}

/** The engine's `Gas.__post_init__`: the same bounds, the same refusals. */
function check(gas: Gas): void {
  const bounds: [number, readonly [number, number], string][] = [
    [gas.atoms, ATOMS, "atoms"],
    [gas.trap_hz, TRAP_HZ, "swings a second"],
    [gas.temperature_nk, TEMPERATURE_NK, "nanokelvin"],
  ];
  for (const [value, [least, most], what] of bounds) {
    if (!(Number.isFinite(value) && value >= least && value <= most)) {
      throw new Error(`the gas has ${least} to ${most} ${what}`);
    }
  }
}

export const stepNk = (trapHz: number) => ((PLANCK * trapHz) / BOLTZMANN) * 1e9;

export const onsetNk = (atoms: number, trapHz: number) => stepNk(trapHz) * (atoms / ZETA_3) ** (1 / 3);

/** The steps above the lowest: their states, and `e^{−n/heat}`. Flat, since a figure walks them some fifty times. */
interface Steps {
  states: Float64Array;
  factors: Float64Array;
}

function stepsAbove(heat: number): Steps {
  const length = Math.ceil(CUT * heat);
  return {
    states: Float64Array.from({ length }, (_, k) => ((k + 2) * (k + 3)) / 2),
    factors: Float64Array.from({ length }, (_, k) => Math.exp(-(k + 1) / heat)),
  };
}

function above({ states, factors }: Steps, z: number): number {
  let total = 0;
  for (let k = 0; k < states.length; k++) total += (states[k] * z * factors[k]) / (1 - z * factors[k]);
  return total;
}

/** The most atoms the higher states can hold, at `heat = kT/hf`. */
export const room = (heat: number) => above(stepsAbove(heat), 1);

/** The atoms in the lowest state, so that all states together hold `atoms`. */
export function groundAtoms(atoms: number, heat: number): number {
  const steps = stepsAbove(heat);
  let low = Math.log(LEAST_GROUND);
  let high = Math.log(atoms);
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    const ground = Math.exp(middle);
    if (ground + above(steps, ground / (1 + ground)) < atoms) low = middle;
    else high = middle;
  }
  return Math.exp((low + high) / 2);
}

/** The lowest state's share if each atom went for itself. */
const ordinaryShare = (heat: number) => (-Math.expm1(-1 / heat)) ** 3;

export function figures(gas: Gas): GasFigures {
  check(gas);
  const step = stepNk(gas.trap_hz);
  const onset = onsetNk(gas.atoms, gas.trap_hz);
  const heat = gas.temperature_nk / step;
  const ground = groundAtoms(gas.atoms, heat);
  const mass = RUBIDIUM_U * UNIT_KG;
  return {
    onset_nk: onset,
    step_nk: step,
    ground,
    share: ground / gas.atoms,
    ordinary: gas.atoms * ordinaryShare(heat),
    wave_um: (PLANCK / Math.sqrt(2 * Math.PI * mass * BOLTZMANN * gas.temperature_nk * 1e-9)) * 1e6,
    edge_mm_s: REACH * Math.sqrt((BOLTZMANN * onset * 1e-9) / mass) * 1000,
  };
}

/** The picture's heights from its middle outwards; one is the middle if every atom sat in the lowest state. */
export function profile(gas: Gas, ground: number): number[] {
  const step = stepNk(gas.trap_hz);
  const heat = gas.temperature_nk / step;
  const typical = onsetNk(gas.atoms, gas.trap_hz) / step;
  const blur = BLUR ** 2 * typical;
  const peak = 0.5 + blur;
  const z = ground / (1 + ground);
  const parts = Array.from({ length: TERMS }, (_, i) => {
    const k = i + 1;
    return [z ** k / k ** 3, heat / k + blur] as const;
  });
  const whole = parts.reduce((sum, [weight]) => sum + weight, 0);
  const share = ground / gas.atoms;
  return Array.from({ length: POINTS + 1 }, (_, i) => {
    const square = ((1.5 * REACH * i) / POINTS) ** 2 * typical;
    let hill = 0;
    for (const [weight, width] of parts) hill += ((weight * peak) / width) * Math.exp(-square / (2 * width));
    return share * Math.exp(-square / (2 * peak)) + ((1 - share) * hill) / whole;
  });
}

/** The chart: `T/T₀`, the lowest state's share, and ordinary atoms' share. */
export function curve(atoms: number): [number, number, number][] {
  const typical = (atoms / ZETA_3) ** (1 / 3);
  return Array.from({ length: CURVE }, (_, i) => {
    const at = (CURVE_TO * (i + 1)) / CURVE;
    return [at, groundAtoms(atoms, at * typical) / atoms, ordinaryShare(at * typical)];
  });
}
