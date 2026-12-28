/**
 * How often a heart beats in a life, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lifetime_heartbeats.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the years run at 60 frames a second and the reader stops them where he likes. Not ported: the page's start, which the page
 * takes from the defaults. A change to the model, or to an animal, is made in Python first.
 */

const YEAR_MIN = 525960.0;

type Animal = readonly [number, number, number];

/** Mass, kg, pulse at rest, 1/min, and the longest life known, years, of 36 mammals. */
export const MAMMALS = {
  shrew: [0.002, 835.0, 3.2],
  mouse: [0.017, 710.0, 4.0],
  vole: [0.024, 633.2, 4.8],
  marmoset: [0.337, 230.0, 22.8],
  guineapig: [0.429, 231.4, 12.0],
  mink: [0.59, 333.0, 8.4],
  squirrelmonkey: [0.8, 231.0, 30.2],
  marten: [0.92, 243.0, 18.2],
  polecat: [1.03, 300.0, 11.1],
  echidna: [2.978, 59.0, 49.5],
  marmot: [3.35, 200.0, 17.4],
  cat: [3.9, 158.5, 30.0],
  sloth: [6.07, 63.0, 36.8],
  raccoondog: [7.46, 93.0, 16.6],
  jackal: [8.8, 128.0, 18.8],
  wombat: [17.5, 88.0, 29.9],
  porpoise: [28.7, 116.7, 20.4],
  commondolphin: [50.0, 71.0, 25.0],
  human: [62.0, 65.0, 122.5],
  dog: [64.4, 103.2, 27.0],
  llama: [115.0, 134.0, 28.9],
  tapir: [150.0, 58.5, 39.6],
  dolphin: [162.2, 81.0, 51.6],
  donkey: [177.5, 60.0, 47.0],
  okapi: [212.5, 43.5, 33.5],
  dromedary: [265.0, 27.0, 28.4],
  manatee: [320.1, 63.3, 69.0],
  camel: [433.0, 55.0, 35.4],
  sumatranrhino: [698.1, 46.0, 32.8],
  beluga: [986.0, 31.3, 40.0],
  indianrhino: [1600.0, 36.0, 43.5],
  orca: [2718.0, 44.0, 90.0],
  asianelephant: [3320.0, 40.6, 79.6],
  elephant: [6654.0, 41.5, 65.0],
  humpback: [30000.0, 32.5, 95.0],
  bluewhale: [70000.0, 13.0, 110.0],
} as const;
/** The red junglefowl's three numbers. */
export const FOWL: Animal = [0.78, 295.0, 30.0];

const PULSE = [241.0, -0.25] as const;
const LIFE = [0.851, 0.209] as const;
const YEARS = [0.0, 122.5] as const;

export type Mammal = keyof typeof MAMMALS;
export type AnimalName = Mammal | "fowl";

/** The engine's `Race`: two animals, born together, and the years since. */
export interface Race {
  one: AnimalName;
  other: AnimalName;
  years: number;
}

/** The engine's `Life`; beats in thousand millions. */
export interface Life {
  rate: number;
  years: number;
  lived: number;
  beats: number;
  total: number;
}

/** The engine's `RaceFigures`. */
export interface RaceFigures {
  one: Life;
  other: Life;
  rates_apart: number;
  totals_apart: number;
}

/** What the engine's `Race` refuses. */
function check({ one, other, years }: Race): void {
  for (const name of [one, other])
    if (name !== "fowl" && !Object.hasOwn(MAMMALS, name)) throw new Error("no animal of that name is here");
  if (!(years >= YEARS[0] && years <= YEARS[1])) throw new Error("the clock runs from 0 to 122.5 years");
}

/** The beats in `years` at `rate` a minute, thousand millions. */
const beatsIn = (rate: number, years: number) => (rate * years * YEAR_MIN) / 1e9;

function lifeOf(name: AnimalName, clock: number): Life {
  const [, rate, years] = name === "fowl" ? FOWL : MAMMALS[name];
  const lived = Math.min(clock, years);
  return { rate, years, lived, beats: beatsIn(rate, lived), total: beatsIn(rate, years) };
}

export function figures(race: Race): RaceFigures {
  check(race);
  const one = lifeOf(race.one, race.years);
  const other = lifeOf(race.other, race.years);
  return {
    one,
    other,
    rates_apart: Math.max(one.rate, other.rate) / Math.min(one.rate, other.rate),
    totals_apart: Math.max(one.total, other.total) / Math.min(one.total, other.total),
  };
}

/** What the two laws give a mammal of `massKg`: its pulse, its longest life and the beats in it. */
export function law(massKg: number): { rate: number; years: number; beats: number } {
  if (!(massKg > 0 && massKg < Infinity)) throw new Error("a mammal has a mass");
  const rate = PULSE[0] * massKg ** PULSE[1];
  const years = Math.exp(LIFE[0] + LIFE[1] * Math.log(1000 * massKg));
  return { rate, years, beats: beatsIn(rate, years) };
}

/** The 36 mammals together: their geometric mean, the fewest and the most, and how many lie between half and twice the mean. */
export function herd(): { middle: number; fewest: number; most: number; near: number } {
  const totals = Object.values(MAMMALS).map(([, rate, years]) => beatsIn(rate, years));
  const middle = Math.exp(totals.reduce((sum, total) => sum + Math.log(total), 0) / totals.length);
  return {
    middle,
    fewest: Math.min(...totals),
    most: Math.max(...totals),
    near: totals.filter((total) => middle / 2 <= total && total <= 2 * middle).length,
  };
}
