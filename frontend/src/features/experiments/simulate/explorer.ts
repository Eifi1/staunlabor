/**
 * The satellite that lay down, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/major_axis.py` — the ratio of a
 * cylinder's moments, the energy at a tilt, the drift of the tilt, and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the clock runs sixty times a second and the drawing, the energy and
 * the chart follow it. Closed forms, no time loop. A change to the model is made
 * in Python first.
 */

export type Fate = "lies" | "stands" | "even";

type Bounds = readonly [number, number];
export const SLENDER: Bounds = [0.1, 12];
export const SPIN_HZ: Bounds = [1, 20];
export const TILT_DEG: Bounds = [0.1, 80];
export const DOUBLES_MIN: Bounds = [2, 3000];
export const MOST_MIN = 43_200;
export const EVEN = 0.005;
export const SEEN_DEG = 60;
export const LAIN_DEG = 89;
export const RIGHTED = 0.1;

/** The engine's `Setup`: length over width, turns a second, the first tilt, the leak, and the time run, minutes. */
export interface Setup {
  slender: number;
  spin_hz: number;
  tilt_deg: number;
  doubles_min: number;
  minutes: number;
}

/** The engine's `ExplorerFigures`. */
export interface ExplorerFigures {
  ratio: number;
  fate: Fate;
  tilt_deg: number;
  energy_left: number;
  energy_end: number;
  round_s: number;
  seen_min: number | null;
  span_min: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [number, Bounds, string][] = [
    [s.slender, SLENDER, "the body is 0.1 to 12 times as long as wide"],
    [s.spin_hz, SPIN_HZ, "the body spins 1 to 20 turns a second"],
    [s.tilt_deg, TILT_DEG, "the tilt at the start is 0.1 to 80°"],
    [s.doubles_min, DOUBLES_MIN, "a small tilt doubles in 2 to 3000 minutes"],
    [s.minutes, [0, MOST_MIN], "the run lasts 0 to 43200 minutes"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(what);
  }
}

export function ratio(slender: number): number {
  return 0.5 + (2 * slender * slender) / 3;
}

export function energyShare(lam: number, tilt: number): number {
  const a = radians(tilt);
  return Math.cos(a) ** 2 + Math.sin(a) ** 2 / lam;
}

function pacePerMin(s: Setup): number {
  return (Math.log(2) / s.doubles_min) * (1 - 1 / ratio(s.slender));
}

export function tiltDeg(s: Setup, minutes: number): number {
  const grown = pacePerMin(s) * minutes;
  const first = radians(s.tilt_deg);
  const across = Math.sin(first) * Math.exp(Math.min(grown, 0));
  const along = Math.cos(first) * Math.exp(Math.min(-grown, 0));
  return (Math.atan2(across, along) * 180) / Math.PI;
}

function minutesTo(s: Setup, tilt: number): number {
  return Math.log(Math.tan(radians(tilt)) / Math.tan(radians(s.tilt_deg))) / pacePerMin(s);
}

function fateOf(s: Setup): Fate {
  const lam = ratio(s.slender);
  return Math.abs(lam - 1) < EVEN ? "even" : lam > 1 ? "lies" : "stands";
}

export function figures(s: Setup): ExplorerFigures {
  checkSetup(s);
  const lam = ratio(s.slender);
  const fate = fateOf(s);
  const now = tiltDeg(s, s.minutes);
  const first = energyShare(lam, s.tilt_deg);
  const span =
    fate === "even" ? MOST_MIN : Math.min(MOST_MIN, minutesTo(s, fate === "lies" ? LAIN_DEG : RIGHTED * s.tilt_deg));
  return {
    ratio: lam,
    fate,
    tilt_deg: now,
    energy_left: energyShare(lam, now) / first,
    energy_end: Math.min(1, 1 / lam) / first,
    round_s: lam / s.spin_hz,
    seen_min: fate === "lies" && s.tilt_deg < SEEN_DEG ? minutesTo(s, SEEN_DEG) : null,
    span_min: span,
  };
}
