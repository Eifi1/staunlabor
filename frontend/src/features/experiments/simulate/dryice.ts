/**
 * Dry ice, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/dry_ice.py` — Span and Wagner's
 * curves of the vapour over the solid and over the liquid and of the melting, what the ice goes through at a pressure, the
 * warming with its halts, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the warming plays at 60 frames a second and the drawings follow the sliders at once. Closed forms and a
 * bisection of 60 halvings, no time loop. Not ported: the page's start, which the page takes from the defaults. A change to
 * the model is made in Python first.
 */

export const TRIPLE_K = 216.592;
export const TRIPLE_PA = 517_950.0;
const CRITICAL_K = 304.1282;
const CRITICAL_PA = 7_377_300.0;
const SUBLIMES = [
  [-14.740846, 1.0],
  [2.4327015, 1.9],
  [-5.3061778, 2.9],
] as const;
const BOILS = [
  [-7.0602087, 1.0],
  [1.9391218, 1.5],
  [-1.6463597, 2.0],
  [-3.2995634, 4.0],
] as const;
const MELTS = [1955.539, 2055.4593] as const;

export const ZERO_K = 273.15;
export const BAR_PA = 100_000.0;
export const ATMOSPHERE_PA = 101_325.0;
export const WATER_TRIPLE_PA = 611.657;
const GAS_J_MOL_K = 8.314462618;
const MOLAR_KG = 0.0440098;
const ROOM_K = 293.15;
const SOLID_KG_M3 = 1562.0;

export const PRESSURES_BAR = [0.1, 70.0] as const;
export const TEMPERATURES_C = [-120.0, 30.0] as const;
export const MASSES_KG = [0.1, 10.0] as const;
export const ROOMS_M3 = [2.0, 100.0] as const;
const HALT_K = 30.0;
const HALVINGS = 60;

export type Phase = "solid" | "liquid" | "gas";

/** The engine's `Setup`: the pressure held, bar; the temperature, °C; how much of a change is done where the temperature
 *  stands at one; the ice, kg, and the room, m³. */
export interface Setup {
  pressure_bar: number;
  celsius: number;
  turned: number;
  ice_kg: number;
  room_m3: number;
}

/** The engine's `Change`: one change of state on the way up. */
interface Change {
  celsius: number;
  before: Phase;
  after: Phase;
}

/** The engine's `Figures`. */
export interface DryiceFigures {
  changes: Change[];
  solid: number;
  liquid: number;
  gas: number;
  own_bar: number;
  liquid_from_bar: number;
  water_from_bar: number;
  gas_l: number;
  growth: number;
  share: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals; not-a-number is refused too. */
function checkSetup(s: Setup): void {
  const asked = [
    [s.pressure_bar, PRESSURES_BAR, "the pressure is", "bar"],
    [s.celsius, TEMPERATURES_C, "the temperature is", "°C"],
    [s.turned, [0, 1], "the share turned is", ""],
    [s.ice_kg, MASSES_KG, "the ice is", "kg"],
    [s.room_m3, ROOMS_M3, "the room is", "m³"],
  ] as const;
  for (const [value, [low, high], what, unit] of asked) {
    if (!(value >= low && value <= high)) throw new Error(`${what} ${low} to ${high} ${unit}`);
  }
}

const series = (terms: readonly (readonly [number, number])[], rest: number) =>
  terms.reduce((sum, [a, n]) => sum + a * rest ** n, 0);

export function sublimationPa(kelvin: number): number {
  return TRIPLE_PA * Math.exp((TRIPLE_K / kelvin) * series(SUBLIMES, 1 - kelvin / TRIPLE_K));
}

export function vapourPa(kelvin: number): number {
  return CRITICAL_PA * Math.exp((CRITICAL_K / kelvin) * series(BOILS, 1 - kelvin / CRITICAL_K));
}

export function meltingK(pascal: number): number {
  const [a1, a2] = MELTS;
  return TRIPLE_K * (1 + (Math.sqrt(a1 * a1 + 4 * a2 * (pascal / TRIPLE_PA - 1)) - a1) / (2 * a2));
}

/** The temperature at which the own pressure reaches `pascal`, by halving. */
function where(pascal: number, liquid: boolean): number {
  const curve = liquid ? vapourPa : sublimationPa;
  let [low, high] = liquid ? [TRIPLE_K, CRITICAL_K] : [TEMPERATURES_C[0] + ZERO_K, TRIPLE_K];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (curve(middle) < pascal) low = middle;
    else high = middle;
  }
  return high;
}

export function changes(pressureBar: number): Change[] {
  const pascal = pressureBar * BAR_PA;
  if (pascal <= TRIPLE_PA) return [{ celsius: where(pascal, false) - ZERO_K, before: "solid", after: "gas" }];
  const melts = meltingK(pascal);
  const boils = Math.max(melts, where(pascal, true));
  return [
    { celsius: melts - ZERO_K, before: "solid", after: "liquid" },
    { celsius: boils - ZERO_K, before: "liquid", after: "gas" },
  ];
}

export function warmed(setup: Setup, degrees: number): Setup {
  checkSetup(setup);
  if (!(degrees >= 0)) throw new Error("warming is naught or more");
  let { celsius, turned } = setup;
  let left = degrees;
  for (const change of changes(setup.pressure_bar)) {
    if (change.celsius < celsius || (change.celsius === celsius && turned >= 1)) continue;
    if (change.celsius > celsius) {
      if (left < change.celsius - celsius) return { ...setup, celsius: celsius + left, turned: 0 };
      left -= change.celsius - celsius;
      celsius = change.celsius;
      turned = 0;
    }
    const needs = (1 - turned) * HALT_K;
    if (left < needs) return { ...setup, celsius, turned: turned + left / HALT_K };
    left -= needs;
    turned = 1;
  }
  if (left === 0) return { ...setup, celsius, turned };
  return { ...setup, celsius: Math.min(TEMPERATURES_C[1], celsius + left), turned: 0 };
}

export function figures(setup: Setup): DryiceFigures {
  checkSetup(setup);
  const way = changes(setup.pressure_bar);
  const done = way.map((c) => (c.celsius < setup.celsius ? 1 : c.celsius === setup.celsius ? setup.turned : 0));
  const last = done[done.length - 1];
  const kelvin = setup.celsius + ZERO_K;
  const own = kelvin < TRIPLE_K ? sublimationPa(kelvin) : vapourPa(kelvin);
  const gasM3 = (setup.ice_kg * GAS_J_MOL_K * ROOM_K) / (MOLAR_KG * ATMOSPHERE_PA);
  return {
    changes: way,
    solid: 1 - done[0],
    liquid: done[0] - last,
    gas: last,
    own_bar: own / BAR_PA,
    liquid_from_bar: TRIPLE_PA / BAR_PA,
    water_from_bar: WATER_TRIPLE_PA / BAR_PA,
    gas_l: 1000 * gasM3,
    growth: (gasM3 * SOLID_KG_M3) / setup.ice_kg,
    share: 1 - Math.exp(-gasM3 / setup.room_m3),
  };
}
