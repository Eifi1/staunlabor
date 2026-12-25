/**
 * When Easter is, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/computus.py`: the
 * Gregorian calendar's rule, the true full moon and equinox beside it, the 19-year cycle and how often every date comes.
 * Held to the engine by `simulate.test.ts`.
 *
 * Why here: the calendar sheet follows the year as it runs. Whole numbers and closed forms, no time loop. A change to
 * the model is made in Python first.
 */

export const YEARS: readonly [number, number] = [1583, 2500];
export const CYCLE = 19;
export const ROUND_YEARS = 5_700_000;
const ROUND_CENTURIES = 3000;

const MONTH_D = 29.53058868;
const FIRST_NEW_MOON = 2415020.75933;
const EQUINOX_2000 = 2451623.5 + (7 + 35 / 60) / 24;
const SPRING_YEAR_D = 365.24237;
/** The Julian day at 0 h of 1 January 1970, from which the browser's dates count (the engine counts from the year 1). */
const JULIAN_DAY_1970 = 2440587.5;
const DAY_MS = 86_400_000;

/** The engine's `Easter`: the year whose Easter is asked for. */
export interface Easter {
  year: number;
}

/** The engine's `CycleYear`; days are counted from 21 March, which is 0. */
export interface CycleYear {
  year: number;
  moon_day: number;
  easter_day: number;
}

/** The engine's `EasterFigures`. */
export interface EasterFigures {
  place: number;
  shift: number;
  moon_day: number;
  easter_day: number;
  wait_days: number;
  sky_equinox: number;
  sky_moon: number;
  sky_easter: number;
  weeks_apart: number;
  often: number;
  share_percent: number;
}

/** The engine's `Easter.__post_init__`: the same bounds, the same refusal. */
function checkEaster({ year }: Easter): void {
  if (!(Number.isInteger(year) && YEARS[0] <= year && year <= YEARS[1])) {
    throw new Error(`the year is a whole number, ${YEARS[0]} to ${YEARS[1]}`);
  }
}

const modulo = (value: number, whole: number) => ((value % whole) + whole) % whole;

/** The days from 1 January 1970 to 21 March. */
const startOf = (year: number) => Date.UTC(year, 2, 21) / DAY_MS;

/** The weekday so many days after 21 March, 0 for a Sunday (1 January 1970 was a Thursday). */
export const weekdayOf = (year: number, day: number) => modulo(startOf(year) + day + 4, 7);

/** The first Sunday after the day so many days after 21 March, counted the same way. */
const sundayAfter = (year: number, day: number) => day + 7 - weekdayOf(year, day);

/** M: where the cycle's full moons stand in this century, days. */
function centuryShift(year: number): number {
  const century = Math.floor(year / 100);
  return modulo(15 + century - Math.floor(century / 4) - Math.floor((8 * century + 13) / 25), 30);
}

/** The full moon of a place in the cycle at a century's shift: a 29 becomes a 28, late in the cycle a 28 a 27. */
function moonDay(place: number, shift: number): number {
  const day = (CYCLE * place + shift) % 30;
  return day === 29 || (day === 28 && place > 10) ? day - 1 : day;
}

/** d: the rule's first full moon of spring, days after 21 March, 0 to 28. */
const ruleMoon = (year: number) => moonDay(year % CYCLE, centuryShift(year));

/** Easter by the rule, days after 21 March, 1 to 35. */
const ruleEaster = (year: number) => sundayAfter(year, ruleMoon(year));

const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180);

