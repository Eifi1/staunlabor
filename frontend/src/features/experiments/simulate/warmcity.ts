/**
 * The city that stays warm at night, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/urban_heat.py`,
 * held to it by `simulate.test.ts`.
 *
 * Why here: every slider asks for both days anew, and the running day reads them at sixty frames a second. The engine solves
 * with the inverted pendulum's matrices; their port sums as Python does and took 13 ms a day, too slow under a slider, so the
 * elimination here is a plain one in place. Not ported: the page's start, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */

/** The day's moments: every quarter of an hour, from midnight on. */
export const STEPS = 96;
const DAY_S = 86_400.0;
const SUNRISE_H = 6.0;
const SUNSET_H = 18.0;
const ABOVE_C = 20.0;
const SWING_K = 4.0;
const WARMEST_H = 15.0;
const STILL = 8.3;
const BY_WIND = 2.5;
const MIXED_NIGHT = 2.0;
const MIXED_NOON = 8.0;
const RADIATES = 4 * 0.95 * 5.670374419e-8 * (ABOVE_C + 273.15) ** 3;
const CLEAR_W_M2 = 80.0;
const WALLS: readonly [number, number] = [0.0, 3.0];
const STONE: readonly [number, number] = [600.0, 3_000.0];
const GREEN: readonly [number, number] = [0.0, 0.6];
const WIND_M_S: readonly [number, number] = [0.0, 8.0];
const SUN_W_M2: readonly [number, number] = [400.0, 1_000.0];

/** The engine's `Setup`: the houses' height over the street's width; the stone's heat penetration, J/(m²·K·√s); the share of its
 *  sunlight that evaporates water in the town; the wind, m/s; the Sun at noon, W/m². */
export interface Setup {
  walls: number;
  stone: number;
  green: number;
  wind_m_s: number;
  sun_w_m2: number;
}

interface Place {
  walls: number;
  stone: number;
  green: number;
  thrown_back: number;
}

const MEADOW: Place = { walls: 0.0, stone: 700.0, green: 0.6, thrown_back: 0.23 };
const TOWN_THROWS_BACK = 0.15;

/** The engine's `Day`: one place, a value for each quarter of an hour. */
export interface Day {
  air_c: number[];
  surface_c: number[];
  stored_w_m2: number[];
  net_w_m2: number[];
}

/** The engine's `WarmcityFigures`. */
export interface WarmcityFigures {
  town: Day;
  meadow: Day;
  midnight_k: number;
  widest_k: number;
  widest_h: number;
  stored_kwh_m2: number;
  town_share: number;
  meadow_share: number;
  sky: number;
}

/** The engine's `Causes`: the midnight's gap, °C, for a meadow with one of the town's properties. */
export interface Causes {
  stone: number;
  dry: number;
  walls: number;
  dark: number;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  if (!within(s.walls, WALLS)) throw new Error("the houses are 0 to 3 street widths high");
  if (!within(s.stone, STONE)) throw new Error("the stone's heat penetration is 600 to 3000");
  if (!within(s.green, GREEN)) throw new Error("0 to 0.6 of the sunlight evaporates water in the town");
  if (!within(s.wind_m_s, WIND_M_S)) throw new Error("the wind is 0 to 8 m/s");
  if (!within(s.sun_w_m2, SUN_W_M2)) throw new Error("the noon sun gives 400 to 1000 W/m²");
}

const QUARTERS = Array.from({ length: STEPS }, (_, k) => k);

function sunAt(k: number): number {
  const hour = (24 * k) / STEPS;
  if (!(hour > SUNRISE_H && hour < SUNSET_H)) return 0;
  return Math.sin((Math.PI * (hour - SUNRISE_H)) / (SUNSET_H - SUNRISE_H));
}

const SUN = QUARTERS.map(sunAt);
const ABOVE_K = QUARTERS.map((k) => SWING_K * Math.cos((2 * Math.PI * ((24 * k) / STEPS - WARMEST_H)) / 24));

/** The air above the roofs over the day, °C: the same for both places. */
export const ABOVE = ABOVE_K.map((k) => ABOVE_C + k);

/** What a ground of μ = 1 takes, W/m², for a surface one degree warmer in one quarter of an hour alone, by the quarters since. */
const RESPONSE = QUARTERS.map((d) => {
  let total = 0;
  for (let n = 1; n <= STEPS / 2; n += 1) {
    const turn = (2 * Math.PI * n * d) / STEPS;
    const part = Math.sqrt((Math.PI * n) / DAY_S) * (Math.cos(turn) - Math.sin(turn));
    total += n === STEPS / 2 ? part : 2 * part;
  }
  return total / STEPS;
});

