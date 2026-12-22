/**
 * The glass that vanishes in oil, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/index_matching.py` — every index as
 * two of Cauchy's terms through its line and its spread, Fresnel's reflectance
 * head on and at an angle, a ray's way through a rod's circle to the striped
 * wall behind it, the part of the rod an eye sees, the rod as a ball lens and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader slides the liquid's index and the light's colour, and
 * the rods, the rays and the figures follow at once; the drawing asks for a
 * ray at every slice of every rod. Closed forms, no time loop. Not ported: the
 * page's start, which the page takes from the defaults. A change to the model
 * is made in Python first.
 */

export const F_NM = 486.13;
export const HELIUM_D_NM = 587.56;
export const SODIUM_D_NM = 589.3;
export const C_NM = 656.27;

/** The engine's `Medium`: the index at its line, the line, nm, and n_F − n_C. */
export interface Medium {
  index: number;
  line_nm: number;
  spread: number;
}

export const GLASSES: Record<"boro" | "soda", Medium> = {
  boro: { index: 1.4714, line_nm: HELIUM_D_NM, spread: 71.4e-4 },
  soda: { index: 1.52, line_nm: SODIUM_D_NM, spread: 87.7e-4 },
};
export type Glass = keyof typeof GLASSES;

export const LIQUIDS = { air: 1.000293, water: 1.333, oil: 1.47, glycerol: 1.4729 } as const;
export const LIQUID_ABBE = 56.0;
export const LIGHTS = ["white", "one"] as const;
export type Light = (typeof LIGHTS)[number];

export const LEAST_INDEX = 1.0;
export const MOST_INDEX = 1.8;
export const SHORTEST_NM = 380.0;
export const LONGEST_NM = 780.0;
export const THINNEST_MM = 0.5;
export const THICKEST_MM = 50.0;
export const FARTHEST_WALL_MM = 1000.0;
export const NEAREST_EYE_M = 0.1;
export const FARTHEST_EYE_M = 10.0;
export const SHARPEST_ARCMIN = 0.05;
export const DULLEST_ARCMIN = 10.0;
export const BISECTIONS = 60;

/** `1/λ²` with `λ` in micrometres. */
const perUm2 = (nm: number) => 1e6 / (nm * nm);
const FC = perUm2(F_NM) - perUm2(C_NM);

/** Cauchy's two terms `[A, B]`, `B` in µm², through the medium's index at its line and its spread. */
export function cauchy(medium: Medium): [number, number] {
  const b = medium.spread / FC;
  return [medium.index - b * perUm2(medium.line_nm), b];
}

/** `n(λ) = A + B/λ²`. */
export function indexAt(medium: Medium, nm: number): number {
  if (!(Number.isFinite(nm) && SHORTEST_NM <= nm && nm <= LONGEST_NM))
    throw new RangeError(`the light is ${SHORTEST_NM} to ${LONGEST_NM} nm`);
  const [a, b] = cauchy(medium);
  return a + b * perUm2(nm);
}

/** A liquid of index `indexD` at the D line and the liquids' Abbe number. */
export function liquid(indexD: number): Medium {
  if (!(Number.isFinite(indexD) && LEAST_INDEX <= indexD && indexD <= MOST_INDEX))
    throw new RangeError(`a liquid's index is ${LEAST_INDEX} to ${MOST_INDEX}`);
  return { index: indexD, line_nm: SODIUM_D_NM, spread: (indexD - 1) / LIQUID_ABBE };
}

/** The liquid's index at the D line that equals `glass` at `nm`: `n_D = (n_glass + g)/(1 + g)`. */
export function matchedIndex(glass: Medium, nm: number): number {
  const g = (perUm2(nm) - perUm2(SODIUM_D_NM)) / (LIQUID_ABBE * FC);
  return (indexAt(glass, nm) + g) / (1 + g);
}

/** The wavelength at which the two indices agree, nm; `null` where they never do. */
export function crossingNm(glass: Medium, fluid: Medium): number | null {
  const [ag, bg] = cauchy(glass);
  const [al, bl] = cauchy(fluid);
  if (bg === bl) return null;
  const x = (al - ag) / (bg - bl);
  return x > 0 ? 1000 / Math.sqrt(x) : null;
}