/** The true full moon after the mean new moon number `count`, a Julian day. */
function fullMoon(count: number): number {
  const k = count + 0.5;
  const t = k / 1236.85;
  const sun = 359.2242 + 29.10535608 * k - 0.0000333 * t ** 2 - 0.00000347 * t ** 3;
  const moon = 306.0253 + 385.81691806 * k + 0.0107306 * t ** 2 + 0.00001236 * t ** 3;
  const node = 21.2964 + 390.67050646 * k - 0.0016528 * t ** 2 - 0.00000239 * t ** 3;
  const mean = FIRST_NEW_MOON + MONTH_D * k + 0.0001178 * t ** 2 - 0.000000155 * t ** 3;
  return (
    mean +
    0.00033 * sin(166.56 + 132.87 * t - 0.009173 * t ** 2) +
    (0.1734 - 0.000393 * t) * sin(sun) +
    0.0021 * sin(2 * sun) -
    0.4068 * sin(moon) +
    0.0161 * sin(2 * moon) -
    0.0004 * sin(3 * moon) +
    0.0104 * sin(2 * node) -
    0.0051 * sin(sun + moon) -
    0.0074 * sin(sun - moon) +
    0.0004 * sin(2 * node + sun) -
    0.0004 * sin(2 * node - sun) -
    0.0006 * sin(2 * node + moon) +
    0.001 * sin(2 * node - moon) +
    0.0005 * sin(sun + 2 * moon)
  );
}

/** The March equinox, days after the beginning of 21 March at Greenwich; before it is negative. */
const skyEquinox = (year: number) => EQUINOX_2000 + SPRING_YEAR_D * (year - 2000) - startOf(year) - JULIAN_DAY_1970;

/** The first true full moon after the equinox, days after the beginning of 21 March at Greenwich. */
function skyMoon(year: number): number {
  const zero = startOf(year) + JULIAN_DAY_1970;
  const spring = zero + skyEquinox(year);
  let count = Math.floor((spring - FIRST_NEW_MOON) / MONTH_D) - 2;
  while (fullMoon(count) <= spring) count += 1;
  return fullMoon(count) - zero;
}

/** Easter by the sky, days after 21 March. */
const skyEaster = (year: number) => sundayAfter(year, Math.floor(skyMoon(year)));

/** The next year in which rule and sky have Easter on two dates; after the last such year the first. */
export function nextApart(year: number): number {
  let found = year;
  do {
    found = found < YEARS[1] ? found + 1 : YEARS[0];
  } while (ruleEaster(found) === skyEaster(found));
  return found;
}

/** The 19-year cycle `year` stands in, without the years before the rule. */
export function cycle(year: number): CycleYear[] {
  const first = year - (year % CYCLE);
  return Array.from({ length: CYCLE }, (_, place) => first + place)
    .filter((y) => y >= YEARS[0])
    .map((y) => ({ year: y, moon_day: ruleMoon(y), easter_day: ruleEaster(y) }));
}

function countDates(): number[] {
  const kinds = new Map<string, { shift: number; leap: number; centuries: number }>();
  for (let century = 0; century < ROUND_CENTURIES; century += 1) {
    const kind = { shift: centuryShift(100 * century), leap: century % 4, centuries: 0 };
    const key = `${kind.shift} ${kind.leap}`;
    const known = kinds.get(key) ?? kind;
    known.centuries += 1;
    kinds.set(key, known);
  }
  const counts = Array.from({ length: 35 }, () => 0);
  for (const { shift, leap, centuries } of kinds.values()) {
    for (let year = 0; year < 100; year += 1) {
      for (let place = 0; place < CYCLE; place += 1) {
        // A year of this kind of century: the weekdays come round after 400 years.
        counts[sundayAfter(2000 + 100 * leap + year, moonDay(place, shift)) - 1] += centuries;
      }
    }
  }
  return counts;
}

let counted: number[] | undefined;

/** In how many of the 5 700 000 years Easter falls on each of the 35 dates, 22 March first; counted once. */
export function often(): number[] {
  counted ??= countDates();
  return counted;
}

/** The engine's `figures`: the page's numbers for the year. */
export function figures(easter: Easter): EasterFigures {
  checkEaster(easter);
  const { year } = easter;
  const moon = ruleMoon(year);
  const sunday = ruleEaster(year);
  const sky = skyEaster(year);
  const count = often()[sunday - 1];
  return {
    place: year % CYCLE,
    shift: centuryShift(year),
    moon_day: moon,
    easter_day: sunday,
    wait_days: sunday - moon,
    sky_equinox: skyEquinox(year),
    sky_moon: skyMoon(year),
    sky_easter: sky,
    weeks_apart: (sunday - sky) / 7,
    often: count,
    share_percent: (100 * count) / ROUND_YEARS,
  };
}
