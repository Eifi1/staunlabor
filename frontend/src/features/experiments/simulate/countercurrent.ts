/**
 * Warm feet would be costly, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/counter_current.py` — the share that crosses over between
 * the vessels, the loop through leg and foot, and the blood's temperature along the way — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader turns the vein round and the leg changes colour at once. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

export const BODY_C = 40.0;
export const BLOOD_G_ML = 1.06;
export const BLOOD_J_G_K = 3.5;
export const FOOT_W_K = 0.4;
export const MEASURED_W = (0.42 * 4184) / 3600;

export const ARRANGEMENTS = ["apart", "same", "opposite"] as const;
export const CONTACT_W_K: readonly [number, number] = [0.0, 10.0];
export const FLOW_ML_MIN: readonly [number, number] = [1.0, 50.0];
export const GROUND_C: readonly [number, number] = [-10.0, 20.0];
export const STEPS = 60;

export type Arrangement = (typeof ARRANGEMENTS)[number];

/** The engine's `Leg`: how the vessels lie, W/K between them, ml of blood a minute, the ground in °C. */
export interface Leg {
  arrangement: Arrangement;
  contact_w_k: number;
  flow_ml_min: number;
  ground_c: number;
}

/** The engine's `LegFigures`. */
export interface LegFigures {
  stream_w_k: number;
  exchanged: number;
  given: number;
  arrives_c: number;
  leaves_c: number;
  returns_c: number;
  loss_w: number;
  apart_w: number;
  saved: number;
}

/** The engine's `Leg.__post_init__`: the same bounds, the same refusals. */
function check(leg: Leg): void {
  if (!ARRANGEMENTS.includes(leg.arrangement)) throw new Error(`the vessels lie one of ${ARRANGEMENTS.join(", ")}`);
  const bounds: [number, readonly [number, number], string][] = [
    [leg.contact_w_k, CONTACT_W_K, "W/K between the vessels"],
    [leg.flow_ml_min, FLOW_ML_MIN, "ml of blood a minute"],
    [leg.ground_c, GROUND_C, "°C under the feet"],
  ];
  for (const [value, [least, most], what] of bounds) {
    if (!(Number.isFinite(value) && value >= least && value <= most)) {
      throw new Error(`the leg has ${least} to ${most} ${what}`);
    }
  }
}

/** The share of the difference at the entrances that crosses over, for `units = k/C` and equal streams. */
function exchanged(arrangement: Arrangement, units: number): number {
  if (arrangement === "same") return -Math.expm1(-2 * units) / 2;
  return arrangement === "opposite" ? units / (1 + units) : 0;
}

export function figures(leg: Leg): LegFigures {
  check(leg);
  const stream = (BLOOD_G_ML * BLOOD_J_G_K * leg.flow_ml_min) / 60;
  const share = exchanged(leg.arrangement, leg.contact_w_k / stream);
  const given = -Math.expm1(-FOOT_W_K / stream);
  const above = BODY_C - leg.ground_c;
  const arrives = (1 - share) / (1 - share * (1 - given));
  const leaves = (1 - given) * arrives;
  const apart = stream * above * given;
  return {
    stream_w_k: stream,
    exchanged: share,
    given,
    arrives_c: leg.ground_c + above * arrives,
    leaves_c: leg.ground_c + above * leaves,
    returns_c: leg.ground_c + above * (leaves + share * (1 - leaves)),
    loss_w: apart * arrives,
    apart_w: apart,
    saved: 1 - arrives,
  };
}

/** The place from the body (0) to the foot (1), the artery's and the vein's °C there. */
type Place = [number, number, number];

export function profile(leg: Leg): Place[] {
  const f = figures(leg);
  const units = leg.contact_w_k / f.stream_w_k;
  return Array.from({ length: STEPS + 1 }, (_, i): Place => {
    const x = i / STEPS;
    if (leg.arrangement === "same") {
      const crossed = (BODY_C - f.leaves_c) * exchanged("same", units * x);
      return [x, BODY_C - crossed, f.leaves_c + crossed];
    }
    return [x, BODY_C + (f.arrives_c - BODY_C) * x, f.returns_c + (f.leaves_c - f.returns_c) * x];
  });
}
