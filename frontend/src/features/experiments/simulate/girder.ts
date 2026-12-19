/**
 * The plank, flat and on edge, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/beam_bridge.py` — the materials, the
 * four sections and their second moments, the sag, slope and bending moment
 * along the plank under a load anywhere and its own weight, the deepest point
 * found by halving, the largest moment, the load that breaks it and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the plank, moves the load and the sliders, and
 * the bend, the stress and the figures follow at once, as the load walks
 * across. Closed forms and one halving, no time loop. Not ported: the page's
 * start, which the page takes from the defaults. A change to the model is made
 * in Python first.
 */

export const G0 = 9.80665;
export const SLENDER = 10.0;
export const SMALL = 0.1;
export const HALVINGS = 60;
export const MOST_KG = 10_000.0;

export type Section = "flat" | "edge" | "ibeam" | "tube";
export type Material = "spruce" | "oak" | "steel";

export const SECTIONS: readonly Section[] = ["flat", "edge", "ibeam", "tube"];
/** Each material's Young's modulus, strength in bending (Pa) and density (kg/m³), as the engine's `MATERIALS`. */
export const MATERIALS: Record<Material, [number, number, number]> = {
  spruce: [10_000e6, 68e6, 470.0],
  oak: [13_000e6, 95e6, 670.0],
  steel: [200e9, 250e6, 7800.0],
};

/** The engine's `Plank`: span, width and thickness in m, section, material, load in kg, its share of the span, own weight. */
export interface Plank {
  span_m: number;
  width_m: number;
  thickness_m: number;
  section: Section;
  material: Material;
  load_kg: number;
  at: number;
  own_weight: boolean;
}

/** The engine's `Shape`. */
export interface Shape {
  height_m: number;
  width_m: number;
  area_m2: number;
  i_m4: number;
  wall_m: number;
}

/** The engine's `GirderFigures`. */
export interface GirderFigures {
  height_m: number;
  width_m: number;
  area_m2: number;
  i_m4: number;
  wall_m: number;
  rigidity_n_m2: number;
  mass_kg: number;
  weight_n_m: number;
  load_n: number;
  place_m: number;
  sag_mid_m: number;
  sag_most_m: number;
  sag_most_at_m: number;
  flat_sag_mid_m: number;
  moment_most_nm: number;
  moment_most_at_m: number;
  stress_most_pa: number;
  strength_pa: number;
  share: number;
  breaks: boolean;
  break_n: number | null;
  break_kg: number | null;
  stiffer: number;
  stronger: number;
  slender: number;
  within: boolean;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `_check_size` and `_check_load`: the same bounds, the same refusals. */
export function checkPlank(p: Plank): void {
  if (!(finite(p.span_m) && p.span_m >= 0.2 && p.span_m <= 20)) throw new Error("the span is 0.2 to 20 m");
  if (!(finite(p.width_m) && p.width_m >= 0.01 && p.width_m <= 1)) throw new Error("the plank is 1 cm to 1 m wide");
  if (!(finite(p.thickness_m) && p.thickness_m >= 0.001 && p.thickness_m <= p.width_m / 2)) {
    throw new Error("the plank is 1 mm thick to half its width");
  }
  if (!SECTIONS.includes(p.section)) throw new Error("the plank lies flat, stands on edge, or is an I-beam or a tube");
  if (!(p.material in MATERIALS)) throw new Error("the plank is spruce, oak or steel");
  if (!(finite(p.load_kg) && p.load_kg >= 0 && p.load_kg <= MOST_KG)) {
    throw new Error(`the load is naught to ${MOST_KG} kg`);
  }
  if (!(finite(p.at) && p.at >= 0 && p.at <= 1)) throw new Error("the load stands between the two supports");
  if (typeof p.own_weight !== "boolean") throw new Error("the plank's own weight is on or off");
}

/** The section: the plank flat or on edge, or its wood as an I as tall as the plank is wide, or a round tube. */
export function shape(p: Plank): Shape {
  const [b, h] = [p.width_m, p.thickness_m];
  const area = b * h;
  if (p.section === "flat") return { height_m: h, width_m: b, area_m2: area, i_m4: (b * h * h * h) / 12, wall_m: 0 };
  if (p.section === "edge") return { height_m: b, width_m: h, area_m2: area, i_m4: (h * b * b * b) / 12, wall_m: 0 };
  if (p.section === "ibeam") {
    const t = area / (b + Math.sqrt(b * b - 2 * area));
    const [flange, web] = [b / 2, b - 2 * t];
    const i = (flange * b * b * b - (flange - t) * web * web * web) / 12;
    return { height_m: b, width_m: flange, area_m2: area, i_m4: i, wall_m: t };
  }
  const inner = Math.sqrt(b * b - (4 * area) / Math.PI);
  return {
    height_m: b,
    width_m: b,
    area_m2: area,
    i_m4: (area * (b * b + inner * inner)) / 16,
    wall_m: (2 * area) / (Math.PI * (b + inner)),
  };
}

/** `(E, strength, ρ)` of the plank's material. */
const material = (p: Plank) => MATERIALS[p.material];

/** `F = m·g`: the load's weight. */
const loadN = (p: Plank) => p.load_kg * G0;

/** `q = ρ·g·A`: the plank's own weight along it, naught where it is left out. */
function weightNM(p: Plank): number {
  return p.own_weight ? material(p)[2] * G0 * shape(p).area_m2 : 0.0;
}

/** `a`: the load's distance from the left support. */
export function placeM(p: Plank): number {
  return p.at * p.span_m;
}

function along(p: Plank, x: number): void {
  if (!(finite(x) && x >= 0 && x <= p.span_m)) throw new Error("a point of the plank lies between its supports");
}

function pointSag(force: number, a: number, span: number, x: number): number {
  if (x <= a) {
    const rest = span - a;
    return (force * rest * x * (span * span - rest * rest - x * x)) / (6 * span);
  }
  const y = span - x;
  return (force * a * y * (span * span - a * a - y * y)) / (6 * span);
}

function pointSlope(force: number, a: number, span: number, x: number): number {
  if (x <= a) {
    const rest = span - a;
    return (force * rest * (span * span - rest * rest - 3 * x * x)) / (6 * span);
  }
  const y = span - x;
  return (-force * a * (span * span - a * a - 3 * y * y)) / (6 * span);
}

/** `w(x)`: how far the plank sags `x` from the left support, downwards positive. */
export function sagM(p: Plank, x: number): number {
  along(p, x);
  const [span, q] = [p.span_m, weightNM(p)];
  const uniform = (q * x * (span * span * span - 2 * span * x * x + x * x * x)) / 24;
  const point = pointSag(loadN(p), placeM(p), span, x);
  return (point + uniform) / (material(p)[0] * shape(p).i_m4);
}

/** `w'(x)`: the plank's slope, downwards positive towards the right. */
export function slope(p: Plank, x: number): number {
  along(p, x);
  const [span, q] = [p.span_m, weightNM(p)];
  const uniform = (q * (span * span * span - 6 * span * x * x + 4 * x * x * x)) / 24;
  const point = pointSlope(loadN(p), placeM(p), span, x);
  return (point + uniform) / (material(p)[0] * shape(p).i_m4);
}

/** `M(x)`: the bending moment, the load's and the plank's weight's. */
export function momentNm(p: Plank, x: number): number {
  along(p, x);
  const [span, a, force] = [p.span_m, placeM(p), loadN(p)];
  const point = x <= a ? (force * (span - a) * x) / span : (force * a * (span - x)) / span;
  return point + (weightNM(p) * x * (span - x)) / 2;
}

/** `[x, w]`: where the plank sags most and how far, the slope's zero found by halving. */
export function deepest(p: Plank): [number, number] {
  if (loadN(p) === 0 && weightNM(p) === 0) return [p.span_m / 2, 0.0];
  let [low, high] = [0.0, p.span_m];
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (slope(p, middle) > 0) low = middle;
    else high = middle;
  }
  const x = (low + high) / 2;
  return [x, sagM(p, x)];
}

