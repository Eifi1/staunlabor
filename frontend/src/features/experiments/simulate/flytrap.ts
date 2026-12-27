/**
 * The trap that counts to two, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/flytrap_count.py`: the
 * charge that touches leave in the leaf, when it shuts the trap, and how the leaf then moves, held to it by `simulate.test.ts`.
 *
 * Why here: the reader touches the hairs in real time and the leaf moves in a tenth of a second. A change to the model is made in
 * Python first.
 */

import type { FlytrapRequest } from "@/shared/types/experiments";

type Way = "smooth" | "snap" | "stuck";

const SIGNAL_UC = 6;
export const THRESHOLD_UC = 10;
const FADES_S = 39.71;
export const APART_S = 1.03;
export const GAP_S: readonly [number, number] = [2, 60];
export const BULGE_PER_M: readonly [number, number] = [5, 15];
const SIZE_M = 0.01;
const THICK_M = 0.001;
const TURNS = 3;
const TURN_RATE = 0.05;
const PORE_S = 1 / 94;
const BRAKE = 196 / Math.PI ** 4;
export const CLOSING_S = 2;
export const SAMPLE_S = 0.002;
const STEPS = 4;
const QUICK = [0.2, 0.8] as const;

/** With this charge or more, µC, one more touch is enough. */
export const ALONE_UC = THRESHOLD_UC - SIGNAL_UC;

/** The engine's `Closing`. */
export interface Closing {
  alpha: number;
  way: Way;
  bends: readonly number[];
  slow_s: number;
  quick_s: number;
}

/** What the engine's `Setup` refuses. */
function checkSetup(setup: FlytrapRequest): void {
  const bounds: [keyof FlytrapRequest, readonly [number, number]][] = [
    ["gap_s", GAP_S],
    ["bulge_per_m", BULGE_PER_M],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(setup[name] >= low && setup[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The touches that set off a signal, s: those too close after the last signal do not. */
export function signals(touches: readonly number[]): number[] {
  const fired: number[] = [];
  for (const touch of touches) {
    if (fired.length === 0 || touch - fired[fired.length - 1] >= APART_S) fired.push(touch);
  }
  return fired;
}

/** The charge the leaf holds at `t_s`, µC. */
export function charge(touches: readonly number[], t_s: number): number {
  return signals(touches)
    .filter((at) => at <= t_s)
    .reduce((sum, at) => sum + SIGNAL_UC * Math.exp((at - t_s) / FADES_S), 0);
}

/** When the trap shuts, s: at the first signal that brings the charge to the threshold. */
export function shutsS(touches: readonly number[]): number | null {
  return signals(touches).find((at) => charge(touches, at) >= THRESHOLD_UC) ?? null;
}

/** For how long one more touch is still enough, s, with this charge in the leaf. */
export function leftS(chargeUc: number): number {
  return chargeUc > ALONE_UC ? FADES_S * Math.log(chargeUc / ALONE_UC) : 0;
}

/** From this spacing on touches never add up to the threshold, s. */
export function hopelessGapS(): number {
  return FADES_S * Math.log(THRESHOLD_UC / ALONE_UC);
}

/** How far apart so many evenly spaced touches may lie to shut the trap, s. */
export function longestGapS(touches: number): number {
  if (!(touches >= 2)) throw new Error("one touch has no spacing");
  let low = 0;
  let high = hopelessGapS();
  for (let i = 0; i < 80; i++) {
    const middle = (low + high) / 2;
    let held = 0;
    for (let k = 0; k < touches; k++) held += Math.exp((-k * middle) / FADES_S);
    if (SIGNAL_UC * held >= THRESHOLD_UC) low = middle;
    else high = middle;
  }
  return low;
}

/** How many touches so far apart shut the trap; none do from `hopelessGapS` on. */
export function touchesNeeded(gapS: number): number | null {
  if (gapS >= hopelessGapS()) return null;
  let count = 2;
  while (longestGapS(count) < gapS) count += 1;
  return count;
}

/** The other bend, `Ky`, that costs least with `Kx = bend`. */
export function crossBend(bend: number, alpha: number): number {
  return (1 + alpha * bend) / (1 + alpha * bend ** 2);
}

/** The natural bend `Kn` at which the leaf rests with `Kx = bend`: both slopes of the energy are naught. */
export function naturalBend(bend: number, alpha: number): number {
  return bend + (alpha * (1 + alpha * bend) * (bend - 1)) / (1 + alpha * bend ** 2) ** 2;
}

/** Whether the natural bend runs back somewhere, so that several shapes hold for one of its values. */
function flips(alpha: number): boolean {
  for (let k = -300; k < 100; k++) {
    if (naturalBend((k + 1) / 200, alpha) < naturalBend(k / 200, alpha)) return true;
  }
  return false;
}

/** From this `α` on the leaf has two shapes for one natural bend. */
export function criticalAlpha(): number {
  let low = 0.5;
  let high = 1.2;
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (flips(middle)) high = middle;
    else low = middle;
  }
  return high;
}

/** `α = L⁴κ²/h²` of a leaf with this bulge, 1/m. */
export function stretch(bulgePerM: number): number {
  return (SIZE_M ** 4 * bulgePerM ** 2) / THICK_M ** 2;
}

/** How fast both bends change, per `PORE_S`: down the energy's slope, against the brake. */
function pull(time: number, x: number, y: number, alpha: number): [number, number] {
  const natural = 1 - TURNS * (1 - Math.exp(-TURN_RATE * time));
  const strain = alpha * (x * y - 1);
  return [(-4 / BRAKE) * (x - natural + strain * y), (-4 / BRAKE) * (y - 1 + strain * x)];
}

/** The mean bend while the leaf closes, by Runge and Kutta. */
function bendsOf(alpha: number): number[] {
  const step = SAMPLE_S / PORE_S / STEPS;
  let x = 1;
  let y = 1;
  const bends = [1];
  for (let k = 0; k < Math.round(CLOSING_S / SAMPLE_S) * STEPS; k++) {
    const time = k * step;
    const [ax, ay] = pull(time, x, y, alpha);
    const [bx, by] = pull(time + step / 2, x + (step / 2) * ax, y + (step / 2) * ay, alpha);
    const [cx, cy] = pull(time + step / 2, x + (step / 2) * bx, y + (step / 2) * by, alpha);
    const [dx, dy] = pull(time + step, x + step * cx, y + step * cy, alpha);
    x += (step / 6) * (ax + 2 * bx + 2 * cx + dx);
    y += (step / 6) * (ay + 2 * by + 2 * cy + dy);
    if ((k + 1) % STEPS === 0) bends.push((x + y) / 2);
  }
  return bends;
}

/** When the leaf has done this share of its whole way, s. */
function reached(bends: readonly number[], share: number): number {
  const goal = 1 - share * (1 - bends[bends.length - 1]);
  const after = bends.findIndex((bend) => bend <= goal);
  return SAMPLE_S * (after - (goal - bends[after]) / (bends[after - 1] - bends[after]));
}

/** How the leaf closes once the plant sets it off. */
export function closing(setup: FlytrapRequest): Closing {
  checkSetup(setup);
  const alpha = stretch(setup.bulge_per_m);
  const bends = bendsOf(alpha);
  const way = bends[bends.length - 1] > 0 ? "stuck" : alpha > criticalAlpha() ? "snap" : "smooth";
  const [slow, quick] = QUICK.map((share) => reached(bends, share));
  return { alpha, way, bends, slow_s: slow, quick_s: quick - slow };
}
