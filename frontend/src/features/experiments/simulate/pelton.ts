/**
 * Half as fast as the jet, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pelton_wheel.py` — the jet's speed and water from the head, the push on a bucket
 * that turns it, what the wheel catches, the water takes along and friction eats, and the wheel's size — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawings, the chart and the preview ask anew at every slider's step and every frame. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

const WATER_KG_M3 = 1000;
const G0 = 9.80665;

export const SPEEDS_PCT: readonly [number, number] = [0, 100];
export const TURNS_DEG: readonly [number, number] = [90, 180];
export const KEPT_PCT: readonly [number, number] = [70, 100];
export const HEADS_M: readonly [number, number] = [50, 1900];
export const JETS_MM: readonly [number, number] = [20, 200];

export const BEST_PCT = 50;
export const PRACTICE_PCT = 46;
const GRID_RPM = 428.6;

/** The engine's `Wheel`: the buckets' speed, how far they turn the water and what it keeps, the head, the jet's width. */
export interface Wheel {
  speed_pct: number;
  turn_deg: number;
  kept_pct: number;
  head_m: number;
  jet_mm: number;
}

/** The engine's `WheelFigures`. */
export interface WheelFigures {
  jet_m_s: number;
  bucket_m_s: number;
  flow_m3_s: number;
  force_n: number;
  jet_w: number;
  power_w: number;
  caught: number;
  left: number;
  rubbed: number;
  along_m_s: number;
  across_m_s: number;
  leaves_m_s: number;
  best: number;
  free_ratio: number | null;
  circle_m: number;
}

/** The engine's `Wheel.__post_init__`: the same bounds, the same refusals. */
function checkWheel(wheel: Wheel): void {
  const bounded: [string, number, readonly [number, number]][] = [
    ["buckets' speed, %,", wheel.speed_pct, SPEEDS_PCT],
    ["turn, degrees,", wheel.turn_deg, TURNS_DEG],
    ["speed kept, %,", wheel.kept_pct, KEPT_PCT],
    ["head, m,", wheel.head_m, HEADS_M],
    ["jet, mm,", wheel.jet_mm, JETS_MM],
  ];
  for (const [name, value, [low, high]] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`the ${name} is ${low} to ${high}`);
  }
}

const radians = (deg: number) => (deg * Math.PI) / 180;

function caught(wheel: Wheel): number {
  const x = wheel.speed_pct / 100;
  return 2 * x * (1 - x) * (1 - (wheel.kept_pct / 100) * Math.cos(radians(wheel.turn_deg)));
}

export function figures(wheel: Wheel): WheelFigures {
  checkWheel(wheel);
  const x = wheel.speed_pct / 100;
  const kept = wheel.kept_pct / 100;
  const turn = radians(wheel.turn_deg);
  const jet = Math.sqrt(2 * G0 * wheel.head_m);
  const bucket = x * jet;
  const flow = (jet * Math.PI * (wheel.jet_mm / 1000) ** 2) / 4;
  const meets = jet - bucket;
  const along = bucket + kept * meets * Math.cos(turn);
  const across = kept * meets * Math.sin(turn);
  const leaves = Math.hypot(along, across);
  const force = WATER_KG_M3 * flow * meets * (1 - kept * Math.cos(turn));
  return {
    jet_m_s: jet,
    bucket_m_s: bucket,
    flow_m3_s: flow,
    force_n: force,
    jet_w: (WATER_KG_M3 * flow * jet ** 2) / 2,
    power_w: force * bucket,
    caught: caught(wheel),
    left: (leaves / jet) ** 2,
    rubbed: (1 - kept ** 2) * (1 - x) ** 2,
    along_m_s: along,
    across_m_s: across,
    leaves_m_s: leaves,
    best: caught({ ...wheel, speed_pct: BEST_PCT }),
    free_ratio: x === 0 ? null : 1 / x,
    circle_m: (((60 * PRACTICE_PCT) / 100) * jet) / (Math.PI * GRID_RPM),
  };
}
