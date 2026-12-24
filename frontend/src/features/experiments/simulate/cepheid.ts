/**
 * The star that tells how far it is, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/standard_candle.py` (Leavitt's law, the
 * distance from a magnitude and a period, the drawn light and size, her table's
 * straight lines and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader stretches a span over the curve and everything follows at
 * once. Closed forms, no time loop. A change to the model is made in Python first.
 */

export const PC_LY = ((648_000 / Math.PI) * 149_597_870_700) / 9_460_730_472_580_800;
export const SLOPE = -2.43;
export const AT_TEN_DAYS = -4.05;
export const KINDS = { first: 0.0, second: 1.5 } as const;
export const SUN_MAG = 4.83;
export const MILKY_WAY_LY = 87_400.0;

/** Benedict's ten stars: period in days, absolute magnitude. */
export const CALIBRATORS: readonly (readonly [number, number])[] = [
  [35.551341, -5.35],
  [10.15073, -4.03],
  [9.842425, -4.05],
  [7.594904, -3.97],
  [7.012877, -3.68],
  [5.77338, -3.42],
  [5.36627, -3.47],
  [4.470916, -3.05],
  [4.435462, -3.24],
  [3.72819, -2.9],
];

/** Leavitt's 25 stars of 1912: period in days, magnitude at brightest and at faintest. */
export const LEAVITT: readonly (readonly [number, number, number])[] = [
  [1.25336, 14.8, 16.1],
  [1.6637, 14.8, 16.4],
  [1.762, 14.8, 16.4],
  [1.87502, 15.1, 16.3],
  [2.17352, 14.7, 15.6],
  [2.913, 14.4, 15.7],
  [3.501, 14.7, 15.9],
  [4.2897, 14.6, 16.1],
  [4.547, 14.3, 15.3],
  [4.9866, 14.3, 15.5],
  [5.311, 14.4, 15.4],
  [5.323, 14.3, 15.2],
  [6.2926, 13.8, 14.8],
  [6.65, 14.1, 14.8],
  [7.483, 14.0, 14.8],
  [8.397, 13.9, 15.2],
  [10.336, 13.6, 14.7],
  [11.645, 13.4, 14.6],
  [12.417, 13.8, 14.8],
  [13.08, 13.4, 14.4],
  [13.47, 13.4, 14.3],
  [16.75, 13.0, 14.6],
  [31.94, 12.2, 14.1],
  [65.8, 11.4, 12.8],
  [127.0, 11.2, 12.1],
];

export type StarName = "delta" | "carinae" | "andromeda";

/** The page's stars: period, mean magnitude, the dust's share, from brightest to faintest. */
export const STARS: Readonly<Record<StarName, readonly [number, number, number, number]>> = {
  delta: [5.36627, 3.96, 0.23, 0.89],
  carinae: [35.551341, 3.732, 0.52, 0.71],
  andromeda: [31.39, 19.4, 0.0, 1.2],
};
/** How far they are by other means, light-years, and that figure's error. */
export const OTHERWISE_LY: Readonly<Record<StarName, readonly [number, number]>> = {
  delta: [(1000 / 3.66) * PC_LY, (((0.15 / 3.66) * 1000) / 3.66) * PC_LY],
  carinae: [(1000 / 2.01) * PC_LY, (((0.2 / 2.01) * 1000) / 2.01) * PC_LY],
  andromeda: [2.52e6, 0.14e6],
};

export const LEAST_PERIOD_D = 1.0;
export const MOST_PERIOD_D = 130.0;
export const MOST_SEEN_MAG = 30.0;
export const MOST_RANGE_MAG = 2.0;
export const MOST_DUST_MAG = 3.0;
export const MOST_DAY = 1000.0;
export const CREST = 0.25;
export const FALL = 0.7;
export const SWING = 0.05;
export const NEAR = 0.02;

export type Kind = keyof typeof KINDS;
export type Fits = "next" | "two" | "off";

/** The engine's `Setup`: a star, and what the reader reads off it. */
export interface Setup {
  period_d: number;
  read_d: number;
  seen_mag: number;
  range_mag: number;
  dust_mag: number;
  kind: Kind;
  day: number;
}

