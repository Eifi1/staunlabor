/**
 * The wind without a fan, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ionic_wind.py` (the current whose own charge fills the gap, the push it gives the
 * air, the wind, the cost, the flame's lean and one ion's push in air and in a vacuum), held to it by `simulate.test.ts`.
 *
 * Why here: the wind, the ions and the flame follow the sliders at once. Closed forms, no time loop. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in Python first.
 */

const EPS0_F_M = 8.8541878188e-12;
const CHARGE_C = 1.602176634e-19;
const MOBILITY = 1.5e-4;
const AIR_KG_M3 = 1.204;
const ION_KG = 28.0134 * 1.66053906892e-27;
const SPARK_KV_MM = 1.0;
const FLAME_M_S = 1.5;
const G_M_S2 = 9.80665;
export const VOLTAGES_KV = [0.0, 30.0] as const;
export const GAPS_MM = [10.0, 100.0] as const;
export const ONSETS_KV = [3.0, 12.0] as const;
export const AREAS_CM2 = [25.0, 1000.0] as const;

/** The engine's `Blower`: the voltage, the gap, the voltage at which ions begin, the face the wind comes out of. */
export interface Blower {
  voltage_kv: number;
  gap_mm: number;
  onset_kv: number;
  area_cm2: number;
}

/** The engine's `WindFigures`. */
export interface WindFigures {
  state: "spark" | "off" | "wind";
  spark_kv: number;
  current_ua: number;
  power_w: number;
  force_mn: number;
  lift_g: number;
  wind_m_s: number;
  ion_m_s: number;
  lean_deg: number;
  n_per_kw: number | null;
  wind_pct: number | null;
  push_air_ns: number | null;
  push_vacuum_ns: number | null;
  push_times: number | null;
}

const within = (x: number, [lo, hi]: readonly [number, number]) => x >= lo && x <= hi;

/** The engine's `Blower.__post_init__`: the same bounds, the same refusals. */
function checkBlower(b: Blower): void {
  if (!within(b.voltage_kv, VOLTAGES_KV)) throw new Error("the voltage, in kV, is 0 to 30");
  if (!within(b.gap_mm, GAPS_MM)) throw new Error("the gap, in mm, is 10 to 100");
  if (!within(b.onset_kv, ONSETS_KV)) throw new Error("the onset, in kV, is 3 to 12");
  if (!within(b.area_cm2, AREAS_CM2)) throw new Error("the face, in cm², is 25 to 1000");
}

export function figures(b: Blower): WindFigures {
  checkBlower(b);
  const volts = b.voltage_kv * 1e3;
  const gapM = b.gap_mm * 1e-3;
  const areaM2 = b.area_cm2 * 1e-4;
  const sparkKv = SPARK_KV_MM * b.gap_mm;
  const over = volts - b.onset_kv * 1e3;
  if (b.voltage_kv > sparkKv || over <= 0) {
    return {
      state: b.voltage_kv > sparkKv ? "spark" : "off",
      spark_kv: sparkKv,
      current_ua: 0,
      power_w: 0,
      force_mn: 0,
      lift_g: 0,
      wind_m_s: 0,
      ion_m_s: 0,
      lean_deg: 0,
      n_per_kw: null,
      wind_pct: null,
      push_air_ns: null,
      push_vacuum_ns: null,
      push_times: null,
    };
  }
  const currentA = ((9 * MOBILITY * EPS0_F_M * over ** 2) / (8 * gapM ** 3)) * areaM2;
  const powerW = currentA * volts;
  const forceN = (currentA * gapM) / MOBILITY;
  const wind = Math.sqrt((2 * forceN) / (AIR_KG_M3 * areaM2));
  const pushAir = (CHARGE_C * gapM) / MOBILITY;
  const pushVacuum = Math.sqrt(2 * CHARGE_C * ION_KG * volts);
  return {
    state: "wind",
    spark_kv: sparkKv,
    current_ua: currentA * 1e6,
    power_w: powerW,
    force_mn: forceN * 1e3,
    lift_g: (forceN / G_M_S2) * 1e3,
    wind_m_s: wind,
    ion_m_s: (MOBILITY * over) / gapM,
    lean_deg: (Math.atan2(wind, FLAME_M_S) * 180) / Math.PI,
    n_per_kw: (forceN / powerW) * 1e3,
    wind_pct: (100 * forceN * wind) / 2 / powerW,
    push_air_ns: pushAir,
    push_vacuum_ns: pushVacuum,
    push_times: pushAir / pushVacuum,
  };
}
