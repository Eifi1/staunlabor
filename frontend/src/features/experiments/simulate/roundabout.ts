/**
 * Jumping onto a roundabout, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/jump_on_roundabout.py` — the angular momentum before the jump, the rate after it and with the
 * child further in, the energy the landing costs, the walk's work and the push on the axle — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the child walks inwards, and the drawing follows at 60 frames a second. A closed form, no
 * time loop; the drawing's own clock is the page's. A change to the model is made in Python first.
 */

export type Way = "with" | "in" | "against";

/** Each way's share of the child's speed along the rim, counted with the turn. */
const ALONG: Record<Way, number> = { with: 1, in: 0, against: -1 };

/** The engine's `Ride`: the roundabout's mass, radius and turns a second, the child's mass and run, the way it jumps on. */
export interface Ride {
  disc_kg: number;
  radius_m: number;
  turns_s: number;
  child_kg: number;
  run_m_s: number;
  way: Way;
}

/** The engine's `RideFigures`. */
export interface RideFigures {
  disc_kg_m2: number;
  rim_kg_m2: number;
  disc_kg_m2_s: number;
  child_kg_m2_s: number;
  total_kg_m2_s: number;
  rim_m_s: number;
  along_m_s: number;
  landed_turns_s: number;
  now_turns_s: number;
  carried_kg_m2_s: number;
  lost_j: number;
  walked_j: number;
  axle_n_s: number;
}

const BOUNDS = {
  disc_kg: [20, 1000],
  radius_m: [0.5, 5],
  turns_s: [0, 2],
  child_kg: [1, 200],
  run_m_s: [0, 12],
} as const;

/** The engine's refusals. */
function checkRide(ride: Ride, place: number): void {
  for (const name of ["disc_kg", "radius_m", "turns_s", "child_kg", "run_m_s"] as const) {
    const [least, most] = BOUNDS[name];
    if (!(ride[name] >= least && ride[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (!Object.hasOwn(ALONG, ride.way)) throw new Error("the child jumps on one of these ways: with, in, against");
  if (!(place >= 0 && place <= 1)) throw new Error("the child stands from 0, the middle, to 1, the rim");
}

/** The page's numbers, the child standing at `place` afterwards: naught in the middle, one at the rim. */
export function figures(ride: Ride, place = 1): RideFigures {
  checkRide(ride, place);
  const r = ride.radius_m;
  const m = ride.child_kg;
  const disc = (ride.disc_kg * r ** 2) / 2;
  const rim = m * r ** 2;
  const before = 2 * Math.PI * ride.turns_s;
  const along = ride.run_m_s * ALONG[ride.way];
  const total = disc * before + m * r * along;
  const landed = total / (disc + rim);
  const here = rim * place ** 2;
  const now = total / (disc + here);
  const inward = ride.way === "in" ? ride.run_m_s : 0;
  const landedJ = ((disc + rim) * landed ** 2) / 2;
  return {
    disc_kg_m2: disc,
    rim_kg_m2: rim,
    disc_kg_m2_s: disc * before,
    child_kg_m2_s: m * r * along,
    total_kg_m2_s: total,
    rim_m_s: before * r,
    along_m_s: along,
    landed_turns_s: landed / (2 * Math.PI),
    now_turns_s: now / (2 * Math.PI),
    carried_kg_m2_s: here * now,
    lost_j: (((disc * rim) / (disc + rim)) * (before - along / r) ** 2) / 2 + (m * inward ** 2) / 2,
    walked_j: ((disc + here) * now ** 2) / 2 - landedJ,
    axle_n_s: m * Math.sqrt((landed * r - along) ** 2 + inward ** 2),
  };
}