const sum = (values: readonly number[]) => values.reduce((total, v) => total + v, 0);

/** `matrix⁻¹·b` by Gauss's elimination in place. No rows change places: a ground that only stores and a surface that only loses make
 *  a matrix whose symmetric part is positive, and none of its pivots comes near naught. */
function solve(matrix: Float64Array[], b: number[]): number[] {
  const n = b.length;
  const x = [...b];
  for (let c = 0; c < n; c += 1) {
    const top = matrix[c];
    for (let i = c + 1; i < n; i += 1) {
      const row = matrix[i];
      const f = row[c] / top[c];
      for (let j = c + 1; j < n; j += 1) row[j] -= f * top[j];
      x[i] -= f * x[c];
    }
  }
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = i + 1; j < n; j += 1) x[i] -= matrix[i][j] * x[j];
    x[i] /= matrix[i][i];
  }
  return x;
}

/** The day that repeats itself: one linear equation for each quarter of an hour. */
function dayOf(place: Place, s: Setup): Day {
  const area = 1 + 2 * place.walls;
  const h = STILL + BY_WIND * s.wind_m_s;
  const mixed = SUN.map((x) => MIXED_NIGHT + (MIXED_NOON - MIXED_NIGHT) * x);
  const loses = mixed.map((m) => (h * m) / (area + m) + RADIATES / area);
  const kept = SUN.map((x) => ((1 - place.thrown_back) * s.sun_w_m2 * x) / area);
  const gains = QUARTERS.map((k) => (1 - place.green) * kept[k] - CLEAR_W_M2 / area + loses[k] * ABOVE_K[k]);
  const matrix = QUARTERS.map((i) =>
    Float64Array.from(QUARTERS, (j) => place.stone * RESPONSE[(i - j + STEPS) % STEPS] + (i === j ? loses[i] : 0)),
  );
  const surface = solve(matrix, gains);
  return {
    air_c: QUARTERS.map((k) => ABOVE_C + (area * surface[k] + mixed[k] * ABOVE_K[k]) / (area + mixed[k])),
    surface_c: surface.map((warmer) => ABOVE_C + warmer),
    stored_w_m2: QUARTERS.map((k) => area * (gains[k] - loses[k] * surface[k])),
    net_w_m2: QUARTERS.map((k) => area * kept[k] - CLEAR_W_M2 - RADIATES * (surface[k] - ABOVE_K[k])),
  };
}

const townOf = (s: Setup): Place => ({
  walls: s.walls,
  stone: s.stone,
  green: s.green,
  thrown_back: TOWN_THROWS_BACK,
});

function shareOf(day: Day): number {
  const up = QUARTERS.filter((k) => SUN[k] > 0);
  return sum(up.map((k) => day.stored_w_m2[k])) / sum(up.map((k) => day.net_w_m2[k]));
}

/** The page's numbers: both places through the day, and the gap between them. */
export function figures(s: Setup): WarmcityFigures {
  check(s);
  const [town, meadow] = [dayOf(townOf(s), s), dayOf(MEADOW, s)];
  const gaps = QUARTERS.map((k) => town.air_c[k] - meadow.air_c[k]);
  const widest = gaps.indexOf(Math.max(...gaps));
  return {
    town,
    meadow,
    midnight_k: gaps[0],
    widest_k: gaps[widest],
    widest_h: (24 * widest) / STEPS,
    stored_kwh_m2: (sum(town.stored_w_m2.map((w) => Math.max(0, w))) * 24) / STEPS / 1000,
    town_share: shareOf(town),
    meadow_share: shareOf(meadow),
    sky: 1 / (1 + 2 * s.walls),
  };
}

/** The meadow with one of the town's properties at a time, at midnight. */
export function causes(s: Setup): Causes {
  check(s);
  const town = townOf(s);
  const plain = dayOf(MEADOW, s).air_c[0];
  const gap = (part: Partial<Place>) => dayOf({ ...MEADOW, ...part }, s).air_c[0] - plain;
  return {
    stone: gap({ stone: town.stone }),
    dry: gap({ green: town.green }),
    walls: gap({ walls: town.walls }),
    dark: gap({ thrown_back: town.thrown_back }),
  };
}
