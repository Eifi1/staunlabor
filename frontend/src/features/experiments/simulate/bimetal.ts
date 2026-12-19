/**
 * The strip of two metals, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bimetal.py` — the metals, the strip's
 * bounds, the strain at the bond and the curvature from the balance of forces
 * and moments, the curvature a kelvin, the share of the best and the best
 * thicknesses, the arc and its tip, the temperature at which the tip reaches
 * the contact, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the temperature, the thicknesses and the length,
 * or lets the strip warm and cool, and the drawing, the coil and the figures
 * follow at once. Closed forms and one halving, no time loop. Not ported: the
 * page's strip, which the page takes from the defaults. A change to the model
 * is made in Python first.
 */

export type Metal = "brass" | "steel" | "copper" | "aluminium" | "invar";

/** The metals: the linear expansion at 20 °C, a kelvin, and Young's modulus, Pa. */
export const MATERIALS: Record<Metal, [number, number]> = {
  brass: [19.0e-6, 106e9],
  steel: [10.8e-6, 200e9],
  copper: [17.0e-6, 110e9],
  aluminium: [23.1e-6, 68e9],
  invar: [1.2e-6, 145e9],
};
export const METALS = Object.keys(MATERIALS) as Metal[];

export const REF_C = 20.0;
export const THINNEST_M = 1e-5;
export const THICKEST_M = 0.01;
export const SHORTEST_M = 0.001;
export const LONGEST_M = 2.0;
export const COLDEST_C = -100.0;
export const HOTTEST_C = 400.0;
export const TOP_TURN = 2.3311223704144224;
export const HALVINGS = 60;

/** The engine's `Strip`: the two layers' metals and thicknesses, m; the length, m; the temperature, °C; the contact's gap, m. */
export interface Strip {
  top: Metal;
  bottom: Metal;
  top_m: number;
  bottom_m: number;
  length_m: number;
  temp_c: number;
  gap_m: number;
}

/** The engine's `BimetalFigures`. */
export interface BimetalFigures {
  delta_k: number;
  free_top: number;
  free_bottom: number;
  misfit: number;
  bond_strain: number;
  curvature_per_m: number;
  radius_m: number | null;
  per_kelvin: number;
  share_of_best: number;
  best_ratio: number;
  tip_x_m: number;
  tip_y_m: number;
  tip_deg: number;
  travel_per_k_m: number;
  switch_c: number | null;
  closed: boolean;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Strip.__post_init__`: the same bounds, the same refusals. */
export function checkStrip(s: Strip): void {
  if (!(s.top in MATERIALS) || !(s.bottom in MATERIALS)) {
    throw new Error("each layer is brass, steel, copper, aluminium or invar");
  }
  for (const h of [s.top_m, s.bottom_m]) {
    if (!(finite(h) && h >= THINNEST_M && h <= THICKEST_M)) throw new Error("each layer is 0.01 mm to 10 mm thick");
  }
  if (!(finite(s.length_m) && s.length_m >= SHORTEST_M && s.length_m <= LONGEST_M)) {
    throw new Error("the strip is 1 mm to 2 m long");
  }
  if (!(finite(s.temp_c) && s.temp_c >= COLDEST_C && s.temp_c <= HOTTEST_C)) {
    throw new Error("the strip is between −100 °C and 400 °C");
  }
  if (!(finite(s.gap_m) && s.gap_m > 0 && s.gap_m <= s.length_m)) {
    throw new Error("the contact stands above the tip, no further than the strip is long");
  }
}

/** The engine's `_solve`: no force and no moment in the section, by Cramer's rule. */
function solve(s: Strip, deltaK: number): [number, number] {
  const [aT, eT] = MATERIALS[s.top];
  const [aB, eB] = MATERIALS[s.bottom];
  const ht = s.top_m;
  const hb = s.bottom_m;
  const fC = eT * ht + eB * hb;
  const fK = (eB * hb ** 2 - eT * ht ** 2) / 2;
  const mC = (eT * ht ** 2 - eB * hb ** 2) / 2;
  const mK = -(eT * ht ** 3 + eB * hb ** 3) / 3;
  const misfit = (aB - aT) * deltaK;
  const fRhs = eB * hb * misfit;
  const mRhs = ((-eB * hb ** 2) / 2) * misfit;
  const det = fC * mK - fK * mC;
  return [aT * deltaK + (fRhs * mK - fK * mRhs) / det, (fC * mRhs - mC * fRhs) / det];
}

export function bend(s: Strip): [number, number] {
  return solve(s, s.temp_c - REF_C);
}

export function perKelvin(s: Strip): number {
  return solve(s, 1.0)[1];
}

export function shareOfBest(s: Strip): number {
  const eT = MATERIALS[s.top][1];
  const eB = MATERIALS[s.bottom][1];
  const ht = s.top_m;
  const hb = s.bottom_m;
  const h = ht + hb;
  return 1 / (1 + (eT * ht ** 2 - eB * hb ** 2) ** 2 / (4 * eT * ht * eB * hb * h ** 2));
}

export function bestRatio(s: Strip): number {
  return Math.sqrt(MATERIALS[s.bottom][1] / MATERIALS[s.top][1]);
}

/** Where the strip is `alongM` from the clamp: on its arc, level at the clamp. */
export function point(s: Strip, alongM: number): [number, number] {
  if (!(finite(alongM) && alongM >= 0 && alongM <= s.length_m)) {
    throw new Error("a point lies between the clamp and the tip");
  }
  const k = bend(s)[1];
  if (k === 0) return [alongM, 0.0];
  const turn = k * alongM;
  return [Math.sin(turn) / k, (2 * Math.sin(turn / 2) ** 2) / k];
}

export function tip(s: Strip): [number, number, number] {
  const [x, y] = point(s, s.length_m);
  return [x, y, bend(s)[1] * s.length_m];
}

function lift(turn: number): number {
  return (2 * Math.sin(turn / 2) ** 2) / turn;
}

export function switchC(s: Strip): number | null {
  const k1 = perKelvin(s);
  const want = s.gap_m / s.length_m;
  if (k1 === 0 || want > lift(TOP_TURN)) return null;
  let lo = 0.0;
  let hi = TOP_TURN;
  for (let i = 0; i < HALVINGS; i += 1) {
    const mid = (lo + hi) / 2;
    if (lift(mid) < want) lo = mid;
    else hi = mid;
  }
  const at = REF_C + hi / s.length_m / k1;
  return at >= COLDEST_C && at <= HOTTEST_C ? at : null;
}

export function figures(s: Strip): BimetalFigures {
  checkStrip(s);
  const delta = s.temp_c - REF_C;
  const [c, k] = bend(s);
  const k1 = perKelvin(s);
  const [x, y, turn] = tip(s);
  const freeTop = MATERIALS[s.top][0] * delta;
  const freeBottom = MATERIALS[s.bottom][0] * delta;
  return {
    delta_k: delta,
    free_top: freeTop,
    free_bottom: freeBottom,
    misfit: freeBottom - freeTop,
    bond_strain: c,
    curvature_per_m: k,
    radius_m: k === 0 ? null : 1 / Math.abs(k),
    per_kelvin: k1,
    share_of_best: shareOfBest(s),
    best_ratio: bestRatio(s),
    tip_x_m: x,
    tip_y_m: y,
    tip_deg: (turn * 180) / Math.PI,
    travel_per_k_m: (k1 * s.length_m ** 2) / 2,
    switch_c: switchC(s),
    closed: y >= s.gap_m,
  };
}
