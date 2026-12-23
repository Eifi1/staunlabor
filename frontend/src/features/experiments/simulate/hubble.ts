/**
 * Everything flies away from us, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/expanding_universe.py` — the field of
 * galaxies from its seed, how large all distances were at a time, what a home
 * among them sees, the line through its points, Hubble's 24 nebulae and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the field grows at sixty frames a second, and a tap makes another
 * galaxy home at once. A change to the model is made in Python first.
 */

const HUBBLE_GYR = 3.085677581491367e19 / 3.15576e16;
export const PLANCK = 67.4;
export const CEPHEIDS = 73.04;
const OMEGA_M = 0.315;
export const EARTH_GYR = 4.54;
const CELLS = 23;
const CELL_MPC = 6.5;
const STRAY = 0.8;
export const HALF_MPC = 20;
const HOME_MPC = 16;
export const REACH_MPC = 30;
export const LEAST_H0 = 50;
export const MOST_H0 = 80;
export const MOST_OWN = 300;
export const MOST_AGO = 8;
export const LEAST_LINE = 50;
export const MOST_LINE = 700;
const FIELD_SEED = 1929;

const STEP = 0x6d2b79f5;

/** Hubble 1929, table 1: the nebula, its distance in Mpc, its speed away from the sun in km/s. */
export const NEBULAE: readonly (readonly [string, number, number])[] = [
  ["S. Mag.", 0.032, 170],
  ["L. Mag.", 0.034, 290],
  ["6822", 0.214, -130],
  ["598", 0.263, -70],
  ["221", 0.275, -185],
  ["224", 0.275, -220],
  ["5457", 0.45, 200],
  ["4736", 0.5, 290],
  ["5194", 0.5, 270],
  ["4449", 0.63, 200],
  ["4214", 0.8, 300],
  ["3031", 0.9, -30],
  ["3627", 0.9, 650],
  ["4826", 0.9, 150],
  ["5236", 0.9, 500],
  ["1068", 1.0, 920],
  ["5055", 1.1, 450],
  ["7331", 1.1, 500],
  ["4258", 1.4, 500],
  ["4151", 1.7, 960],
  ["4382", 2.0, 500],
  ["4472", 2.0, 850],
  ["4486", 2.0, 800],
  ["4649", 2.0, 1090],
];

/** The engine's `Galaxy`: its place today, Mpc from the picture's middle, and its own motion. */
export interface Galaxy {
  x: number;
  y: number;
  ux: number;
  uy: number;
}

/** The engine's `Look`: which galaxy is home, the Hubble constant, the galaxies'
 *  typical own motion, how long ago, and the line through Hubble's nebulae. */
export interface Look {
  home: number;
  h0: number;
  own_km_s: number;
  ago_gyr: number;
  line: number;
}

/** The engine's `Seen`: a galaxy as home sees it (a speed below naught: it comes nearer). */
export interface Seen {
  index: number;
  d_mpc: number;
  v_km_s: number;
}

/** The engine's `SkyFigures`. */
export interface SkyFigures {
  scale: number;
  age_gyr: number;
  today_gyr: number;
  hubble_gyr: number;
  slope: number;
  count: number;
  nearing: number;
  far_mpc: number;
  far_km_s: number;
}

type Point = readonly [distance: number, speed: number];

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function makeField(): Galaxy[] {
  const middle = (CELLS - 1) / 2;
  return Array.from({ length: CELLS * CELLS }, (_, index) => {
    const [row, column] = [Math.floor(index / CELLS), index % CELLS];
    const [a, b, c, d] = [0, 1, 2, 3].map((k) => draw(FIELD_SEED, 4 * index + k));
    const [size, turn] = [Math.sqrt(-2 * Math.log(1 - c)), 2 * Math.PI * d];
    return {
      x: (column - middle + STRAY * (a - 0.5)) * CELL_MPC,
      y: (row - middle + STRAY * (b - 0.5)) * CELL_MPC,
      ux: size * Math.cos(turn),
      uy: size * Math.sin(turn),
    };
  });
}

/** The page's galaxies, square by square, row by row. */
export const FIELD: readonly Galaxy[] = makeField();

