/**
 * In the slipstream, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/drafting.py` — each rider's drag in
 * a line, the power it takes, and the speed of a group that takes turns at the front — held to it by `simulate.test.ts`.
 *
 * Why here: the line, its bars and the charts follow the sliders at once. The drag is a table from the literature (Blocken and others,
 * 2018), not worked out here. A change to the model is made in Python first.
 */

/** The gaps between the wheels for which the drag was computed, m. */
export const GAPS_M: readonly number[] = [0.05, 0.15, 0.5, 1, 5];
/** For each gap, for two to nine riders: each rider's drag from the front, % of a lone rider's. */
const DRAG_PCT: readonly (readonly (readonly number[])[])[] = [
  [
    [97.6, 64.1],
    [97.2, 61.7, 51.7],
    [97.1, 61.2, 49.5, 45.9],
    [97.1, 61.1, 49.1, 43.9, 43.6],
    [97.1, 61, 48.9, 43.4, 41.7, 42.5],
    [97, 61, 48.8, 43.2, 41.2, 40.7, 41.9],
    [97, 61, 48.8, 43.2, 41, 40.2, 40.1, 41.5],
    [97, 61, 48.8, 43.2, 41, 40.1, 39.7, 39.8, 41.2],
  ],
  [
    [98, 64.4],
    [97.7, 62.2, 52.2],
    [97.6, 61.8, 50.2, 46.6],
    [97.5, 61.7, 49.8, 44.7, 44.3],
    [97.5, 61.6, 49.7, 44.3, 42.6, 43.3],
    [97.5, 61.6, 49.6, 44.2, 42.2, 41.7, 42.7],
    [97.5, 61.6, 49.6, 44.1, 42, 41.3, 41.1, 42.3],
    [97.5, 61.6, 49.6, 44.1, 42, 41.1, 40.7, 40.8, 42],
  ],
  [
    [98.7, 65.2],
    [98.4, 63.4, 53.6],
    [98.4, 63.4, 52.3, 48.6],
    [98.4, 63.4, 52, 47.1, 46.6],
    [98.4, 63.3, 51.9, 46.8, 45.2, 45.7],
    [98.4, 63.3, 51.9, 46.7, 44.9, 44.4, 45.2],
    [98.4, 63.3, 51.9, 46.7, 44.9, 44.1, 43.9, 44.8],
    [98.4, 63.3, 51.8, 46.7, 44.8, 44, 43.6, 43.6, 44.6],
  ],
  [
    [99.2, 66.5],
    [99.1, 65.5, 55.6],
    [99, 65.3, 54.6, 51.1],
    [99, 65.2, 54.4, 50, 49.3],
    [99, 65.2, 54.4, 49.9, 48.4, 48.5],
    [99, 65.2, 54.3, 49.7, 48.1, 47.5, 48.1],
    [99, 65.2, 54.3, 49.7, 48, 47.4, 47.2, 47.8],
    [99, 65.2, 54.3, 49.7, 48, 47.3, 47, 46.9, 47.5],
  ],
  [
    [99.9, 70.9],
    [99.9, 70.8, 63.1],
    [99.9, 70.8, 63, 61.1],
    [99.9, 70.8, 63, 61, 60.5],
    [99.9, 70.8, 63, 61, 60.4, 60.2],
    [99.9, 70.8, 63, 61, 60.4, 60.1, 60.1],
    [99.9, 70.8, 63, 61, 60.4, 60.1, 60, 60.1],
    [99.9, 70.8, 63, 61, 60.4, 60.1, 59.9, 60, 60.4],
  ],
];
const AIR_KG_M3 = 1.225;
const DRAG_AREA_M2 = 0.2426;
const MASS_KG = 80;
const ROLLING = 0.005;
const G = 9.80665;
const HALVINGS = 60;

/** The engine's `Setup`: the gap between the wheels, m; the riders; the speed, km/h. */
export interface Setup {
  gap_m: number;
  riders: number;
  speed_km_h: number;
}

/** The engine's `Figures`. */
export interface Figures {
  drag_pct: number[];
  power_w: number[];
  easiest: number;
  alone_w: number;
  second_saves_pct: number;
  last_saves_pct: number;
  air_pct: number;
  mean_pct: number;
  mean_w: number;
  group_km_h: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("gap_m", s.gap_m, 0.05, 5);
  within("riders", s.riders, 2, 9);
  if (!Number.isInteger(s.riders)) throw new Error("riders must be a whole number");
  within("speed_km_h", s.speed_km_h, 20, 60);
}

/** Each rider's drag from the front, as a share of a lone rider's. */
function shares(gapM: number, riders: number): number[] {
  // The first of the computed gaps that is as wide, but never the narrowest: the gap lies between it and the one before.
  const wide = Math.max(
    1,
    GAPS_M.findIndex((gap) => gapM <= gap),
  );
  const [near, far] = [GAPS_M[wide - 1], GAPS_M[wide]];
  const part = Math.log(gapM / near) / Math.log(far / near);
  const beyond = DRAG_PCT[wide][riders - 2];
  return DRAG_PCT[wide - 1][riders - 2].map((a, i) => (a + (beyond[i] - a) * part) / 100);
}

/** What a rider with `share` of the lone rider's drag has to give the wheels, W. */
function powerW(share: number, speedKmH: number): number {
  const v = speedKmH / 3.6;
  return (0.5 * AIR_KG_M3 * DRAG_AREA_M2 * share * v ** 2 + ROLLING * MASS_KG * G) * v;
}

/** The speed at which `share` of the lone rider's drag asks for `power`, km/h. */
function speedKmh(share: number, power: number): number {
  let low = 0;
  let high = 200;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (powerW(share, middle) < power) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** The page's numbers of the line `s`. */
export function figures(s: Setup): Figures {
  checkSetup(s);
  const each = shares(s.gap_m, s.riders);
  const powers = each.map((share) => powerW(share, s.speed_km_h));
  const alone = powerW(1, s.speed_km_h);
  const mean = sum(each) / s.riders;
  return {
    drag_pct: each.map((share) => 100 * share),
    power_w: powers,
    easiest: each.indexOf(Math.min(...each)) + 1,
    alone_w: alone,
    second_saves_pct: 100 * (1 - powers[1] / alone),
    last_saves_pct: 100 * (1 - powers[powers.length - 1] / alone),
    air_pct: 100 * Math.sqrt(each[1]),
    mean_pct: 100 * mean,
    mean_w: sum(powers) / s.riders,
    group_km_h: speedKmh(mean, alone),
  };
}
