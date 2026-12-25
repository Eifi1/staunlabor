/**
 * The warm water that sloshes back, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/enso_oscillator.py` — the middle Pacific's
 * warmth over 620 years, step by step, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawing asks for the warmth at every frame, and the sliders are
 * answered at once. The weather's draws are sums and products only, so both
 * sides have the same to the last bit. A change to the model is made in Python
 * first.
 */

export const ROSSBY_M_S = 0.47;
export const KELVIN_M_S = 1.4;
const GROWTH = 3.14;
const CAP = 1.09;
const DAYS = 365.24;
export const MARK_C = 0.5;
const STEPS = 20;
const SETTLE_YEARS = 20;
const COUNT_YEARS = 600;
export const LONG_YEARS = 10;
const START_C = 0.2;
export const SHORES_KM: readonly [number, number] = [4000, 16000];
export const ECHOES: readonly [number, number] = [0, 1];
export const WEATHERS: readonly [number, number] = [0, 10];
export const SEEDS: readonly [number, number] = [1, 999];
const A_YEAR = 12 * STEPS;

/** The engine's `Sea`: the way to the western shore, the echo's strength, the weather's spread, which weather. */
export interface Sea {
  shore_km: number;
  echo: number;
  weather: number;
  seed: number;
}

/** The engine's `ElninoFigures`. */
export interface ElninoFigures {
  delay_days: number;
  gaps: number;
  mean_years: number | null;
  shortest_years: number | null;
  longest_years: number | null;
  by_year: number[];
  usual_percent: number | null;
  highest_c: number;
  lowest_c: number;
}

function within(value: number, ends: readonly [number, number], what: string): void {
  if (!(value >= ends[0] && value <= ends[1])) throw new Error(`${what} is ${ends[0]} to ${ends[1]}`);
}

/** The engine's `Sea.__post_init__`: the same bounds, the same refusals. */
function checkSea(sea: Sea): void {
  within(sea.shore_km, SHORES_KM, "the way to the western shore, km,");
  within(sea.echo, ECHOES, "the echo's strength");
  within(sea.weather, WEATHERS, "the weather's spread, degrees a year,");
  within(sea.seed, SEEDS, "the weather's number");
}

function delayDays(sea: Sea): number {
  return (sea.shore_km * 1000 * (1 / ROSSBY_M_S + 1 / KELVIN_M_S)) / 86400;
}

/** The site's generator, mulberry32: numbers from 0 to 1. */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), state | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** The warmth at every step, from the first year let go to the last one counted. */
export function course(sea: Sea): number[] {
  checkSea(sea);
  const h = 1 / A_YEAR;
  const back = delayDays(sea) / DAYS / h;
  const whole = Math.floor(back);
  const part = back - whole;
  const draw = mulberry(sea.seed);
  const temps = [START_C];
  const echo = sea.echo * GROWTH;
  const past = (i: number) => {
    const j = i - whole;
    const late = j >= 0 ? temps[j] : START_C;
    const later = j >= 1 ? temps[j - 1] : START_C;
    return late * (1 - part) + later * part;
  };
  let push = 0;
  let then = past(0);
  for (let i = 0; i < (SETTLE_YEARS + COUNT_YEARS) * A_YEAR; i += 1) {
    if (i % STEPS === 0) {
      let sum = 0;
      for (let k = 0; k < 12; k += 1) sum += draw();
      push = sea.weather * (sum - 6);
    }
    const now = temps[i];
    const soon = past(i + 1);
    const rate = GROWTH * now - CAP * now * now * now - echo * then + push;
    const guess = now + h * rate;
    const rateThere = GROWTH * guess - CAP * guess * guess * guess - echo * soon + push;
    temps.push(now + (h * (rate + rateThere)) / 2);
    then = soon;
  }
  return temps;
}

/** The warmth `year` years after the page begins to look (before: a negative one, 20 at most), out of `course`. */
export function warmthAt(temps: readonly number[], year: number): number {
  const at = Math.round((SETTLE_YEARS + year) * A_YEAR);
  return temps[Math.min(temps.length - 1, Math.max(0, at))];
}

/** The years from each El Niño's beginning to the next one's, over the counted years. */
function gapsOf(temps: readonly number[]): number[] {
  const begins: number[] = [];
  let cold = false;
  for (let i = SETTLE_YEARS * A_YEAR; i < temps.length; i += 1) {
    if (temps[i] < -MARK_C) cold = true;
    else if (cold && temps[i] > MARK_C) {
      begins.push(i);
      cold = false;
    }
  }
  return begins.slice(1).map((b, k) => (b - begins[k]) / A_YEAR);
}

/** The page's numbers for `sea`, from its `course`. */
export function figures(sea: Sea, temps: readonly number[] = course(sea)): ElninoFigures {
  const gaps = gapsOf(temps);
  const n = gaps.length;
  const byYear = Array.from({ length: LONG_YEARS + 1 }, () => 0);
  for (const gap of gaps) byYear[Math.min(LONG_YEARS, Math.floor(gap))] += 1;
  let highest = -Infinity;
  let lowest = Infinity;
  for (let i = SETTLE_YEARS * A_YEAR; i < temps.length; i += 1) {
    highest = Math.max(highest, temps[i]);
    lowest = Math.min(lowest, temps[i]);
  }
  const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
  return {
    delay_days: delayDays(sea),
    gaps: n,
    mean_years: n ? sum(gaps) / n : null,
    shortest_years: n ? Math.min(...gaps) : null,
    longest_years: n ? Math.max(...gaps) : null,
    by_year: byYear,
    usual_percent: n ? (100 * sum(byYear.slice(2, 7))) / n : null,
    highest_c: highest,
    lowest_c: lowest,
  };
}
