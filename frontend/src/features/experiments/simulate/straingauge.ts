/**
 * The weighing wire, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/wheatstone_strain.py` — the bar's strain, the four resistances, the
 * bridge's two middles, the trim that balances it and what the display shows — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the bar, the bridge and the display follow the sliders at once. Closed forms, no time loop, no
 * route; a change to the model is made in Python first.
 */

export const G0 = 9.80665;
export const E_PA = 68e9;
export const WIDTH_M = 0.024;
export const ARM_M = 0.045;
export const BARS = 4;
export const R0_OHM = 350.0;
export const K = 2.0;
export const ALPHA = 8e-6;
export const BETA_BAR = 23.2e-6;
export const BETA_WIRE = 14.9e-6;
export const SUPPLY_V = 5.0;
export const ROOM_C = 20.0;
export const UNEQUAL = 0.001;
export const NOISE_V = 50e-9;
export const GAUGES: readonly number[] = [1, 2, 4];
export const MASS_KG: readonly [number, number] = [0.0, 200.0];
export const THICK_MM: readonly [number, number] = [8.0, 16.0];
export const TEMP_C: readonly [number, number] = [0.0, 40.0];
export const TRIM: readonly [number, number] = [-0.003, 0.003];

/** The engine's `Scale`. */
export interface Scale {
  mass_kg: number;
  gauges: number;
  thick_mm: number;
  temp_c: number;
  trim: number;
}

/** R₁ to R₄, Ω. */
type Ohms = [number, number, number, number];

/** The engine's `ScaleFigures`. */
export interface ScaleFigures {
  force_n: number;
  strain: number;
  ohms: Ohms;
  change_ohm: number;
  left_v: number;
  right_v: number;
  bridge_v: number;
  per_kg_v: number;
  shown_kg: number;
  empty_kg: number;
  noise_g: number;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Scale.__post_init__`: the same bounds, the same refusals. */
function checkScale(scale: Scale): void {
  if (!within(scale.mass_kg, MASS_KG)) throw new Error("the scale carries 0 to 200 kg");
  if (!GAUGES.includes(scale.gauges)) throw new Error("one, two or four of the resistances are gauges");
  if (!within(scale.thick_mm, THICK_MM)) throw new Error("the bar is 8 to 16 mm thick");
  if (!within(scale.temp_c, TEMP_C)) throw new Error("the bridge is 0 to 40 °C warm");
  if (!within(scale.trim, TRIM)) throw new Error("R2 is trimmed by three thousandths at most");
}

function strain(mass_kg: number, thick_mm: number): number {
  const force = (mass_kg * G0) / BARS;
  return (6 * force * ARM_M) / (E_PA * WIDTH_M * (thick_mm / 1000) ** 2);
}

function resistances(scale: Scale): Ohms {
  const e = strain(scale.mass_kg, scale.thick_mm);
  const warmer = scale.temp_c - ROOM_C;
  const gauge = (side: number) => (1 + K * (side * e + (BETA_BAR - BETA_WIRE) * warmer)) * (1 + ALPHA * warmer);
  const r1 = R0_OHM * (1 + UNEQUAL) * (scale.gauges === 4 ? gauge(1) : 1);
  const r2 = R0_OHM * (1 + scale.trim) * (scale.gauges === 4 ? gauge(-1) : 1);
  const r4 = R0_OHM * (scale.gauges >= 2 ? gauge(-1) : 1);
  return [r1, r2, R0_OHM * gauge(1), r4];
}

/** The voltages of the two middles, left and right. */
function middles([r1, r2, r3, r4]: Ohms): [number, number] {
  return [(SUPPLY_V * r2) / (r1 + r2), (SUPPLY_V * r3) / (r3 + r4)];
}

/** The trim of R₂ that brings the empty bridge to nought at this temperature. */
export function balance(scale: Scale): number {
  checkScale(scale);
  const [r1, r2, r3, r4] = resistances({ ...scale, mass_kg: 0, trim: 0 });
  return (r1 * r3) / r4 / r2 - 1;
}

export function figures(scale: Scale): ScaleFigures {
  checkScale(scale);
  const ohms = resistances(scale);
  const [left, right] = middles(ohms);
  const [emptyLeft, emptyRight] = middles(resistances({ ...scale, mass_kg: 0 }));
  const perKg = (scale.gauges / 4) * K * strain(1, scale.thick_mm) * SUPPLY_V;
  return {
    force_n: (scale.mass_kg * G0) / BARS,
    strain: strain(scale.mass_kg, scale.thick_mm),
    ohms,
    change_ohm: ohms[2] - R0_OHM,
    left_v: left,
    right_v: right,
    bridge_v: right - left,
    per_kg_v: perKg,
    shown_kg: (right - left) / perKg,
    empty_kg: (emptyRight - emptyLeft) / perKg,
    noise_g: (1000 * NOISE_V) / perKg,
  };
}
