/**
 * The leap year, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/leap_year.py`:
 * the calendars' rules, how far spring drifts through their dates, and the season Christmas falls in. Held to
 * the engine by `simulate.test.ts`.
 *
 * Why here: the drawing and the chart follow the sliders and the years. Closed forms, no time loop. A change to the
 * model is made in Python first.
 */

export const RULES = ["none", "julian", "gregorian", "own"] as const;
type Rule = (typeof RULES)[number];

export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];
/** Spring, summer and autumn, days; winter lasts till the round is over. */
export const SEASON_DAYS = [92.75, 93.65, 89.85];

/** The months' lengths in a plain year, from March on. */
export const MONTH_DAYS = [31, 30, 31, 30, 31, 31, 30, 31, 30, 31, 31, 28];
export const START_DAY = 21;
const CHRISTMAS_DAYS = 279;

export const FROM_YEAR: readonly [number, number] = [1, 3000];
export const YEARS: readonly [number, number] = [0, 4000];
export const YEAR_DAYS: readonly [number, number] = [365.2, 365.3];
export const CYCLE: readonly [number, number] = [1, 400];

const SAME = 1e-9;

/** The engine's `Calendar`: the rule, the year in which spring begins on 21 March, the years since, the seasons' round,
 *  days, and the own rule's leap days in its years. */
export interface Calendar {
  rule: Rule;
  from_year: number;
  years: number;
  year_days: number;
  leap: number;
  cycle: number;
}

/** The engine's `CalendarFigures`. */
export interface CalendarFigures {
  leap_days: number;
  mean_days: number;
  drift_days: number;
  century_days: number;
  years_a_day: number | null;
  month: number;
  day: number;
  christmas_days: number;
  christmas: Season;
}

/** The engine's `Calendar.__post_init__`: the same bounds, the same refusals. */
function checkCalendar(calendar: Calendar): void {
  if (!RULES.includes(calendar.rule)) throw new Error(`the rule is one of ${RULES.join(", ")}`);
  const asked: [string, number, readonly [number, number]][] = [
    ["start year", calendar.from_year, FROM_YEAR],
    ["number of years", calendar.years, YEARS],
    ["cycle", calendar.cycle, CYCLE],
    ["number of leap days", calendar.leap, [0, calendar.cycle]],
  ];
  for (const [name, value, [low, high]] of asked) {
    if (!(Number.isInteger(value) && low <= value && value <= high)) {
      throw new Error(`the ${name} is a whole number, ${low} to ${high}`);
    }
  }
  if (!(YEAR_DAYS[0] <= calendar.year_days && calendar.year_days <= YEAR_DAYS[1])) {
    throw new Error(`the seasons' year is ${YEAR_DAYS[0]} to ${YEAR_DAYS[1]} days`);
  }
}

/** L: the leap days between 21 March of the start year and the same date so many years later. */
function leapDays(calendar: Calendar, years: number): number {
  const first = calendar.from_year;
  const last = first + years;
  const every = (n: number) => Math.floor(last / n) - Math.floor(first / n);
  if (calendar.rule === "none") return 0;
  if (calendar.rule === "own") return Math.floor((years * calendar.leap) / calendar.cycle);
  if (calendar.rule === "julian") return every(4);
  return every(4) - every(100) + every(400);
}

/** The calendar year's average length over its rule's whole cycle, days. */
function meanYearDays(calendar: Calendar): number {
  const shares = { none: 0, julian: 1 / 4, gregorian: 97 / 400, own: calendar.leap / calendar.cycle };
  return 365 + shares[calendar.rule];
}

/** How many days later by the calendar spring begins after so many years; earlier is negative. */
export function driftDays(calendar: Calendar, years: number): number {
  return years * (calendar.year_days - 365) - leapDays(calendar, years);
}

const modulo = (value: number, whole: number) => ((value % whole) + whole) % whole;

/** Month and day of the date so many days after 21 March, in a year without a leap day. */
function dateOf(days: number): [number, number] {
  let left = modulo(days + START_DAY - 1, 365);
  let month = 0;
  while (left >= MONTH_DAYS[month]) {
    left -= MONTH_DAYS[month];
    month += 1;
  }
  return [((month + 2) % 12) + 1, left + 1];
}

/** The northern season so many days after the March equinox, from 0 up to a whole round. */
function seasonOf(days: number): Season {
  let end = 0;
  for (const [i, length] of SEASON_DAYS.entries()) {
    end += length;
    if (days < end) return SEASONS[i];
  }
  return "winter";
}

/** The engine's `figures`: the page's numbers for a calendar after its years. */
export function figures(calendar: Calendar): CalendarFigures {
  checkCalendar(calendar);
  const mean = meanYearDays(calendar);
  const drift = driftDays(calendar, calendar.years);
  const miss = calendar.year_days - mean;
  const [month, day] = dateOf(Math.floor(0.5 + drift));
  const christmas = modulo(CHRISTMAS_DAYS - drift, calendar.year_days);
  return {
    leap_days: leapDays(calendar, calendar.years),
    mean_days: mean,
    drift_days: drift,
    century_days: 100 * miss,
    years_a_day: Math.abs(miss) > SAME ? 1 / Math.abs(miss) : null,
    month,
    day,
    christmas_days: christmas,
    christmas: seasonOf(christmas),
  };
}
