/**
 * Why one gets tired, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sleep_two_process.py` — the sleep
 * pressure that climbs awake and falls asleep, the two thresholds the inner
 * clock moves, a week with a vigil, a nap, night shifts or a flight in it, how
 * long one sleeps after so many hours awake, and the page's figures — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the whole week follows at once.
 * Closed forms from one threshold to the next; only where a curve meets one is
 * searched. A change to the model is made in Python first.
 */

export const UPPER = 0.67;
export const LOWER = 0.17;
const SHARES: readonly number[] = [0.97, 0.22, 0.07, 0.03, 0.001];
const PHASE_H = 8.6;
export const DAYS = 7;
const SETTLING_DAYS = 21;
export const LANDING_H = 36.0;
export const SHIFT_FROM_H = 22.0;
export const SHIFT_TO_H = 30.0;
const SCAN_H = 0.1;
const HALVINGS = 40;
export const DISTURBANCES = ["usual", "awake", "nap", "shift", "flight"] as const;
export type Disturbance = (typeof DISTURBANCES)[number];
/** Hours awake before the sleep, and the minutes six men in Stockholm slept then. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [16, 486],
  [20, 395],
  [24, 264],
  [28, 277],
  [32, 453],
  [36, 672],
  [40, 523],
];

/** The engine's `Sleeper`: the two time constants (h), the clock's swing, and what disturbs the week. */
export interface Sleeper {
  rise_h: number;
  fall_h: number;
  swing: number;
  what: Disturbance;
  awake_h: number;
  nap_at: number;
  nap_h: number;
  nights: number;
  zones: number;
}

/** The engine's `Stretch`: hours awake or asleep in one piece, the pressure at its start. */
export interface Stretch {
  start: number;
  end: number;
  asleep: boolean;
  s: number;
}

/** The engine's `SleepFigures`. */
export interface SleepFigures {
  usual_bed: number | null;
  usual_wake: number | null;
  usual_h: number | null;
  next_bed: number | null;
  next_h: number | null;
  slept_a_day: number;
  sleepiest_at: number;
  sleepiest: number;
}