/** `R₀ = ((n₁ − n₂)/(n₁ + n₂))²`. */
export function normalReflectance(n1: number, n2: number): number {
  if (!(Number.isFinite(n1) && Number.isFinite(n2) && n1 > 0 && n2 > 0))
    throw new RangeError("an index is more than naught");
  return ((n1 - n2) / (n1 + n2)) ** 2;
}

/** Fresnel's `[R_s, R_p]` from `n1` onto `n2` at `angle` from the normal; `[1, 1]` past the critical angle. */
export function reflectance(n1: number, n2: number, angle: number): [number, number] {
  if (!(Number.isFinite(angle) && 0 <= angle && angle <= Math.PI / 2))
    throw new RangeError("the light falls at naught to 90° from the normal");
  normalReflectance(n1, n2);
  const sinT = (n1 * Math.sin(angle)) / n2;
  if (sinT >= 1) return [1.0, 1.0];
  const ci = Math.cos(angle);
  const ct = Math.sqrt(1 - sinT * sinT);
  const rs = ((n1 * ci - n2 * ct) / (n1 * ci + n2 * ct)) ** 2;
  const rp = ((n1 * ct - n2 * ci) / (n1 * ct + n2 * ci)) ** 2;
  return [rs, rp];
}

/** The engine's `Ray`: where it meets and leaves the rod's circle, mm (x towards the wall); its way
 *  on, rad from the line of sight; where it meets the wall less where it would without the rod. */
export interface Ray {
  entry_x: number;
  entry_y: number;
  exit_x: number | null;
  exit_y: number | null;
  heading: number;
  shift: number | null;
}

/** The ray from a far eye passing the axis at `b`, through the rod to the wall `wall` behind the axis. */
export function trace(ratio: number, b: number, radius: number, wall: number): Ray {
  const s = b / radius;
  if (!(Number.isFinite(s) && Math.abs(s) < 1)) throw new RangeError("a ray passes the axis within the rod's radius");
  const thetaI = Math.asin(s);
  const entryX = -radius * Math.cos(thetaI);
  if (ratio === 1) return { entry_x: entryX, entry_y: b, exit_x: -entryX, exit_y: b, heading: 0.0, shift: 0.0 };
  const t = s / ratio;
  if (Math.abs(t) >= 1)
    return {
      entry_x: entryX,
      entry_y: b,
      exit_x: null,
      exit_y: null,
      heading: Math.sign(s) * Math.PI - 2 * thetaI,
      shift: null,
    };
  const thetaT = Math.asin(t);
  const heading = 2 * (thetaT - thetaI);
  const out = 2 * thetaT - thetaI;
  const x1 = radius * Math.cos(out);
  const y1 = radius * Math.sin(out);
  const shift = Math.abs(heading) >= Math.PI / 2 ? null : y1 + (wall - x1) * Math.tan(heading) - b;
  return { entry_x: entryX, entry_y: b, exit_x: x1, exit_y: y1, heading, shift };
}

/** The share of the rod's width where the stripes are shifted by `least` or more, or not seen at all. */
export function visibleShare(ratio: number, radius: number, wall: number, least: number): number {
  if (!(Number.isFinite(least) && least > 0)) throw new RangeError("the least shift an eye sees is more than naught");
  if (ratio === 1) return 0.0;
  const seen = (b: number) => {
    const s = trace(ratio, b, radius, wall).shift;
    return s === null || Math.abs(s) >= least;
  };
  let hi = radius * (1 - 1e-12);
  if (!seen(hi)) return 0.0;
  let lo = 0.0;
  for (let k = 0; k < BISECTIONS; k++) {
    const mid = (lo + hi) / 2;
    if (seen(mid)) hi = mid;
    else lo = mid;
  }
  return 1 - hi / radius;
}

/** The ball lens's `f = m·D/(4(m − 1))` from its centre; `null` for no step. */
export function focalMm(ratio: number, radius: number): number | null {
  return ratio === 1 ? null : (ratio * radius) / (2 * (ratio - 1));
}

