/**
 * A shadow shows the shape, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stellar_occultation.py`, an asteroid's shadow over a line of observers, the times
 * they report and the size that follows, held to it by `simulate.test.ts`.
 *
 * Why here: the reader turns the stone, moves the clocks and draws new errors, and the picture follows at once. Closed forms,
 * no time loop. A change to the model is made in Python first.
 */

export const SHAPES = ["ellipse", "twin"] as const;
export type Shape = (typeof SHAPES)[number];
/** The line of observers, in lengths of the stone. */
export const LINE = 1.5;
/** The two discs' widths as shares of the whole length: Arrokoth's lobes. */
const LOBES = [20.1 / 34.5, 15.0 / 34.5] as const;
type Range = readonly [number, number];
export const LENGTH_KM: Range = [10, 600];
export const RATIO: Range = [0.4, 1];
export const TILT_DEG: Range = [0, 180];
export const SPEED_KM_S: Range = [5, 30];
export const COUNT: Range = [1, 40];
export const CLOCK_S: Range = [0, 2];
export const PRESS_S: Range = [0, 0.5];
const DRAWS = 10;
const STEP = 0x6d2b79f5;

/** The engine's `Setup`: the stone, its shadow's speed, the observers and how well they time. */
export interface Setup {
  shape: Shape;
  length_km: number;
  ratio: number;
  tilt_deg: number;
  speed_km_s: number;
  count: number;
  clock_s: number;
  press_s: number;
  seed: number;
}

/** From when to when a star is gone, s from the moment the stone's middle passes. */
export type Gone = readonly [number, number];

/** The engine's `Station`: one observer, km from the line's middle, when the star is gone, and the same as reported. */
export interface Station {
  at_km: number;
  gone: Gone[];
  reported: Gone[];
}

/** The engine's `Figures`: who saw it, the longest time and chord, the outline's area and mean diameter with its uncertainty,
 *  the diameter it really has, and how far a wrong clock shifts a chord. */
