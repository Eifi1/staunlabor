/**
 * The heavier, the smaller, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/white_dwarf.py` — the density and the
 * lengths of a gas of electrons, the star built from its middle out, the middle
 * that belongs to a mass, the limit, the star of slow electrons, the charts'
 * curves and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader pours matter on and the star shrinks at once. A star is
 * some hundred steps, and a figure looks through some fifty stars: a millisecond
 * or so. A change to the model is made in Python first.
 */

export const C = 299_792_458.0;
export const PLANCK = 6.62607015e-34;
export const G = 6.6743e-11;
export const ELECTRON_KG = 9.1093837139e-31;
export const UNIT_KG = 1.66053906892e-27;
export const SUN_GM = 1.3271244e20;
export const SUN_KM = 695_700.0;
export const EARTH_KM = 6371.0;
export const EARTH_G = 9.80665;

export type Matter = "carbon" | "iron";
export const NUCLEONS: Record<Matter, number> = { carbon: 2.0, iron: 56 / 26 };

export const FAST_MASS = 2.018236;
export const SLOW_EDGE = 3.653754;
export const SLOW_MASS = 2.714055;

export const FINENESS = 40;
export const MOST_STEPS = 2000;
export const LEAST_X = 1e-3;
export const MOST_X = 1e4;
export const HALVINGS = 48;

export type Measured = "eridani" | "procyon" | "stein" | "sirius";
/** Mass and its error in suns, radius and its error in the Sun's. */
export const MEASURED: Record<Measured, readonly [number, number, number, number]> = {
  eridani: [0.573, 0.018, 0.01308, 0.0002],
  procyon: [0.592, 0.006, 0.01232, 0.00032],
  stein: [0.675, 0.051, 0.0114, 0.0004],
  sirius: [1.018, 0.011, 0.008098, 0.000046],
};

export const FAMILY = 60;
export const FAMILY_X: readonly [number, number] = [0.2, 100.0];
export const LEAST_SUNS = 0.2;
export const MOST_SUNS = 1.6;

/** The engine's `Dwarf`: the star's mass in suns and what it is made of. */
export interface Dwarf {
  mass_suns: number;
  matter: Matter;
}

/** The engine's `Point`: one star of the family, for the charts. */
export interface Point {
  mass_suns: number;
  radius_km: number;
  middle_t_cm3: number;
  slow_suns: number;
}

/** The engine's `DwarfFigures`. */
export interface DwarfFigures {
  stands: boolean;
  radius_km: number | null;
  earths: number | null;
  middle_t_cm3: number | null;
  speed_share: number | null;
  gravity_earths: number | null;
  slow_km: number;
  limit_suns: number;
}

/** The engine's `Dwarf.__post_init__`: the same bounds, the same refusals. */
function check(dwarf: Dwarf): void {
  if (!(Number.isFinite(dwarf.mass_suns) && dwarf.mass_suns >= LEAST_SUNS && dwarf.mass_suns <= MOST_SUNS)) {
    throw new Error(`the star has ${LEAST_SUNS} to ${MOST_SUNS} suns' mass`);
  }
  if (!Object.hasOwn(NUCLEONS, dwarf.matter)) throw new Error("the star is of carbon or of iron");
}

function densityKgM3(matter: Matter): number {
  return ((8 * Math.PI) / 3) * NUCLEONS[matter] * UNIT_KG * ((ELECTRON_KG * C) / PLANCK) ** 3;
}

function lengthM(matter: Matter): number {
  return Math.sqrt((ELECTRON_KG * C ** 2) / (4 * Math.PI * G * densityKgM3(matter) * NUCLEONS[matter] * UNIT_KG));
}

function unitSuns(matter: Matter): number {
  return (4 * Math.PI * densityKgM3(matter) * lengthM(matter) ** 3 * G) / SUN_GM;
}

export function limitSuns(matter: Matter): number {
  return unitSuns(matter) * FAST_MASS;
}

const filling = (y: number) => (y > 1 ? (y * y - 1) ** 1.5 : 0);

/** The radius and the mass, in the equations' units, of the star whose middle has `x`. */
export function star(x: number): [number, number] {
  if (!(Number.isFinite(x) && x >= LEAST_X && x <= MOST_X)) {
    throw new Error(`the middle's x is ${LEAST_X} to ${MOST_X}`);
  }
  const middle = 1 + (x * x) / (1 + Math.sqrt(1 + x * x));
  const step = Math.sqrt((6 * (middle - 1)) / x ** 3) / FINENESS;
  let r = step;
  let m = (x ** 3 * r ** 3) / 3;
  let y = middle - (x ** 3 * r ** 2) / 6;
  for (let k = 0; k < MOST_STEPS && y > 1; k++) {
    const half = r + step / 2;
    const end = r + step;
    const a1 = -m / r ** 2;
    const b1 = r ** 2 * filling(y);
    const a2 = -(m + (step / 2) * b1) / half ** 2;
    const b2 = half ** 2 * filling(y + (step / 2) * a1);
    const a3 = -(m + (step / 2) * b2) / half ** 2;
    const b3 = half ** 2 * filling(y + (step / 2) * a2);
    const a4 = -(m + step * b3) / end ** 2;
    const b4 = end ** 2 * filling(y + step * a3);
    y += (step / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    m += (step / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    r = end;
  }
  return [1 / (1 / r - (y - 1) / m), m];
}

function depthFor(mass: number): number {
  let low = Math.log(LEAST_X);
  let high = Math.log(MOST_X);
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (star(Math.exp(middle))[1] < mass) low = middle;
    else high = middle;
  }
  return Math.exp((low + high) / 2);
}

export function slowRadiusKm(massSuns: number, matter: Matter): number {
  const x = (((massSuns / unitSuns(matter)) * 2 * Math.sqrt(2)) / SLOW_MASS) ** (2 / 3);
  return ((SLOW_EDGE / Math.sqrt(2 * x)) * lengthM(matter)) / 1000;
}

/** The stars of `matter` from the thinnest middle to the densest: the charts' curves. */
export function family(matter: Matter): Point[] {
  const [first, last] = FAMILY_X;
  const suns = unitSuns(matter);
  return Array.from({ length: FAMILY + 1 }, (_, k) => {
    const x = first * (last / first) ** (k / FAMILY);
    const [radius, mass] = star(x);
    return {
      mass_suns: mass * suns,
      radius_km: (radius * lengthM(matter)) / 1000,
      middle_t_cm3: (densityKgM3(matter) * x ** 3) / 1e9,
      slow_suns: (suns * SLOW_MASS * x ** 1.5) / (2 * Math.sqrt(2)),
    };
  });
}

export function figures(dwarf: Dwarf): DwarfFigures {
  check(dwarf);
  const { mass_suns, matter } = dwarf;
  const limit_suns = limitSuns(matter);
  const slow_km = slowRadiusKm(mass_suns, matter);
  if (mass_suns >= limit_suns) {
    return {
      stands: false,
      radius_km: null,
      earths: null,
      middle_t_cm3: null,
      speed_share: null,
      gravity_earths: null,
      slow_km,
      limit_suns,
    };
  }
  const x = depthFor(mass_suns / unitSuns(matter));
  const radiusM = star(x)[0] * lengthM(matter);
  return {
    stands: true,
    radius_km: radiusM / 1000,
    earths: radiusM / 1000 / EARTH_KM,
    middle_t_cm3: (densityKgM3(matter) * x ** 3) / 1e9,
    speed_share: x / Math.sqrt(1 + x * x),
    gravity_earths: (SUN_GM * mass_suns) / radiusM ** 2 / EARTH_G,
    slow_km,
    limit_suns,
  };
}
