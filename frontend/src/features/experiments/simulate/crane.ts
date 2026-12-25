/**
 * The crane that leans back when empty, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tower_crane.py` — the load curve from
 * one moment, the moment on the tower, where the whole weight acts, the loads
 * that leave the tower none and that tip the crane, and the counterweights
 * between which it stands — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the chart follow the sliders at once, and the
 * preview's trolley moves at every frame. Closed forms, no time loop. A change
 * to the model is made in Python first.
 */

export const TABLE: ReadonlyArray<readonly [number, number]> = [
  [17.5, 4.46],
  [20, 3.85],
  [22.5, 3.38],
  [25, 3.0],
  [27.5, 2.69],
  [30, 2.43],
  [32.5, 2.21],
  [35, 2.03],
  [37.5, 1.87],
  [40, 1.72],
  [42.5, 1.6],
  [45, 1.49],
  [47.5, 1.39],
  [50, 1.3],
];
const MOST_T = 5;
const MOST_TO_M = 15.8;
const END_T = 1.3;
export const REACHES_M: readonly [number, number] = [2.4, 50];
const HOOK_T = (MOST_T * MOST_TO_M - END_T * REACHES_M[1]) / (REACHES_M[1] - MOST_TO_M);
const LIMIT_TM = (MOST_T + HOOK_T) * MOST_TO_M;
export const COUNTER_T = 11.2;
export const ARM_M = 11;
const CRANE_T = 29;
const OWN_TM = COUNTER_T * ARM_M - LIMIT_TM / 2;
export const JIB_ONLY_T = OWN_TM / ARM_M;
export const LOADS_T: readonly [number, number] = [0, 8];
export const COUNTERS_T: readonly [number, number] = [0, 20];
export const BALLASTS_T: readonly [number, number] = [0, 60];
export const BASES_M: readonly [number, number] = [3, 3.8];
const EDGE_M = 1e-9;

/** The engine's `Crane`: load and reach, the counterweight, the ballast on the base and the base's width. */
export interface Crane {
  load_t: number;
  reach_m: number;
  counter_t: number;
  ballast_t: number;
  base_m: number;
}

/** The engine's `CraneFigures`. */
export interface CraneFigures {
  moment_tm: number;
  weight_t: number;
  offset_m: number;
  stands: boolean;
  reserve_tm: number;
  allowed_t: number;
  even_t: number | null;
  tips_t: number | null;
  empty_tm: number;
  full_tm: number;
  least_t: number;
  most_t: number;
}

/** The engine's `Crane.__post_init__`: the same bounds, the same refusals. */
function checkCrane(crane: Crane): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["load, t,", crane.load_t, LOADS_T],
    ["reach, m,", crane.reach_m, REACHES_M],
    ["counterweight, t,", crane.counter_t, COUNTERS_T],
    ["ballast, t,", crane.ballast_t, BALLASTS_T],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`the ${name} is ${low} to ${high}`);
    }
  }
  if (!BASES_M.includes(crane.base_m)) throw new Error(`the base is ${BASES_M[0]} or ${BASES_M[1]} m wide`);
}

export function allowedT(reachM: number): number {
  return Math.min(MOST_T, LIMIT_TM / reachM - HOOK_T);
}

function momentTm(crane: Crane): number {
  return OWN_TM + (crane.load_t + HOOK_T) * crane.reach_m - crane.counter_t * ARM_M;
}

export function evenT(crane: Crane): number | null {
  const load = (crane.counter_t * ARM_M - OWN_TM) / crane.reach_m - HOOK_T;
  return load >= 0 ? load : null;
}

export function tipsT(crane: Crane): number | null {
  const half = crane.base_m / 2;
  const resting = CRANE_T + crane.ballast_t + crane.counter_t + HOOK_T;
  const back = crane.counter_t * ARM_M - OWN_TM - HOOK_T * crane.reach_m;
  const load = (back + half * resting) / (crane.reach_m - half);
  return load >= 0 ? load : null;
}

export function figures(crane: Crane): CraneFigures {
  checkCrane(crane);
  const half = crane.base_m / 2;
  const moment = momentTm(crane);
  const standing = CRANE_T + crane.ballast_t;
  const weight = standing + crane.counter_t + HOOK_T + crane.load_t;
  const offset = moment / weight;
  const empty = OWN_TM + HOOK_T * REACHES_M[0];
  const full = OWN_TM + LIMIT_TM;
  const least = (full - half * (standing + LIMIT_TM / REACHES_M[1])) / (ARM_M + half);
  return {
    moment_tm: moment,
    weight_t: weight,
    offset_m: offset,
    stands: Math.abs(offset) <= half + EDGE_M,
    reserve_tm: half * weight - Math.abs(moment),
    allowed_t: allowedT(crane.reach_m),
    even_t: evenT(crane),
    tips_t: tipsT(crane),
    empty_tm: empty - crane.counter_t * ARM_M,
    full_tm: full - crane.counter_t * ARM_M,
    least_t: Math.max(0, least),
    most_t: (empty + half * (standing + HOOK_T)) / (ARM_M - half),
  };
}