/** `M = 1/(1 − d/f)`: how many times as wide the stripes look through the rod's middle; `null` at the focus. */
export function magnification(ratio: number, radius: number, wall: number): number | null {
  const power = (2 * (ratio - 1)) / (ratio * radius);
  const under = 1 - wall * power;
  return under === 0 ? null : 1 / under;
}

/** The engine's `Tank`: the liquid's index at the D line; the light, nm; the rods' radius and the
 *  wall's distance behind their axis, mm; the eye's distance, m, and its acuity, minutes of arc. */
export interface Tank {
  liquid_n: number;
  wavelength_nm: number;
  radius_mm: number;
  wall_mm: number;
  eye_m: number;
  acuity_arcmin: number;
}

/** The engine's `Tank.__post_init__`: the same bounds and words. */
function checked(tank: Tank): Tank {
  const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && lo <= v && v <= hi;
  liquid(tank.liquid_n);
  if (!within(tank.wavelength_nm, SHORTEST_NM, LONGEST_NM))
    throw new RangeError(`the light is ${SHORTEST_NM} to ${LONGEST_NM} nm`);
  if (!within(tank.radius_mm, THINNEST_MM, THICKEST_MM))
    throw new RangeError(`a rod's radius is ${THINNEST_MM} to ${THICKEST_MM} mm`);
  if (!within(tank.wall_mm, 2 * tank.radius_mm, FARTHEST_WALL_MM))
    throw new RangeError(`the wall is two radii to ${FARTHEST_WALL_MM} mm behind the rods`);
  if (!within(tank.eye_m, NEAREST_EYE_M, FARTHEST_EYE_M))
    throw new RangeError(`the eye is ${NEAREST_EYE_M} to ${FARTHEST_EYE_M} m away`);
  if (!within(tank.acuity_arcmin, SHARPEST_ARCMIN, DULLEST_ARCMIN))
    throw new RangeError(`the eye resolves ${SHARPEST_ARCMIN} to ${DULLEST_ARCMIN} minutes of arc`);
  return tank;
}

/** The smallest shift on the wall the eye sees: its angle at the wall's distance. */
export function leastShiftMm(tank: Tank): number {
  return (1000 * tank.eye_m + tank.wall_mm) * Math.tan(((tank.acuity_arcmin / 60) * Math.PI) / 180);
}

/** The engine's `RodFigures`. */
export interface RodFigures {
  index: number;
  ratio: number;
  reflectance: number;
  focal_mm: number | null;
  magnification: number | null;
  share: number;
  crossing_nm: number | null;
  matched_n: number;
}

/** The engine's `CloakFigures`. */
export interface CloakFigures {
  liquid_index: number;
  least_mm: number;
  boro: RodFigures;
  soda: RodFigures;
}

function rod(glass: Medium, tank: Tank, fluid: Medium, least: number): RodFigures {
  const nGlass = indexAt(glass, tank.wavelength_nm);
  const nLiquid = indexAt(fluid, tank.wavelength_nm);
  const ratio = nGlass / nLiquid;
  return {
    index: nGlass,
    ratio,
    reflectance: normalReflectance(nGlass, nLiquid),
    focal_mm: focalMm(ratio, tank.radius_mm),
    magnification: magnification(ratio, tank.radius_mm, tank.wall_mm),
    share: visibleShare(ratio, tank.radius_mm, tank.wall_mm, least),
    crossing_nm: crossingNm(glass, fluid),
    matched_n: matchedIndex(glass, tank.wavelength_nm),
  };
}

/** The page's numbers for `tank`. */
export function figures(tank: Tank): CloakFigures {
  checked(tank);
  const fluid = liquid(tank.liquid_n);
  const least = leastShiftMm(tank);
  return {
    liquid_index: indexAt(fluid, tank.wavelength_nm),
    least_mm: least,
    boro: rod(GLASSES.boro, tank, fluid, least),
    soda: rod(GLASSES.soda, tank, fluid, least),
  };
}
