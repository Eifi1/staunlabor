/**
 * Conic sections of light, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/laser_conics.py` — where the beam
 * turned by `φ` on its cone meets the screen, the curve's kind, eccentricity
 * `cos β/cos α` and semi-latus rectum `D·sin β·tan α`, its vertices,
 * Dandelin's spheres with their foci, rings and directrices, the spot's
 * distances to the foci and the directrix, and the share of the turn the beam
 * meets the screen's plane — held to it by `simulate.test.ts`.
 *
 * Why here: the spot moves sixty times a second and the sliders turn the
 * screen at once; every figure is a closed form, no time loop. There is no
 * route; a change to the model is made in Python first. Not ported: the page's
 * start as a request, which the page takes from the defaults.
 */

/** The bounds, as the engine's `Setup` keeps them. */
export const LEAST_HALF_ANGLE_DEG = 10.0;
export const MOST_HALF_ANGLE_DEG = 60.0;
export const LEAST_TILT_DEG = 10.0;
export const MOST_TILT_DEG = 90.0;
export const LEAST_DISTANCE_M = 0.3;
export const MOST_DISTANCE_M = 1.5;
/** The screen: 2.4 m square, 1.2 m from its axle each way. */
export const SCREEN_HALF_M = 1.2;

export const CIRCLE = "circle";
export const ELLIPSE = "ellipse";
export const PARABOLA = "parabola";
export const HYPERBOLA = "hyperbola";
export type Kind = typeof CIRCLE | typeof ELLIPSE | typeof PARABOLA | typeof HYPERBOLA;

/** The engine's `Setup`: α, β, D. */
export interface Setup {
  half_angle_deg: number;
  tilt_deg: number;
  distance_m: number;
}

/** The engine's `Sphere`: its centre on the axis, its radius, its focus and directrix on the screen, its ring. */
export interface Sphere {
  center_m: number;
  radius_m: number;
  focus_m: number;
  directrix_m: number | null;
  ring_m: number;
  ring_radius_m: number;
}

/** The engine's `SpotFigures`. */
export interface SpotFigures {
  u_m: number;
  v_m: number;
  to_foci_m: number[];
  to_directrix_m: number | null;
  ratio: number | null;
  focal_m: number | null;
  on_screen: boolean;
}

/** The engine's `ConicsFigures`. */
export interface ConicsFigures {
  kind: Kind;
  eccentricity: number;
  semi_latus_m: number;
  near_vertex_m: number;
  far_vertex_m: number | null;
  center_m: number | null;
  semi_major_m: number | null;
  semi_minor_m: number | null;
  foci_m: number[];
  form: [number, number];
  plane_share: number;
}

