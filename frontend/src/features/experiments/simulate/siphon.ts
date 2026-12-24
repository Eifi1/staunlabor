/**
 * The siphon, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/siphon_flow.py` — the air's pressure to
 * 12.5 km, the highest column it carries, the hose's friction and the water's
 * speed, the crest's pressure and what becomes of the water there, the pressure
 * along the hose, the tank running empty — held to it by `simulate.test.ts`.
 *
 * Why here: the tank empties while the reader moves crest, outlet and air. The
 * lowest layer of the air is the Magdeburg hemispheres' (`./magdeburg`), as in
 * the engine. A change to the model is made in Python first.
 */

import { G0, GAS_J_KMOL_K, MOLAR_KG_KMOL, outsidePa, TOP_M } from "./magdeburg";

export const RHO_KG_M3 = 997.0479;
export const VISCOSITY_PA_S = 0.8937e-3;
export const VAPOUR_PA = 3169.93;
export const BORE_M = 0.012;
export const TANK_M2 = 0.02;
export const INLET_M = 0.2;
export const COLD_K = 216.65;
export const SMOOTH = 64.0;
export const BLASIUS = 0.3164;
export const LEVEL_M = 0.0005;
export const STEP_S = 0.05;
export const CREST_M = [0.2, 12.0] as const;
export const FALL_M = [-0.1, 2.0] as const;
export const ALTITUDE_M = [0.0, 12_500.0] as const;

/** What becomes of a full hose: it runs, boils at the crest, parts, stands level, runs back or draws air. */
export type Regime = "runs" | "boils" | "parts" | "level" | "back" | "dry";

/** The engine's `Hose`: the crest above and the outlet below the full tank's surface, the height above the sea. */
export interface Hose {
  crest_m: number;
  fall_m: number;
  altitude_m: number;
}

/** The engine's `SiphonFigures`. */
export interface SiphonFigures {
  regime: Regime;
  rise_m: number;
  head_m: number;
  limit_m: number;
  ideal_m_s: number;
  speed_m_s: number;
  flow_l_min: number;
  air_pa: number;
  crest_pa: number;
  pool_m: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && low <= v && v <= high;

/** The engine's `Hose.__post_init__`: the same bounds, the same refusals. */
export function checkHose(hose: Hose): void {
  if (!within(hose.crest_m, CREST_M)) throw new Error("the crest is 0.2 to 12 m above the water");
  if (!within(hose.fall_m, FALL_M)) throw new Error("the outlet is 0.1 m above to 2 m below the water");
  if (!within(hose.altitude_m, ALTITUDE_M)) throw new Error("the tank stands from the sea to 12500 m up");
}

export function airPa(altitudeM: number): number {
  if (!within(altitudeM, ALTITUDE_M)) throw new Error("the tank stands from the sea to 12500 m up");
  if (altitudeM <= TOP_M) return outsidePa(altitudeM);
  return outsidePa(TOP_M) * Math.exp((-G0 * MOLAR_KG_KMOL * (altitudeM - TOP_M)) / (GAS_J_KMOL_K * COLD_K));
}

export const limitM = (altitudeM: number) => (airPa(altitudeM) - VAPOUR_PA) / (RHO_KG_M3 * G0);
export const riserM = (hose: Hose) => hose.crest_m + INLET_M;
export const lengthM = (hose: Hose) => riserM(hose) + hose.crest_m + hose.fall_m;

export function friction(speed: number): number {
  const re = (RHO_KG_M3 * speed * BORE_M) / VISCOSITY_PA_S;
  return Math.max(SMOOTH / re, BLASIUS * re ** -0.25);
}

export function headForM(speed: number, length: number): number {
  return speed === 0 ? 0 : (speed ** 2 / (2 * G0)) * (1 + (friction(speed) * length) / BORE_M);
}

export function speedMS(headM: number, length: number): number {
  if (headM <= 0) return 0;
  let low = 0;
  let high = Math.sqrt(2 * G0 * headM);
  for (let k = 0; k < 50; k++) {
    const middle = (low + high) / 2;
    if (headForM(middle, length) < headM) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export function figures(hose: Hose, dropM: number): SiphonFigures {
  checkHose(hose);
  if (!within(dropM, [0, INLET_M])) throw new Error("the surface falls no further than to the inlet");
  const air = airPa(hose.altitude_m);
  const limit = limitM(hose.altitude_m);
  const rise = hose.crest_m + dropM;
  const head = hose.fall_m - dropM;
  const down = hose.crest_m + hose.fall_m;
  const told = (regime: Regime, speed: number, crest: number, pool: number): SiphonFigures => ({
    regime,
    rise_m: rise,
    head_m: head,
    limit_m: limit,
    ideal_m_s: Math.sqrt(2 * G0 * Math.max(0, head)),
    speed_m_s: speed,
    flow_l_min: ((speed * Math.PI * BORE_M ** 2) / 4) * 60_000,
    air_pa: air,
    crest_pa: crest,
    pool_m: pool,
  });
  if (dropM >= INLET_M) return told("dry", 0, air, 0);
  if (rise >= limit) return told("parts", 0, VAPOUR_PA, Math.min(limit, down));
  if (Math.abs(head) <= LEVEL_M) return told("level", 0, air - RHO_KG_M3 * G0 * rise, down);
  if (head < 0) return told("back", 0, air, 0);
  const free = speedMS(head, lengthM(hose));
  const crest = air - RHO_KG_M3 * G0 * (rise + headForM(free, riserM(hose)));
  if (crest >= VAPOUR_PA) return told("runs", free, crest, down);
  const speed = speedMS(limit - rise, riserM(hose));
  const braked = speed === 0 ? 0 : (friction(speed) * speed ** 2) / (2 * BORE_M);
  return told("boils", speed, VAPOUR_PA, Math.min(down, (limit * G0) / (G0 - braked)));
}

export function profile(hose: Hose, dropM: number): [number, number][] {
  const now = figures(hose, dropM);
  if (now.regime === "back" || now.regime === "dry") return [];
  const up = riserM(hose);
  const whole = lengthM(hose);
  const inlet = now.air_pa + RHO_KG_M3 * (G0 * (INLET_M - dropM) - now.speed_m_s ** 2 / 2);
  const corners: [number, number][] = [[0, inlet]];
  if (now.regime === "parts") corners.push([up - (now.rise_m - now.limit_m), VAPOUR_PA]);
  else corners.push([up, now.crest_pa]);
  if (now.regime === "parts" || now.regime === "boils") corners.push([whole - now.pool_m, VAPOUR_PA]);
  corners.push([whole, now.air_pa]);
  return corners;
}

export function halvesPa(hose: Hose): [number, number] {
  const air = airPa(hose.altitude_m);
  return [air - RHO_KG_M3 * G0 * hose.crest_m, air - RHO_KG_M3 * G0 * (hose.crest_m + hose.fall_m)];
}

export function later(hose: Hose, dropM: number, steps: number): number {
  if (!Number.isInteger(steps) || steps < 0) throw new Error("a run is naught or more whole steps");
  let drop = dropM;
  for (let k = 0; k < steps; k++) {
    const speed = figures(hose, drop).speed_m_s;
    if (speed === 0) break;
    drop = Math.min(INLET_M, drop + ((speed * Math.PI * BORE_M ** 2) / 4 / TANK_M2) * STEP_S);
  }
  return drop;
}