export interface StarcoverFigures {
  hits: number;
  strip_km: number;
  longest_s: number;
  longest_km: number;
  area_km2: number;
  measured_km: number | null;
  spread_km: number | null;
  true_km: number;
  shift_km: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (!SHAPES.includes(s.shape)) throw new Error("the stone is an ellipse or a twin");
  const bounds: [number, Range, string][] = [
    [s.length_km, LENGTH_KM, "the stone is 10 to 600 km long"],
    [s.ratio, RATIO, "the stone is 0.4 to 1 times as wide as long"],
    [s.tilt_deg, TILT_DEG, "the stone is tilted by 0 to 180 degrees"],
    [s.speed_km_s, SPEED_KM_S, "the shadow makes 5 to 30 km/s"],
    [s.clock_s, CLOCK_S, "the clocks are wrong by 0 to 2 s"],
    [s.press_s, PRESS_S, "a press is off by 0 to 0.5 s"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(what);
  }
  if (!Number.isInteger(s.count) || s.count < COUNT[0] || s.count > COUNT[1]) {
    throw new Error("1 to 40 people observe");
  }
  if (!Number.isInteger(s.seed) || s.seed < 0 || s.seed > 0xffffffff) {
    throw new Error("a seed is a whole number of 32 bits");
  }
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A draw from the bell curve of spread 1, from two even ones (Box and Muller). */
function bell(seed: number, index: number): number {
  const far = Math.sqrt(-2 * Math.log(1 - draw(seed, index)));
  return far * Math.cos(2 * Math.PI * draw(seed, index + 1));
}

/** The twin's two discs: the middle along the long axis and the radius. */
export function discs(length: number): [Gone, Gone] {
  const [big, small] = LOBES.map((share) => (share * length) / 2);
  return [
    [big - length / 2, big],
    [length / 2 - small, small],
  ];
}

/** The pieces of the line at height `y` that lie in the stone, along the path, km. */
function cuts(s: Setup, y: number): Gone[] {
  const tilt = (s.tilt_deg * Math.PI) / 180;
  const c = Math.cos(tilt);
  const d = Math.sin(tilt);
  if (s.shape === "ellipse") {
    const a = s.length_km / 2;
    const b = (s.ratio * s.length_km) / 2;
    const k = (c / a) ** 2 + (d / b) ** 2;
    const left = k - (y / (a * b)) ** 2;
    if (left <= 0) return [];
    const middle = (-y * c * d * (1 / a ** 2 - 1 / b ** 2)) / k;
    const half = Math.sqrt(left) / k;
    return [[middle - half, middle + half]];
  }
  const pieces: Gone[] = [];
  for (const [along, r] of discs(s.length_km)) {
    const left = r ** 2 - (y - along * d) ** 2;
    if (left > 0) pieces.push([along * c - Math.sqrt(left), along * c + Math.sqrt(left)]);
  }
  pieces.sort((p, q) => p[0] - q[0]);
  if (pieces.length === 2 && pieces[1][0] <= pieces[0][1]) {
    return [[pieces[0][0], Math.max(pieces[0][1], pieces[1][1])]];
  }
  return pieces;
}

/** Every observer, from one end of the line to the other. */
export function stations(s: Setup): Station[] {
  check(s);
  const strip = (LINE * s.length_km) / s.count;
  return Array.from({ length: s.count }, (_, i) => {
    const at = (i + 0.5) * strip - (LINE * s.length_km) / 2;
    const gone = cuts(s, at).map(([start, end]): Gone => [start / s.speed_km_s, end / s.speed_km_s]);
    const clock = s.clock_s * bell(s.seed, DRAWS * i);
    const reported = gone
      .map(([start, end], k): Gone => {
        const first = start + clock + s.press_s * bell(s.seed, DRAWS * i + 4 * k + 2);
        return [first, end + clock + s.press_s * bell(s.seed, DRAWS * i + 4 * k + 4)];
      })
      .filter(([first, last]) => last > first);
    return { at_km: at, gone, reported };
  });
}

/** The stone's outline: an ellipse, or two discs less the lens they share. */
function trueArea(s: Setup): number {
  if (s.shape === "ellipse") return (Math.PI / 4) * s.ratio * s.length_km ** 2;
  const [[at, big], [other, small]] = discs(s.length_km);
  const apart = other - at;
  let shared = 0;
  for (const [r, q] of [
    [big, small],
    [small, big],
  ]) {
    const to = (apart ** 2 + r ** 2 - q ** 2) / (2 * apart);
    shared += r ** 2 * Math.acos(to / r) - to * Math.sqrt(r ** 2 - to ** 2);
  }
  return Math.PI * (big ** 2 + small ** 2) - shared;
}

/** The page's numbers for one passing of the shadow. */
export function figures(s: Setup): StarcoverFigures {
  const seen = stations(s)
    .map((station) => station.reported)
    .filter((reported) => reported.length > 0);
  const strip = (LINE * s.length_km) / s.count;
  const times = seen.map((reported) => reported.reduce((sum, [first, last]) => sum + last - first, 0));
  const area = strip * s.speed_km_s * times.reduce((sum, time) => sum + time, 0);
  const measured = seen.length > 1 ? 2 * Math.sqrt(area / Math.PI) : null;
  const presses = 2 * seen.reduce((sum, reported) => sum + reported.length, 0);
  const longest = Math.max(0, ...times);
  return {
    hits: seen.length,
    strip_km: strip,
    longest_s: longest,
    longest_km: longest * s.speed_km_s,
    area_km2: area,
    measured_km: measured,
    spread_km:
      measured === null ? null : (measured / (2 * area)) * strip * s.speed_km_s * s.press_s * Math.sqrt(presses),
    true_km: 2 * Math.sqrt(trueArea(s) / Math.PI),
    shift_km: s.clock_s * s.speed_km_s,
  };
}
