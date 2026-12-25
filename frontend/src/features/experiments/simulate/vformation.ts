/**
 * Why geese fly in a wedge, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/formation_flight.py`: the air behind and beside a wing, the share of its induced
 * drag one goose is spared by another, every goose's share in a wedge, the best gap and the page's figures, held to it by
 * `simulate.test.ts`.
 *
 * Why here: the wedge, the air and the charts follow the sliders at once. Sums of a fixed number of pieces, no time loop.
 * Not ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const MOST_GEESE = 9;
export const MOST_GAP_M = 1.5;
export const LEAST_BEHIND_M = 0.5;
export const MOST_BEHIND_M = 6.0;
export const LEAST_SPAN_M = 1.25;
export const MOST_SPAN_M = 1.85;
const TWO_OVERLAP = 1.0;
const WEDGE_OVERLAP = 0.3;

const FAR_PIECES = 128;
const NEAR_PIECES = 32;
const TIP = 0.01;
const CLOSE = 0.3;
const BEST_FROM = -0.3;
const BEST_TO = 0.0;
const NARROWINGS = 40;
const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** The engine's `Flock`: how many geese, the gap between wing tips, the distance behind and the span, metres. */
export interface Flock {
  geese: number;
  gap_m: number;
  behind_m: number;
  span_m: number;
}

/** The engine's `FormationFigures`. */
export interface FormationFigures {
  savings: number[];
  mean: number;
  most: number;
  least: number;
  hardest_row: number;
  front: number;
  rear: number;
  best_gap_m: number;
  best: number;
  straight_behind: number;
  air_second: number;
}

const within = (value: number, low: number, high: number) => value >= low && value <= high;

/** The engine's `least_gap_m`: two geese may fly one exactly behind the other, the arms of a wedge must not meet. */
export function leastGapM(geese: number, spanM: number): number {
  return -(geese === 2 ? TWO_OVERLAP : WEDGE_OVERLAP) * spanM;
}

/** The engine's `Flock.__post_init__`: the same bounds, the same refusals. */
function checkFlock(f: Flock): void {
  if (!Number.isInteger(f.geese) || !within(f.geese, 2, MOST_GEESE)) {
    throw new Error(`the wedge has 2 to ${MOST_GEESE} geese`);
  }
  if (!within(f.span_m, LEAST_SPAN_M, MOST_SPAN_M)) {
    throw new Error(`a goose spans ${LEAST_SPAN_M} to ${MOST_SPAN_M} m`);
  }
  if (!within(f.behind_m, LEAST_BEHIND_M, MOST_BEHIND_M)) {
    throw new Error(`the next goose flies ${LEAST_BEHIND_M} to ${MOST_BEHIND_M} m behind`);
  }
  if (!within(f.gap_m, leastGapM(f.geese, f.span_m), MOST_GAP_M)) {
    throw new Error("the wing tips are too far over each other, or too far apart");
  }
}

/** The engine's `_far`: the share spared far behind a goose `d` half spans to the side. */
function far(d: number): number {
  if (d === 0) return -2;
  const inner = Math.max(-1, 1 - d);
  const middle = (1 + inner) / 2;
  const half = (1 - inner) / 2;
  let total = 0;
  for (let k = 0; k < FAR_PIECES; k += 1) {
    const angle = Math.PI * ((k + 0.5) / FAR_PIECES - 0.5);
    const s = Math.sin(angle);
    const t = middle + half * s;
    const u = t + d;
    if (d < 2) total += Math.sqrt((1 + t) / (u + 1)) * u * half * (1 - s);
    else total += (Math.cos(angle) ** 2 * u) / Math.sqrt((u - 1) * (u + 1));
  }
  return (4 * total) / FAR_PIECES - 2;
}

/** The middles of the sheet's slices, `cos θ` at even steps of `θ`. */
const SLICES = Array.from({ length: NEAR_PIECES }, (_, k) => Math.cos((Math.PI * (k + 0.5)) / NEAR_PIECES));

