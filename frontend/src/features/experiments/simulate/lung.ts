/**
 * Half a tennis court in the chest, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/branching_lung.py` — the tree's tubes
 * by generation, Weibel's table beside them, what a shrink factor costs, the
 * walls of the alveoli's air in so many pieces, where oxygen overtakes the
 * stream, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader divides the tube and turns the shrink factor, and the
 * tree, the court and the chart follow at once. Closed forms and sums over 24
 * generations, no time loop. Not ported: the alveoli of Weibel's table, which
 * only the tests count. A change to the model is made in Python first.
 */

const TRACHEA_CM = 1.8;
const TRACHEA_LONG_CM = 12.0;
const LONG = 3.0;
export const CHEAPEST = 2 ** (-1 / 3);
export const MOST_DEPTH = 23;
const ALVEOLI = 480e6;
const ALVEOLUS_UM3 = 4.2e6;
export const SACS_L = ALVEOLI * ALVEOLUS_UM3 * 1e-15;
export const PER_END = ALVEOLI / 2 ** MOST_DEPTH;
export const MEASURED_M2 = 130.0;
export const LUNG_L = 4.34;
export const COURT_M = [23.77, 10.97] as const;
const SPREAD_CM2_S = 0.21;
export const REST_ML_S = 250.0;

/** Weibel's table: each generation's tube across and along, mm. */
export const TABLE_MM = [
  [18.0, 120.0],
  [12.21, 47.8],
  [8.3, 19.1],
  [5.6, 7.6],
  [4.5, 12.7],
  [3.5, 10.7],
  [2.8, 9.0],
  [2.3, 7.6],
  [1.9, 6.4],
  [1.5, 5.4],
  [1.3, 4.6],
  [1.1, 3.9],
  [1.0, 3.3],
  [0.8, 2.7],
  [0.7, 2.3],
  [0.7, 2.0],
  [0.6, 1.7],
  [0.543, 1.4],
  [0.504, 1.2],
  [0.474, 1.0],
  [0.451, 0.8],
  [0.434, 0.7],
  [0.424, 0.6],
  [0.419, 0.5],
] as const;

/** The engine's `Lung`: the shrink factor, the divisions, whether the ends are alveoli, the air's flow. */
export interface Lung {
  shrink: number;
  depth: number;
  alveoli: boolean;
  flow_ml_s: number;
}

/** The engine's `Tube`: one generation, its tubes' number and size and what all of them come to. */
export interface Tube {
  count: number;
  across_cm: number;
  long_cm: number;
  section_cm2: number;
  wall_cm2: number;
  holds_ml: number;
  speed_cm_s: number;
  peclet: number;
}

/** The engine's `LungFigures`. */
export interface LungFigures {
  ends: number;
  pieces: number;
  piece_mm: number;
  surface_m2: number;
  court: number;
  tubes_l: number;
  tubes_m2: number;
  fits: boolean;
  last_mm: number;
  last_mm_s: number;
  table_mm_s: number;
  last_peclet: number;
  cost: number;
  turn: number | null;
  table_turn: number | null;
}

/** The engine's `Lung.__post_init__`: the same bounds, the same refusals. */
function checkLung(lung: Lung): void {
  if (!(lung.shrink >= 0.65 && lung.shrink <= 0.9)) {
    throw new Error("a tube is 0.65 to 0.9 times as wide as the one before");
  }
  if (!(Number.isInteger(lung.depth) && lung.depth >= 1 && lung.depth <= MOST_DEPTH)) {
    throw new Error(`the tube divides 1 to ${MOST_DEPTH} whole times`);
  }
  if (!(lung.flow_ml_s >= 50 && lung.flow_ml_s <= 5000)) throw new Error("the air runs at 50 to 5000 mL/s");
}

function tubeOf(z: number, across: number, long: number, flow: number): Tube {
  const count = 2 ** z;
  const section = (count * Math.PI * across ** 2) / 4;
  const speed = flow / section;
  return {
    count,
    across_cm: across,
    long_cm: long,
    section_cm2: section,
    wall_cm2: count * Math.PI * across * long,
    holds_ml: section * long,
    speed_cm_s: speed,
    peclet: (long * speed) / SPREAD_CM2_S,
  };
}

/** The generations of the tree or the table, the windpipe first. */
const generations = (last: number) => Array.from({ length: last + 1 }, (_, z) => z);

/** Generation `z` of the model's tree. */
export function tube(lung: Lung, z: number): Tube {
  const across = TRACHEA_CM * lung.shrink ** z;
  return tubeOf(z, across, z === 0 ? TRACHEA_LONG_CM : LONG * across, lung.flow_ml_s);
}

/** Generation `z` of Weibel's table, with the same air through it. */
export function tableTube(z: number, flow: number): Tube {
  const [across, long] = TABLE_MM[z];
  return tubeOf(z, across / 10, long / 10, flow);
}

/** What two equal daughters of a cheapest tube cost against the least they can. */
export function branchCost(shrink: number): number {
  const cost = (h: number) => 2 * (0.25 / h ** 4 + 2 * h ** 2);
  return cost(shrink) / cost(CHEAPEST);
}

/** The walls of the alveoli's air in `pieces` equal balls, m². */
export function surfaceM2(pieces: number): number {
  return (36 * Math.PI) ** (1 / 3) * (SACS_L / 1000) ** (2 / 3) * pieces ** (1 / 3);
}

export function figures(lung: Lung): LungFigures {
  checkLung(lung);
  const tubes = generations(lung.depth).map((z) => tube(lung, z));
  const last = tubes[tubes.length - 1];
  const pieces = last.count * (lung.alveoli ? PER_END : 1);
  const surface = surfaceM2(pieces);
  const holds = tubes.reduce((sum, g) => sum + g.holds_ml, 0) / 1000;
  const slow = (g: Tube) => g.peclet < 1;
  const turn = tubes.findIndex(slow);
  const tableTurn = generations(MOST_DEPTH).findIndex((z) => slow(tableTube(z, lung.flow_ml_s)));
  return {
    ends: last.count,
    pieces,
    piece_mm: ((6 * SACS_L * 1e6) / pieces / Math.PI) ** (1 / 3),
    surface_m2: surface,
    court: surface / (COURT_M[0] * COURT_M[1]),
    tubes_l: holds,
    tubes_m2: tubes.reduce((sum, g) => sum + g.wall_cm2, 0) / 1e4,
    fits: holds + SACS_L <= LUNG_L,
    last_mm: last.across_cm * 10,
    last_mm_s: last.speed_cm_s * 10,
    table_mm_s: tableTube(lung.depth, lung.flow_ml_s).speed_cm_s * 10,
    last_peclet: last.peclet,
    cost: branchCost(lung.shrink),
    turn: turn < 0 ? null : turn,
    table_turn: tableTurn < 0 ? null : tableTurn,
  };
}
