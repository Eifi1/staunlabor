/**
 * Rods on pins, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/straight_line_linkage.py` — where every pin of Watt's and
 * of Peaucellier's linkage stands for an angle of the drive, how far the pen is off its line, how
 * long it stays within a millimetre of it, the great circle it draws with the pins a little wrong —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the pen follows the reader's hand. The page's start comes with the defaults. The fifth
 * power near Watt's middle stays the engine's: the page states it as a formula. `nearestTurn` is the
 * hand's and has no counterpart there. A change to the model is made in Python first.
 */

export const BEAM_CM = [10, 30] as const;
export const COUPLER_CM = [4, 20] as const;
export const LONG_CM = [22, 27] as const;
export const SHORT_CM = [9, 12] as const;
export const PIN_CM = [9, 11] as const;
export const CRANK_CM = 10;
export const SLACK_MM = 1;
export const SEARCH_DEG = 0.5;

export type Kind = "watt" | "peaucellier";
export type Point = readonly [number, number];

/** The engine's `Setup`. */
export interface Setup {
  linkage: Kind;
  beam_cm: number;
  coupler_cm: number;
  long_cm: number;
  short_cm: number;
  pin_cm: number;
}

/** The engine's `Figures`. */
export interface LinkageFigures {
  height_cm: number;
  off_mm: number;
  straight_cm: number;
  radius_cm: number | null;
  near_cm: number | null;
  far_cm: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.linkage !== "watt" && s.linkage !== "peaucellier") throw new Error("the linkage is Watt's or Peaucellier's");
  const bounds = [
    ["the long rods of Watt's linkage", s.beam_cm, BEAM_CM],
    ["the short rod of Watt's linkage", s.coupler_cm, COUPLER_CM],
    ["the long rods of the cell", s.long_cm, LONG_CM],
    ["the short rods of the cell", s.short_cm, SHORT_CM],
    ["the distance of the pins", s.pin_cm, PIN_CM],
  ] as const;
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name}: ${least} to ${most} cm`);
  }
}

function radians(turnDeg: number): number {
  if (!Number.isFinite(turnDeg)) throw new Error("the drive's angle is a number");
  return (turnDeg * Math.PI) / 180;
}

/** `k² = a² − b²`: what `OC·OP` always comes to. */
export function powerCm2(s: Setup): number {
  return s.long_cm ** 2 - s.short_cm ** 2;
}

/** Where the upright line stands that the pen is held against, cm. */
export function lineCm(s: Setup): number {
  return s.linkage === "watt" ? 0 : powerCm2(s) / (s.pin_cm + CRANK_CM);
}

/** The left pin, its rod's end, the right rod's end, the right pin, the pen. */
function watt(s: Setup, turnDeg: number): Point[] {
  const r = s.beam_cm;
  const h = s.coupler_cm / 2;
  const lean = Math.atan2(h, r);
  const swing = Math.acos((r - h) / Math.hypot(r, h));
  const phase = radians(turnDeg) + Math.asin(lean / swing);
  const alpha = swing * Math.sin(phase) - lean;
  const [x, y] = [-r + r * Math.cos(alpha), h + r * Math.sin(alpha)];
  const [dx, dy] = [r - x, -h - y];
  const d = Math.hypot(dx, dy);
  const along = (d * d + 4 * h * h - r * r) / (2 * d);
  const side = Math.sqrt(Math.max(0, 4 * h * h - along * along));
  const aside = Math.cos(phase) < 0 ? -side : side;
  const [u, v] = [x + (along * dx + aside * dy) / d, y + (along * dy - aside * dx) / d];
  return [
    [-r, h],
    [x, y],
    [u, v],
    [r, -h],
    [(x + u) / 2, (y + v) / 2],
  ];
}

/** O, Q, C, the rhombus's two corners on the long rods, the pen. */
function cell(s: Setup, turnDeg: number): Point[] {
  const { long_cm: a, short_cm: b, pin_cm: e } = s;
  const r = CRANK_CM;
  const most = Math.acos(((a - b) ** 2 - e * e - r * r) / (2 * e * r));
  const psi = most * Math.sin(radians(turnDeg));
  const [x, y] = [e + r * Math.cos(psi), r * Math.sin(psi)];
  const near = Math.hypot(x, y);
  const far = powerCm2(s) / near;
  const [ux, uy] = [x / near, y / near];
  const middle = (near + far) / 2;
  const aside = Math.sqrt(Math.max(0, a * a - middle * middle));
  return [
    [0, 0],
    [e, 0],
    [x, y],
    [middle * ux - aside * uy, middle * uy + aside * ux],
    [middle * ux + aside * uy, middle * uy - aside * ux],
    [far * ux, far * uy],
  ];
}

/** Every pin's place, cm, the pen last. */
export function joints(s: Setup, turnDeg: number): Point[] {
  return s.linkage === "watt" ? watt(s, turnDeg) : cell(s, turnDeg);
}

/** The pen's place, cm. */
function penCm(s: Setup, turnDeg: number): Point {
  const all = joints(s, turnDeg);
  return all[all.length - 1];
}

/** How far the pen is off the line, mm, positive to the right. */
function offMm(s: Setup, turnDeg: number): number {
  return (penCm(s, turnDeg)[0] - lineCm(s)) * 10;
}

/** The pen's height where, coming from the middle, it first is `SLACK_MM` off the line. */
function edgeCm(s: Setup, way: 1 | -1): number {
  const end = s.linkage === "peaucellier" ? 90 : 180;
  const outside = (turn: number) => Math.abs(offMm(s, way * turn)) > SLACK_MM;
  let turn = SEARCH_DEG;
  while (turn < end && !outside(turn)) turn += SEARCH_DEG;
  if (!outside(turn)) return penCm(s, way * end)[1];
  let inside = turn - SEARCH_DEG;
  for (let i = 0; i < 50; i += 1) {
    const half = (inside + turn) / 2;
    if (outside(half)) turn = half;
    else inside = half;
  }
  return penCm(s, way * inside)[1];
}

/** How long the pen's way stays within a millimetre of the line, through the middle, cm. */
function straightCm(s: Setup): number {
  return edgeCm(s, 1) - edgeCm(s, -1);
}

/** The radius of the circle Peaucellier's pen draws, cm; null for a straight line and for Watt's. */
function radiusCm(s: Setup): number | null {
  const apart = Math.abs(s.pin_cm ** 2 - CRANK_CM ** 2);
  return s.linkage === "watt" || apart < 1e-9 ? null : (powerCm2(s) * CRANK_CM) / apart;
}

export function figures(s: Setup, turnDeg: number): LinkageFigures {
  checkSetup(s);
  const at = joints(s, turnDeg);
  const isCell = s.linkage === "peaucellier";
  const pen = at[at.length - 1];
  return {
    height_cm: pen[1],
    off_mm: offMm(s, turnDeg),
    straight_cm: straightCm(s),
    radius_cm: radiusCm(s),
    near_cm: isCell ? Math.hypot(...at[2]) : null,
    far_cm: isCell ? Math.hypot(...pen) : null,
  };
}

/** The drive's angle, within 60 degrees of `turnDeg`, that brings the pen nearest to `target`: near
 *  the present pose only, or the pen would jump to the other branch where Watt's way crosses itself. */
export function nearestTurn(s: Setup, turnDeg: number, target: Point): number {
  const miss = (turn: number) => {
    const [x, y] = penCm(s, turn);
    return Math.hypot(x - target[0], y - target[1]);
  };
  let best = turnDeg;
  for (const [reach, step] of [
    [60, 1],
    [1, 0.05],
  ]) {
    const from = best;
    for (let i = -Math.round(reach / step); i * step <= reach; i += 1) {
      if (miss(from + i * step) < miss(best)) best = from + i * step;
    }
  }
  return ((best % 360) + 360) % 360;
}
