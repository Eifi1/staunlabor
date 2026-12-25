/**
 * The silo whose foot hardly feels the grain on top, in the browser: a line-for-line
 * port of `backend/staunlabor/domain/experiments/grain_silo.py` — Janssen's law for the
 * pressure in a silo of wheat, water beside it, what the wall carries, and how thick a
 * steel wall that takes — held to it by `simulate.test.ts`.
 *
 * Why here: every slider and every moment of the filling silo asks anew. A change to the
 * model is made in Python first.
 */

const G0 = 9.80665;
const WHEAT_KG_M3 = 800;
const WATER_KG_M3 = 1000;

const STEEL_PA = 200e9;
const POISSON = 0.3;
const YIELD_PA = 235e6;

export const LEAST_DIAMETER_M = 0.2;
export const MOST_DIAMETER_M = 12;
export const MOST_HEIGHT_M = 40;
export const MOST_FRICTION = 0.6;
export const LEAST_SIDE = 0.3;
export const MOST_SIDE = 0.8;

const BOX_M = 0.4;
const BOX_CONSTANT = 0.203;
/** Janssen's run 4: the corn poured into a cell 40 cm square, and what pressed on its floor, kg. */
export const BOX_RUN: readonly (readonly [number, number])[] = [
  [40, 30],
  [52.5, 35],
  [66, 40],
  [85, 45],
  [106.8, 50],
  [138.2, 55],
  [165, 58],
  [192, 60],
  [384, 63],
];

/** The engine's `Silo`. */
export interface Silo {
  diameter_m: number;
  height_m: number;
  friction: number;
  side: number;
}

/** The engine's `SiloFigures`. */
export interface SiloFigures {
  reach_m: number | null;
  ninety_m: number | null;
  floor_pa: number;
  side_pa: number;
  water_pa: number;
  grain_t: number;
  floor_t: number;
  wall_t: number;
  floor_share: number;
  water_t: number;
  rim_n_m: number;
  burst_mm: number;
  buckle_mm: number;
  water_burst_mm: number;
}

/** The engine's bounds, refused in its words. */
function checkSilo(silo: Silo): void {
  const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && lo <= v && v <= hi;
  if (!within(silo.diameter_m, LEAST_DIAMETER_M, MOST_DIAMETER_M)) throw new Error("a silo is 0.2 to 12 m wide");
  if (!within(silo.height_m, 0, MOST_HEIGHT_M)) throw new Error("the grain stands 0 to 40 m high");
  if (!within(silo.friction, 0, MOST_FRICTION)) throw new Error("the friction on the wall is 0 to 0.6");
  if (!within(silo.side, LEAST_SIDE, MOST_SIDE)) throw new Error("0.3 to 0.8 of the pressure goes sideways");
}

/** `λ = D/(4·f·k)`: the depth of the wheat the floor feels at most; null without friction. */
function reachM(silo: Silo): number | null {
  const held = 4 * silo.friction * silo.side;
  return held > 0 ? silo.diameter_m / held : null;
}

/** `1 − e^(−x/λ)`: how much of its own weight a layer `depthM` down leaves to the wall. */
export function heldShare(silo: Silo, depthM: number): number {
  const reach = reachM(silo);
  return reach === null ? 0 : -Math.expm1(-depthM / reach);
}

/** `p = ρgλ·(1 − e^(−x/λ))`: the pressure on a layer `depthM` down; `ρgx` without friction. */
export function floorPa(silo: Silo, depthM: number): number {
  const reach = reachM(silo);
  const felt = reach === null ? depthM : reach * heldShare(silo, depthM);
  return WHEAT_KG_M3 * G0 * felt;
}

/** `ρgx`: water's pressure, downwards and sideways alike. */
export function waterPa(depthM: number): number {
  return WATER_KG_M3 * G0 * depthM;
}

/** `t = p·R/σ`: the steel wall that `sidePa` from inside only just does not stretch for good. */
function burstMm(silo: Silo, sidePa: number): number {
  return (1000 * sidePa * silo.diameter_m) / 2 / YIELD_PA;
}

/** `t = √(N·√(3(1 − ν²))·R/E)`: the perfect steel wall that `rimNM` on each metre of rim just buckles. */
function buckleMm(silo: Silo, rimNM: number): number {
  return 1000 * Math.sqrt((rimNM * Math.sqrt(3 * (1 - POISSON ** 2)) * silo.diameter_m) / 2 / STEEL_PA);
}

/** What presses on the floor of Janssen's 40 cm cell with `cornKg` in it, by his law and his constant. */
export function boxFloorKg(cornKg: number): number {
  if (!(Number.isFinite(cornKg) && cornKg >= 0)) throw new Error("a cell holds no less than no corn");
  const most = (WHEAT_KG_M3 * BOX_M ** 3) / (4 * BOX_CONSTANT);
  return -most * Math.expm1(-cornKg / most);
}

/** The page's numbers for a silo at rest. */
export function figures(silo: Silo): SiloFigures {
  checkSilo(silo);
  const height = silo.height_m;
  const area = (Math.PI * silo.diameter_m ** 2) / 4;
  const reach = reachM(silo);
  const floor = floorPa(silo, height);
  const water = waterPa(height);
  const grainT = (WHEAT_KG_M3 * area * height) / 1000;
  const floorT = (floor * area) / G0 / 1000;
  const wallT = Math.max(0, grainT - floorT);
  const rim = (1000 * wallT * G0) / (Math.PI * silo.diameter_m);
  return {
    reach_m: reach,
    ninety_m: reach === null ? null : reach * Math.log(10),
    floor_pa: floor,
    side_pa: silo.side * floor,
    water_pa: water,
    grain_t: grainT,
    floor_t: floorT,
    wall_t: wallT,
    floor_share: height > 0 ? floorT / grainT : 1,
    water_t: (WATER_KG_M3 * area * height) / 1000,
    rim_n_m: rim,
    burst_mm: burstMm(silo, silo.side * floor),
    buckle_mm: buckleMm(silo, rim),
    water_burst_mm: burstMm(silo, water),
  };
}
