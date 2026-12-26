/**
 * The hundred-year flood, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/return_period.py` — what some
 * years hold for a house, a hundred houses drawn, a measured record with the flow read off it, and how widely such readings scatter —
 * held to it by `simulate.test.ts`.
 *
 * Why here: every slider answers at once. The generator (Mulberry32) works on 32-bit integers, so a seed gives the same rivers here as
 * in the engine. There is no route; a change is made in Python first.
 */

import type { HundredfloodRequest } from "@/shared/types/experiments";

/** The yearly maxima of the Rhine at Basel, 1870 to 2015: the place and the scale of their distribution, m³/s, and its shape. */
const PLACE = 2583.24;
const SCALE = 586.87;
const SHAPE = -0.0525;
/** The bounds: the flood the house is safe up to, years; the years looked at; the drift, m³/s a year; the years measured. */
export const PERIOD: readonly [number, number] = [10, 1000];
export const YEARS: readonly [number, number] = [1, 100];
export const DRIFT: readonly [number, number] = [0, 10];
export const MEASURED: readonly [number, number] = [10, 150];
const HOUSES = 100;
/** Euler's constant, in the mean of Gumbel's distribution. */
const EULER_GAMMA = 0.5772156649015329;
/** So many records stand behind a band, and the band holds the middle 95 of 100. */
const RECORDS = 1000;
/** A flow rarer than this is given as this rare, years. */
export const RAREST = 1_000_000;

/** The records' and the band's dice are not the street's. */
const RECORD_DICE = 1_000_003;
const BAND_DICE = 2015;

/** The houses' height as a flow, m³/s; the chances of no, one, and two or more floods; and how rare that flow is in the last year. */
export interface Outlook {
  level: number;
  never: number;
  once: number;
  more: number;
  last_period: number;
}

/** The measured yearly maxima, their mean and their standard deviation, m³/s; the flow read off them; and how rare that flow is in
 *  truth, years. */
export interface FloodRecord {
  flows: readonly number[];
  mean: number;
  spread: number;
  estimate: number;
  period: number;
}

/** Mulberry32: draws between 0 and 1, neither included, the same here and in the engine. */
function dice(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296;
  };
}

function check({ period, years, drift, measured }: Omit<HundredfloodRequest, "seed">): void {
  const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;
  if (!(within(period, PERIOD) && within(years, YEARS) && within(drift, DRIFT) && within(measured, MEASURED)))
    throw new RangeError(
      `a flood of ${PERIOD[0]} to ${PERIOD[1]} years, ${YEARS[0]} to ${YEARS[1]} years, a drift from 0 to ${DRIFT[1]} m³/s a year, ` +
        `${MEASURED[0]} to ${MEASURED[1]} years measured`,
    );
}

/** The flow that this share of the years stays below, m³/s. */
const flowOf = (share: number) => PLACE + (SCALE / SHAPE) * ((-Math.log(share)) ** -SHAPE - 1);

/** The flow of the `T`-year flood, m³/s: `μ + σ/ξ·((−ln(1 − 1/T))^(−ξ) − 1)`. */
export function level(period: number): number {
  if (!(period > 1)) throw new RangeError("a period of more than one year");
  return flowOf(1 - 1 / period);
}

/** The chance that a year's maximum reaches this flow, m³/s. */
function chanceOf(flow: number): number {
  const room = Math.max(0, 1 + (SHAPE * (flow - PLACE)) / SCALE);
  return -Math.expm1(-(room ** (-1 / SHAPE)));
}

/** The chance of a flood in every year; the first is `1/T`, whatever the drift. */
function yearly(setup: HundredfloodRequest): number[] {
  check(setup);
  const height = level(setup.period);
  return Array.from({ length: setup.years }, (_, year) => chanceOf(height - setup.drift * year));
}

/** What the coming years hold for one house. */
export function outlook(setup: HundredfloodRequest): Outlook {
  const chances = yearly(setup);
  let [never, once] = [1, 0];
  for (const chance of chances) [never, once] = [never * (1 - chance), once * (1 - chance) + never * chance];
  return {
    level: level(setup.period),
    never,
    once,
    more: Math.max(0, 1 - never - once),
    last_period: 1 / chances[chances.length - 1],
  };
}

/** The years, counted from 1, in which each of the hundred houses was flooded. */
export function street(setup: HundredfloodRequest): number[][] {
  const draw = dice(setup.seed);
  const floods = Array.from({ length: HOUSES }, (): number[] => []);
  yearly(setup).forEach((chance, i) => {
    for (const house of floods) if (draw() < chance) house.push(i + 1);
  });
  return floods;
}

/** These flows' mean and standard deviation, and the `T`-year flow of the Gumbel distribution that has the same, m³/s. */
function readOff(flows: readonly number[], period: number): Omit<FloodRecord, "flows" | "period"> {
  const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);
  const mean = sum(flows) / flows.length;
  const spread = Math.sqrt(sum(flows.map((flow) => (flow - mean) ** 2)) / (flows.length - 1));
  const beta = (spread * Math.sqrt(6)) / Math.PI;
  return { mean, spread, estimate: mean - beta * (EULER_GAMMA + Math.log(-Math.log(1 - 1 / period))) };
}

/** Some years measured on the river as it is, without a drift, and what they say of the `T`-year flood. */
export function record(setup: HundredfloodRequest): FloodRecord {
  check(setup);
  const draw = dice(setup.seed + RECORD_DICE);
  const flows = Array.from({ length: setup.measured }, () => flowOf(draw()));
  const read = readOff(flows, setup.period);
  return { flows, ...read, period: 1 / Math.max(1 / RAREST, chanceOf(read.estimate)) };
}

/** Between which flows, m³/s, the middle 95 of 100 readings lie, each from as many measured years. */
export function band(period: number, measured: number): [number, number] {
  check({ period, years: 1, drift: 0, measured });
  const draw = dice(BAND_DICE);
  const found = Array.from(
    { length: RECORDS },
    () =>
      readOff(
        Array.from({ length: measured }, () => flowOf(draw())),
        period,
      ).estimate,
  ).sort((one, other) => one - other);
  const cut = RECORDS / 40;
  return [found[cut], found[RECORDS - cut - 1]];
}