/** Python's `math.radians`: `x·(π/180)`. */
const radians = (deg: number) => deg * (Math.PI / 180);

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`. */
export function checkSetup(setup: Setup): void {
  if (!within(setup.half_angle_deg, LEAST_HALF_ANGLE_DEG, MOST_HALF_ANGLE_DEG)) {
    throw new Error("the beam is 10° to 60° from the axis");
  }
  if (!within(setup.tilt_deg, LEAST_TILT_DEG, MOST_TILT_DEG)) {
    throw new Error("the screen stands at 10° to 90° to the axis");
  }
  if (!within(setup.distance_m, LEAST_DISTANCE_M, MOST_DISTANCE_M)) {
    throw new Error("the screen's axle is 0.3 to 1.5 m from the laser");
  }
}

/** `sin α, cos α, sin β, cos β`, `cos β` naught exactly straight across. */
function angles(setup: Setup): [number, number, number, number] {
  checkSetup(setup);
  const a = radians(setup.half_angle_deg);
  const b = radians(setup.tilt_deg);
  const cosB = setup.tilt_deg === MOST_TILT_DEG ? 0.0 : Math.cos(b);
  return [Math.sin(a), Math.cos(a), Math.sin(b), cosB];
}

export function kind(setup: Setup): Kind {
  checkSetup(setup);
  if (setup.tilt_deg === MOST_TILT_DEG) return CIRCLE;
  if (setup.tilt_deg > setup.half_angle_deg) return ELLIPSE;
  return setup.tilt_deg === setup.half_angle_deg ? PARABOLA : HYPERBOLA;
}

/** `ε = cos β/cos α`. */
export function eccentricity(setup: Setup): number {
  const [, cosA, , cosB] = angles(setup);
  return cosB / cosA;
}

/** `p = D·sin β·tan α`. */
export function semiLatusM(setup: Setup): number {
  const [sinA, cosA, sinB] = angles(setup);
  return (setup.distance_m * sinB * sinA) / cosA;
}

/** The quadratic part's eigenvalues along `u` and `v`: `cos²α − cos²β`, `cos²α`. */
export function form(setup: Setup): [number, number] {
  const [, cosA, , cosB] = angles(setup);
  return [cosA * cosA - cosB * cosB, cosA * cosA];
}

/** Where the beam turned by `φ` meets the screen's plane, `[u, v]`; null where it never does. */
export function spot(setup: Setup, phi: number): [number, number] | null {
  if (!Number.isFinite(phi)) throw new Error("the beam's turn is a finite angle");
  const [sinA, cosA, sinB, cosB] = angles(setup);
  const cosP = Math.cos(phi);
  const towards = sinB * cosA - cosB * sinA * cosP;
  if (towards <= 0) return null;
  const s = (setup.distance_m * sinB) / towards;
  return [s * (sinA * sinB * cosP + cosA * cosB) - setup.distance_m * cosB, s * sinA * Math.sin(phi)];
}

/** `u₁ = −D·sin α/sin(α + β)` and `u₂ = D·sin α/sin(β − α)`; `u₂` null for a parabola. */
export function vertices(setup: Setup): [number, number | null] {
  const sinA = Math.sin(radians(setup.half_angle_deg));
  const d = setup.distance_m;
  const near = (-d * sinA) / Math.sin(radians(setup.half_angle_deg + setup.tilt_deg));
  if (kind(setup) === PARABOLA) return [near, null];
  return [near, (d * sinA) / Math.sin(radians(setup.tilt_deg - setup.half_angle_deg))];
}

function sphereAt(setup: Setup, z: number): Sphere {
  const [sinA, cosA, , cosB] = angles(setup);
  const d = setup.distance_m;
  const ring = z * cosA * cosA;
  return {
    center_m: z,
    radius_m: Math.abs(z) * sinA,
    focus_m: (z - d) * cosB,
    directrix_m: cosB === 0 ? null : (ring - d) / cosB,
    ring_m: ring,
    ring_radius_m: Math.abs(z) * cosA * sinA,
  };
}

/** Dandelin's spheres at `z = D·sin β/(sin β ± sin α)`, the one before the screen first. */
export function spheres(setup: Setup): Sphere[] {
  const [sinA, , sinB] = angles(setup);
  const d = setup.distance_m;
  const first = sphereAt(setup, (d * sinB) / (sinB + sinA));
  if (kind(setup) === PARABOLA) return [first];
  return [first, sphereAt(setup, (d * sinB) / (sinB - sinA))];
}

/** How much of its turn the beam meets the screen's plane: `1 − arccos(tan β/tan α)/π` for a hyperbola. */
export function planeShare(setup: Setup): number {
  if (kind(setup) !== HYPERBOLA) return 1.0;
  const [sinA, cosA, sinB, cosB] = angles(setup);
  return 1 - Math.acos(sinB / cosB / (sinA / cosA)) / Math.PI;
}

/** The spot of the beam turned by `φ`, its distances to the foci and the first directrix; null off the plane. */
export function atSpot(setup: Setup, phi: number): SpotFigures | null {
  const point = spot(setup, phi);
  if (point === null) return null;
  const [u, v] = point;
  const found = spheres(setup);
  const toFoci = found.map((s) => Math.hypot(u - s.focus_m, v));
  const directrix = found[0].directrix_m;
  const toLine = directrix === null ? null : Math.abs(u - directrix);
  let focal: number | null = null;
  if (toFoci.length === 2) {
    focal = kind(setup) === HYPERBOLA ? Math.abs(toFoci[0] - toFoci[1]) : toFoci[0] + toFoci[1];
  }
  return {
    u_m: u,
    v_m: v,
    to_foci_m: toFoci,
    to_directrix_m: toLine,
    ratio: toLine === null ? null : toFoci[0] / toLine,
    focal_m: focal,
    on_screen: Math.abs(u) <= SCREEN_HALF_M && Math.abs(v) <= SCREEN_HALF_M,
  };
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): ConicsFigures {
  const e = eccentricity(setup);
  const [near, far] = vertices(setup);
  let center: number | null = null;
  let semiMajor: number | null = null;
  let semiMinor: number | null = null;
  if (far !== null) {
    center = (near + far) / 2;
    semiMajor = Math.abs(far - near) / 2;
    semiMinor = semiMajor * Math.sqrt(Math.abs(1 - e * e));
  }
  return {
    kind: kind(setup),
    eccentricity: e,
    semi_latus_m: semiLatusM(setup),
    near_vertex_m: near,
    far_vertex_m: far,
    center_m: center,
    semi_major_m: semiMajor,
    semi_minor_m: semiMinor,
    foci_m: spheres(setup).map((s) => s.focus_m),
    form: form(setup),
    plane_share: planeShare(setup),
  };
}
