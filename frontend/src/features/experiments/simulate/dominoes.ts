/**
 * The row of growing dominoes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/domino_growth.py` — a stone's height, mass and the energy it
 * takes and gives, the leaning row at one tilt of its head, the stages of its fall, every stone's tilt
 * at a moment, the largest factor of a long row and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader pulls the sliders and the row falls at 60 frames a second. Not ported: the
 * page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const G = 9.80665;
export const DENSITY_KG_M3 = 700.0;
export const WIDTH = 0.5;
export const FACTOR = [1.0, 2.2] as const;
export const GAP = [0.05, 0.95] as const;
export const THICKNESS = [0.05, 0.25] as const;
export const FIRST_M = [0.004, 0.05] as const;
export const STONES = [2, 25] as const;
export const KNOCK = [0.5, 20.0] as const;
export const STEPS = 200;
export const TAIL = 24;
export const HALVINGS = 30;
export const HUMP_STEPS = 40;
export const HAIR = 1e-12;

export type Outcome = "all" | "stops" | "short";

/** The engine's `Row`: factor from stone to stone, gap and thickness in heights, the first stone in m. */
export interface Row {
  factor: number;
  gap: number;
  thickness: number;
  first_m: number;
  stones: number;
  knock: number;
}

/** The engine's `Train`: the leaning row at one tilt of its head, which comes first in `tilts`. */
interface Train {
  height: number;
  inertia: number;
  tilts: number[];
}

/** The engine's `Stage`: the time in which stone `head` leads. */
export interface Stage {
  head: number;
  energy: number;
  end_rad: number;
  stops: boolean;
  seconds: number;
}

/** The engine's `DominoFigures`. */
export interface DominoFigures {
  outcome: Outcome;
  fell: number;
  seconds: number;
  last_m: number;
  last_kg: number;
  knock_j: number;
  last_j: number;
  gain: number;
  pays: number;
  limit: number;
  speed_m_s: number | null;
  speed_share: number | null;
  kept: number | null;
}

function within(value: number, ends: readonly [number, number], message: string): void {
  if (!(Number.isFinite(value) && ends[0] <= value && value <= ends[1])) throw new Error(message);
}

const GAP_WORDS = "the gap is 0.05 to 0.95 of the next stone's height";
const THICKNESS_WORDS = "a stone is 0.05 to 0.25 of its height thick";

/** The engine's `Row.__post_init__`: the same bounds, the same refusals. */
export function checkRow(row: Row): void {
  within(row.factor, FACTOR, "a stone is 1 to 2.2 times the last");
  within(row.gap, GAP, GAP_WORDS);
  within(row.thickness, THICKNESS, THICKNESS_WORDS);
  within(row.first_m, FIRST_M, "the first stone is 4 to 50 mm high");
  within(row.knock, KNOCK, "the knock is 0.5 to 20 times what the first stone needs");
  if (!Number.isInteger(row.stones)) throw new Error("a row is 2 to 25 whole stones");
  within(row.stones, STONES, "a row is 2 to 25 whole stones");
}

export function heightM(row: Row, n: number): number {
  if (!(n >= 0 && n < row.stones)) throw new Error("no such stone in the row");
  return row.first_m * row.factor ** n;
}

export function massKg(row: Row, n: number): number {
  return DENSITY_KG_M3 * WIDTH * row.thickness * heightM(row, n) ** 3;
}

export function tipShare(thickness: number): number {
  return Math.sqrt(1 + thickness * thickness) - 1;
}

export function tipJ(row: Row, n: number): number {
  return ((massKg(row, n) * G * heightM(row, n)) / 2) * tipShare(row.thickness);
}

export function storeJ(row: Row, n: number): number {
  return ((massKg(row, n) * G * heightM(row, n)) / 2) * (1 - row.thickness);
}

export function train(factor: number, gap: number, thickness: number, behind: number, tilt: number): Train {
  const pitch = gap + thickness;
  const lean = 1 / factor;
  let a = tilt;
  let w = 1;
  let height = Math.cos(a) + thickness * Math.sin(a);
  let inertia = 1;
  const tilts = [a];
  let weight = 1;
  for (let i = 0; i < behind; i++) {
    weight /= factor ** 4;
    if (w > 0) {
      const x = factor * (pitch * Math.cos(a) - thickness);
      const y = lean * Math.sqrt(Math.max(0, 1 - x * x));
      const arm = y - pitch * Math.sin(a);
      if (arm > 0) {
        a += Math.asin(x);
        w *= arm / y;
      } else {
        a = Math.asin(Math.min(1, (lean * lean + pitch * pitch - thickness * thickness) / (2 * lean * pitch)));
        w = 0;
      }
    }
    height += weight * (Math.cos(a) + thickness * Math.sin(a));
    inertia += weight * lean ** tilts.length * w * w;
    tilts.push(a);
  }
  return { height, inertia, tilts };
}

const trainOf = (row: Row, head: number, tilt: number) => train(row.factor, row.gap, row.thickness, head, tilt);

export function beatS(row: Row, n: number): number {
  return Math.sqrt((heightM(row, n) * (1 + row.thickness * row.thickness)) / (3 * G));
}

function turningRad(row: Row, head: number, energy: number, end: number): number | null {
  let low = 0;
  for (let k = 1; k <= STEPS; k++) {
    const tilt = (end * k) / STEPS;
    if (trainOf(row, head, tilt).height > energy + HAIR) {
      let high = tilt;
      for (let i = 0; i < 60; i++) {
        const middle = (low + high) / 2;
        if (trainOf(row, head, middle).height > energy + HAIR) high = middle;
        else low = middle;
      }
      return low;
    }
    low = tilt;
  }
  return null;
}