/** The galaxies that can be home, by number. */
export const HOMES: readonly number[] = FIELD.flatMap((g, i) =>
  Math.max(Math.abs(g.x), Math.abs(g.y)) <= HOME_MPC ? [i] : [],
);

function checkLook({ home, h0, own_km_s: own, ago_gyr: ago, line }: Look): void {
  const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;
  if (!HOMES.includes(home)) throw new Error("home is a galaxy near the middle of the picture");
  if (!within(h0, LEAST_H0, MOST_H0)) throw new Error("the Hubble constant lies between 50 and 80 km/s per Mpc");
  if (!within(own, 0, MOST_OWN)) throw new Error("galaxies' own motions lie between 0 and 300 km/s");
  if (!within(ago, 0, MOST_AGO)) throw new Error("the page goes back 0 to 8 thousand million years");
  if (!within(line, LEAST_LINE, MOST_LINE)) {
    throw new Error("the line's slope lies between 50 and 700 km/s per Mpc");
  }
}

/** `1/H`, thousand million years. */
export const hubbleGyr = (h: number): number => HUBBLE_GYR / h;

/** The age of the flat universe with Planck's share of matter, thousand million years. */
export function ageGyr(h0: number): number {
  const dark = Math.sqrt(1 - OMEGA_M);
  return ((hubbleGyr(h0) * 2) / (3 * dark)) * Math.asinh(dark / Math.sqrt(OMEGA_M));
}

/** The size of all distances `ago` thousand million years ago, against today's. */
export function scale(h0: number, ago: number): number {
  const dark = Math.sqrt(1 - OMEGA_M);
  const t = ageGyr(h0) - ago;
  return (OMEGA_M / (1 - OMEGA_M)) ** (1 / 3) * Math.sinh((1.5 * dark * t) / hubbleGyr(h0)) ** (2 / 3);
}

/** The Hubble constant of the time when all distances were `a` of today's, km/s per Mpc. */
export const rate = (h0: number, a: number): number => h0 * Math.sqrt(OMEGA_M / a ** 3 + 1 - OMEGA_M);

/** The slope of the straight line through the origin nearest to the points: `Σvd/Σd²`. */
export function fit(points: readonly Point[]): number {
  return points.reduce((sum, [d, v]) => sum + v * d, 0) / points.reduce((sum, [d]) => sum + d * d, 0);
}

/** How far the points stand off the line through the origin, km/s: the root of the mean square. */
export function misfit(points: readonly Point[], slope: number): number {
  return Math.sqrt(points.reduce((sum, [d, v]) => sum + (v - slope * d) ** 2, 0) / points.length);
}

/** Hubble's 24 nebulae as points. */
export const HUBBLES: readonly Point[] = NEBULAE.map(([, d, v]) => [d, v]);

/** What home sees at the look's time: every other galaxy that is within reach today. */
export function seen(look: Look): Seen[] {
  checkLook(look);
  const home = FIELD[look.home];
  const a = scale(look.h0, look.ago_gyr);
  const h = rate(look.h0, a);
  const out: Seen[] = [];
  FIELD.forEach((g, index) => {
    const [dx, dy] = [g.x - home.x, g.y - home.y];
    const today = Math.hypot(dx, dy);
    if (index === look.home || today > REACH_MPC) return;
    const own = (look.own_km_s * ((g.ux - home.ux) * dx + (g.uy - home.uy) * dy)) / today;
    out.push({ index, d_mpc: a * today, v_km_s: h * a * today + own });
  });
  return out;
}

/** The page's figures; `sky` is what the look's home sees, where the page has it already. */
export function figures(look: Look, sky: readonly Seen[] = seen(look)): SkyFigures {
  const far = sky.reduce((best, s) => (s.d_mpc > best.d_mpc ? s : best));
  const today = ageGyr(look.h0);
  return {
    scale: scale(look.h0, look.ago_gyr),
    age_gyr: today - look.ago_gyr,
    today_gyr: today,
    hubble_gyr: hubbleGyr(look.h0),
    slope: fit(sky.map((s) => [s.d_mpc, s.v_km_s])),
    count: sky.length,
    nearing: sky.filter((s) => s.v_km_s < 0).length,
    far_mpc: far.d_mpc,
    far_km_s: far.v_km_s,
  };
}
