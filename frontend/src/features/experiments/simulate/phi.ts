/**
 * Two lights, one movement, in the browser: a port of
 * `backend/staunlabor/domain/experiments/apparent_motion.py` — the motion cell's signal for
 * two flashes, the delays between which movement is seen, the cell's two halves over time,
 * when each light shines, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the lights blink with the frames and the sliders answer at once. Closed forms and
 * a search by halving, no time loop. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

export const DELAY_MS = [0.0, 2000.0] as const;
export const FLASH_MS = [5.0, 1000.0] as const;
export const CELL_MS = [5.0, 500.0] as const;
export const SEEN = 2 / 3;
export const REST_MS = 1000.0;
export const WERTHEIMER_MS = [30.0, 56.0, 180.0] as const;
export const HALVINGS = 60;

/** The engine's `Flashes`: how much later the second light comes, how long each shines, how long the cell remembers. */
export interface Flashes {
  delay_ms: number;
  flash_ms: number;
  cell_ms: number;
}

/** What the model says is seen: both lights at once, one that moves, one after the other. */
export type Seen = "together" | "moves" | "after";

/** The engine's `FlashFigures`. */
export interface FlashFigures {
  pause_ms: number;
  strength: number;
  seen: Seen;
  from_ms: number;
  until_ms: number;
  best_ms: number;
  per_second: number | null;
}

const between = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Flashes.__post_init__`: the same bounds, the same refusals. */
function checkFlashes(f: Flashes): void {
  if (!between(f.delay_ms, DELAY_MS)) throw new Error("the second light comes 0 to 2000 ms");
  if (!between(f.flash_ms, FLASH_MS)) throw new Error("a light shines 5 to 1000 ms");
  if (!between(f.cell_ms, CELL_MS)) throw new Error("the cell remembers 5 to 500 ms");
}

/** `G(x)`: odd, with `G'' = x·e^(−|x|/τ)/τ²`. */
function g(x: number, tau: number): number {
  const a = Math.abs(x);
  const value = (a + 2 * tau) * Math.exp(-a / tau) - 2 * tau;
  return x >= 0 ? value : -value;
}

/** `G'(x) = −(1 + |x|/τ)·e^(−|x|/τ)`. */
function slope(x: number, tau: number): number {
  const a = Math.abs(x) / tau;
  return -(1 + a) * Math.exp(-a);
}

/** `S = ½·[G(s + d) − 2·G(s) + G(s − d)]`, unchecked: the searches call it often. */
function signal({ flash_ms: d, cell_ms: tau }: Flashes, s: number): number {
  return (g(s + d, tau) - 2 * g(s, tau) + g(s - d, tau)) / 2;
}

export function signalMs(f: Flashes, delay_ms: number): number {
  if (!between(delay_ms, [-DELAY_MS[1], DELAY_MS[1]])) {
    throw new Error("the second light comes at most 2000 ms before or after");
  }
  return signal(f, delay_ms);
}

function bestMs({ flash_ms: d, cell_ms: tau }: Flashes): number {
  let low = 0;
  let high = d + tau;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (slope(middle + d, tau) - 2 * slope(middle, tau) + slope(middle - d, tau) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** Between `below`, where the signal is under `wanted`, and `above`, where it is over. */
function crossing(f: Flashes, wanted: number, below: number, above: number): number {
  let under = below;
  let over = above;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (under + over) / 2;
    if (signal(f, middle) < wanted) under = middle;
    else over = middle;
  }
  return (under + over) / 2;
}

/** A place's answer and its delayed copy, `since_ms` after its light went on. */
function eye(f: Flashes, since_ms: number): { now: number; kept: number } {
  const step = (t: number) => {
    const x = Math.max(0, t) / f.cell_ms;
    return { now: -Math.expm1(-x), kept: 1 - (1 + x) * Math.exp(-x) };
  };
  const on = step(since_ms);
  const off = step(since_ms - f.flash_ms);
  return { now: on.now - off.now, kept: on.kept - off.kept };
}

/** The cell's half for "first light, then second" (`there`) and the one for the reverse (`back`). */
export function halves(f: Flashes, at_ms: number): { there: number; back: number } {
  if (!Number.isFinite(at_ms)) throw new Error("the time is a number");
  const first = eye(f, at_ms);
  const second = eye(f, at_ms - f.delay_ms);
  return { there: first.kept * second.now, back: second.kept * first.now };
}

export function passMs(f: Flashes): number {
  return f.delay_ms + f.flash_ms + REST_MS;
}

/** Whether the first and the second light shine `into_ms` into a pass. */
export function lit(f: Flashes, into_ms: number): { first: boolean; second: boolean } {
  if (!between(into_ms, [0, Number.MAX_VALUE])) throw new Error("the time runs from the pass's start");
  return {
    first: into_ms < f.flash_ms,
    second: f.delay_ms <= into_ms && into_ms < f.delay_ms + f.flash_ms,
  };
}

export function figures(f: Flashes): FlashFigures {
  checkFlashes(f);
  const best = bestMs(f);
  const most = signal(f, best);
  const from = crossing(f, SEEN * most, 0, best);
  const until = crossing(f, SEEN * most, best + 10 * f.cell_ms, best);
  return {
    pause_ms: f.delay_ms - f.flash_ms,
    strength: signal(f, f.delay_ms) / most,
    seen: f.delay_ms < from ? "together" : f.delay_ms <= until ? "moves" : "after",
    from_ms: from,
    until_ms: until,
    best_ms: best,
    per_second: f.delay_ms > 0 ? 1000 / f.delay_ms : null,
  };
}
