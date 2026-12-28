/**
 * The steam works on after it is shut off, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/steam_engine_cutoff.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the piston runs at sixty frames a second and answers the sliders at once. No time loop: everything is closed form.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const BORE_M = 0.5588;
const STROKE_M = 0.762;
const DENSITY_10_BAR = 5.145;
const DENSITY_POWER = 0.95;
const KG_KWH = 0.45359237 / 0.74569987;

type Ends = readonly [number, number];

/** Bulletin 82's seven tests at 20 miles an hour: cut-off, per cent, and dry steam, pounds an hour for each indicated horsepower. */
const MEASURED_LB: readonly Ends[] = [
  [16.6, 30.65],
  [16.9, 30.87],
  [24.0, 27.36],
  [29.6, 27.2],
  [41.5, 27.19],
  [48.4, 28.69],
  [57.0, 29.39],
];
export const CUTOFF_PCT: Ends = [10.0, 100.0];
export const PRESSURE_BAR: Ends = [7.0, 17.0];
export const CLEARANCE_PCT: Ends = [0.0, 15.0];
export const BACK_BAR: Ends = [0.0, 1.5];

/** The engine's `Setup`: when the valve shuts, the fresh steam's pressure, the clearance and the back pressure (bar, absolute). */
export interface Setup {
  cutoff_pct: number;
  pressure_bar: number;
  clearance_pct: number;
  back_bar: number;
}

/** The engine's `SteamlocomotiveFigures`. */
export interface SteamlocomotiveFigures {
  mean_bar: number;
  force_kn: number;
  steam_g: number;
  steam_kg_kwh: number;
  full_kg_kwh: number;
  end_bar: number;
  expansion_pct: number;
}

/** What the left end is doing: letting steam in, shut, or letting it out. */
type Phase = "in" | "shut" | "out";

/** The engine's `Moment`: how far the piston has come (0 to 1), the pressure on its left and right, bar. */
export interface Moment {
  way: number;
  left_bar: number;
  right_bar: number;
  phase: Phase;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the cut-off", s.cutoff_pct, CUTOFF_PCT],
    ["the pressure", s.pressure_bar, PRESSURE_BAR],
    ["the clearance", s.clearance_pct, CLEARANCE_PCT],
    ["the back pressure", s.back_bar, BACK_BAR],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
}

/** The pressure behind the piston once it has come the share `way` of its stroke, bar. */
export function pressureAt(s: Setup, way: number): number {
  check(s);
  if (!(way >= 0 && way <= 1)) throw new Error("the piston's way is a share from 0 to 1");
  const cut = s.cutoff_pct / 100;
  const room = s.clearance_pct / 100;
  return way <= cut ? s.pressure_bar : (s.pressure_bar * (cut + room)) / (way + room);
}

/** The push with the valve open and after it has shut, as shares of the fresh pressure; the mean, bar; steam a stroke, kg/m³. */
function rate(s: Setup): { open: number; after: number; mean: number; steam: number } {
  const cut = s.cutoff_pct / 100;
  const room = s.clearance_pct / 100;
  const after = (cut + room) * Math.log((1 + room) / (cut + room));
  const density = DENSITY_10_BAR * (s.pressure_bar / 10) ** DENSITY_POWER;
  const steam = density * (cut + room - (room * s.back_bar) / s.pressure_bar);
  return { open: cut, after, mean: s.pressure_bar * (cut + after) - s.back_bar, steam };
}

/** Fresh steam for a kilowatt-hour at the piston: 36 bar times a cubic metre are one. */
export function steamKgKwh(s: Setup): number {
  check(s);
  const { mean, steam } = rate(s);
  return (36 * steam) / mean;
}

export function figures(s: Setup): SteamlocomotiveFigures {
  check(s);
  const { open, after, mean, steam } = rate(s);
  const area = (Math.PI * BORE_M ** 2) / 4;
  return {
    mean_bar: mean,
    force_kn: 100 * mean * area,
    steam_g: 1000 * steam * area * STROKE_M,
    steam_kg_kwh: steamKgKwh(s),
    full_kg_kwh: steamKgKwh({ ...s, cutoff_pct: 100 }),
    end_bar: pressureAt(s, 1),
    expansion_pct: (100 * (s.pressure_bar * after - (1 - open) * s.back_bar)) / mean,
  };
}

/** The engine once the crank has turned by `turnedDeg` (0 up to 360) from the left dead point. */
export function moment(s: Setup, turnedDeg: number): Moment {
  check(s);
  if (!(turnedDeg >= 0 && turnedDeg < 360)) throw new Error("the crank's angle is 0 up to 360 degrees");
  const way = (1 - Math.cos((turnedDeg * Math.PI) / 180)) / 2;
  if (turnedDeg >= 180) return { way, left_bar: s.back_bar, right_bar: pressureAt(s, 1 - way), phase: "out" };
  const phase = way <= s.cutoff_pct / 100 ? "in" : "shut";
  return { way, left_bar: pressureAt(s, way), right_bar: s.back_bar, phase };
}

/** The Illinois tests in this page's units. */
export function measured(): { cutoff_pct: number; steam_kg_kwh: number }[] {
  return MEASURED_LB.map(([cut, pounds]) => ({ cutoff_pct: cut, steam_kg_kwh: pounds * KG_KWH }));
}
