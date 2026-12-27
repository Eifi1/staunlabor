/**
 * The bicycle pump gets warm, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/adiabatic_pump.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the piston moves at sixty frames a second and its air is worked out at each. No time loop: the air follows from where the
 * piston stands. Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const GAMMA = 7 / 5;
const OUTSIDE_PA = 101_325.0;
const ROOM_K = 293.15;
const ZERO_C_K = 273.15;
const METAL_KG = 0.1;
const ALUMINIUM_J_KG_K = 897.0;
/** The sliders' ends are the engine's: the tyre's overpressure, bar, its volume, L, the pump's bore, mm, and its stroke, cm. */
export const BAR: readonly [number, number] = [0.5, 12.0];
export const TYRE_L: readonly [number, number] = [0.5, 6.0];
export const BORE_MM: readonly [number, number] = [15.0, 40.0];
export const STROKE_CM: readonly [number, number] = [10.0, 60.0];

export type Manner = "quick" | "slow";

/** The engine's `Rig`: the tyre's overpressure, bar, and volume, L, the pump's bore, mm, and stroke, cm, and how a stroke goes. */
export interface Rig {
  bar: number;
  tyre_l: number;
  bore_mm: number;
  stroke_cm: number;
  manner: Manner;
}

/** The engine's `BicyclepumpFigures`. */
export interface BicyclepumpFigures {
  stroke_cm3: number;
  strokes: number;
  hot_c: number;
  opens: number;
  force_n: number;
  quick_j: number;
  slow_j: number;
  total_j: number;
  metal_k: number;
  kept_bar: number;
}

/** The engine's `PumpMoment`. */
interface PumpMoment {
  bar: number;
  air_c: number;
  force_n: number;
  open: boolean;
}

const within = ([low, high]: readonly [number, number], v: number) => v >= low && v <= high;

/** What the engine's `Rig` refuses. */
function check(rig: Rig): void {
  if (!within(BAR, rig.bar)) throw new Error("the tyre holds 0.5 to 12 bar");
  if (!within(TYRE_L, rig.tyre_l)) throw new Error("the tyre holds 0.5 to 6 litres");
  if (!within(BORE_MM, rig.bore_mm)) throw new Error("the pump is 15 to 40 mm across");
  if (!within(STROKE_CM, rig.stroke_cm)) throw new Error("the stroke is 10 to 60 cm");
  if (rig.manner !== "quick" && rig.manner !== "slow") throw new Error("a stroke is quick or slow");
}

const ratioOf = (rig: Rig) => 1 + (1e5 * rig.bar) / OUTSIDE_PA;
const areaM2 = (rig: Rig) => (Math.PI * (rig.bore_mm / 1000) ** 2) / 4;
const powerOf = (rig: Rig) => (rig.manner === "quick" ? GAMMA : 1.0);

/** The air in the barrel once the piston has gone the share `way` of its stroke. */
export function moment(rig: Rig, way: number): PumpMoment {
  check(rig);
  if (!(way >= 0 && way <= 1)) throw new Error("the piston's way is a share from naught to one");
  const n = powerOf(rig);
  const top = ratioOf(rig);
  const open = way >= 1 - top ** (-1 / n);
  const ratio = open ? top : (1 - way) ** -n;
  const bar = ((ratio - 1) * OUTSIDE_PA) / 1e5;
  return { bar, air_c: ROOM_K * ratio ** (1 - 1 / n) - ZERO_C_K, force_n: 1e5 * bar * areaM2(rig), open };
}

/** The strokes' work from the flat tyre to the pressure set, as an integral over the pressure, J. */
function totalJ(rig: Rig): number {
  const x = ratioOf(rig);
  const k = 1 - 1 / GAMMA;
  const share = rig.manner === "quick" ? ((x ** (1 + k) - 1) / (1 + k) - (x - 1)) / k : x * Math.log(x) - x + 1;
  return ((OUTSIDE_PA * rig.tyre_l) / 1000) * share;
}

/** The page's numbers for the stroke that brings the tyre to `rig.bar`. */
export function figures(rig: Rig): BicyclepumpFigures {
  const end = moment(rig, 1);
  const x = ratioOf(rig);
  const volume = (areaM2(rig) * rig.stroke_cm) / 100;
  const k = 1 - 1 / GAMMA;
  const total = totalJ(rig);
  return {
    stroke_cm3: 1e6 * volume,
    strokes: ((x - 1) * rig.tyre_l) / 1000 / volume,
    hot_c: end.air_c,
    opens: 1 - x ** (-1 / powerOf(rig)),
    force_n: end.force_n,
    quick_j: (OUTSIDE_PA * volume * (x ** k - 1)) / k,
    slow_j: OUTSIDE_PA * volume * Math.log(x),
    total_j: total,
    metal_k: total / (METAL_KG * ALUMINIUM_J_KG_K),
    kept_bar: ((x ** GAMMA - 1) * OUTSIDE_PA) / 1e5,
  };
}
