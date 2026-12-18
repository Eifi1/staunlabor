/**
 * The tablecloth trick, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tablecloth.py` — the friction's push
 * on the cloth and the table's brake, when the cloth's far edge passes under
 * the dish, how far it slides, the slowest pulls at which it leaves the cloth,
 * stays on the table or moves less than 2 cm, whether an edge lifts, its whole
 * course phase by phase and where it is at any moment — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader pulls the cloth and moves the sliders, and the drawing,
 * the speeds' chart and the figures follow at once, frame by frame. Closed
 * forms, no time steps. Not ported: the page's start, which comes with the
 * defaults. A change to the model is made in Python first.
 */

export const G = 9.80665;
export const TARGET_M = 0.02;
export const DROP_M = 0.75;
export const HAIR = 1e-12;
export const SPEED_M_S: readonly [number, number] = [0.1, 20.0];
export const MU: readonly [number, number] = [0.02, 1.0];
export const LENGTH_M: readonly [number, number] = [0.02, 1.5];

/** The engine's `Dish`: its mass, its foot's half width, its centre of mass's height. */
export interface Dish {
  mass_kg: number;
  base_m: number;
  height_m: number;
}

export type DishName = "plate" | "glass" | "bottle";

export const DISHES: Record<DishName, Dish> = {
  plate: { mass_kg: 0.6, base_m: 0.09, height_m: 0.012 },
  glass: { mass_kg: 0.45, base_m: 0.032, height_m: 0.05 },
  bottle: { mass_kg: 1.25, base_m: 0.037, height_m: 0.11 },
};

/** The engine's `Tablecloth`: the pull, both frictions, the cloth's far edge and the table's edge, the dish. */
export interface Tablecloth {
  speed_m_s: number;
  cloth_mu: number;
  table_mu: number;
  behind_m: number;
  edge_m: number;
  dish: DishName;
}

/** The engine's `Course`. */
export interface Course {
  leave_s: number | null;
  off_m: number | null;
  off_m_s: number | null;
  catch_s: number | null;
  slip_s: number;
  slip_m_s: number;
  edge_s: number | null;
  edge_m_s: number | null;
  stop_s: number | null;
  rest_m: number | null;
  floor_s: number | null;
  floor_m: number | null;
  gone_s: number;
}

export type Phase = "cloth" | "riding" | "table" | "rest" | "falling" | "floor";

/** The engine's `Moment`. */
export interface Moment {
  cloth_m: number;
  dish_m: number;
  dish_m_s: number;
  drop_m: number;
  phase: Phase;
}

/** The engine's `TableclothFigures`. */
export interface TableclothFigures {
  slip_s: number;
  impulse_n_s: number;
  off_m_s: number | null;
  slide_m: number | null;
  moved_m: number | null;
  falls: boolean;
  rides: boolean;
  leave_m_s: number;
  stay_m_s: number;
  target_m_s: number;
  lift_mu: number;
  lifts_cloth: boolean;
  lifts_table: boolean;
}

