/**
 * The rainbow on the disc, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/cd_grating.py`: the track
 * as a grating, which colour comes back from a place, where each order leaves, and the picture of the whole disc under a light
 * tube. Held to it by `simulate.test.ts`.
 *
 * Why here: the picture is some ten thousand places worked out anew while the lamp swings. A change to the model is made in
 * Python first.
 */

import { WAVELENGTHS_NM, lamp, linearRgb, tristimulus, type Rgb } from "./colour";

export type Disc = "cd" | "dvd" | "bluray";

const PITCH_NM: Record<Disc, number> = { cd: 1600.0, dvd: 740.0, bluray: 320.0 };
export const INNER_MM = 25.0;
export const OUTER_MM = 58.0;
const LAMP_MM = 1000.0;
const EYE_MM = 400.0;
const THICK_MM = 20.0;
const LAMP_KELVIN = 3000.0;
export const LAMP_DEG = [-80.0, 80.0] as const;
export const EYE_DEG = [-80.0, 80.0] as const;
export const TUBE_CM = [2.0, 120.0] as const;
export const PLACE_MM = [-58.0, 58.0] as const;
export const SEEN_NM = [400.0, 700.0] as const;
const GREEN_NM = 532.0;
const EXPOSED_NM = 550.0;
const STEP_NM = 5.0;

/** The engine's `Setup`. */
export interface Setup {
  disc: Disc;
  lamp_deg: number;
  eye_deg: number;
  tube_cm: number;
  place_mm: number;
}

/** The engine's `CdrainbowFigures`. */
export interface CdrainbowFigures {
  pitch_nm: number;
  per_mm: number;
  turns: number;
  length_km: number;
  longest_nm: number;
  track: boolean;
  in_deg: number;
  out_deg: number;
  path_nm: number;
  mirrored: boolean;
  colours: [number, number][];
  green_deg: number | null;
}

/** A long edge of the tube, seen along it: aside and above, mm. */
type Edge = [number, number];

const radians = (deg: number) => deg * (Math.PI / 180);
const degrees = (rad: number) => rad * (180 / Math.PI);
const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

function check(setup: Setup): void {
  if (!(setup.disc in PITCH_NM)) throw new RangeError("the disc is a cd, a dvd or a bluray");
  if (!within(setup.lamp_deg, LAMP_DEG)) throw new RangeError("the lamp stands at -80 to 80 degrees from the upright");
  if (!within(setup.eye_deg, EYE_DEG)) throw new RangeError("the eye stands at -80 to 80 degrees from the upright");
  if (!within(setup.tube_cm, TUBE_CM)) throw new RangeError("the tube is 2 to 120 cm long");
  if (!within(setup.place_mm, PLACE_MM)) throw new RangeError("the place is at most 58 mm from the middle");
}

function sines(setup: Setup): [number, number] {
  const sine = (deg: number, distance: number) => {
    const aside = distance * Math.sin(radians(deg)) - setup.place_mm;
    return aside / Math.hypot(aside, distance * Math.cos(radians(deg)));
  };
  return [sine(setup.lamp_deg, LAMP_MM), sine(setup.eye_deg, EYE_MM)];
}

/** Under which angle `nm` leaves in `order`; none past the disc's plane. */
export function leavesDeg(disc: Disc, inDeg: number, nm: number, order: number): number | null {
  const sine = (order * nm) / PITCH_NM[disc] - Math.sin(radians(inDeg));
  return sine >= -1 && sine <= 1 ? degrees(Math.asin(sine)) : null;
}

export function figures(setup: Setup): CdrainbowFigures {
  check(setup);
  const pitch = PITCH_NM[setup.disc];
  const [toLamp, toEye] = sines(setup);
  const inDeg = degrees(Math.asin(toLamp));
  const path = pitch * Math.abs(toLamp + toEye);
  const track = Math.abs(setup.place_mm) >= INNER_MM;
  const lengths = edges(setup).flatMap((edge) => {
    const met = meets(setup, edge, setup.place_mm, 0, 1);
    return met ? [met[1]] : [];
  });
  const colours: [number, number][] = [];
  for (let m = 1; track && m <= Math.floor(path / SEEN_NM[0]); m++) {
    if (path / m <= SEEN_NM[1]) colours.push([m, path / m]);
  }
  return {
    pitch_nm: pitch,
    per_mm: 1e6 / pitch,
    turns: (1e6 * (OUTER_MM - INNER_MM)) / pitch,
    length_km: (Math.PI * (OUTER_MM ** 2 - INNER_MM ** 2)) / pitch,
    longest_nm: 2 * pitch,
    track,
    in_deg: inDeg,
    out_deg: degrees(Math.asin(toEye)),
    path_nm: path,
    mirrored: track && Math.min(...lengths) <= 0 && Math.max(...lengths) >= 0,
    colours,
    green_deg: leavesDeg(setup.disc, inDeg, GREEN_NM, toLamp + toEye >= 0 ? 1 : -1),
  };
}

