/**
 * A blood vessel that forks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/vessel_branching.py` (what a centimetre of vessel costs to push
 * the blood through and to keep it filled, the width at which the two together are least, the drag on the
 * wall, the fork's exponent, the widths by a rule), held to it by `simulate.test.ts`.
 *
 * Why here: the reader makes a vessel wider or narrower and the walls, the blood and the costs follow at
 * once. Closed forms, no time loop. A change to the model is made in Python first.
 */

export const VISCOSITY = 0.0035;
export const BEST_DRAG_PA = 1.5;
export const UPKEEP_W_M3 = BEST_DRAG_PA ** 2 / VISCOSITY;
export const CUBES = 3.0;
export const CORONARY = 2.39;
export const SQUARES = 2.0;
export const FLOW_ML_MIN = [1.0, 5.0] as const;
export const SHARE = [0.2, 0.8] as const;
export const WIDTH_MM = [0.2, 2.5] as const;
export const NEAR = 0.015;
export const ML_MIN = 1e-6 / 60;
export const UW_CM = 1e4;
export const HALVINGS = 200;
export const ROUNDING = 1e-12;

/** The engine's `Setup`: the trunk's flow, mL/min, the upper branch's share of it, the three widths, mm. */
export interface Setup {
  flow_ml_min: number;
  share: number;
  trunk_mm: number;
  upper_mm: number;
  lower_mm: number;
}

/** The engine's `Vessel`. */
export interface Vessel {
  width_mm: number;
  best_mm: number;
  way: "narrow" | "wide" | "best";
  push_uw: number;
  keep_uw: number;
  cost_uw: number;
  least_uw: number;
  drag_pa: number;
  speed_mm_s: number;
  drop_pa: number;
  drop_times: number;
}

/** The engine's `VesselsFigures`. */
export interface VesselsFigures {
  trunk: Vessel;
  upper: Vessel;
  lower: Vessel;
  extra: number;
  exponent: number | null;
}

const within = (x: number, [lowest, highest]: readonly [number, number]) => x >= lowest && x <= highest;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.flow_ml_min, FLOW_ML_MIN)) throw new Error("the trunk carries 1 to 5 mL a minute");
  if (!within(s.share, SHARE)) throw new Error("the upper branch takes 20 to 80 % of the flow");
  for (const width of [s.trunk_mm, s.upper_mm, s.lower_mm]) {
    if (!within(width, WIDTH_MM)) throw new Error("a vessel is 0.2 to 2.5 mm wide");
  }
}

function bestMm(flowMlMin: number): number {
  const flow = flowMlMin * ML_MIN;
  return 2000 * (((4 * flow) / Math.PI) * Math.sqrt(VISCOSITY / UPKEEP_W_M3)) ** (1 / 3);
}

function costs(flowMlMin: number, widthMm: number): [number, number] {
  const flow = flowMlMin * ML_MIN;
  const r = widthMm / 2000;
  const push = (8 * VISCOSITY * flow ** 2) / (Math.PI * r ** 4);
  return [push * UW_CM, UPKEEP_W_M3 * Math.PI * r ** 2 * UW_CM];
}

export function vessel(flowMlMin: number, widthMm: number): Vessel {
  const flow = flowMlMin * ML_MIN;
  const r = widthMm / 2000;
  const best = bestMm(flowMlMin);
  const [push, keep] = costs(flowMlMin, widthMm);
  const [leastPush, leastKeep] = costs(flowMlMin, best);
  const off = widthMm / best - 1;
  return {
    width_mm: widthMm,
    best_mm: best,
    way: Math.abs(off) <= NEAR ? "best" : off > 0 ? "wide" : "narrow",
    push_uw: push,
    keep_uw: keep,
    cost_uw: push + keep,
    least_uw: leastPush + leastKeep,
    drag_pa: (4 * VISCOSITY * flow) / (Math.PI * r ** 3),
    speed_mm_s: (1000 * flow) / (Math.PI * r ** 2),
    drop_pa: (8 * VISCOSITY * flow) / (Math.PI * r ** 4) / 100,
    drop_times: (best / widthMm) ** 4,
  };
}

function exponent(trunkMm: number, upperMm: number, lowerMm: number): number | null {
  if (Math.max(upperMm, lowerMm) >= trunkMm) return null;
  const a = upperMm / trunkMm;
  const b = lowerMm / trunkMm;
  let low = 0;
  let high = 1;
  while (a ** high + b ** high > 1) high *= 2;
  for (let i = 0; i < HALVINGS; i += 1) {
    const mid = (low + high) / 2;
    if (a ** mid + b ** mid > 1) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

export function byRule(s: Setup, x: number): Setup {
  const trunk = bestMm(s.flow_ml_min);
  return {
    ...s,
    trunk_mm: trunk,
    upper_mm: trunk * s.share ** (1 / x),
    lower_mm: trunk * (1 - s.share) ** (1 / x),
  };
}

export function figures(s: Setup): VesselsFigures {
  checkSetup(s);
  const trunk = vessel(s.flow_ml_min, s.trunk_mm);
  const upper = vessel(s.flow_ml_min * s.share, s.upper_mm);
  const lower = vessel(s.flow_ml_min * (1 - s.share), s.lower_mm);
  const cost = trunk.cost_uw + upper.cost_uw + lower.cost_uw;
  const least = trunk.least_uw + upper.least_uw + lower.least_uw;
  const extra = cost / least - 1;
  return {
    trunk,
    upper,
    lower,
    extra: extra > ROUNDING ? extra : 0,
    exponent: exponent(s.trunk_mm, s.upper_mm, s.lower_mm),
  };
}
