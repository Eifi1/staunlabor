/**
 * Which way up a block floats, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/floating_block.py` — the height of the block's middle over the middle of its part under
 * water, the arm that turns it, one step of the turn and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader tilts the block by hand, and it turns at 60 frames a second. The page's start comes with the defaults. A
 * change to the model is made in Python first.
 */

import { G } from "./constants";
import { rk4 } from "./numerics";
import { radians } from "./python";

export const HEIGHT_M = 0.1;
export const WIDTH_M: readonly [number, number] = [0.02, 0.15];
export const UNDER: readonly [number, number] = [0.05, 0.95];
const DRAG = 0.8;
export const STEP_S = 0.005;
export const NUDGE_DEG = 1;
const WATCHED_S = 10;
const WALK = 360;
const HALVINGS = 50;

/** The engine's `Block`: how wide its end is, and the share of it under water. */
export interface Block {
  width_m: number;
  under: number;
}

/** The engine's `TurnediceFigures`. */
export interface TurnediceFigures {
  critical_ratio: number;
  gm_m: number;
  hollows_deg: number[];
  rest_deg: number;
  tip_deg: number | null;
  upright_m: number;
  rest_m: number;
  sunk_m: number;
  turn_s: number | null;
}

/** The engine's `Block.__post_init__`: the same bounds, the same refusals. */
function check(block: Block): void {
  const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && v >= low && v <= high;
  if (!within(block.width_m, WIDTH_M)) throw new Error("the block is 2 to 15 cm wide");
  if (!within(block.under, UNDER)) throw new Error("5 to 95 % of the block are under water");
}

export const criticalRatio = (under: number) => Math.sqrt(6 * under * (1 - under));

function smallerPart(block: Block, tilt: number): [number, number, number] {
  const a = block.width_m / 2;
  const b = HEIGHT_M / 2;
  const share = Math.min(block.under, 1 - block.under);
  const sin = Math.sin(tilt);
  const cos = Math.cos(tilt);
  let deep = 2 * b * share;
  if (a * sin <= deep * cos) {
    const t = sin / cos;
    return [(a * a * t) / (3 * deep), b - deep / 2 - (a * a * t * t) / (6 * deep), (b - deep) * cos];
  }
  deep = 2 * a * share;
  if (b * cos <= deep * sin) {
    const t = cos / sin;
    return [a - deep / 2 - (b * b * t * t) / (6 * deep), (b * b * t) / (3 * deep), (a - deep) * sin];
  }
  const across = Math.sqrt((8 * a * b * share * cos) / sin);
  const along = (across * sin) / cos;
  return [a - across / 3, b - along / 3, a * sin + b * cos - across * sin];
}

/** The same picture with a tilt of 0 to 90°, and 1, or −1 where it is the mirror's. */
export function folded(tilt: number): [number, number] {
  const turn = tilt - Math.PI * Math.floor(tilt / Math.PI);
  return turn <= Math.PI / 2 ? [turn, 1] : [Math.PI - turn, -1];
}

export function liftM(block: Block, tilt: number): number {
  const [turn] = folded(tilt);
  const [x, y] = smallerPart(block, turn);
  return Math.min(1, (1 - block.under) / block.under) * (x * Math.sin(turn) + y * Math.cos(turn));
}

export function armM(block: Block, tilt: number): number {
  const [turn, side] = folded(tilt);
  const [x, y] = smallerPart(block, turn);
  return side * Math.min(1, (1 - block.under) / block.under) * (x * Math.cos(turn) - y * Math.sin(turn));
}

export function sunkM(block: Block, tilt: number): number {
  const line = smallerPart(block, folded(tilt)[0])[2];
  return block.under >= 0.5 ? line : -line;
}

export function step(block: Block, tilt: number, rate: number): [number, number] {
  const inertia = (block.width_m ** 2 + HEIGHT_M ** 2) / 12;
  const drag = DRAG * Math.sqrt(G / HEIGHT_M);
  const next = rk4((_t, y) => [y[1], (-G * armM(block, y[0])) / inertia - drag * y[1]], 0, [tilt, rate], STEP_S);
  return [next[0], next[1]];
}

function levelDeg(block: Block, from: number, to: number): number {
  let low = from;
  let high = to;
  const back = armM(block, radians(low)) > 0;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (armM(block, radians(middle)) > 0 === back) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function turnS(block: Block): number | null {
  let tilt = radians(NUDGE_DEG);
  let rate = 0;
  for (let k = 1; k <= Math.round(WATCHED_S / STEP_S); k++) {
    [tilt, rate] = step(block, tilt, rate);
    if (tilt >= Math.PI / 4) return k * STEP_S;
  }
  return null;
}

export function figures(block: Block): TurnediceFigures {
  check(block);
  const ratio = block.width_m / HEIGHT_M;
  const critical = criticalRatio(block.under);
  const stands = ratio >= critical;
  const hollows = stands ? [0] : [];
  let tip: number | null = null;
  const tilts = Array.from({ length: WALK }, (_, k) => (90 * (k + 0.5)) / WALK);
  const back = tilts.map((each) => armM(block, radians(each)) > 0);
  for (let k = 1; k < WALK; k++) {
    if (back[k] && !back[k - 1]) hollows.push(levelDeg(block, tilts[k - 1], tilts[k]));
    else if (back[k - 1] && !back[k] && stands && tip === null) tip = levelDeg(block, tilts[k - 1], tilts[k]);
  }
  if (1 / ratio >= critical) hollows.push(90);
  const rest = hollows.length > 0 ? hollows[0] : 0;
  return {
    critical_ratio: critical,
    gm_m: block.width_m ** 2 / (12 * block.under * HEIGHT_M) - ((1 - block.under) * HEIGHT_M) / 2,
    hollows_deg: hollows,
    rest_deg: rest,
    tip_deg: tip,
    upright_m: liftM(block, 0),
    rest_m: liftM(block, radians(rest)),
    sunk_m: sunkM(block, radians(rest)),
    turn_s: stands ? null : turnS(block),
  };
}
