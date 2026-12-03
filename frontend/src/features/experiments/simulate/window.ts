/**
 * The window to the sky, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/window.py` — where a point of the sky
 * is seen from under water (Snell's law), how much of its light gets in
 * (Fresnel's formulas), the mirror beyond the rim, and the index by colour
 * (Cauchy's two terms) — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the eye and slides the index, and the drawings,
 * the view looking up and its rim in colour are computed again with every
 * step. Closed forms, no time loop; there is no route, and a change to the
 * optics is made in Python first.
 */

import { degrees, radians } from "./python";

export const SODIUM_NM = 589.3;
export const RED_NM = 656.3;
export const BLUE_NM = 486.1;
export const LOW_SKY_DEG = 10.0;
export const MATERIALS: Readonly<Record<"water" | "glass" | "diamond", { index: number; dispersion_nm2: number }>> = {
  water: { index: 1.333, dispersion_nm2: 3140.0 },
  glass: { index: 1.52, dispersion_nm2: 4200.0 },
  diamond: { index: 2.417, dispersion_nm2: 13465.0 },
};
export const EYE_GAP_M = 0.1;

/** The engine's `Pool`. */
export interface Pool {
  eye_m: number;
  bottom_m: number;
  index: number;
  dispersion_nm2: number;
}

export const criticalDeg = (n: number) => degrees(Math.asin(1 / n));

export const indexAt = (pool: Pool, nm: number) =>
  pool.index + pool.dispersion_nm2 * (1 / (nm * nm) - 1 / (SODIUM_NM * SODIUM_NM));

export function seenDeg(n: number, elevationDeg: number): number {
  if (!(elevationDeg >= 0 && elevationDeg <= 90)) throw new Error("the sky is 0° to 90° above the horizon");
  return degrees(Math.asin(Math.cos(radians(elevationDeg)) / n));
}

export function elevationDeg(n: number, seen: number): number | null {
  if (!(seen >= 0 && seen <= 90)) throw new Error("the eye looks 0° to 90° from the vertical");
  const s = n * Math.sin(radians(seen));
  if (s >= 1) return null;
  return 90.0 - degrees(Math.asin(s));
}

export function transmitted(n: number, elevation: number): number {
  if (!(elevation >= 0 && elevation <= 90)) throw new Error("the sky is 0° to 90° above the horizon");
  const cosI = Math.sin(radians(elevation));
  const sinI = Math.cos(radians(elevation));
  const cosT = Math.sqrt(1 - (sinI / n) ** 2);
  const rs = (cosI - n * cosT) / (cosI + n * cosT);
  const rp = (cosT - n * cosI) / (cosT + n * cosI);
  return 1 - 0.5 * (rs * rs + rp * rp);
}

export function through(pool: Pool, nm: number, seen: number): number {
  const n = indexAt(pool, nm);
  const up = elevationDeg(n, seen);
  return up === null ? 0.0 : transmitted(n, up);
}

export const radiusM = (pool: Pool) => pool.eye_m * Math.tan(Math.asin(1 / pool.index));

export const surfaceXM = (pool: Pool, seen: number) => pool.eye_m * Math.tan(radians(seen));

/** The engine's `Sight`. */
export interface Sight {
  seen_deg: number;
  kind: "sky" | "mirror";
  elevation_deg: number | null;
  surface_m: number;
  bottom_m: number | null;
  light: number;
}

export function looking(pool: Pool, seen: number): Sight {
  if (!(seen >= 0 && seen < 90)) throw new Error("the eye looks 0° to under 90° from the vertical");
  const up = elevationDeg(pool.index, seen);
  const surface = surfaceXM(pool, seen);
  if (up === null) {
    const bottom = (pool.eye_m + pool.bottom_m) * Math.tan(radians(seen));
    return { seen_deg: seen, kind: "mirror", elevation_deg: null, surface_m: surface, bottom_m: bottom, light: 1.0 };
  }
  return {
    seen_deg: seen,
    kind: "sky",
    elevation_deg: up,
    surface_m: surface,
    bottom_m: null,
    light: transmitted(pool.index, up),
  };
}

/** The engine's `WindowFigures`. */
export interface WindowFigures {
  critical_deg: number;
  across_deg: number;
  radius_m: number;
  diameter_m: number;
  per_depth: number;
  straight_up: number;
  low_sky_deg: number;
  mirror_from_m: number;
  red_rim_deg: number;
  blue_rim_deg: number;
  fringe_deg: number;
}

export function figures(pool: Pool): WindowFigures {
  const rim = criticalDeg(pool.index);
  const radius = radiusM(pool);
  const red = criticalDeg(indexAt(pool, RED_NM));
  const blue = criticalDeg(indexAt(pool, BLUE_NM));
  return {
    critical_deg: rim,
    across_deg: 2 * rim,
    radius_m: radius,
    diameter_m: 2 * radius,
    per_depth: radius / pool.eye_m,
    straight_up: 1 - transmitted(pool.index, 90.0),
    low_sky_deg: rim - seenDeg(pool.index, LOW_SKY_DEG),
    mirror_from_m: (pool.eye_m + pool.bottom_m) * Math.tan(radians(rim)),
    red_rim_deg: red,
    blue_rim_deg: blue,
    fringe_deg: red - blue,
  };
}
