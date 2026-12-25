/**
 * The bubble raft, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/bubble_raft.py` —
 * the row over its valleys, its rest by Newton's method, its creeping under a push, the pushes at which the gap leaves
 * its stops, a perfect row's lean, and copper's numbers — held to it by `simulate.test.ts`.
 *
 * Why here: the row creeps 60 times a second while the reader pushes, and the needed push follows the sliders. A change
 * to the model is made in Python first.
 */

export const ROWS = ["perfect", "gap", "foreign"] as const;
const BUBBLES = 24;
const GAP = 14;
export const FOREIGN = 7;
export const DT = 0.03;
export const SOFTEST = 1.0;
export const STIFFEST = 8.0;
export const MOST_PUSH = 110.0;
export const LEAST_FOREIGN = 5.0;
export const MOST_FOREIGN = 100.0;
export const FEWEST = 1e10;
export const DENSEST = 1e16;
const SHEAR_PA = 54.6e9;
const STEP_M = 0.25e-9;
const TAYLOR = 0.3;
const STRIDE = 0.05;
const FINEST = 1e-9;
const NUDGE = 5e-4;
const REST = 1e-7;
const CREEP = 300;
const LONGEST = 20_000;

export type RowKind = (typeof ROWS)[number];

/** The engine's `Raft`: the row, k, the push and the foreign bubble's surplus in percent, copper's dislocations a m². */
export interface Raft {
  row: RowKind;
  stiffness: number;
  push_percent: number;
  foreign_percent: number;
  per_m2: number;
}

/** The engine's `RaftFigures`. */
export interface RaftFigures {
  starts_percent: number;
  needed_percent: number;
  spread: number;
}

/** The engine's `CopperFigures`. */
interface CopperFigures {
  ideal_pa: number;
  strength_pa: number;
  bend_m: number;
}

function check(raft: Raft): void {
  if (!ROWS.includes(raft.row)) throw new Error(`the row is one of ${ROWS.join(", ")}`);
  if (!(raft.stiffness >= SOFTEST && raft.stiffness <= STIFFEST)) {
    throw new Error("the bubbles hold together with 1 to 8");
  }
  if (!(raft.push_percent >= 0 && raft.push_percent <= MOST_PUSH)) throw new Error("the push is 0 to 110 percent");
  if (!(raft.foreign_percent >= LEAST_FOREIGN && raft.foreign_percent <= MOST_FOREIGN)) {
    throw new Error("the foreign bubble holds 5 to 100 percent more firmly");
  }
}

const hold = (raft: Raft, i: number) => (raft.row === "foreign" && i === FOREIGN ? 1 + raft.foreign_percent / 100 : 1);

function force(raft: Raft, u: readonly number[], i: number, push: number): number {
  const left = i > 0 ? u[i - 1] - u[i] : 0;
  const right = i < BUBBLES - 1 ? u[i + 1] - u[i] : 0;
  return raft.stiffness * (left + right) - hold(raft, i) * Math.sin(2 * Math.PI * u[i]) + push;
}

/** The stable rest near `start` under `push`; null where there is none. */
function settle(raft: Raft, start: readonly number[], push: number): number[] | null {
  let u = [...start];
  const k = raft.stiffness;
  for (let round = 0; round < 40; round++) {
    const pivots: number[] = [];
    const sums: number[] = [];
    for (let i = 0; i < BUBBLES; i++) {
      const ends = i === 0 || i === BUBBLES - 1 ? 1 : 2;
      let pivot = k * ends + hold(raft, i) * 2 * Math.PI * Math.cos(2 * Math.PI * u[i]);
      let total = force(raft, u, i, push);
      if (i > 0) {
        pivot -= (k * k) / pivots[i - 1];
        total += (k * sums[i - 1]) / pivots[i - 1];
      }
      if (pivot <= 0) return null;
      pivots.push(pivot);
      sums.push(total);
    }
    const change = new Array<number>(BUBBLES).fill(0);
    for (let i = BUBBLES - 1; i >= 0; i--) {
      change[i] = (sums[i] + (i < BUBBLES - 1 ? k * change[i + 1] : 0)) / pivots[i];
    }
    const most = Math.max(...change.map(Math.abs));
    if (most > 0.5) return null;
    u = u.map((a, i) => a + change[i]);
    if (most < 1e-12) return u;
  }
  return null;
}