/** The engine's `_near`: what the nearness of the wing adds to the air `x` half spans behind it. */
function near(x: number, u: number): number {
  let total = 0;
  for (const c of SLICES) {
    const v = u - c;
    total += (c * v) / (x * (Math.sqrt(x * x + v * v) + x));
  }
  return total / NEAR_PIECES;
}

/** The engine's `air`: how fast the air rises behind and beside a goose, in shares of its own downwash. */
export function air(behindM: number, sideM: number, spanM: number): number {
  const x = (2 * behindM) / spanM;
  const u = Math.abs((2 * sideM) / spanM);
  const out = Math.max(u, 1 + TIP);
  const wake = u < 1 ? -2 : 2 * (out / Math.sqrt(out * out - 1) - 1);
  if (x === 0) return wake / 2;
  const nearness = near(Math.max(Math.abs(x), CLOSE), u);
  return x > 0 ? wake + nearness : -nearness;
}

/** The engine's `saving`: the share of its induced drag a goose is spared by one ahead of it (or, below naught, behind). */
export function saving(behindM: number, sideM: number, spanM: number): number {
  const x = (2 * behindM) / spanM;
  const d = Math.abs((2 * sideM) / spanM);
  if (x === 0) return far(d) / 2;
  let nearness = 0;
  for (const t of SLICES) nearness += (2 * (1 - t * t) * near(Math.abs(x), t + d)) / NEAR_PIECES;
  return x > 0 ? far(d) + nearness : -nearness;
}

/** The engine's `places`: every goose's row behind the first and its place to the side, in steps. */
export function places(f: Flock): [number, number][] {
  return Array.from({ length: f.geese }, (_, k) => {
    const row = Math.floor((k + 1) / 2);
    return [row, k % 2 ? row : -row || 0];
  });
}

/** The engine's `savings`: what each goose is spared by all the others together, the first goose first. */
function savings(f: Flock): number[] {
  const step = f.span_m + f.gap_m;
  const at = places(f);
  const known = new Map<string, number>();
  const spared = (rows: number, steps: number) => {
    const key = `${rows} ${steps}`;
    const held = known.get(key) ?? saving(rows * f.behind_m, steps * step, f.span_m);
    known.set(key, held);
    return held;
  };
  return at.map(([row, side], own) =>
    at.reduce(
      (total, [otherRow, otherSide], k) =>
        k === own ? total : total + spared(row - otherRow, Math.abs(side - otherSide)),
      0,
    ),
  );
}

/** The engine's `best_gap_m`: the gap at which the second of two geese is spared the most, by golden sections. */
function bestGapM(behindM: number, spanM: number): number {
  const spared = (gap: number) => saving(behindM, (1 + gap) * spanM, spanM);
  let low = BEST_FROM;
  let high = BEST_TO;
  for (let k = 0; k < NARROWINGS; k += 1) {
    const a = high - GOLDEN * (high - low);
    const b = low + GOLDEN * (high - low);
    if (spared(a) < spared(b)) low = a;
    else high = b;
  }
  return ((low + high) / 2) * spanM;
}

/** The engine's `figures`: the page's numbers for one wedge. */
export function figures(f: Flock): FormationFigures {
  checkFlock(f);
  const each = savings(f);
  const side = f.span_m + f.gap_m;
  const best = bestGapM(f.behind_m, f.span_m);
  const least = Math.min(...each);
  return {
    savings: each,
    mean: each.reduce((sum, s) => sum + s, 0) / each.length,
    most: Math.max(...each),
    least,
    hardest_row: places(f)[each.indexOf(least)][0],
    front: saving(-f.behind_m, side, f.span_m),
    rear: saving(f.behind_m, side, f.span_m),
    best_gap_m: best,
    best: saving(f.behind_m, f.span_m + best, f.span_m),
    straight_behind: saving(f.behind_m, 0, f.span_m),
    air_second: air(f.behind_m, side, f.span_m),
  };
}