type Span = readonly [number, number];

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Sleeper.__post_init__`: the same bounds, the same refusals. */
function checkSleeper(z: Sleeper): void {
  if (!within(z.rise_h, 10, 40)) throw new Error("the pressure climbs with a time constant of 10 to 40 hours");
  if (!within(z.fall_h, 2, 10)) throw new Error("the pressure falls with a time constant of 2 to 10 hours");
  if (!within(z.swing, 0, 0.25)) throw new Error("the inner clock moves the thresholds by 0 to 0.25");
  if (!DISTURBANCES.includes(z.what)) throw new Error(`the week is disturbed by one of ${DISTURBANCES.join(", ")}`);
  if (!within(z.awake_h, 0, 90)) throw new Error("one is kept awake for 0 to 90 hours");
  if (!within(z.nap_at, 8, 21) || !within(z.nap_h, 0.1, 3)) {
    throw new Error("a nap begins between 8 and 21 o'clock and lasts 0.1 to 3 hours");
  }
  if (!within(z.nights, 1, 5) || !Number.isInteger(z.nights)) throw new Error("there are one to five night shifts");
  if (!within(z.zones, -12, 12)) throw new Error("a flight crosses at most twelve time zones");
}

/** How far the inner clock is behind the place's, h. */
export function lag(z: Sleeper, t: number): number {
  if (z.what !== "flight" || t < LANDING_H) return 0;
  const left = Math.max(0, Math.abs(z.zones) - (t - LANDING_H) / 24);
  return z.zones < 0 ? -left : left;
}

function clock(t: number): number {
  const turn = (2 * Math.PI * (t - PHASE_H)) / 24;
  return SHARES.reduce((sum, a, i) => sum + a * Math.sin((i + 1) * turn), 0);
}

export function upper(z: Sleeper, t: number): number {
  return UPPER + z.swing * clock(t - lag(z, t));
}

export function lower(z: Sleeper, t: number): number {
  return LOWER + z.swing * clock(t - lag(z, t));
}

function pressureAfter(z: Sleeper, s: number, hours: number, asleep: boolean): number {
  return asleep ? s * Math.exp(-hours / z.fall_h) : 1 - (1 - s) * Math.exp(-hours / z.rise_h);
}

/** When the pressure first meets the threshold that ends the stretch begun at `t`, or null before `until`. */
function meets(z: Sleeper, t: number, s: number, asleep: boolean, until: number): number | null {
  const past = (x: number) => {
    const now = pressureAfter(z, s, x - t, asleep);
    return asleep ? now <= lower(z, x) : now >= upper(z, x);
  };
  if (past(t)) return t;
  let early = t;
  while (early < until) {
    let late = Math.min(early + SCAN_H, until);
    if (past(late)) {
      for (let i = 0; i < HALVINGS; i++) {
        const middle = (early + late) / 2;
        if (past(middle)) late = middle;
        else early = middle;
      }
      return late;
    }
    early = late;
  }
  return null;
}

function keptAwake(z: Sleeper, woke: number | null): Span[] {
  if (z.what === "awake" && woke !== null) return [[woke, woke + z.awake_h]];
  if (z.what === "shift") {
    return Array.from(
      { length: z.nights },
      (_, i) => [24 * (i + 1) + SHIFT_FROM_H, 24 * (i + 1) + SHIFT_TO_H] as const,
    );
  }
  return [];
}

/** Whether the nap begins at `t`: not where the pressure is still under the lower threshold. */
const dozes = (z: Sleeper, t: number, s: number, nap: Span | null) => nap !== null && t === nap[0] && s > lower(z, t);

/** The stretches awake and asleep from midnight before day 0 to the end of day 6. */
export function week(z: Sleeper): Stretch[] {
  checkSleeper(z);
  const end = 24 * DAYS;
  const nap: Span | null = z.what === "nap" ? [24 + z.nap_at, 24 + z.nap_at + z.nap_h] : null;
  let t = -24 * SETTLING_DAYS + 7;
  let s = LOWER;
  let asleep = false;
  let woke: number | null = null;
  const found: Stretch[] = [];
  let start = t;
  let sStart = s;
  while (t < end) {
    const now = t;
    const kept = keptAwake(z, woke);
    const held = kept.some(([a, b]) => a <= now && now < b);
    const edges = [0, LANDING_H, end, ...kept.flat(), ...(nap ?? [])];
    const until = Math.min(...edges.filter((x) => x > now));
    let turn = asleep ? held || (nap !== null && t === nap[1]) : dozes(z, t, s, nap);
    if (!turn) {
      const met = held ? null : meets(z, t, s, asleep, until);
      const on = met ?? until;
      s = pressureAfter(z, s, on - t, asleep);
      t = on;
      turn = met !== null;
    }
    if (turn || t === 0 || t === end) {
      if (t > 0 && t > start) found.push({ start, end: t, asleep, s: sStart });
      start = t;
      sStart = s;
    }
    if (turn) {
      asleep = !asleep;
      if (!asleep && woke === null && t >= 24) woke = t;
    }
  }
  return found;
}

/** The stretch of the week hour `t` is in. */
export function stretchAt(stretches: readonly Stretch[], t: number): Stretch {
  if (!within(t, 0, 24 * DAYS)) throw new Error(`the week is followed from hour 0 to ${24 * DAYS}`);
  return stretches.find((x) => t < x.end) ?? stretches[stretches.length - 1];
}

export function pressure(z: Sleeper, stretches: readonly Stretch[], t: number): number {
  const x = stretchAt(stretches, t);
  return pressureAfter(z, x.s, t - x.start, x.asleep);
}

/** `S − H`: how far the pressure stands above the mark one falls asleep at. */
export function sleepiness(z: Sleeper, stretches: readonly Stretch[], t: number): number {
  return pressure(z, stretches, t) - upper(z, t);
}

/** How long one sleeps, h, for each of `hours` awake since the usual waking. */
export function displaced(z: Sleeper, hours: readonly number[]): number[] {
  const usual: Sleeper = { ...z, what: "usual" };
  const habit = week(usual).find((x) => !x.asleep && x.start >= 24)!;
  return hours.map((awake) => {
    if (!within(awake, 0, 90)) throw new Error("one is kept awake for 0 to 90 hours");
    const bed = habit.start + awake;
    const begun = pressureAfter(z, habit.s, awake, false);
    return (meets(usual, bed, begun, true, bed + 72) ?? bed + 72) - bed;
  });
}

/** How far the model's sleep is from the seven measured, h. */
export function misses(z: Sleeper): number {
  const model = displaced(
    z,
    MEASURED.map(([awake]) => awake),
  );
  const off = model.map((h, i) => h - MEASURED[i][1] / 60);
  return Math.sqrt(off.reduce((sum, x) => sum + x * x, 0) / off.length);
}

export function figures(z: Sleeper, stretches: readonly Stretch[]): SleepFigures {
  const whole = stretches.filter((x) => x.asleep && x.start > 0 && x.end < 24 * DAYS);
  const first = whole.find((x) => x.end >= 24);
  const from = z.what === "nap" ? 24 + z.nap_at : 34;
  const after = whole.find((x) => x.start > from);
  let most = -Infinity;
  let at = 0;
  for (let i = 0; i < 240 * DAYS; i++) {
    const t = i / 10;
    if (stretchAt(stretches, t).asleep) continue;
    const now = sleepiness(z, stretches, t);
    if (now > most) [most, at] = [now, t];
  }
  return {
    usual_bed: first ? first.start % 24 : null,
    usual_wake: first ? first.end % 24 : null,
    usual_h: first ? first.end - first.start : null,
    next_bed: after ? after.start : null,
    next_h: after ? after.end - after.start : null,
    slept_a_day: stretches.reduce((sum, x) => sum + (x.asleep ? x.end - x.start : 0), 0) / DAYS,
    sleepiest_at: at,
    sleepiest: most,
  };
}
