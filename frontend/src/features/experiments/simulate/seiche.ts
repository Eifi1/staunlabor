/**
 * The lake that rocks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lake_seiche.py` (the wave's speed, its
 * way there and back, the wind's tilt, the water after the wind and the page's
 * figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the length and the depth, and the water swings at
 * the frame's clock. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

export const G = 9.80665;
export const KAPPA = 3.3e-6;
export const MODES = 40;
export const SWINGS = ["wind", "one", "two"] as const;
export const BASINS: Record<"petit" | "grand", Basin> = { petit: [23.3, 41.0], grand: [49.0, 172.0] };
export const SHORTEST_KM = 5.0;
export const LONGEST_KM = 400.0;
export const SHALLOWEST_M = 10.0;
export const DEEPEST_M = 300.0;
export const CALMEST_M_S = 5.0;
export const WILDEST_M_S = 30.0;
export const SOONEST_H = 12.0;
export const LATEST_H = 72.0;

export type Swing = (typeof SWINGS)[number];

/** A basin's length, km, and its depth, m. */
type Basin = readonly [number, number];

/** The engine's `Lake`: length, depth, the wind before the start, the time to fade to 1/e, and how the water starts. */
export interface Lake {
  length_km: number;
  depth_m: number;
  wind_m_s: number;
  fade_h: number;
  swing: Swing;
}

/** The engine's `LakeFigures`. */
export interface LakeFigures {
  speed_ms: number;
  period_min: number;
  second_min: number;
  tilt_m: number;
  swings: number;
}

const between = (x: number, lowest: number, highest: number) => x >= lowest && x <= highest;

/** The engine's `Lake.__post_init__`: the same bounds, the same refusals. */
function checkLake(s: Lake): void {
  if (!between(s.length_km, SHORTEST_KM, LONGEST_KM)) throw new Error("the lake is 5 to 400 km long");
  if (!between(s.depth_m, SHALLOWEST_M, DEEPEST_M)) throw new Error("the water is 10 to 300 m deep");
  if (!between(s.wind_m_s, CALMEST_M_S, WILDEST_M_S)) throw new Error("the wind blows at 5 to 30 m/s");
  if (!between(s.fade_h, SOONEST_H, LATEST_H)) throw new Error("the swing fades in 12 to 72 h");
  if (!SWINGS.includes(s.swing)) throw new Error("the water starts as one of wind, one, two");
}

function speedMs(depthM: number): number {
  return Math.sqrt(G * depthM);
}

export function thereAndBackMin(basins: readonly Basin[]): number {
  return basins.reduce((sum, [km, m]) => sum + (2 * km * 1000) / speedMs(m), 0) / 60;
}

function tiltM(lake: Lake): number {
  return (KAPPA * lake.wind_m_s ** 2 * lake.length_km * 1000) / (G * lake.depth_m);
}

function parts(lake: Lake): [number, number][] {
  const tilt = tiltM(lake);
  if (lake.swing === "one") return [[1, -tilt / 2]];
  if (lake.swing === "two") return [[2, tilt / 2]];
  return Array.from({ length: MODES }, (_, k) => [2 * k + 1, (-4 * tilt) / (Math.PI * (2 * k + 1)) ** 2]);
}

export function levelM(lake: Lake, share: number, hours: number): number {
  checkLake(lake);
  if (!between(share, 0, 1)) throw new Error("a place lies between the two shores");
  const after = Math.max(0, hours);
  const beat = (Math.PI * speedMs(lake.depth_m) * 3.6) / lake.length_km;
  let level = 0;
  for (const [n, height] of parts(lake)) {
    const slowed = Math.sqrt((n * beat) ** 2 - 1 / lake.fade_h ** 2);
    const turn = slowed * after;
    level += height * Math.cos(n * Math.PI * share) * (Math.cos(turn) + Math.sin(turn) / (slowed * lake.fade_h));
  }
  return level * Math.exp(-after / lake.fade_h);
}

export function figures(lake: Lake): LakeFigures {
  checkLake(lake);
  const period = thereAndBackMin([[lake.length_km, lake.depth_m]]);
  return {
    speed_ms: speedMs(lake.depth_m),
    period_min: period,
    second_min: period / 2,
    tilt_m: tiltM(lake),
    swings: (lake.fade_h * 60) / period,
  };
}
