/**
 * The hydraulic press (the page `press`), in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hydraulic_press.py` — the pressure the
 * load asks for, the push on the narrow piston, the lift of a stroke with what
 * the oil and the air take of it, the push along a stroke, the finger's work and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor pumps and moves the sliders, and the drawing follows
 * the piston at once. Closed forms, no time loop. Not ported: the exhibit's
 * press, which the page takes from the defaults. A change to the model is made
 * in Python first.
 */

export const G0 = 9.80665;
export const AIR_PA = 101_325.0;
export const KPSI_PA = (1000 * 0.45359237 * G0) / 0.0254 ** 2;
export const GIVE_PER_KPSI = 0.0045;
export const BULK_PA = KPSI_PA / GIVE_PER_KPSI;
export const MOST_PA = 4 * KPSI_PA;
export const TOP_M = 0.2;
export const MOST_STROKES = 1_000_000;

/** The engine's `Press`: both pistons across, the stroke, the load, the air in the pump in millilitres. */
export interface Press {
  narrow_m: number;
  wide_m: number;
  stroke_m: number;
  load_kg: number;
  air_ml: number;
}

/** The engine's `PressFigures`. */
export interface PressFigures {
  ratio: number;
  pressure_pa: number;
  force_n: number;
  force_kg: number;
  weight_n: number;
  stroke_ml: number;
  lost_ml: number;
  lost_share: number;
  give: number;
  lift_m: number;
  lifts: boolean;
  end_push_n: number;
  height_m: number;
  path_m: number;
  top_strokes: number | null;
  top_path_m: number | null;
  down_j: number;
  gain_j: number;
}

const circle = (diameter: number) => (Math.PI * diameter ** 2) / 4;
const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Press.__post_init__`: the same bounds, the same refusals. */
function checkPress(p: Press): void {
  if (!within(p.narrow_m, 0.002, 0.1)) throw new Error("the pump's piston is 2 mm to 10 cm wide");
  if (!within(p.wide_m, p.narrow_m, 1)) {
    throw new Error("the lift's piston is as wide as the pump's or wider, to 1 m");
  }
  if (!within(p.stroke_m, 0.01, 1)) throw new Error("a stroke is 1 cm to 1 m");
  if (!within(p.load_kg, 1, 100_000)) throw new Error("the load is 1 kg to 100 t");
  if (!within(p.air_ml, 0, 1000)) throw new Error("the air is naught to a litre");
  if ((p.load_kg * G0) / circle(p.wide_m) > MOST_PA) throw new Error("the oil's give is known up to 4000 psi");
}

const ratio = (p: Press) => (p.wide_m / p.narrow_m) ** 2;
const pressurePa = (p: Press) => (p.load_kg * G0) / circle(p.wide_m);
const forceN = (p: Press) => pressurePa(p) * circle(p.narrow_m);
const strokeMl = (p: Press) => circle(p.narrow_m) * p.stroke_m * 1e6;

function lostMl(p: Press): number {
  const over = pressurePa(p);
  return Math.min(strokeMl(p), (p.air_ml * over) / (AIR_PA + over));
}

const give = (p: Press) => pressurePa(p) / BULK_PA;
const liftM = (p: Press) => ((strokeMl(p) - lostMl(p)) * 1e-6 * (1 - give(p))) / circle(p.wide_m);

function strokesToTop(p: Press): number | null {
  const lift = liftM(p);
  if (lift <= 0 || TOP_M / lift > MOST_STROKES) return null;
  const n = Math.ceil(TOP_M / lift);
  return (n - 1) * lift >= TOP_M ? n - 1 : n;
}

/** The engine's `bubble_ml`: the air's volume with the narrow piston `downM` down. */
export function bubbleMl(p: Press, downM: number): number {
  if (!within(downM, 0, p.stroke_m)) throw new Error("the piston is between the top and the bottom of its stroke");
  return p.air_ml - Math.min(circle(p.narrow_m) * downM * 1e6, lostMl(p));
}

/** The engine's `push_n`: the push on the narrow piston on its way down. */
export function pushN(p: Press, downM: number): number {
  const air = bubbleMl(p, downM);
  if (p.air_ml === 0) return downM > 0 ? forceN(p) : 0;
  return Math.min(forceN(p), AIR_PA * (p.air_ml / air - 1) * circle(p.narrow_m));
}

function downJ(p: Press): number {
  let intoAir = 0;
  if (p.air_ml > 0) {
    const left = bubbleMl(p, p.stroke_m);
    intoAir = AIR_PA * (p.air_ml * Math.log(p.air_ml / left) - (p.air_ml - left));
  }
  return (intoAir + pressurePa(p) * (strokeMl(p) - lostMl(p))) * 1e-6;
}

export function figures(p: Press, strokes: number): PressFigures {
  checkPress(p);
  if (!Number.isInteger(strokes) || strokes < 0 || strokes > MOST_STROKES) {
    throw new Error(`naught to ${MOST_STROKES} whole strokes`);
  }
  const lift = liftM(p);
  const top = strokesToTop(p);
  return {
    ratio: ratio(p),
    pressure_pa: pressurePa(p),
    force_n: forceN(p),
    force_kg: forceN(p) / G0,
    weight_n: p.load_kg * G0,
    stroke_ml: strokeMl(p),
    lost_ml: lostMl(p),
    lost_share: lostMl(p) / strokeMl(p),
    give: give(p),
    lift_m: lift,
    lifts: lift > 0,
    end_push_n: pushN(p, p.stroke_m),
    height_m: Math.min(TOP_M, strokes * lift),
    path_m: strokes * p.stroke_m,
    top_strokes: top,
    top_path_m: top === null ? null : top * p.stroke_m,
    down_j: downJ(p),
    gain_j: p.load_kg * G0 * lift,
  };
}