/** `[x, M]`: where the bending moment is largest: under the load, or where the shear changes sign beside it. */
export function mostMoment(p: Plank): [number, number] {
  const [span, a, force, q] = [p.span_m, placeM(p), loadN(p), weightNM(p)];
  if (q > 0) {
    const left = span / 2 + (force * (span - a)) / (q * span);
    if (left < a) return [left, momentNm(p, left)];
    const right = span / 2 - (force * a) / (q * span);
    if (right > a) return [right, momentNm(p, right)];
  }
  return [a, momentNm(p, a)];
}

/** `σ·I/c`: the moment at which the edge's stress reaches the strength. */
function resistingNm(p: Plank): number {
  const s = shape(p);
  return (material(p)[1] * s.i_m4) / (s.height_m / 2);
}

/** The load at the plank's place that breaks it: naught where its own weight does, null on a support. */
export function breakN(p: Plank): number | null {
  const [span, a, q] = [p.span_m, placeM(p), weightNM(p)];
  const [rest, resist] = [span - a, resistingNm(p)];
  if ((q * span * span) / 8 >= resist) return 0.0;
  if (a <= 0 || rest <= 0) return null;
  if (q > 0) {
    const reach = Math.sqrt((2 * resist) / q);
    if (reach < a) return ((reach - span / 2) * q * span) / rest;
    if (reach < rest) return ((reach - span / 2) * q * span) / a;
  }
  return ((resist - (q * a * rest) / 2) * span) / (a * rest);
}

/** The page's numbers for `p`. */
export function figures(p: Plank): GirderFigures {
  checkPlank(p);
  const s = shape(p);
  const [young, strength, rho] = material(p);
  const flat: Plank = { ...p, section: "flat" };
  const flatShape = shape(flat);
  const [at, most] = deepest(p);
  const [where, moment] = mostMoment(p);
  const stress = (moment * (s.height_m / 2)) / s.i_m4;
  const breaking = breakN(p);
  return {
    height_m: s.height_m,
    width_m: s.width_m,
    area_m2: s.area_m2,
    i_m4: s.i_m4,
    wall_m: s.wall_m,
    rigidity_n_m2: young * s.i_m4,
    mass_kg: rho * s.area_m2 * p.span_m,
    weight_n_m: weightNM(p),
    load_n: loadN(p),
    place_m: placeM(p),
    sag_mid_m: sagM(p, p.span_m / 2),
    sag_most_m: most,
    sag_most_at_m: at,
    flat_sag_mid_m: sagM(flat, p.span_m / 2),
    moment_most_nm: moment,
    moment_most_at_m: where,
    stress_most_pa: stress,
    strength_pa: strength,
    share: stress / strength,
    breaks: stress > strength,
    break_n: breaking,
    break_kg: breaking === null ? null : breaking / G0,
    stiffer: s.i_m4 / flatShape.i_m4,
    stronger: resistingNm(p) / resistingNm(flat),
    slender: p.span_m / s.height_m,
    within: p.span_m / s.height_m > SLENDER && most < SMALL * p.span_m,
  };
}