const within = (x: number, [lo, hi]: readonly [number, number]) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Tablecloth.__post_init__`: the same bounds, the same refusals. */
export function checkTablecloth(tc: Tablecloth): void {
  if (!within(tc.speed_m_s, SPEED_M_S)) {
    throw new Error(`the cloth is pulled at ${SPEED_M_S[0]} to ${SPEED_M_S[1]} m/s`);
  }
  if (!(within(tc.cloth_mu, MU) && within(tc.table_mu, MU))) {
    throw new Error(`a friction coefficient is ${MU[0]} to ${MU[1]}`);
  }
  if (!(within(tc.behind_m, LENGTH_M) && within(tc.edge_m, LENGTH_M))) {
    throw new Error(`the cloth's edge and the table's are ${LENGTH_M[0]} to ${LENGTH_M[1]} m away`);
  }
  if (!(tc.dish in DISHES)) throw new Error(`a dish is one of ${Object.keys(DISHES).join(", ")}`);
}

export const clothAccel = (tc: Tablecloth) => tc.cloth_mu * G;
export const tableDecel = (tc: Tablecloth) => tc.table_mu * G;

/** `√(2·μ_D·g·L)`: the slowest pull the dish leaves the cloth at. */
export function leaveSpeedMS(tc: Tablecloth): number {
  return Math.sqrt(2 * clothAccel(tc) * tc.behind_m);
}

/** `t₁`: when the cloth's far edge passes under the dish; null where it rides along first. */
export function leaveS(tc: Tablecloth): number | null {
  const v = tc.speed_m_s;
  const under = v * v - 2 * clothAccel(tc) * tc.behind_m;
  // A hair below naught counts as naught, as in the engine.
  if (under < -HAIR * v * v) return null;
  return (2 * tc.behind_m) / (v + Math.sqrt(Math.max(0, under)));
}

/** How far the dish slides in all on a table long enough; null where it rides along. */
export function slideM(tc: Tablecloth): number | null {
  const t1 = leaveS(tc);
  if (t1 === null) return null;
  const u = clothAccel(tc) * t1;
  return ((u * u) / (2 * G)) * (1 / tc.cloth_mu + 1 / tc.table_mu);
}

/** The slowest pull that leaves the dish at most `moved` from where it stood. */
export function speedForMS(tc: Tablecloth, moved: number): number {
  if (!(Number.isFinite(moved) && moved > 0)) throw new Error("a slide is more than naught");
  const a = clothAccel(tc);
  const k = 1 + tc.cloth_mu / tc.table_mu;
  if (moved >= k * tc.behind_m) return leaveSpeedMS(tc);
  const t = Math.sqrt((2 * moved) / (a * k));
  return tc.behind_m / t + (a * t) / 2;
}

/** Whether friction `mu` at the foot lifts the dish's edge: `μ·h > r`. */
export function lifts(dish: Dish, mu: number): boolean {
  return mu * dish.height_m > dish.base_m;
}

type Parts = Partial<Course>;

/** After the dish leaves the cloth at `t1`: its stop, or the table's edge. */
function onTable(tc: Tablecloth, t1: number): Parts {
  const a1 = clothAccel(tc);
  const a2 = tableDecel(tc);
  const room = tc.edge_m;
  const u = a1 * t1;
  const x1 = (a1 * t1 * t1) / 2;
  const out: Parts = { leave_s: t1, off_m: x1, off_m_s: u, slip_s: t1, slip_m_s: u };
  if (x1 + (u * u) / (2 * a2) > room * (1 + HAIR)) {
    const tau = (2 * (room - x1)) / (u + Math.sqrt(Math.max(0, u * u - 2 * a2 * (room - x1))));
    return { ...out, edge_s: t1 + tau, edge_m_s: u - a2 * tau };
  }
  return { ...out, stop_s: t1 + u / a2, rest_m: x1 + (u * u) / (2 * a2) };
}

/** The dish's whole way, phase by phase; the table checked first, as the
 *  engine checks it when it is made (`figures` and `at` ask here too). */
export function course(tc: Tablecloth): Course {
  checkTablecloth(tc);
  const a1 = clothAccel(tc);
  const v = tc.speed_m_s;
  const room = tc.edge_m;
  const t1 = leaveS(tc);
  const end = t1 !== null ? t1 : v / a1;
  const reach = Math.sqrt((2 * room) / a1);
  let out: Parts;
  if (reach < end) {
    out = { slip_s: reach, slip_m_s: a1 * reach, edge_s: reach, edge_m_s: a1 * reach };
  } else if (t1 === null) {
    const caught = (v * v) / (2 * a1);
    out = { catch_s: end, slip_s: end, slip_m_s: v, edge_s: end + (room - caught) / v, edge_m_s: v };
  } else {
    out = onTable(tc, t1);
  }
  if (out.edge_s != null && out.edge_m_s != null) {
    const fall = Math.sqrt((2 * DROP_M) / G);
    out = { ...out, floor_s: out.edge_s + fall, floor_m: out.edge_m_s * fall };
  }
  return {
    leave_s: out.leave_s ?? null,
    off_m: out.off_m ?? null,
    off_m_s: out.off_m_s ?? null,
    catch_s: out.catch_s ?? null,
    slip_s: out.slip_s ?? 0,
    slip_m_s: out.slip_m_s ?? 0,
    edge_s: out.edge_s ?? null,
    edge_m_s: out.edge_m_s ?? null,
    stop_s: out.stop_s ?? null,
    rest_m: out.rest_m ?? null,
    floor_s: out.floor_s ?? null,
    floor_m: out.floor_m ?? null,
    gone_s: (tc.behind_m + tc.edge_m) / v,
  };
}

/** Over the table's edge: falling freely, then on the floor. */
function offEdge(tc: Tablecloth, c: Course, time: number): Moment {
  const w = c.edge_m_s ?? 0;
  const fall = Math.min(time - (c.edge_s ?? 0), Math.sqrt((2 * DROP_M) / G));
  const phase: Phase = c.floor_s !== null && time >= c.floor_s ? "floor" : "falling";
  return {
    cloth_m: tc.speed_m_s * time,
    dish_m: tc.edge_m + w * fall,
    dish_m_s: w,
    drop_m: (G * fall * fall) / 2,
    phase,
  };
}

/** Where the cloth and the dish are `time` seconds after the pull began; `c` the
 *  course, if already at hand (an animation asks every frame). */
export function at(tc: Tablecloth, time: number, c: Course = course(tc)): Moment {
  if (!(Number.isFinite(time) && time >= 0)) throw new Error("a moment is at or after the pull's start");
  const a1 = clothAccel(tc);
  const a2 = tableDecel(tc);
  const v = tc.speed_m_s;
  const cloth = v * time;
  const still = (dish: number, speed: number, phase: Phase): Moment => ({
    cloth_m: cloth,
    dish_m: dish,
    dish_m_s: speed,
    drop_m: 0,
    phase,
  });
  if (c.edge_s !== null && time >= c.edge_s) return offEdge(tc, c, time);
  if (time <= c.slip_s) return still((a1 * time * time) / 2, a1 * time, "cloth");
  if (c.catch_s !== null) return still((v * v) / (2 * a1) + v * (time - c.catch_s), v, "riding");
  if (c.stop_s !== null && time >= c.stop_s) return still(c.rest_m ?? 0, 0, "rest");
  const tau = time - c.slip_s;
  const u = c.off_m_s ?? 0;
  return still((c.off_m ?? 0) + u * tau - (a2 * tau * tau) / 2, u - a2 * tau, "table");
}

/** The page's numbers for the table `tc`. */
export function figures(tc: Tablecloth): TableclothFigures {
  const c = course(tc);
  const dish = DISHES[tc.dish];
  return {
    slip_s: c.slip_s,
    impulse_n_s: dish.mass_kg * c.slip_m_s,
    off_m_s: c.off_m_s,
    slide_m: slideM(tc),
    moved_m: c.rest_m,
    falls: c.edge_s !== null,
    rides: c.catch_s !== null,
    leave_m_s: leaveSpeedMS(tc),
    stay_m_s: speedForMS(tc, tc.edge_m),
    target_m_s: speedForMS(tc, TARGET_M),
    lift_mu: dish.base_m / dish.height_m,
    lifts_cloth: lifts(dish, tc.cloth_mu),
    lifts_table: c.leave_s !== null && lifts(dish, tc.table_mu),
  };
}