type Grid = Pick<Stage, "end_rad" | "stops">;

const tiltAt = (stage: Grid, share: number) =>
  stage.stops ? stage.end_rad * (1 - (1 - share) ** 2) : stage.end_rad * share;

function cells(row: Row, stage: Omit<Stage, "seconds">): number[] {
  const beat = beatS(row, stage.head);
  return Array.from({ length: STEPS }, (_, k) => {
    const middle = trainOf(row, stage.head, tiltAt(stage, (k + 0.5) / STEPS));
    const rate = Math.sqrt(Math.max(1e-12, (stage.energy - middle.height) / middle.inertia));
    return (beat * (tiltAt(stage, (k + 1) / STEPS) - tiltAt(stage, k / STEPS))) / rate;
  });
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export function stages(row: Row): Stage[] {
  checkRow(row);
  const out: Stage[] = [];
  let after = row.knock * tipShare(row.thickness);
  const reach = row.factor * row.gap;
  for (let head = 0; head < row.stones; head++) {
    const energy = trainOf(row, head, 0).height + after;
    const hits = head < row.stones - 1 && reach <= 1;
    const end = hits ? Math.asin(reach) : Math.PI / 2;
    const turn = turningRad(row, head, energy, end);
    const stage = { head, energy, end_rad: turn ?? end, stops: turn !== null };
    out.push({ ...stage, seconds: sum(cells(row, stage)) * (stage.stops ? 2 : 1) });
    if (stage.stops || !hits) break;
    const moving = (energy - trainOf(row, head, end).height) / row.factor ** 4;
    const { inertia } = trainOf(row, head + 1, 0);
    after = (moving * (inertia - 1)) / inertia;
  }
  return out;
}

/** Which stage it is `t` seconds after the knock, and how long already. */
export function leading(run: Stage[], t: number): [number, number] {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("a moment is naught or more seconds after the knock");
  let left = t;
  for (let k = 0; k < run.length; k++) {
    if (left < run[k].seconds) return [k, left];
    left -= run[k].seconds;
  }
  return [run.length - 1, run[run.length - 1].seconds];
}

export function tilts(row: Row, run: Stage[], t: number): number[] {
  const [k, since] = leading(run, t);
  const stage = run[k];
  let left = stage.stops && since > stage.seconds / 2 ? stage.seconds - since : since;
  let tilt = left <= 0 ? 0 : stage.end_rad;
  if (left > 0) {
    const grid = cells(row, stage);
    for (let i = 0; i < grid.length; i++) {
      if (left < grid[i]) {
        const near = tiltAt(stage, i / STEPS);
        const far = tiltAt(stage, (i + 1) / STEPS);
        tilt = near + ((far - near) * left) / grid[i];
        break;
      }
      left -= grid[i];
    }
  }
  const standing = Array.from({ length: row.stones - 1 - stage.head }, () => 0);
  return [...trainOf(row, stage.head, tilt).tilts.reverse(), ...standing];
}

function carries(factor: number, gap: number, thickness: number): boolean {
  const reach = factor * gap;
  const start = train(factor, gap, thickness, TAIL, 0);
  const fuel = start.height - train(factor, gap, thickness, TAIL, Math.asin(Math.min(1, reach))).height;
  if (fuel <= 0) return false;
  const j = start.inertia;
  const moving = (fuel * (j - 1)) / (factor ** 4 * j - j + 1);
  const top = Math.min(Math.atan(thickness), Math.asin(Math.min(1, reach)));
  let hump = -Infinity;
  for (let k = 0; k <= HUMP_STEPS; k++) {
    hump = Math.max(hump, train(factor, gap, thickness, TAIL, (top * k) / HUMP_STEPS).height);
  }
  return moving >= hump - start.height;
}

export function mostFactor(gap: number, thickness: number): number {
  within(gap, GAP, GAP_WORDS);
  within(thickness, THICKNESS, THICKNESS_WORDS);
  let low = 1;
  let high = Math.min(1 / gap, 4);
  if (carries(high, gap, thickness)) return high;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (carries(middle, gap, thickness)) low = middle;
    else high = middle;
  }
  return low;
}

export function figures(row: Row): DominoFigures {
  const run = stages(row);
  const end = run[run.length - 1];
  const fell = end.stops ? end.head : end.head + 1;
  const last = row.stones - 1;
  const knock = row.knock * tipJ(row, 0);
  let speed: number | null = null;
  let share: number | null = null;
  if (run.length === row.stones) {
    const before = heightM(row, last - 1);
    speed = (row.thickness * before + row.gap * heightM(row, last)) / run[last - 1].seconds;
    share = speed / Math.sqrt(G * before);
  }
  let kept: number | null = null;
  if (run.length > 1) {
    const { inertia } = trainOf(row, end.head, 0);
    kept = (inertia - 1) / inertia;
  }
  return {
    outcome: end.stops ? "stops" : fell === row.stones ? "all" : "short",
    fell,
    seconds: sum(run.map((stage) => stage.seconds)),
    last_m: heightM(row, last),
    last_kg: massKg(row, last),
    knock_j: knock,
    last_j: storeJ(row, last),
    gain: storeJ(row, last) / knock,
    pays: (1 - row.thickness) / tipShare(row.thickness),
    limit: mostFactor(row.gap, row.thickness),
    speed_m_s: speed,
    speed_share: share,
    kept,
  };
}
