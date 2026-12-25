/**
 * A teaspoon like a mountain, in the browser: the engine's figures of a squeezed star (`neutron_star_matter.py`), ported function
 * for function and held to it by `simulate/cases` (`simulate.test.ts`). The page asks this file, not a route. What the model is
 * and what it leaves out stands in the engine's docstring.
 */

/** CODATA 2022, SI: the speed of light, the gravitational constant, the atomic mass unit. */
const LIGHT_M_S = 299_792_458;
const G = 6.6743e-11;
const UNIT_KG = 1.66053906892e-27;
/** The sun's G·M, m³/s², and radius, km; standard gravity, m/s². */
const SUN_GM = 1.3271244e20;
const SUN_KM = 695_700;
const EARTH_G = 9.80665;

/** The density inside heavy atomic nuclei, kg/m³, and the share of it from which on the star counts as dense as one. */
const NUCLEAR_KG_M3 = 0.15e45 * UNIT_KG;
const DENSE_SHARE = 0.5;

/** A metric teaspoon, m³; granite, kg/m³; the drop, m. */
const SPOON_M3 = 5e-6;
const GRANITE_KG_M3 = 2700;
const DROP_M = 1;

/** What the page takes: the mass in suns, the radius in km. */
export const MASS_SUNS = [1, 2.2] as const;
export const RADIUS_KM = [3, 700_000] as const;

/** A star: its mass in suns, its radius in km. */
export interface Star {
  mass_suns: number;
  radius_km: number;
}

export type StarName = "sun" | "sirius" | "typical" | "heavy";
export const STARS: Record<StarName, Star> = {
  sun: { mass_suns: 1, radius_km: SUN_KM },
  sirius: { mass_suns: 1.018, radius_km: 5634 },
  typical: { mass_suns: 1.4, radius_km: 12.45 },
  heavy: { mass_suns: 2.08, radius_km: 12.35 },
};

/** A teaspoon of a nucleus, kg. */
export const NUCLEAR_SPOON_KG = NUCLEAR_KG_M3 * SPOON_M3;

/** The figures of a ball that stands: see the engine's `StarFigures`. */
interface Standing {
  density_kg_m3: number;
  nuclei: number;
  spoon_kg: number;
  cube_m: number;
  gravity_earths: number;
  drop_m_s: number;
  pressure_pa: number;
}

export interface StarFigures {
  outcome: "thin" | "dense" | "falls";
  /** `null` where nothing holds the ball. */
  standing: Standing | null;
  nucleus_km: number;
  limit_km: number;
}

const nucleusKm = (massSuns: number) => Math.cbrt((3 * massSuns * SUN_GM) / G / (4 * Math.PI * NUCLEAR_KG_M3)) / 1000;

/** The page's numbers for `star`. */
export function figures(star: Star): StarFigures {
  if (!(star.mass_suns >= MASS_SUNS[0] && star.mass_suns <= MASS_SUNS[1])) {
    throw new Error("the star has 1 to 2.2 suns' mass");
  }
  if (!(star.radius_km >= RADIUS_KM[0] && star.radius_km <= RADIUS_KM[1])) {
    throw new Error("the star's radius is 3 to 700 000 km");
  }
  const gm = star.mass_suns * SUN_GM;
  const radius = star.radius_km * 1000;
  const horizon = (2 * gm) / LIGHT_M_S ** 2;
  const limit = (9 / 8) * horizon;
  const always = { nucleus_km: nucleusKm(star.mass_suns), limit_km: limit / 1000 };
  if (radius <= limit) return { outcome: "falls", standing: null, ...always };
  const density = (3 * gm) / G / (4 * Math.PI * radius ** 3);
  const spoon = density * SPOON_M3;
  // 1 − w written so that the sun, whose w is nearly one, keeps its digits.
  const w = Math.sqrt(1 - horizon / radius);
  const short = horizon / radius / (1 + w);
  const gravity = gm / (radius ** 2 * w);
  return {
    outcome: density >= DENSE_SHARE * NUCLEAR_KG_M3 ? "dense" : "thin",
    standing: {
      density_kg_m3: density,
      nuclei: density / NUCLEAR_KG_M3,
      spoon_kg: spoon,
      cube_m: Math.cbrt(spoon / GRANITE_KG_M3),
      gravity_earths: gravity / EARTH_G,
      drop_m_s: Math.sqrt(2 * gravity * DROP_M),
      pressure_pa: (density * LIGHT_M_S ** 2 * short) / (2 - 3 * short),
    },
    ...always,
  };
}
