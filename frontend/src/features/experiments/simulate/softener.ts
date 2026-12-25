/**
 * Lime swapped for salt, in the browser: a port of `backend/staunlabor/domain/experiments/ion_exchange.py`, held to it by
 * `simulate.test.ts`: the balance between beads and water, the column stepped slice by slice, a run of tap water, a run of
 * brine, the litres until hardness gets through, and the page's figures.
 *
 * Why here: the reader moves the sliders and scrubs through a run, and the column follows at once. A change to the model is
 * made in Python first.
 */

export const CAPACITY_EQ_L = 2;
export const PREFERENCE = 3;
export const EQ_PER_DEGREE = 2e-4;
export const SODIUM_G = 22.99;
export const SALT_G = 58.44;
export const CELLS = 40;
export const PARTS = 120;
export const RUN_FULL = 1.5;
export const THROUGH = 0.1;

/** The engine's `Softener`. */
export interface Softener {
  hardness_fh: number;
  resin_l: number;
  salt_g: number;
  brine_g_l: number;
}

/** The engine's `Course`: at every kept moment the share of lime in the water that leaves and in every slice of beads. */
export interface Course {
  litres: number;
  out: number[];
  beads: number[][];
}

/** The engine's `SoftenerFigures`. */
export interface SoftenerFigures {
  capacity_eq: number;
  full_l: number;
  soft_l: number;
  sodium_mg_l: number;
  least_salt_g: number;
  brine_l: number;
  freed: number;
  next_l: number;
  tap_liking: number;
  brine_liking: number;
}

/** Beads that all hold sodium, and beads that all hold lime. */
export const FRESH: readonly number[] = Array.from({ length: CELLS }, () => 0);
export const FULL: readonly number[] = Array.from({ length: CELLS }, () => 1);

const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && lo <= v && v <= hi;

/** The engine's `Softener.__post_init__`: the same bounds, the same refusals. */
function check(s: Softener): void {
  if (!within(s.hardness_fh, 5, 60)) throw new Error("the water has 5 to 60 French degrees");
  if (!within(s.resin_l, 0.2, 2)) throw new Error("the column holds 0.2 to 2 litres of beads");
  if (!within(s.salt_g, 10, 300)) throw new Error("a regeneration takes 10 to 300 g of salt");
  if (!within(s.brine_g_l, 2, 300)) throw new Error("a litre of brine holds 2 to 300 g of salt");
}

const share = (a: number) => (2 * a) / (2 * a + 1 + Math.sqrt(4 * a + 1));
const leaningOf = (conc: number) => (PREFERENCE * CAPACITY_EQ_L) / conc;

export function beadsShare(x: number, conc: number): number {
  return x >= 1 ? 1 : share((leaningOf(conc) * x) / (1 - x) ** 2);
}

export function waterShare(y: number, conc: number): number {
  return y >= 1 ? 1 : share(y / (1 - y) ** 2 / leaningOf(conc));
}

function pour(beads: readonly number[], inflow: number, conc: number, resinL: number, litres: number): Course {
  if (beads.length !== CELLS || !beads.every((y) => within(y, 0, 1))) {
    throw new Error(`a column is ${CELLS} slices, each with a share from 0 to 1`);
  }
  const leaning = leaningOf(conc);
  const part = (conc * litres) / PARTS / ((CAPACITY_EQ_L * resinL) / CELLS);
  const steps = Math.max(1, Math.ceil(part * Math.max(Math.sqrt(leaning), 1 / leaning)));
  const turn = part / steps;
  const now = [...beads];
  const out = [waterShare(now[CELLS - 1], conc)];
  const kept = [[...beads]];
  for (let p = 0; p < PARTS; p++) {
    let up = inflow;
    for (let k = 0; k < steps; k++) {
      up = inflow;
      for (let i = 0; i < CELLS; i++) {
        const x = waterShare(now[i], conc);
        now[i] = Math.min(1, Math.max(0, now[i] + turn * (up - x)));
        up = x;
      }
    }
    out.push(up);
    kept.push([...now]);
  }
  return { litres, out, beads: kept };
}

const tapEqL = (s: Softener) => EQ_PER_DEGREE * s.hardness_fh;
const fullL = (s: Softener) => (CAPACITY_EQ_L * s.resin_l) / tapEqL(s);

export function waterRun(s: Softener, beads: readonly number[]): Course {
  check(s);
  return pour(beads, 1, tapEqL(s), s.resin_l, RUN_FULL * fullL(s));
}

export function brineRun(s: Softener, beads: readonly number[]): Course {
  check(s);
  return pour(beads, 0, s.brine_g_l / SALT_G, s.resin_l, s.salt_g / s.brine_g_l);
}

export function softL(course: Course): number {
  const k = course.out.findIndex((x) => x >= THROUGH);
  if (k < 0) return course.litres;
  if (k === 0) return 0;
  const before = course.out[k - 1];
  const after = course.out[k];
  return (course.litres / PARTS) * (k - 1 + (THROUGH - before) / (after - before));
}

/** Lime's share of all places of a column. */
export const heldBy = (beads: readonly number[]) => beads.reduce((sum, y) => sum + y, 0) / CELLS;

export function figures(s: Softener): SoftenerFigures {
  check(s);
  const run = brineRun(s, FULL).beads;
  const after = run[run.length - 1];
  const capacity = CAPACITY_EQ_L * s.resin_l;
  return {
    capacity_eq: capacity,
    full_l: fullL(s),
    soft_l: softL(waterRun(s, FRESH)),
    sodium_mg_l: 1000 * SODIUM_G * tapEqL(s),
    least_salt_g: SALT_G * capacity,
    brine_l: s.salt_g / s.brine_g_l,
    freed: 1 - heldBy(after),
    next_l: softL(waterRun(s, after)),
    tap_liking: beadsShare(0.5, tapEqL(s)),
    brine_liking: beadsShare(0.5, s.brine_g_l / SALT_G),
  };
}
