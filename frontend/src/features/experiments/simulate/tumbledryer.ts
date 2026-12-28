/**
 * The half litre in the washing, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/clothes_drying.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the water leaves the wash frame by frame and the sliders move it. No time loop: the moment follows from the share of the
 * water gone. A change to the model is made in Python first.
 */

export type Dryer = "vented" | "condenser" | "heatpump" | "line";

const LB_KG = 0.45359237;
const CLOTH_LB = 7.0;
const WET_LB = 9.5;
const SPUN_LB = 4.95;
const SPIN_KWH = 0.05;
const SPIN_KWH_KG = SPIN_KWH / (SPUN_LB * LB_KG);
const DRIPPING = WET_LB / CLOTH_LB;

const MOISTURE: readonly (readonly [number, number])[] = [
  [1000.0, 60.0],
  [1400.0, 50.0],
  [1600.0, 45.0],
];
const DRUM_M = 0.5;

const CYCLE_KWH: Readonly<Record<Dryer, number>> = { vented: 2.58, condenser: 2.73, heatpump: 0.85, line: 0.0 };
const RATED_KG = 7.0;
const FULL_WEIGHT = 0.24;
const HALF_WEIGHT = 0.76;
const CYCLE_MOISTURE = 0.6;

const WATER_G_MOL = 18.02;
const WASH_C = 25.0;
const KJ_KWH = 3600.0;

const LOAD_KG = [1.0, 8.0] as const;
const RPM = [1000.0, 1600.0] as const;

/** The engine's `Wash`: the dry wash, kg; the spin, turns a minute; what dries it. */
export interface Wash {
  load_kg: number;
  rpm: number;
  dryer: Dryer;
}

/** The engine's `TumbledryerFigures`. */
export interface TumbledryerFigures {
  wet_kg: number;
  spun_kg: number;
  left_kg: number;
  spin_kwh: number;
  dry_kwh: number;
  heat_kwh: number;
  spin_wh_kg: number;
  dry_wh_kg: number;
  times: number;
  heat_wh_kg: number;
  fling_wh_kg: number;
  rim_m_s: number;
  less_kg: number;
  less_kwh: number;
}

/** The engine's `Moment`. */
interface Moment {
  spun_kg: number;
  dried_kg: number;
  left_kg: number;
  spin_kwh: number;
  dry_kwh: number;
  heat_kwh: number;
}

/** What the engine's `Wash` refuses. */
function check(w: Wash): void {
  if (!(w.load_kg >= LOAD_KG[0] && w.load_kg <= LOAD_KG[1])) throw new Error("the dry wash is 1 to 8 kg");
  if (!(w.rpm >= RPM[0] && w.rpm <= RPM[1])) throw new Error("the spin is 1000 to 1600 turns a minute");
  if (!Object.hasOwn(CYCLE_KWH, w.dryer)) throw new Error(`no such dryer: ${w.dryer}`);
}

function moisture(rpm: number): number {
  for (let i = 1; i < MOISTURE.length; i += 1) {
    const [n0, w0] = MOISTURE[i - 1];
    const [n1, w1] = MOISTURE[i];
    if (n0 <= rpm && rpm <= n1) return (w0 + ((w1 - w0) * (rpm - n0)) / (n1 - n0)) / 100;
  }
  throw new Error(`the source has no water left at ${rpm} turns a minute`);
}

function dryKwhKg(dryer: Dryer): number {
  return CYCLE_KWH[dryer] / (CYCLE_MOISTURE * RATED_KG * (FULL_WEIGHT + HALF_WEIGHT / 2));
}

function latentKwhKg(celsius: number): number {
  const tau = (celsius + 273.15) / 1000;
  return (((50.09 - 0.9298 * tau - 65.19 * tau * tau) / WATER_G_MOL) * 1000) / KJ_KWH;
}

export function figures(w: Wash): TumbledryerFigures {
  check(w);
  const wet = w.load_kg * DRIPPING;
  const left = w.load_kg * moisture(w.rpm);
  const less = w.load_kg * moisture(RPM[0]) - left;
  const dry = dryKwhKg(w.dryer);
  const heat = latentKwhKg(WASH_C);
  const rim = (Math.PI * DRUM_M * w.rpm) / 60;
  return {
    wet_kg: wet,
    spun_kg: wet - left,
    left_kg: left,
    spin_kwh: (wet - left) * SPIN_KWH_KG,
    dry_kwh: left * dry,
    heat_kwh: left * heat,
    spin_wh_kg: 1000 * SPIN_KWH_KG,
    dry_wh_kg: 1000 * dry,
    times: dry / SPIN_KWH_KG,
    heat_wh_kg: 1000 * heat,
    fling_wh_kg: (rim * rim) / 2 / KJ_KWH,
    rim_m_s: rim,
    less_kg: less,
    less_kwh: less * (dry - SPIN_KWH_KG),
  };
}

/** The wash once the share `out` of its water is gone: first the spin's part, then the dryer's. */
export function moment(w: Wash, out: number): Moment {
  if (!(out >= 0 && out <= 1)) throw new Error("the share of the water gone is naught to one");
  const f = figures(w);
  const gone = out * f.wet_kg;
  const spun = Math.min(gone, f.spun_kg);
  const dried = Math.min(gone - spun, f.left_kg);
  return {
    spun_kg: spun,
    dried_kg: dried,
    left_kg: Math.max(0, f.wet_kg - spun - dried),
    spin_kwh: (f.spin_kwh * spun) / f.spun_kg,
    dry_kwh: (f.dry_kwh * dried) / f.left_kg,
    heat_kwh: (f.heat_kwh * dried) / f.left_kg,
  };
}
