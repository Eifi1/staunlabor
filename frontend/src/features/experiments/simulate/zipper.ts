/**
 * The zip, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/zip_fastener.py`: how far two neighbouring teeth open
 * on the slider's bend, what a tooth needs to get through, the forces, and where every tooth stands; held to it by `simulate.test.ts`.
 *
 * Why here: the page moves the slider frame by frame. Closed forms, no time loop. A change to the model is made in Python first.
 */

export const PITCH_MM = 2.54;
export const TOOTH_MM = 1.2;
const ROW = 16;
const MISSING = 14;
const WHOLE_MM = 200;
const FRICTION = 0.2;
const LBF_N = 4.4482216152605;

type Size = "3" | "5" | "8" | "10";
type Kind = "brass" | "coil";
type Missing = "none" | "one";

export const SIZES: readonly Size[] = ["3", "5", "8", "10"];
export const KINDS: readonly Kind[] = ["brass", "coil"];
export const MISSINGS: readonly Missing[] = ["none", "one"];
const HOLDS_LBF: Record<Kind, readonly number[]> = { brass: [70, 130, 190, 225], coil: [80, 175, 200, 250] };
const RUNS_LBF: Record<Kind, readonly number[]> = { brass: [1.5, 2.5, 3.5, 4.5], coil: [2, 2, 2.5, 3.5] };

export const BEND_MM: readonly [number, number] = [5, 60];
export const KNOB_MM: readonly [number, number] = [0.15, 1];
export const REACH_MM: readonly [number, number] = [2, 5];
export const ANGLE_DEG: readonly [number, number] = [10, 35];
export const SIDE_N: readonly [number, number] = [0, 60];
export const CLOSED_MM: readonly [number, number] = [0, 40];

/** The engine's `Setup`. */
export interface Setup {
  bend_mm: number;
  knob_mm: number;
  reach_mm: number;
  angle_deg: number;
  side_n: number;
  closed_mm: number;
  size: Size;
  kind: Kind;
  missing: Missing;
}

/** The engine's `ZipFigures`. */
export interface ZipFigures {
  opening_mm: number;
  needed_mm: number;
  passes: boolean;
  widest_mm: number;
  tilt_deg: number;
  needed_tilt_deg: number;
  whole_mm: number;
  hooks: number;
  all_hooks: number;
  holds_n: number;
  runs_n: number;
  times: number;
  close_n: number;
  drift_n: number;
}

/** The engine's `Place`. */
interface Place {
  along_mm: number;
  out_mm: number;
  turn_deg: number;
}

/** The engine's `Tooth`. */
export interface Tooth {
  number: number;
  row: number;
  place: Place;
}

const degrees = (radians: number) => (radians * 180) / Math.PI;
const radians = (deg: number) => (deg * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the bend, mm,", s.bend_mm, BEND_MM],
    ["the knob, mm,", s.knob_mm, KNOB_MM],
    ["the reach, mm,", s.reach_mm, REACH_MM],
    ["the angle, degrees,", s.angle_deg, ANGLE_DEG],
    ["the pull across, N,", s.side_n, SIDE_N],
    ["the closed part, mm,", s.closed_mm, CLOSED_MM],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  const words: [string, string, readonly string[]][] = [
    ["size", s.size, SIZES],
    ["kind", s.kind, KINDS],
    ["missing", s.missing, MISSINGS],
  ];
  for (const [name, word, known] of words) {
    if (!known.includes(word)) throw new Error(`the ${name} must be one of ${known.join(", ")}`);
  }
}

export function openingMm(bendMm: number, reachMm: number): number {
  return PITCH_MM * (1 + reachMm / bendMm) - TOOTH_MM;
}

const goneOf = (setup: Setup) => (setup.missing === "one" ? MISSING : -1);

function hooksOf(setup: Setup, closedMm: number): number {
  const gone = goneOf(setup);
  let hooks = 0;
  for (let k = 1; k < 2 * ROW && (k * PITCH_MM) / 2 <= closedMm; k += 1) if (gone !== k && gone !== k - 1) hooks += 1;
  return hooks;
}

export function figures(setup: Setup): ZipFigures {
  checkSetup(setup);
  const play = PITCH_MM - 2 * TOOTH_MM;
  const lift = setup.knob_mm - play;
  const opening = openingMm(setup.bend_mm, setup.reach_mm);
  const needed = TOOTH_MM + setup.knob_mm;
  const size = SIZES.indexOf(setup.size);
  const holds = HOLDS_LBF[setup.kind][size] * LBF_N;
  const runs = RUNS_LBF[setup.kind][size] * LBF_N;
  const slope = radians(setup.angle_deg);
  const rub = Math.atan(FRICTION);
  return {
    opening_mm: opening,
    needed_mm: needed,
    passes: opening >= needed,
    widest_mm: (PITCH_MM * setup.reach_mm) / lift,
    tilt_deg: degrees(PITCH_MM / setup.bend_mm),
    needed_tilt_deg: degrees(lift / setup.reach_mm),
    whole_mm: (WHOLE_MM * (2 * setup.knob_mm - play)) / PITCH_MM,
    hooks: hooksOf(setup, setup.closed_mm),
    all_hooks: hooksOf(setup, ROW * PITCH_MM),
    holds_n: holds,
    runs_n: runs,
    times: holds / runs,
    close_n: 2 * setup.side_n * Math.tan(slope + rub),
    drift_n: 2 * setup.side_n * Math.max(0, Math.tan(slope - rub)),
  };
}

export function place(setup: Setup, tapeMm: number): Place {
  const slope = radians(setup.angle_deg);
  const way = tapeMm - setup.closed_mm;
  const turn = Math.min(slope, Math.max(0, way) / setup.bend_mm);
  const on = Math.max(0, way - setup.bend_mm * slope);
  return {
    along_mm: setup.closed_mm + Math.min(0, way) + setup.bend_mm * Math.sin(turn) + on * Math.cos(slope),
    out_mm: setup.bend_mm * (1 - Math.cos(turn)) + on * Math.sin(slope),
    turn_deg: degrees(turn),
  };
}

export function teeth(setup: Setup): Tooth[] {
  const gone = goneOf(setup);
  return Array.from({ length: 2 * ROW }, (_, k) => k)
    .filter((k) => k !== gone)
    .map((k) => ({ number: k, row: k % 2, place: place(setup, (k * PITCH_MM) / 2) }));
}