/** The engine's `CandleFigures`. */
export interface CandleFigures {
  fits: Fits;
  absolute_mag: number;
  suns: number;
  modulus: number;
  distance_pc: number;
  distance_ly: number;
  spread_ly: number;
  milky_ways: number;
  now_mag: number;
  size: number;
}

const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  for (const period of [s.period_d, s.read_d]) {
    if (!within(period, LEAST_PERIOD_D, MOST_PERIOD_D)) {
      throw new Error(`a period is ${LEAST_PERIOD_D} to ${MOST_PERIOD_D} days`);
    }
  }
  if (!within(s.seen_mag, 0, MOST_SEEN_MAG)) throw new Error(`a star is seen at magnitude 0 to ${MOST_SEEN_MAG}`);
  if (!within(s.range_mag, 0, MOST_RANGE_MAG)) {
    throw new Error(`the light swings by 0 to ${MOST_RANGE_MAG} magnitudes`);
  }
  if (!within(s.dust_mag, 0, MOST_DUST_MAG)) throw new Error(`the dust takes 0 to ${MOST_DUST_MAG} magnitudes`);
  if (!(s.kind in KINDS)) throw new Error(`the kind is one of ${Object.keys(KINDS).join(", ")}`);
  if (!within(s.day, 0, MOST_DAY)) throw new Error(`the day is 0 to ${MOST_DAY}`);
}

export function absoluteMag(periodD: number, kind: Kind = "first"): number {
  return SLOPE * (Math.log10(periodD) - 1) + AT_TEN_DAYS + KINDS[kind];
}

function distancePc(modulus: number): number {
  return 10 ** (modulus / 5 + 1);
}

function scatterMag(): number {
  const sum = CALIBRATORS.reduce((total, [period, mag]) => total + (mag - absoluteMag(period)) ** 2, 0);
  return Math.sqrt(sum / CALIBRATORS.length);
}

/** The least-squares line through Leavitt's stars at brightest (1) or faintest (2):
 *  the magnitude at one day, and its change for a tenfold period. */
export function leavittLine(column: 1 | 2): [number, number] {
  const xs = LEAVITT.map((row) => Math.log10(row[0]));
  const ys = LEAVITT.map((row) => row[column]);
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const [mx, my] = [mean(xs), mean(ys)];
  const over = xs.reduce((total, x, i) => total + (x - mx) * (ys[i] - my), 0);
  const slope = over / xs.reduce((total, x) => total + (x - mx) ** 2, 0);
  return [my - slope * mx, slope];
}

function phase(s: Setup, day: number): number {
  const at = (day / s.period_d - CREST) % 1;
  return at < 0 ? at + 1 : at;
}

export function brightness(s: Setup, day: number): number {
  const at = phase(s, day);
  const swing = at < FALL ? -Math.cos((Math.PI * at) / FALL) : Math.cos((Math.PI * (at - FALL)) / (1 - FALL));
  return s.seen_mag + (s.range_mag * swing) / 2;
}

function size(s: Setup, day: number): number {
  return 1 + SWING * Math.sin(2 * Math.PI * phase(s, day));
}

function fits(s: Setup): Fits {
  const rounds = s.read_d / s.period_d;
  if (Math.abs(rounds - 1) <= NEAR) return "next";
  return Math.abs(rounds / 2 - 1) <= NEAR ? "two" : "off";
}

export function figures(s: Setup): CandleFigures {
  checkSetup(s);
  const absolute = absoluteMag(s.read_d, s.kind);
  const modulus = s.seen_mag - s.dust_mag - absolute;
  const pc = distancePc(modulus);
  const ly = pc * PC_LY;
  return {
    fits: fits(s),
    absolute_mag: absolute,
    suns: 10 ** ((SUN_MAG - absolute) / 2.5),
    modulus,
    distance_pc: pc,
    distance_ly: ly,
    spread_ly: ly * (10 ** (scatterMag() / 5) - 1),
    milky_ways: ly / MILKY_WAY_LY,
    now_mag: brightness(s, s.day),
    size: size(s, s.day),
  };
}
