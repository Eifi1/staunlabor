/**
 * How a switch notices that current is going astray, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/residual_current.py` — the two currents through the ring, what is missing, the time the device
 * may take and curve c1 — held to it by `simulate.test.ts`.
 *
 * Why here: the currents swing as one watches. A change to the model is made in Python first.
 */

export const VOLTS = 230.0;
export const HERTZ = 50.0;
export const LOAD_A = [0.0, 16.0] as const;
export const PATH_KOHM = [1.0, 100.0] as const;
export const RATED_MA = [10.0, 30.0, 100.0, 300.0] as const;
export const QUIET = 0.5;
export const LIMITS = [
  [5.0, 40.0],
  [2.0, 150.0],
  [1.0, 300.0],
] as const;
export const BREAKER_A = 16.0;
export const BREAKER_HOLDS = 1.13;
export const CURVE = [
  [10.0, 500.0],
  [100.0, 400.0],
  [200.0, 365.0],
  [350.0, 200.0],
  [500.0, 100.0],
  [1000.0, 50.0],
  [3000.0, 40.0],
] as const;

/** The engine's `Circuit`: the appliance's current, A, the other path's resistance, kΩ, the device's rating, mA, and where that
 *  path leads: past the ring to the ground, or from one wire to the other. */
export interface Circuit {
  load_a: number;
  path_kohm: number;
  rated_ma: number;
  path: "ground" | "wires";
}

/** The engine's `CircuitFigures`. */
export interface CircuitFigures {
  astray_ma: number;
  missing_ma: number;
  out_a: number;
  back_a: number;
  missing_pct: number;
  breaker_pct: number;
  answer: "must" | "may" | "not";
  limit_ms: number | null;
  curve_ms: number | null;
}

/** The engine's `Moment`. */
export interface Moment {
  out_a: number;
  back_a: number;
  missing_ma: number;
  on: boolean;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Circuit.__post_init__`: the same bounds, the same refusals. */
function checkCircuit(circuit: Circuit): void {
  if (!within(circuit.load_a, LOAD_A)) throw new Error("the appliance draws 0 to 16 A");
  if (!within(circuit.path_kohm, PATH_KOHM)) throw new Error("the path has 1 to 100 kΩ");
  if (!RATED_MA.some((ma) => ma === circuit.rated_ma)) {
    throw new Error("the device is rated at 10, 30, 100 or 300 mA");
  }
  if (circuit.path !== "ground" && circuit.path !== "wires") {
    throw new Error("the path leads to the ground or to the other wire");
  }
}

const limitMs = (missingMa: number, ratedMa: number): number | null =>
  LIMITS.find(([times]) => missingMa >= times * ratedMa)?.[1] ?? null;

function curveMs(currentMa: number): number | null {
  if (currentMa <= CURVE[CURVE.length - 1][1]) return null;
  const at = CURVE.findIndex(([, ma], k) => k > 0 && currentMa >= ma);
  const [[soon, more], [late, less]] = [CURVE[at - 1], CURVE[at]];
  return soon * (late / soon) ** (Math.log(more / currentMa) / Math.log(more / less));
}

export function figures(circuit: Circuit): CircuitFigures {
  checkCircuit(circuit);
  const astray = VOLTS / circuit.path_kohm;
  const missing = circuit.path === "ground" ? astray : 0;
  const out = circuit.load_a + astray / 1000;
  const limit = limitMs(missing, circuit.rated_ma);
  return {
    astray_ma: astray,
    missing_ma: missing,
    out_a: out,
    back_a: circuit.path === "ground" ? circuit.load_a : out,
    missing_pct: (100 * missing) / 1000 / out,
    breaker_pct: (100 * out) / (BREAKER_A * BREAKER_HOLDS),
    answer: limit !== null ? "must" : missing > QUIET * circuit.rated_ma ? "may" : "not",
    limit_ms: limit,
    curve_ms: curveMs(astray),
  };
}

/** The currents through the ring `ms` after the other path has closed; a device that must trip takes the longest time allowed. */
export function moment(circuit: Circuit, ms: number): Moment {
  if (!Number.isFinite(ms)) throw new Error("the time is a number");
  const f = figures(circuit);
  if (f.limit_ms !== null && ms >= f.limit_ms) return { out_a: 0, back_a: 0, missing_ma: 0, on: false };
  const swing = Math.SQRT2 * Math.sin((2 * Math.PI * HERTZ * ms) / 1000);
  if (ms < 0) return { out_a: swing * circuit.load_a, back_a: swing * circuit.load_a, missing_ma: 0, on: true };
  return { out_a: swing * f.out_a, back_a: swing * f.back_a, missing_ma: swing * f.missing_ma, on: true };
}
