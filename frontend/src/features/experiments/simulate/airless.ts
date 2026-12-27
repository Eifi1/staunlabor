/**
 * Where the air has gone, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/atmospheric_escape.py`, held to it by `simulate.test.ts`: the share of a gas's
 * molecules above the escape speed, how high they fly, and how long heat alone takes to carry the gas away.
 *
 * Why here: the picture answers the sliders at once. Closed forms, no time loop. A change to the model is made in Python first.
 */

const BOLTZMANN = 1.380649e-23;
const UNIT_KG = 1.6605390666e-27;
const YEAR_S = 3.15576e7;

export const ESCAPE_KM_S = [1, 12] as const;
export const RADIUS_KM = [1000, 10000] as const;
export const KELVIN = [50, 2000] as const;
export const MASS_U = [1, 44.01] as const;

const FLOW = 2.5;
export const AGE_YEARS = 4.5e9;
const DRAWN = 40;
const CURVE_STEPS = 48;
const CURVE_END = 3.2;
const CHART_MASSES = Array.from({ length: 44 }, (_, i) => i + 1);
const ROOT_PI = Math.sqrt(Math.PI);

/** The engine's `Gas`: the escape speed, km/s, the distance from the centre, km, the temperature, K, a molecule's mass, u. */
export interface Gas {
  escape_km_s: number;
  radius_km: number;
  kelvin: number;
  mass_u: number;
}

/** The engine's `GasFigures`; `null` in `rises` never returns. */
export interface GasFigures {
  jeans: number;
  probable_km_s: number;
  share_log10: number;
  scale_km: number;
  years_log10: number;
  kind: "flow" | "leaves" | "stays";
  rises: (number | null)[];
  curve: [number, number][];
  by_mass: [number, number][];
}

function within(value: number, [low, high]: readonly [number, number], says: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
}

/** The engine's bounds, which its `Gas` checks as it is made. */
function checkGas(gas: Gas): void {
  within(gas.escape_km_s, ESCAPE_KM_S, "the escape speed is 1 to 12 km/s");
  within(gas.radius_km, RADIUS_KM, "the gas leaves 1000 to 10000 km from the centre");
  within(gas.kelvin, KELVIN, "the gas has 50 to 2000 K");
  within(gas.mass_u, MASS_U, "a molecule has 1 to 44.01 u");
}

/** `ln(erfc(√λ) + 2√(λ/π)·e^(−λ))`: the series below 4, the continued fraction from there, which no underflow stops. */
function fasterLn(lam: number): number {
  const x = Math.sqrt(lam);
  if (lam < 4) {
    let term = x;
    let total = 0;
    for (let n = 1; n < 60; n++) {
      term *= (2 * lam) / (2 * n + 1);
      total += term;
    }
    return Math.log1p((-2 / ROOT_PI) * Math.exp(-lam) * total);
  }
  let tail = x;
  for (let n = 60; n > 0; n--) tail = x + n / 2 / tail;
  return -lam + Math.log((2 * x + 1 / tail) / ROOT_PI);
}

/** `(v/v_p)²` of the drawn molecules, the fastest first: the middle one of each equal share. */
function drawn(): number[] {
  return Array.from({ length: DRAWN }, (_, k) => {
    const wanted = Math.log((k + 0.5) / DRAWN);
    let [low, high] = [0, 12];
    for (let i = 0; i < 60; i++) {
      const middle = (low + high) / 2;
      if (fasterLn(middle) > wanted) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  });
}

const SQUARES = drawn();

/** `v_p = √(2kT/m)`. */
const probableMS = (kelvin: number, massU: number) => Math.sqrt((2 * BOLTZMANN * kelvin) / (massU * UNIT_KG));

/** `λ = (v_e/v_p)²`. */
const jeansOf = (gas: Gas, massU: number) => ((1000 * gas.escape_km_s) / probableMS(gas.kelvin, massU)) ** 2;

/** `t = H/w` in years, its logarithm: `H = r/λ`, `w = v_p/(2√π)·(1 + λ)·e^(−λ)`. */
function yearsLog10(gas: Gas, massU: number): number {
  const lam = jeansOf(gas, massU);
  const heightM = (1000 * gas.radius_km) / lam;
  const pace = (probableMS(gas.kelvin, massU) / (2 * ROOT_PI)) * (1 + lam);
  return (Math.log(heightM / pace / YEAR_S) + lam) / Math.LN10;
}

/** How high a molecule flies straight up, in radii of its start; `null` if it never returns. */
function rise(squares: number, lam: number): number | null {
  const x = squares / lam;
  return x < 1 ? x / (1 - x) : null;
}

function kindOf(lam: number, years: number): GasFigures["kind"] {
  if (lam < FLOW) return "flow";
  return years < Math.log10(AGE_YEARS) ? "leaves" : "stays";
}

/** The page's numbers. */
export function figures(gas: Gas): GasFigures {
  checkGas(gas);
  const lam = jeansOf(gas, gas.mass_u);
  const probable = probableMS(gas.kelvin, gas.mass_u) / 1000;
  const years = yearsLog10(gas, gas.mass_u);
  return {
    jeans: lam,
    probable_km_s: probable,
    share_log10: fasterLn(lam) / Math.LN10,
    scale_km: gas.radius_km / lam,
    years_log10: years,
    kind: kindOf(lam, years),
    rises: SQUARES.map((squares) => rise(squares, lam)),
    curve: Array.from({ length: CURVE_STEPS + 1 }, (_, i) => {
      const u = (CURVE_END * i) / CURVE_STEPS;
      return [u * probable, u * u * Math.exp(1 - u * u)];
    }),
    by_mass: CHART_MASSES.map((mass) => [mass, yearsLog10(gas, mass)]),
  };
}