/** The row before it is pushed: each bubble in its valley, those right of the gap one valley further. */
export function atRest(raft: Raft): number[] {
  check(raft);
  if (raft.row === "perfect") return new Array<number>(BUBBLES).fill(0);
  const length = Math.sqrt(raft.stiffness / (2 * Math.PI));
  const guess = Array.from(
    { length: BUBBLES },
    (_, i) => (2 / Math.PI) * Math.atan(Math.exp((i - GAP + 0.5) / length)),
  );
  const settled = settle(raft, advance({ ...raft, push_percent: 0 }, guess, CREEP), 0);
  if (!settled) throw new Error("no rest was found");
  return settled;
}

/** The row `steps` time steps on under the raft's push. */
export function advance(raft: Raft, row: readonly number[], steps: number): number[] {
  const push = raft.push_percent / 100;
  let u = [...row];
  for (let n = 0; n < steps; n++) {
    const now = u;
    u = now.map((at, i) => at + DT * force(raft, now, i, push));
  }
  return u;
}

/** Whether every bubble has come one valley on. */
export const slipped = (row: readonly number[]) => Math.min(...row) >= 1;

/** The last rest before the row gives way, and its push. */
function climb(raft: Raft, start: number[], from: number): [number[], number] {
  let [row, push, stride] = [start, from, STRIDE];
  while (stride > FINEST) {
    const further = settle(raft, row, push + stride);
    if (further) [row, push] = [further, push + stride];
    else stride /= 2;
  }
  return [row, push];
}

/** The pushes, in percent, at which the gap leaves its stops, until it is out. */
function stations(raft: Raft): number[] {
  check(raft);
  if (raft.row === "perfect") return [100];
  let [row, push] = climb(raft, atRest(raft), 0);
  const out = [100 * push];
  while (raft.row === "foreign") {
    push += NUDGE;
    const pushed = { ...raft, push_percent: 100 * push };
    for (let n = 0; n < LONGEST; n++) {
      const last = row;
      row = advance(pushed, last, 1);
      if (slipped(row) || Math.max(...row.map((u, i) => Math.abs(u - last[i]))) < REST * DT) break;
    }
    if (slipped(row) || push > MOST_PUSH / 100) break;
    [row, push] = climb(raft, row, push);
    out.push(100 * push);
  }
  return out;
}

/** Where the row, drawn straight from bubble to bubble, passes `level`. */
export function crossing(row: readonly number[], level: number): number {
  const i = row.findIndex((u, n) => n > 0 && u >= level);
  return i - 1 + (level - row[i - 1]) / (row[i] - row[i - 1]);
}

/** What the raft needs; the push itself does not enter. */
export function figures(raft: Raft): RaftFigures {
  const stops = stations(raft);
  const rest = atRest(raft);
  const spread = raft.row === "perfect" ? 0 : crossing(rest, 0.9) - crossing(rest, 0.1);
  return { starts_percent: stops[0], needed_percent: Math.max(...stops), spread };
}

/** How far a perfect row leans out of its valleys under a push it withstands, in bubble widths. */
export const leaning = (pushPercent: number) => Math.asin(Math.min(1, pushPercent / 100)) / (2 * Math.PI);

export function copper(perM2: number): CopperFigures {
  if (!(perM2 >= FEWEST && perM2 <= DENSEST)) {
    throw new Error("copper holds 1e10 to 1e16 dislocations a square metre");
  }
  return {
    ideal_pa: SHEAR_PA / (2 * Math.PI),
    strength_pa: TAYLOR * SHEAR_PA * STEP_M * Math.sqrt(perM2),
    bend_m: 1 / (perM2 * STEP_M),
  };
}
