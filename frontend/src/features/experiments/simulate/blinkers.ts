/**
 * Two indicators in step, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/vernier_beat.py` (the
 * rates, what one gains a flash, the time from one meeting to the next and the meetings of a minute, the two lamps at a moment,
 * and the mark of a caliper's slide that meets the rule), held to it by `simulate.test.ts`.
 *
 * Why here: the lamps flash and the reader moves the sliders, both at once. Closed forms, no time loop. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in Python first.
 */

/** The engine's `Pair`: the two periods, and how much later the second's round begins. */
export interface Pair {
  first_s: number;
  second_s: number;
  late_s: number;
}

/** The engine's `BlinkersFigures`. */
export interface BlinkersFigures {
  first_per_min: number;
  second_per_min: number;
  gain_ms: number;
  meet_s: number | null;
  first_flashes: number | null;
  second_flashes: number | null;
  meetings_s: number[];
}

/** The engine's `Moment`: which lamps are lit, how far apart they are in rounds, and whether that is growing. */
export interface Moment {
  first_lit: boolean;
  second_lit: boolean;
  apart: number;
  parting: boolean;
}

/** The engine's `Reading`: a caliper's. */
export interface Reading {
  mark: number;
  miss_mm: number;
  read_mm: number;
}

export const PERIOD_S: readonly [number, number] = [0.5, 1.0];
export const LATE_S: readonly [number, number] = [0.0, 1.0];
export const CLOCK_S: readonly [number, number] = [0.0, 60.0];
/** The part of its round a lamp is lit. */
export const LIT = 0.5;
export const LENGTH_MM: readonly [number, number] = [0.0, 3.0];
/** One mark of the caliper's slide, mm. */
export const SLIDE_MM = 0.9;
const NEAR = 1e-9;

const within = (value: number, [low, high]: readonly [number, number]) =>
  Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Pair.__post_init__`: the same bounds, the same refusals. */
function checkPair(pair: Pair): void {
  if (!within(pair.first_s, PERIOD_S) || !within(pair.second_s, PERIOD_S)) {
    throw new Error("an indicator flashes every 0.5 to 1 s");
  }
  if (!within(pair.late_s, LATE_S)) throw new Error("the second begins 0 to 1 s later");
}

/** Where the first's lead `late/b + (1/a − 1/b)·t` is a whole number of rounds. */
function meetings(pair: Pair): number[] {
  const gain = 1 / pair.first_s - 1 / pair.second_s;
  if (gain === 0) return [];
  const lead = pair.late_s / pair.second_s;
  const way = gain > 0 ? 1 : -1;
  const found: number[] = [];
  for (let rounds = way * Math.ceil(way * lead - NEAR); ; rounds += way) {
    const at = Math.max(0, (rounds - lead) / gain);
    if (at > CLOCK_S[1] + NEAR) return found;
    found.push(at);
  }
}

export function figures(pair: Pair): BlinkersFigures {
  checkPair(pair);
  const { first_s: a, second_s: b } = pair;
  const apart = Math.abs(b - a);
  return {
    first_per_min: 60 / a,
    second_per_min: 60 / b,
    gain_ms: 1000 * apart,
    meet_s: apart ? (a * b) / apart : null,
    first_flashes: apart ? b / apart : null,
    second_flashes: apart ? a / apart : null,
    meetings_s: meetings(pair),
  };
}

function lit(rounds: number): boolean {
  const turned = rounds + NEAR;
  return turned - Math.floor(turned) < LIT;
}

/** The two lamps `at_s` on the clock. */
export function moment(pair: Pair, at_s: number): Moment {
  checkPair(pair);
  if (!within(at_s, CLOCK_S)) throw new Error("the clock runs from 0 to 60 s");
  const first = at_s / pair.first_s;
  const second = (at_s - pair.late_s) / pair.second_s;
  const turned = first - second + NEAR;
  const lead = Math.max(0, turned - Math.floor(turned) - NEAR);
  const ahead = lead < 0.5;
  return {
    first_lit: lit(first),
    second_lit: lit(second),
    apart: Math.min(lead, 1 - lead),
    parting: pair.first_s <= pair.second_s ? ahead : !ahead,
  };
}

/** The mark of the slide that meets a mark of the rule best, its nought standing at `length_mm`, and what is read. */
export function vernier(length_mm: number): Reading {
  if (!within(length_mm, LENGTH_MM)) throw new Error("the caliper is open 0 to 3 mm");
  const whole = Math.floor(length_mm + NEAR);
  const mark = Math.floor((length_mm - whole) / (1 - SLIDE_MM) + 0.5 + NEAR);
  const place = length_mm + mark * SLIDE_MM;
  return { mark, miss_mm: Math.abs(place - Math.floor(place + 0.5)), read_mm: whole + mark / 10 };
}
