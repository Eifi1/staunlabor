/**
 * The cricket that tells the temperature, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cricket_thermometer.py` (three crickets'
 * chirps a minute over the temperature, the four recipes, the whole chirps in a
 * time, the reading and how far it is off, the spread of the measured crickets
 * and the curve with a fixed Q10), held to it by `simulate.test.ts`.
 *
 * Why here: the cricket on the page chirps at once in its pace, and is counted
 * while it does. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

export const LINES = { east: [4.56, -184.53], west: [4.8, -182.4], riley: [2.8, -104.7] } as const;
export const PULSES = { east: 8, west: 8, riley: 11 } as const;
export const PULSE_LINE = [1.243, -43.94] as const;
export const RECIPES = {
  celsius: [7, 5, "C"],
  walker: [13, 40, "F"],
  west: [12.5, 38, "F"],
  dolbear: [15, 40, "F"],
} as const;
export const COLDEST_F = 48;
export const COOLEST_F = 64;
export const WARMEST_F = 88;
export const TEMP_C = [5, 35] as const;
export const MEETS_C = 15;
/** Walker's Fig. 12, read off the print: °F and chirps a minute. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [64, 111],
  [64, 109],
  [66, 111],
  [66, 109],
  [68, 129],
  [69, 135],
  [70, 137],
  [70, 136],
  [70, 136],
  [70, 135],
  [70, 132],
  [70, 129],
  [74, 153],
  [75, 158],
  [75, 156],
  [75, 155],
  [75.5, 159],
  [75.5, 165],
  [76, 166],
  [76, 175],
  [76, 155],
  [77, 169],
  [79, 180],
  [79, 184],
  [79, 170],
  [80, 183],
  [80, 181],
  [79.5, 179],
  [80, 179],
  [80, 177],
  [80, 174],
  [84, 200],
  [85, 207],
  [88, 229],
  [88, 209],
];

export type Singer = keyof typeof LINES;
export type Recipe = keyof typeof RECIPES;

/** The engine's `Setup`: the temperature, °C; which cricket sings; which recipe is used. */
export interface Setup {
  temp_c: number;
  singer: Singer;
  recipe: Recipe;
}

/** The engine's `CricketFigures`. */
export interface CricketFigures {
  sings: boolean;
  below: boolean;
  beyond: boolean;
  rate_min: number;
  steady_min: number;
  pulses: number;
  pulse_rate_s: number;
  count: number;
  reading_c: number | null;
  reading_f: number | null;
  error_c: number | null;
  worth_c: number;
  spread_c: number;
  q10: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.temp_c >= TEMP_C[0] && s.temp_c <= TEMP_C[1])) {
    throw new Error("the evening is 5 to 35 degrees Celsius warm");
  }
  if (!Object.hasOwn(LINES, s.singer)) {
    throw new Error("the cricket is an eastern or a western snowy tree cricket or Riley's");
  }
  if (!Object.hasOwn(RECIPES, s.recipe)) throw new Error("the recipe is one of the page's four");
}

function fahrenheit(tempC: number): number {
  return (tempC * 9) / 5 + 32;
}

export function celsius(tempF: number): number {
  return ((tempF - 32) * 5) / 9;
}

export function rateMin(singer: Singer, tempC: number): number {
  const [slope, intercept] = LINES[singer];
  return slope * fahrenheit(tempC) + intercept;
}

function q10(singer: Singer): number {
  return rateMin(singer, MEETS_C + 10) / rateMin(singer, MEETS_C);
}

export function steadyMin(singer: Singer, tempC: number): number {
  return rateMin(singer, MEETS_C) * q10(singer) ** ((tempC - MEETS_C) / 10);
}

export function chirps(rate: number, seconds: number): number {
  return Math.floor((rate * seconds) / 60 + 0.5);
}

function spreadC(): number {
  const [slope] = LINES.east;
  const squares = MEASURED.reduce((sum, [f, n]) => sum + (n - rateMin("east", celsius(f))) ** 2, 0);
  return ((Math.sqrt(squares / MEASURED.length) / slope) * 5) / 9;
}

export function figures(s: Setup): CricketFigures {
  checkSetup(s);
  const warmF = fahrenheit(s.temp_c);
  const sings = warmF >= COLDEST_F;
  const rate = sings ? rateMin(s.singer, s.temp_c) : 0;
  const [seconds, add, scale] = RECIPES[s.recipe];
  const count = chirps(rate, seconds);
  const total = count + add;
  const readingC = scale === "C" ? total : celsius(total);
  return {
    sings,
    below: sings && s.singer === "east" && warmF < COOLEST_F,
    beyond: s.singer === "east" && warmF > WARMEST_F,
    rate_min: rate,
    steady_min: sings ? steadyMin(s.singer, s.temp_c) : 0,
    pulses: sings ? PULSES[s.singer] : 0,
    pulse_rate_s: sings ? PULSE_LINE[0] * warmF + PULSE_LINE[1] : 0,
    count,
    reading_c: sings ? readingC : null,
    reading_f: sings ? fahrenheit(readingC) : null,
    error_c: sings ? readingC - s.temp_c : null,
    worth_c: scale === "C" ? 1 : 5 / 9,
    spread_c: spreadC(),
    q10: q10(s.singer),
  };
}
