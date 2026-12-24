/**
 * The satellites and the phone's clock, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/satellite_position.py` — the satellites' places, the
 * rings with the clock's error in them, where rings 1 and 2 cross and by how much the third
 * misses, the phone's own reckoning (Newton's method), the blur and its cloud of fixes drawn from
 * a seed (Mulberry32) — held to it by `simulate.test.ts`.
 *
 * Why here: the rings follow the reader's hand. The page's start comes with the defaults. The
 * orbit's height, its clocks' gain and the four satellites in space stay the engine's: the page
 * states them in words. A change to the model is made in Python first.
 */

import { inverse, solve } from "./cartpole-matrix";

export const KM_PER_MS = 299.792458;
export const EARTH_KM = 6371;
export const ORBIT_KM = 26_562;
export const MOST_SIDE_DEG = 60;
export const LEAST_GAP_DEG = 8;
export const MOST_CLOCK_MS = 5;
export const MOST_JITTER_NS = 30;
export const FIXES = 200;

const CLOSE_KM = 1e-7;
const MOST_STEPS = 20;

export type Point = readonly [number, number];

/** The engine's `Sky`. */
export interface Sky {
  left_deg: number;
  right_deg: number;
  third_deg: number;
  fast_ms: number;
  taken_ms: number;
  jitter_ns: number;
}

/** The engine's `Figures`. */
export interface GpsFigures {
  rings_km: readonly number[];
  crossing_km: Point | null;
  off_km: number | null;
  miss_km: number | null;
  across: number;
  up: number;
  blur_m: number;
}

/** The engine's `Sky.__post_init__`: the same bounds, the same refusals. */
function checkSky(s: Sky): void {
  if (!(-MOST_SIDE_DEG <= s.left_deg && s.right_deg <= MOST_SIDE_DEG)) {
    throw new Error(`a satellite stands at most ${MOST_SIDE_DEG} degrees to the side`);
  }
  if (!(s.third_deg - s.left_deg >= LEAST_GAP_DEG && s.right_deg - s.third_deg >= LEAST_GAP_DEG)) {
    throw new Error(`the third satellite stands between the others, ${LEAST_GAP_DEG} degrees off or more`);
  }
  if (!(Math.abs(s.fast_ms) <= MOST_CLOCK_MS && Math.abs(s.taken_ms) <= MOST_CLOCK_MS)) {
    throw new Error(`the clock and its correction are at most ${MOST_CLOCK_MS} ms`);
  }
  if (!(s.jitter_ns >= 1 && s.jitter_ns <= MOST_JITTER_NS)) {
    throw new Error(`a reading scatters by 1 to ${MOST_JITTER_NS} ns`);
  }
}

export function placesKm(s: Sky): Point[] {
  return [s.left_deg, s.right_deg, s.third_deg].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return [ORBIT_KM * Math.sin(a), ORBIT_KM * Math.cos(a)] as const;
  });
}

const apart = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);

function rangesKm(s: Sky): number[] {
  return placesKm(s).map((place) => apart(place, [0, EARTH_KM]) + KM_PER_MS * s.fast_ms);
}

function ringsKm(s: Sky): number[] {
  return rangesKm(s).map((p) => p - KM_PER_MS * s.taken_ms);
}

function crossingKm(s: Sky): Point | null {
  const [[x1, y1], [x2, y2]] = placesKm(s);
  const [r1, r2] = ringsKm(s);
  const d = Math.hypot(x2 - x1, y2 - y1);
  const [ex, ey] = [(x2 - x1) / d, (y2 - y1) / d];
  const along = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const square = r1 * r1 - along * along;
  if (square < 0) return null;
  // Satellite 1 left, 2 right: a quarter turn clockwise from the line points at the Earth.
  const down = Math.sqrt(square);
  return [x1 + along * ex + down * ey, y1 + along * ey - down * ex];
}

function missKm(s: Sky): number | null {
  const at = crossingKm(s);
  return at === null ? null : apart(at, placesKm(s)[2]) - ringsKm(s)[2];
}

/** Newton's method from the Earth's middle and a right clock: every step's place, km, and how
 *  much the clock is fast, ms, the start first. */
export function reckon(s: Sky): [number, number, number][] {
  checkSky(s);
  const [satellites, ranges] = [placesKm(s), rangesKm(s)];
  let [x, y, late] = [0, 0, 0];
  const steps: [number, number, number][] = [[x, y, late]];
  for (let k = 0; k < MOST_STEPS; k += 1) {
    const rows: number[][] = [];
    const off: number[] = [];
    satellites.forEach(([sx, sy], i) => {
      const r = Math.hypot(x - sx, y - sy);
      rows.push([(x - sx) / r, (y - sy) / r, 1]);
      off.push(ranges[i] - r - late);
    });
    const [dx, dy, dlate] = solve(rows, off);
    [x, y, late] = [x + dx, y + dy, late + dlate];
    steps.push([x, y, late / KM_PER_MS]);
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(dlate) < CLOSE_KM) return steps;
  }
  throw new Error("the reckoning found no place");
}

/** What a reading's scatter makes of a distance, m. */
export function readingM(jitterNs: number): number {
  return (KM_PER_MS * jitterNs) / 1000;
}

function undone(s: Sky): number[][] {
  return inverse(
    placesKm(s).map(([sx, sy]) => {
      const r = Math.hypot(sx, EARTH_KM - sy);
      return [-sx / r, (EARTH_KM - sy) / r, 1];
    }),
  );
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  if (!Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32) throw new Error("a seed is a whole number of 32 bits");
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `FIXES` places found one after the other, m across and above the phone. */
export function fixesM(s: Sky, seed: number): Point[] {
  checkSky(s);
  const [across, up] = undone(s);
  const size = readingM(s.jitter_ns);
  const draw = draws(seed);
  return Array.from({ length: FIXES }, () => {
    const errors = [0, 1, 2].map(() => {
      const far = Math.sqrt(-2 * Math.log(1 - draw()));
      return size * far * Math.cos(2 * Math.PI * draw());
    });
    const along = (row: readonly number[]) => row.reduce((sum, a, i) => sum + a * errors[i], 0);
    return [along(across), along(up)] as const;
  });
}

export function figures(s: Sky): GpsFigures {
  checkSky(s);
  const at = crossingKm(s);
  const [acrossRow, upRow] = undone(s);
  const [across, up] = [Math.hypot(...acrossRow), Math.hypot(...upRow)];
  return {
    rings_km: ringsKm(s),
    crossing_km: at,
    off_km: at === null ? null : apart(at, [0, EARTH_KM]),
    miss_km: missKm(s),
    across,
    up,
    blur_m: Math.hypot(across, up) * readingM(s.jitter_ns),
  };
}
