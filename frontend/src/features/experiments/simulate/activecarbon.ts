/**
 * The filter of hollowed charcoal, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/activated_carbon.py` (the wall in the pores, the layer of dye on it, and Thomas's
 * solution for the water on its way down), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the pores' width and the drawings follow at once. Sums and one bisection, no time loop. A change
 * to the model is made in Python first.
 */

const AVOGADRO = 6.02214076e23;
const PORES_CM3_G = 0.587;
const SOLID_G_CM3 = 2.05;
const DYE_NM2 = 1.05;
const DYE_G_MOL = 319.85;
const AFFINITY_L_MG = 0.125;
const RATE_L_MG_MIN = 5e-5;
const FLOW_L_MIN = 0.5 / 60;
export const CLEAN_SHARE = 0.05;
const PITCH_M2 = 105 * 68;
export const SPAN = 1.6;
const HALVINGS = 50;

/** The six measured carbons: the surface, m²/g, and the dye it holds, mg/g. */
export const CARBONS: readonly (readonly [number, number])[] = [
  [932, 459.35],
  [926, 497.12],
  [1140, 648.12],
  [980, 488.29],
  [1271, 714.29],
  [1773, 1000],
];

/** The settings' ends, as the engine's `BOUNDS`. */
export const BOUNDS: Record<keyof Filter, [number, number]> = {
  pore_nm: [0.9, 300],
  carbon_g: [1, 20],
  dye_mg_l: [1, 100],
};

/** The engine's `Filter`. */
export interface Filter {
  pore_nm: number;
  carbon_g: number;
  dye_mg_l: number;
}

/** The engine's `FilterFigures`. */
export interface FilterFigures {
  gram_m2: number;
  area_m2: number;
  pitches: number;
  wall_nm: number;
  cover: number;
  full_mg: number;
  full_l: number;
  clean_l: number;
  clean_days: number;
  leak: number;
}

function check(filter: Filter): void {
  for (const name of Object.keys(BOUNDS) as (keyof Filter)[]) {
    const [low, high] = BOUNDS[name];
    if (!(filter[name] >= low && filter[name] <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

const surface = (poreNm: number) => ((2 * PORES_CM3_G) / poreNm) * 1000;

/** The dye on `m2` when it lies there one molecule thick without a gap, mg. */
export const layerMgG = (m2: number) => ((m2 * 1e18) / DYE_NM2 / AVOGADRO) * DYE_G_MOL * 1000;

/** `J`: the chance that a Poisson count of mean `x` is below one of mean `y`, or, if `equal`, no larger. */
function meet(x: number, y: number, equal: boolean): number {
  let ofX = Math.exp(-x);
  let ofY = Math.exp(-y);
  let below = 0;
  let total = 0;
  const terms = Math.trunc(Math.max(x, y) + 10 * Math.sqrt(Math.max(x, y)) + 30);
  for (let k = 0; k < terms; k++) {
    if (equal) below += ofX;
    total += ofY * below;
    if (!equal) below += ofX;
    ofX *= x / (k + 1);
    ofY *= y / (k + 1);
  }
  return total;
}

/** `[N, r]`: the filter's strength, and the share of the wall that stays bare. */
function dye(filter: Filter): [number, number] {
  const held = layerMgG(surface(filter.pore_nm)) * filter.carbon_g;
  return [(RATE_L_MG_MIN * held) / FLOW_L_MIN, 1 / (1 + AFFINITY_L_MG * filter.dye_mg_l)];
}

/** Thomas's solution: the dye left in the water and the places taken at `depth`, each as a share of its most. */
function state(strength: number, bare: number, filled: number, depth: number): [number, number] {
  const n = strength * depth;
  const m = strength * filled;
  const ahead = meet(bare * n, m, true);
  const below = ahead + meet(bare * m, n, false) * Math.exp((1 - bare) * (n - m));
  return [ahead / below, meet(bare * n, m, false) / below];
}

function clean(strength: number, bare: number): number {
  if (Math.exp(-strength) >= CLEAN_SHARE) return 0;
  let low = 0;
  let high = 1;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (state(strength, bare, middle, 1)[0] < CLEAN_SHARE) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The page's numbers. */
export function figures(filter: Filter): FilterFigures {
  check(filter);
  const gram_m2 = surface(filter.pore_nm);
  const [strength, bare] = dye(filter);
  const full_mg = (1 - bare) * layerMgG(gram_m2) * filter.carbon_g;
  const full_l = full_mg / filter.dye_mg_l;
  const clean_l = full_l * clean(strength, bare);
  return {
    gram_m2,
    area_m2: gram_m2 * filter.carbon_g,
    pitches: (gram_m2 * filter.carbon_g) / PITCH_M2,
    wall_nm: filter.pore_nm / (SOLID_G_CM3 * PORES_CM3_G),
    cover: 1 - bare,
    full_mg,
    full_l,
    clean_l,
    clean_days: clean_l / FLOW_L_MIN / 1440,
    leak: Math.exp(-strength),
  };
}

/** The dye left in the water, as a share of what comes in, and the places taken, as a share of those the water can fill, at
 *  `depth` (naught at the top, one at the foot) once `filled` times the filling water has run. */
export function moment(filter: Filter, filled: number, depth: number): [number, number] {
  check(filter);
  if (!(filled >= 0 && filled <= SPAN)) throw new Error(`filled is 0 to ${SPAN}`);
  if (!(depth >= 0 && depth <= 1)) throw new Error("depth is 0 to 1");
  return state(...dye(filter), filled, depth);
}
