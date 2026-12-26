/**
 * A car on four postcards, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tyre_footprint.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader lets air out and the patch grows at once. No time loop: the vehicle stands.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const G0 = 9.80665;
/** A postcard, A6, m. */
export const POSTCARD_M: readonly [number, number] = [0.105, 0.148];
const WHEELS: Readonly<Record<Kind, number>> = { car: 4, bike: 2 };
const CAR_WIDTH_M = 0.15;
const BIKE_LONG = 6.7;
const MASS_KG: readonly [number, number] = [10.0, 5_000.0];
const BAR: readonly [number, number] = [0.2, 15.0];
/** How hard others press on the ground, kPa. */
export const GROUNDS_KPA = { snowshoes: 3.5, shoes: 17.0, horse: 170.0, racer: 620.0 };
const FOCUS: readonly (readonly [number, number])[] = [
  [0.5, 143.0],
  [1.0, 117.0],
  [1.2, 104.0],
  [1.4, 93.0],
  [1.6, 90.0],
  [1.8, 74.5],
  [2.0, 74.5],
  [2.2, 74.5],
  [2.4, 66.0],
  [3.0, 46.0],
];
const FOCUS_AT_BAR = 2.0;

export type Kind = "car" | "bike";

/** The engine's `Rig`: a car on four tyres or a bicycle on two, everything on the wheels, kg, and the tyres' overpressure, bar. */
export interface Rig {
  kind: Kind;
  mass_kg: number;
  bar: number;
}

export const BIKE: Rig = { kind: "bike", mass_kg: 85.0, bar: 6.0 };

/** The engine's `TyrepressureFigures`. */
export interface TyrepressureFigures {
  load_n: number;
  patch_cm2: number;
  postcards: number;
  total_cm2: number;
  long_cm: number;
  wide_cm: number;
  times_shoes: number;
}

/** What the engine's `Rig` refuses. */
function check({ kind, mass_kg, bar }: Rig): void {
  if (!(kind in WHEELS)) throw new Error("the vehicle is a car or a bike");
  if (!(mass_kg >= MASS_KG[0] && mass_kg <= MASS_KG[1])) throw new Error("the vehicle weighs 10 to 5000 kg");
  if (!(bar >= BAR[0] && bar <= BAR[1])) throw new Error("the tyres hold 0.2 to 15 bar");
}

/** How much ground one kilogram stands on where the ground is pressed with `kpa`, cm². */
export function perKgCm2(kpa: number): number {
  if (!(kpa > 0)) throw new Error("a pressure on the ground is above naught");
  return (10 * G0) / kpa;
}

export function figures(rig: Rig): TyrepressureFigures {
  check(rig);
  const wheels = WHEELS[rig.kind];
  const load = (rig.mass_kg * G0) / wheels;
  // 1 bar is 10 N on a square centimetre.
  const patch = load / (10 * rig.bar);
  const wide = rig.kind === "car" ? 100 * CAR_WIDTH_M : Math.sqrt((4 * patch) / (Math.PI * BIKE_LONG));
  return {
    load_n: load,
    patch_cm2: patch,
    postcards: patch / (10_000 * POSTCARD_M[0] * POSTCARD_M[1]),
    total_cm2: wheels * patch,
    long_cm: rig.kind === "car" ? patch / wide : BIKE_LONG * wide,
    wide_cm: wide,
    times_shoes: (100 * rig.bar) / GROUNDS_KPA.shoes,
  };
}

/** The measured tyre beside the rule: bar, the print and the model's patch, both in per cent of what they are at 2 bar. */
export function compared(): [number, number, number][] {
  const whole = FOCUS.find(([bar]) => bar === FOCUS_AT_BAR)?.[1] ?? 1;
  return FOCUS.map(([bar, pixels]) => [bar, (100 * pixels) / whole, (100 * FOCUS_AT_BAR) / bar]);
}
