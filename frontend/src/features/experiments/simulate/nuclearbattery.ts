/**
 * Nearly fifty years of power without the Sun, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/radioisotope_battery.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the years along and both rows of lamps follow at once. Closed forms, no time loop.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const HALF_LIFE_A = 87.7;
const DECAY_MEV = 5.593;
const MASS_U = 238.0496;
const MEV_J = 1.602176634e-13;
const AVOGADRO = 6.02214076e23;
const YEAR_S = 31_557_600.0;
const HEAT_W = 7200.0;
/** What Voyager 1's generators really gave: years after the launch, W. */
export const READINGS = [
  [0.0, 470.0],
  [23.3, 315.0],
  [30.3, 285.0],
  [45.0, 230.0],
] as const;
const LAUNCH_W = READINGS[0][1];
const FITTED = READINGS[3];
const AGEING_A = Math.log((LAUNCH_W * 2 ** (-FITTED[0] / HALF_LIFE_A)) / FITTED[1]) / FITTED[0];
const SUN_W_M2 = 1361.0;
const JUNO = [486.0, 50.0, 5.2] as const;
const WAY = [
  [0.0, 1.0],
  [1.496, 5.2],
  [3.187, 9.5],
  [20.45, 69.4],
  [27.28, 94.0],
  [34.97, 121.0],
  [49.2, 173.0],
] as const;
const SPEED_AU_A = (17.0 * YEAR_S) / 149_597_870.7;

type Ends = readonly [number, number];
export const YEARS: Ends = [0.0, 60.0];
export const PANEL_M2: Ends = [10.0, 200.0];

export type Couples = "ageing" | "fresh";

/** The engine's `Setup`: years since the launch, whether the thermocouples age, the panel's area, m². */
export interface Setup {
  years: number;
  couples: Couples;
  panel_m2: number;
}

/** The engine's `Figures`. */
export interface NuclearbatteryFigures {
  heat_w: number;
  fuel_kg: number;
  electric_w: number;
  efficiency: number;
  lost_w: number;
  distance_au: number;
  sunlight_w_m2: number;
  panel_w: number;
  needed_m2: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  if (!(s.years >= YEARS[0] && s.years <= YEARS[1])) throw new Error("the years since the launch are 0 to 60");
  if (s.couples !== "ageing" && s.couples !== "fresh") throw new Error("the thermocouples are ageing or fresh");
  if (!(s.panel_m2 >= PANEL_M2[0] && s.panel_m2 <= PANEL_M2[1])) throw new Error("the panel is 10 to 200 m²");
}

function gramW(): number {
  return (Math.LN2 / (HALF_LIFE_A * YEAR_S)) * (AVOGADRO / MASS_U) * DECAY_MEV * MEV_J;
}

function distanceAu(years: number): number {
  for (let k = 1; k < WAY.length; k++) {
    const [t0, r0] = WAY[k - 1];
    const [t1, r1] = WAY[k];
    if (years <= t1) return r0 + ((r1 - r0) * (years - t0)) / (t1 - t0);
  }
  const [last, far] = WAY[WAY.length - 1];
  return far + SPEED_AU_A * (years - last);
}

function electricW(years: number, couples: Couples): number {
  const ageing = couples === "ageing" ? Math.exp(-AGEING_A * years) : 1.0;
  return LAUNCH_W * 2 ** (-years / HALF_LIFE_A) * ageing;
}

export function figures(s: Setup): NuclearbatteryFigures {
  check(s);
  const heat = HEAT_W * 2 ** (-s.years / HALF_LIFE_A);
  const electric = electricW(s.years, s.couples);
  const r = distanceAu(s.years);
  const [junoW, junoM2, junoAu] = JUNO;
  const perM2 = (junoW / junoM2) * (junoAu / r) ** 2;
  return {
    heat_w: heat,
    fuel_kg: heat / gramW() / 1000,
    electric_w: electric,
    efficiency: electric / heat,
    lost_w: electric - electricW(s.years + 1, s.couples),
    distance_au: r,
    sunlight_w_m2: SUN_W_M2 / r ** 2,
    panel_w: perM2 * s.panel_m2,
    needed_m2: electric / perM2,
  };
}
