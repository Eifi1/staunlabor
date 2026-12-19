/**
 * When does the spark jump?, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/paschen.py` — Paschen's law for six
 * gases, its least voltage and its wall, the ionizations an electron makes
 * across the gap, the pressures between which a supply makes the gap break
 * down, the pump's pressure over time, Paschen's own air and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the pressure, the gap and the supply, and the
 * pump draws the air out frame by frame; the tube, the curve and the figures
 * follow at once. Closed forms and a halving, no time steps. Not ported: the
 * page's start, which the page takes from the defaults. A change to the model
 * is made in Python first.
 */

export const ATM_PA = 101_325.0;
export const TORR_PA = ATM_PA / 760;
export const STATVOLT_V = 299.792458;
export const AIR_FIELD_V_M = 3.0e6;

/** The engine's `Gas`: A, B, the E/p they were fitted over, the measured least voltage and its p·d in torr·cm. */
export interface Gas {
  a_per_pa_m: number;
  b_v_per_pa_m: number;
  fit_low_v_per_pa_m: number;
  fit_high_v_per_pa_m: number;
  least_v: number;
  least_torr_cm: number;
}

const gas = (a: number, b: number, low: number, high: number, leastV: number, leastTorrCm: number): Gas => ({
  a_per_pa_m: a,
  b_v_per_pa_m: b,
  fit_low_v_per_pa_m: low,
  fit_high_v_per_pa_m: high,
  least_v: leastV,
  least_torr_cm: leastTorrCm,
});

/** The gases the engine knows, by name. */
export type GasName = "air" | "nitrogen" | "argon" | "helium" | "hydrogen" | "co2";

export const GASES: Record<GasName, Gas> = {
  air: gas(10.95, 273.8, 75.0, 600.0, 327.0, 0.567),
  nitrogen: gas(9.0, 256.5, 75.0, 450.0, 251.0, 0.67),
  argon: gas(10.2, 176.3, 75.0, 450.0, 137.0, 0.9),
  helium: gas(2.25, 25.5, 15.0, 100.0, 156.0, 4.0),
  hydrogen: gas(3.83, 104.1, 15.0, 450.0, 273.0, 1.15),
  co2: gas(15.0, 349.5, 375.0, 750.0, 420.0, 0.51),
};

export const PASCHEN_1889: ReadonlyArray<readonly [number, number]> = [
  [0.2, 2.23],
  [0.4, 2.79],
  [0.6, 3.32],
  [0.8, 3.82],
  [1.0, 4.42],
  [1.2, 4.96],
  [1.5, 5.66],
  [2.0, 6.73],
  [2.5, 7.81],
  [3.0, 8.84],
  [3.5, 9.81],
  [4.0, 10.72],
  [4.5, 11.68],
  [5.0, 12.48],
  [5.5, 13.31],
  [6.0, 14.17],
  [6.5, 14.89],
  [7.0, 15.79],
  [7.5, 16.65],
  [8.0, 17.44],
  [9.0, 19.01],
  [10.0, 20.54],
  [12.0, 23.5],
  [15.0, 27.89],
  [20.0, 34.64],
  [25.0, 41.54],
  [30.0, 48.16],
  [35.0, 54.36],
  [42.0, 62.49],
  [45.0, 66.16],
];

export const PUMP_S = 1.0;
export const ULTIMATE_PA = 0.1;
export const GAP_M = [1e-5, 1.0] as const;
export const PRESSURE_PA = [0.01, 1e6] as const;
export const GAMMA = [1e-6, 1.0] as const;
export const SUPPLY_V = [1.0, 1e7] as const;
export const HALVINGS = 64;

/** The engine's `Tube`: the gas, the gap, m, the pressure, Pa, the cathode's γ, the supply, V. */
export interface Tube {
  gas: GasName;
  gap_m: number;
  pressure_pa: number;
  gamma: number;
  supply_v: number;
}

/** The engine's `SparkFigures`. */
export interface SparkFigures {
  pd_pa_m: number;
  breakdown_v: number | null;
  field_v_m: number | null;
  e_over_p: number | null;
  fitted: boolean;
  lit: boolean;
  rule_v: number;
  least_v: number;
  least_pa: number;
  measured_least_v: number;
  measured_least_pa: number;
  wall_pa: number;
  low_pa: number | null;
  high_pa: number | null;
  free_paths: number;
  free_path_m: number;
  volts_per_path: number | null;
  ionizations: number;
  needed: number;
}

const within = (x: number, [lo, hi]: readonly [number, number]) => Number.isFinite(x) && x >= lo && x <= hi;

function gasOf(name: string): Gas {
  if (!Object.hasOwn(GASES, name)) throw new Error(`the gas is one of ${Object.keys(GASES).join(", ")}`);
  return GASES[name as GasName];
}

function gammaOk(gamma: number): void {
  if (!within(gamma, GAMMA)) throw new Error("an ion frees 10⁻⁶ to 1 electron from the cathode");
}

