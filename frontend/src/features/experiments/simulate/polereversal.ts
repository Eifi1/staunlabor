/**
 * North was once in the south, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/rikitake_dynamo.py`: the sea
 * floor's stripes and their ages, and Rikitake's two discs with their reversals; held to it by `simulate.test.ts`.
 *
 * Why here: the floor follows the clock and the sliders at every frame. The order of the factors is the engine's: in chaos another order of
 * rounding is another course. A change to the model is made in Python first.
 */

export const BASES_MA = [
  0.773, 1.008, 1.076, 1.189, 1.221, 1.775, 1.934, 2.12, 2.155, 2.61, 3.032, 3.116, 3.207, 3.33, 3.596, 4.187, 4.3,
  4.493, 4.631, 4.799, 4.896, 4.997, 5.235, 6.023,
] as const;
export const SPAN_MYR = 6;
export const RATE_MM = [10, 150] as const;
const SHIP_KM = [0, 450] as const;
export const APART = [0, 8] as const;
export const DURATION = 100;
const STEP = 0.005;
const KEEP = 10;
const START = 1;
const NUDGE = 0.001;
const APART_BY = 0.5;

/** The engine's `Setup`. */
export interface Setup {
  rate_mm: number;
  ship_km: number;
  apart: number;
}

/** The engine's `Stripe`. */
export interface Stripe {
  near_km: number;
  far_km: number;
  north: boolean;
}

/** The engine's `Course`. */
export interface Course {
  first: number[];
  second: number[];
  speed: number[];
  flips: number[];
}

/** The engine's `Story`. */
export interface Story {
  flips: number;
  shortest: number;
  longest: number;
  parted: number;
  balance: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusal. */
function checkSetup(s: Setup): void {
  const bounds = [
    ["rate_mm", s.rate_mm, RATE_MM],
    ["ship_km", s.ship_km, SHIP_KM],
    ["apart", s.apart, APART],
  ] as const;
  for (const [name, value, [low, high]] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** Whether the compass pointed north so many million years ago. */
export function north(ageMa: number): boolean {
  if (!(ageMa >= 0 && ageMa <= SPAN_MYR)) throw new Error(`age_ma must be 0 to ${SPAN_MYR}`);
  return BASES_MA.filter((base) => base <= ageMa).length % 2 === 0;
}

/** How often the compass had turned round by then, counted from the page's start. */
export function turns(ageMa: number): number {
  return BASES_MA.filter((base) => ageMa < base && base < SPAN_MYR).length;
}

/** How old the floor under the ship is, million years. */
export function floorAge(s: Setup): number {
  checkSetup(s);
  return s.ship_km / (s.rate_mm / 2);
}

/** The floor of one side as it lay so many million years ago, from the ridge outwards. */
export function stripes(s: Setup, ageMa = 0): Stripe[] {
  checkSetup(s);
  const out: Stripe[] = [];
  let began = ageMa;
  BASES_MA.forEach((base, k) => {
    const until = Math.min(base, SPAN_MYR);
    if (until <= began) return;
    out.push({
      near_km: ((began - ageMa) * s.rate_mm) / 2,
      far_km: ((until - ageMa) * s.rate_mm) / 2,
      north: k % 2 === 0,
    });
    began = until;
  });
  return out;
}

type Three = readonly [number, number, number];

const slope = (x: number, y: number, z: number, p: number): Three => [y * z - x, x * (z - p) - y, 1 - x * y];

/** The machine from its start on; nudged, with a thousandth more current in the first disc. */
export function course(s: Setup, nudged = false): Course {
  checkSetup(s);
  const p = s.apart;
  const h = STEP;
  let [x, y, z] = [START + (nudged ? NUDGE : 0), START, START];
  const out: Course = { first: [x], second: [y], speed: [z], flips: [] };
  for (let k = 1; k <= Math.round(DURATION / h); k += 1) {
    const a = slope(x, y, z, p);
    const b = slope(x + (h / 2) * a[0], y + (h / 2) * a[1], z + (h / 2) * a[2], p);
    const c = slope(x + (h / 2) * b[0], y + (h / 2) * b[1], z + (h / 2) * b[2], p);
    const d = slope(x + h * c[0], y + h * c[1], z + h * c[2], p);
    const before = x;
    x += (h / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]);
    y += (h / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
    z += (h / 6) * (a[2] + 2 * b[2] + 2 * c[2] + d[2]);
    if (before > 0 !== x > 0) out.flips.push((k - 1 + before / (before - x)) * h);
    if (k % KEEP === 0) {
      out.first.push(x);
      out.second.push(y);
      out.speed.push(z);
    }
  }
  return out;
}

/** When the first reversal comes that the two runs do not share; one at the very end does not count. */
function parted(one: readonly number[], other: readonly number[]): number {
  for (let k = 0; k < Math.max(one.length, other.length); k += 1) {
    const pair = [one, other].filter((flips) => k < flips.length).map((flips) => flips[k]);
    if (pair.length === 2 && Math.abs(pair[0] - pair[1]) <= APART_BY) continue;
    return Math.min(...pair) < DURATION - APART_BY ? Math.min(...pair) : 0;
  }
  return 0;
}

/** What the page's tiles and sentences say of a run and its nudged twin. */
export function story(s: Setup, run: Course, twin: Course): Story {
  checkSetup(s);
  const gaps = run.flips.slice(1).map((after, k) => after - run.flips[k]);
  return {
    flips: run.flips.length,
    shortest: gaps.length ? Math.min(...gaps) : 0,
    longest: gaps.length ? Math.max(...gaps) : 0,
    parted: parted(run.flips, twin.flips),
    balance: Math.sqrt((s.apart + Math.sqrt(s.apart * s.apart + 4)) / 2),
  };
}
