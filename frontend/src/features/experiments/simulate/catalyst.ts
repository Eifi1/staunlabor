/**
 * The car's catalyst, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/car_catalyst.py` — how fast carbon monoxide burns in the
 * bare gas and on the coated wall, what finds a partner at each mixture, what is converted along the
 * channel and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the molecules move at 60 frames a second and each slider redraws two curves at once.
 * Closed forms, no time loop. A change to the model is made in Python first.
 */

export const GAS = 8.314462618;
export const CALORIE = 4.184;
export const ZERO_C = 273.15;
export const PRESSURE_PA = 101_325;
export const BARE_FACTOR = 10 ** 14.6;
export const BARE_BARRIER_CAL = 40_000;
export const COATED_BARRIER_J = 107e3;
export const LIGHT_OFF_C = 220;
export const SPACE_VELOCITY_S = 30;
export const OCTANE_O2 = 12.5;
export const OCTANE_CO2 = 8;
export const OCTANE_H2O = 9;
export const NITROGEN = 3.773;
export const EXCHANGED = 0.0078;
export const LEAN_HALF = 0.007;
export const CELLS_PER_IN2 = 400;
export const WALL_MM = 0.165;
export const DIAMETER_MM = 105.7;
export const LENGTH_MM = 98;
export const INCH_MM = 25.4;
export const COLDEST_C = 20;
export const HOTTEST_C = 900;
export const RICHEST = 0.97;
export const LEANEST = 1.03;
export const SHORTEST_MS = 10;
export const LONGEST_MS = 300;

export type Wall = "coated" | "bare";

/** The engine's `Setup`: the temperature, air over what the fuel needs, the time in the channel, the wall. */
export interface Setup {
  temperature_c: number;
  air_ratio: number;
  time_ms: number;
  wall: Wall;
}

/** The parts of the CO and of the NO: that find a partner, or that are converted, 0 to 1. */
export interface Parts {
  co: number;
  no: number;
}

/** The engine's `CatalystFigures`. */
export interface CatalystFigures {
  share_co: number;
  share_no: number;
  converted_co: number;
  converted_no: number;
  barrier_j: number;
  light_off_c: number;
  bare_half_s: number;
  channels: number;
  wall_m2: number;
}

function checkSetup({ temperature_c, air_ratio, time_ms, wall }: Setup): void {
  if (!(temperature_c >= COLDEST_C && temperature_c <= HOTTEST_C)) {
    throw new Error(`the exhaust is ${COLDEST_C} to ${HOTTEST_C} °C hot`);
  }
  if (!(air_ratio >= RICHEST && air_ratio <= LEANEST)) {
    throw new Error(`the air ratio is ${RICHEST} to ${LEANEST}`);
  }
  if (!(time_ms >= SHORTEST_MS && time_ms <= LONGEST_MS)) {
    throw new Error(`the gas stays ${SHORTEST_MS} to ${LONGEST_MS} ms in the channel`);
  }
  if (wall !== "coated" && wall !== "bare") throw new Error("the wall is coated or bare");
}

const exhaustMolecules = OCTANE_CO2 + OCTANE_H2O + NITROGEN * OCTANE_O2;

/** How fast CO burns, a second: in the bare gas, and by the coated wall alone. */
function rates(temperatureC: number): { bare: number; coated: number } {
  const kelvin = temperatureC + ZERO_C;
  const dense = PRESSURE_PA / (GAS * kelvin) / 1e6;
  const water = (OCTANE_H2O / exhaustMolecules) * dense;
  const oxygen = (EXCHANGED / 2) * dense;
  const bare = BARE_FACTOR * Math.exp((-BARE_BARRIER_CAL * CALORIE) / (GAS * kelvin)) * water ** 0.5 * oxygen ** 0.25;
  const colder = 1 / kelvin - 1 / (LIGHT_OFF_C + ZERO_C);
  return { bare, coated: Math.log(2) * SPACE_VELOCITY_S * Math.exp((-COATED_BARRIER_J / GAS) * colder) };
}

function shares(airRatio: number): Parts {
  const excess = airRatio - 1;
  if (excess < 0) {
    const missing = (-excess * 2 * OCTANE_O2) / exhaustMolecules;
    return { co: EXCHANGED / (EXCHANGED + missing), no: 1 };
  }
  return { co: 1, no: LEAN_HALF ** 2 / (LEAN_HALF ** 2 + excess ** 2) };
}

function lightOffC(timeMs: number, wall: Wall): number {
  let low = 0;
  let high = 1500;
  for (let i = 0; i < 60; i += 1) {
    const middle = (low + high) / 2;
    const { bare, coated } = rates(middle);
    const rate = wall === "coated" ? bare + coated : bare;
    if ((rate * timeMs) / 1000 < Math.log(2)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** What is converted after `way` of the channel, 0 to 1. */
export function converted(setup: Setup, way = 1): Parts {
  checkSetup(setup);
  const { bare, coated } = rates(setup.temperature_c);
  const onWall = setup.wall === "coated";
  const share = shares(setup.air_ratio);
  const seconds = (way * setup.time_ms) / 1000;
  return {
    co: -share.co * Math.expm1(-(onWall ? bare + coated : bare) * seconds),
    // Subtracted from 0, so that nothing converted is 0 and not -0.
    no: 0 - share.no * Math.expm1(-(onWall ? coated : 0) * seconds),
  };
}

export function figures(setup: Setup): CatalystFigures {
  checkSetup(setup);
  const share = shares(setup.air_ratio);
  const done = converted(setup);
  const pitch = INCH_MM / Math.sqrt(CELLS_PER_IN2);
  const channels = ((Math.PI / 4) * DIAMETER_MM ** 2) / pitch ** 2;
  return {
    share_co: share.co,
    share_no: share.no,
    converted_co: done.co,
    converted_no: done.no,
    barrier_j: setup.wall === "coated" ? COATED_BARRIER_J : BARE_BARRIER_CAL * CALORIE,
    light_off_c: lightOffC(setup.time_ms, setup.wall),
    bare_half_s: Math.log(2) / rates(setup.temperature_c).bare,
    channels,
    wall_m2: (channels * 4 * (pitch - WALL_MM) * LENGTH_MM) / 1e6,
  };
}