function supplyOk(v: number): void {
  if (!within(v, SUPPLY_V)) throw new Error("the supply gives 1 V to 10 MV");
}

function pdOk(pd: number): void {
  if (!(Number.isFinite(pd) && pd > 0)) throw new Error("p·d is a positive product");
}

/** The engine's `Tube.__post_init__`: the same bounds, the same refusals. */
export function checkTube(t: Tube): void {
  gasOf(t.gas);
  if (!within(t.gap_m, GAP_M)) throw new Error("the gap is 10 µm to 1 m");
  if (!within(t.pressure_pa, PRESSURE_PA)) throw new Error("the gas is at 0.01 Pa to 10 bar");
  gammaOk(t.gamma);
  supplyOk(t.supply_v);
}

export function needed(gamma: number): number {
  gammaOk(gamma);
  return Math.log(1 + 1 / gamma);
}

export function freePaths(name: GasName, pd: number): number {
  pdOk(pd);
  return gasOf(name).a_per_pa_m * pd;
}

export function ionizations(name: GasName, pd: number, v: number): number {
  supplyOk(v);
  return freePaths(name, pd) * Math.exp((-gasOf(name).b_v_per_pa_m * pd) / v);
}

export function breakdownV(name: GasName, gamma: number, pd: number): number | null {
  const g = gasOf(name);
  const below = Math.log(freePaths(name, pd)) - Math.log(needed(gamma));
  return below > 0 ? (g.b_v_per_pa_m * pd) / below : null;
}

export function leastPd(name: GasName, gamma: number): number {
  return (Math.E * needed(gamma)) / gasOf(name).a_per_pa_m;
}

export function leastV(name: GasName, gamma: number): number {
  return gasOf(name).b_v_per_pa_m * leastPd(name, gamma);
}

export function wallPd(name: GasName, gamma: number): number {
  return needed(gamma) / gasOf(name).a_per_pa_m;
}

export function measuredLeastPd(name: GasName): number {
  return (gasOf(name).least_torr_cm * TORR_PA) / 100;
}

export function fitted(name: GasName, eOverP: number): boolean {
  const g = gasOf(name);
  return g.fit_low_v_per_pa_m <= eOverP && eOverP <= g.fit_high_v_per_pa_m;
}

function edge(name: GasName, v: number, k: number, short: number, enough: number): number {
  let lo = Math.log(short);
  let hi = Math.log(enough);
  for (let i = 0; i < HALVINGS; i += 1) {
    const mid = (lo + hi) / 2;
    if (ionizations(name, Math.exp(mid), v) < k) lo = mid;
    else hi = mid;
  }
  return Math.exp((lo + hi) / 2);
}

export function windowPd(name: GasName, gamma: number, v: number): [number, number] | null {
  const k = needed(gamma);
  const peak = v / gasOf(name).b_v_per_pa_m;
  if (ionizations(name, peak, v) < k) return null;
  let far = 2 * peak;
  while (ionizations(name, far, v) >= k) far *= 2;
  return [edge(name, v, k, wallPd(name, gamma), peak), edge(name, v, k, far, peak)];
}

export function pumpedPa(startPa: number, tS: number): number {
  if (!within(startPa, PRESSURE_PA)) throw new Error("the gas is at 0.01 Pa to 10 bar");
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("the pump runs naught or more seconds");
  return Math.max(Math.min(startPa, ULTIMATE_PA), startPa * Math.exp(-tS / PUMP_S));
}

export function paschen1889(): Array<[number, number]> {
  return PASCHEN_1889.map(([product, v]) => [(product * 10 * TORR_PA) / 100, v * STATVOLT_V]);
}

export function figures(t: Tube): SparkFigures {
  checkTube(t);
  const d = t.gap_m;
  const p = t.pressure_pa;
  const pd = p * d;
  const vb = breakdownV(t.gas, t.gamma, pd);
  const window = windowPd(t.gas, t.gamma, t.supply_v);
  const paths = freePaths(t.gas, pd);
  return {
    pd_pa_m: pd,
    breakdown_v: vb,
    field_v_m: vb === null ? null : vb / d,
    e_over_p: vb === null ? null : vb / pd,
    fitted: vb !== null && fitted(t.gas, vb / pd),
    lit: vb !== null && t.supply_v >= vb,
    rule_v: AIR_FIELD_V_M * d,
    least_v: leastV(t.gas, t.gamma),
    least_pa: leastPd(t.gas, t.gamma) / d,
    measured_least_v: gasOf(t.gas).least_v,
    measured_least_pa: measuredLeastPd(t.gas) / d,
    wall_pa: wallPd(t.gas, t.gamma) / d,
    low_pa: window === null ? null : window[0] / d,
    high_pa: window === null ? null : window[1] / d,
    free_paths: paths,
    free_path_m: 1 / (gasOf(t.gas).a_per_pa_m * p),
    volts_per_path: vb === null ? null : vb / paths,
    ionizations: ionizations(t.gas, pd, t.supply_v),
    needed: needed(t.gamma),
  };
}
