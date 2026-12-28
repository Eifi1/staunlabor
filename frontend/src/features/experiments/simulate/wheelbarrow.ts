/**
 * The wheelbarrow, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/wheelbarrow_lever.py` — what the hands
 * carry and what the wheel, on level ground and at a kerb, pushing or pulling, and the load's best place — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the load, and the arrows follow at once. A closed form, no time loop. A change to the model is made in
 * Python first.
 */

export type Way = "level" | "push" | "pull";

const G = 9.80665;

/** The sense in which the level force at the handles turns the barrow about the axle. */
const TURNS: Record<Way, number> = { level: 0, push: 1, pull: -1 };

/** The engine's `Barrow`: the mass, its centre of gravity and the hands behind the axle, the wheel, the handles, the kerb, the way. */
export interface Barrow {
  total_kg: number;
  load_m: number;
  hands_m: number;
  wheel_m: number;
  handle_m: number;
  kerb_m: number;
  way: Way;
}

/** The engine's `BarrowFigures`. */
export interface BarrowFigures {
  weight_n: number;
  up_n: number;
  along_n: number;
  hand_n: number;
  wheel_n: number;
  lean_deg: number;
  best_m: number;
  best_n: number;
}

const BOUNDS = {
  total_kg: [1, 300],
  load_m: [0, 0.9],
  hands_m: [1, 2],
  wheel_m: [0.1, 0.4],
  handle_m: [0.1, 1],
  kerb_m: [0, 0.2],
} as const;

/** The engine's refusals. */
function checkBarrow(barrow: Barrow): void {
  for (const name of ["total_kg", "load_m", "hands_m", "wheel_m", "handle_m", "kerb_m"] as const) {
    const [least, most] = BOUNDS[name];
    if (!(barrow[name] >= least && barrow[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (!Object.hasOwn(TURNS, barrow.way)) throw new Error("the barrow goes one of these ways: level, push, pull");
  if (barrow.kerb_m > barrow.wheel_m / 2 + 1e-9) throw new Error("the kerb must be at most half the wheel's radius");
}

/** The hands' upward and level force with the centre of gravity at `loadM`. */
function hands(barrow: Barrow, loadM: number, tan: number): [number, number] {
  const weight = barrow.total_kg * G;
  const lever = TURNS[barrow.way] * (barrow.handle_m - barrow.wheel_m) * tan;
  if (barrow.hands_m - lever <= 0) {
    throw new Error("no push at handles so high and so near brings the wheel over this kerb");
  }
  const up = (weight * (loadM - lever)) / (barrow.hands_m - lever);
  return [up, (weight - up) * tan];
}

/** The page's numbers for `barrow`. */
export function figures(barrow: Barrow): BarrowFigures {
  checkBarrow(barrow);
  const r = barrow.wheel_m;
  const h = barrow.way === "level" ? 0 : barrow.kerb_m;
  const tan = Math.sqrt(2 * r * h - h ** 2) / (r - h);
  const sin2 = 1 - (1 - h / r) ** 2;
  const weight = barrow.total_kg * G;
  const [up, along] = hands(barrow, barrow.load_m, tan);
  const lever = TURNS[barrow.way] * (barrow.handle_m - r) * tan;
  const [nearest, furthest] = BOUNDS.load_m;
  const best = Math.min(furthest, Math.max(nearest, lever + sin2 * (barrow.hands_m - lever)));
  const [bestUp, bestAlong] = hands(barrow, best, tan);
  return {
    weight_n: weight,
    up_n: up,
    along_n: along,
    hand_n: Math.sqrt(up ** 2 + along ** 2),
    wheel_n: (weight - up) * Math.sqrt(1 + tan ** 2),
    lean_deg: (Math.atan(tan) * 180) / Math.PI,
    best_m: best,
    best_n: Math.sqrt(bestUp ** 2 + bestAlong ** 2),
  };
}