function edges(setup: Setup): Edge[] {
  const lean = radians(setup.lamp_deg);
  return [-THICK_MM / 2, THICK_MM / 2].map((half) => [
    LAMP_MM * Math.sin(lean) + half * Math.cos(lean),
    LAMP_MM * Math.cos(lean) - half * Math.sin(lean),
  ]);
}

/** Which point of a line across at `edge` the turns at (`x`, `y`) send to the eye, how far along it, mm, and how long `u` is there. */
function meets(setup: Setup, edge: Edge, x: number, y: number, branch: 1 | -1): [number, number] | null {
  const r = Math.hypot(x, y);
  const [c, s] = r > 0 ? [x / r, y / r] : [1, 0];
  const eyeX = EYE_MM * Math.sin(radians(setup.eye_deg));
  const eyeZ = EYE_MM * Math.cos(radians(setup.eye_deg));
  const toEye = Math.sqrt((eyeX - x) ** 2 + y * y + eyeZ * eyeZ);
  const e = (-s * eyeX) / toEye;
  const aside = edge[0] - x;
  const k = aside * aside + edge[1] ** 2;
  const a = c * c - e * e;
  const root = e * e * (s * s * aside * aside + a * k);
  if (a === 0 || root < 0 || (e === 0 && branch < 0)) return null;
  const h = (c * s * aside + branch * Math.sqrt(root)) / a;
  if ((c * h - s * aside) * e > 0) return null;
  return [y + h, (aside * c + h * s) / Math.sqrt(h * h + k) + ((eyeX - x) * c - y * s) / toEye];
}

/** The lamp's colour summed from the violet end up to each step's far edge, as shares of its own white. */
const SUMS: Rgb[] = (() => {
  const source = lamp(LAMP_KELVIN);
  const white = linearRgb(tristimulus(source));
  const sums: Rgb[] = [[0, 0, 0]];
  source.forEach((power, k) => {
    const one = linearRgb(tristimulus(source.map((_, j) => (j === k ? power : 0))));
    const last = sums[k];
    sums.push([last[0] + one[0] / white[0], last[1] + one[1] / white[1], last[2] + one[2] / white[2]]);
  });
  return sums;
})();

function upTo(nm: number): Rgb {
  const steps = WAVELENGTHS_NM.length;
  const at = Math.min(Math.max((nm - WAVELENGTHS_NM[0]) / STEP_NM + 0.5, 0), steps);
  const k = Math.min(Math.floor(at), steps - 1);
  const [low, high] = [SUMS[k], SUMS[k + 1]];
  const f = at - k;
  return [low[0] + f * (high[0] - low[0]), low[1] + f * (high[1] - low[1]), low[2] + f * (high[2] - low[2])];
}

function exposureOf(setup: Setup): number {
  const half = (PITCH_NM[setup.disc] * THICK_MM) / 2 / LAMP_MM;
  const [upper, lower] = [upTo(EXPOSED_NM + half), upTo(EXPOSED_NM - half)];
  return 1 / Math.max(upper[0] - lower[0], upper[1] - lower[1], upper[2] - lower[2]);
}

function orders(pitch: number, low: number, high: number): Rgb {
  const light: Rgb = low <= 0 && high >= 0 ? [1, 1, 1] : [0, 0, 0];
  for (const [near, end] of [
    [Math.max(low, 0), high],
    [Math.max(-high, 0), -low],
  ]) {
    for (let order = 1; (pitch * end) / order > WAVELENGTHS_NM[0]; order++) {
      const [upper, lower] = [upTo((pitch * end) / order), upTo((pitch * near) / order)];
      for (let part = 0; part < 3; part++) light[part] += upper[part] - lower[part];
    }
  }
  return light;
}

function glowAt(setup: Setup, [one, other]: Edge[], x: number, y: number): Rgb {
  const light: Rgb = [0, 0, 0];
  if (!within(Math.hypot(x, y), [INNER_MM, OUTER_MM])) return light;
  for (const branch of [1, -1] as const) {
    const [a, b] = [meets(setup, one, x, y, branch), meets(setup, other, x, y, branch)];
    if (!a || !b || Math.abs(a[0] + b[0]) > 10 * setup.tube_cm) continue;
    const seen = orders(PITCH_NM[setup.disc], Math.min(a[1], b[1]), Math.max(a[1], b[1]));
    for (let part = 0; part < 3; part++) light[part] += seen[part];
  }
  return light;
}

/** The light the eye gets from each place (x, y) of the disc, mm: linear red, green and blue, 1 the screen's full. */
export function glow(setup: Setup, spots: readonly (readonly [number, number])[]): Rgb[] {
  check(setup);
  const [exposure, tube] = [exposureOf(setup), edges(setup)];
  return spots.map(([x, y]) => {
    const [r, g, b] = glowAt(setup, tube, x, y);
    return [exposure * r, exposure * g, exposure * b];
  });
}
