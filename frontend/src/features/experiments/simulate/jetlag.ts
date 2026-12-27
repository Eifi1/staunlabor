/**
 * The clock in the head, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/circadian_clock.py`, held to it by `simulate.test.ts`: how far an inner clock is off
 * after a flight, the days until it is adjusted, and which way round it goes.
 *
 * Why here: the picture answers a hand and a running clock at once. A closed form, no time loop. A change to the model is made
 * in Python first.
 */

export const DAY_H = 24;
const NEAR_H = 1;
export const PERIOD_H = [23.6, 24.9] as const;
export const PULL_H = [1, 3] as const;
export const ZONES = [0, 12] as const;
const TURN = (2 * Math.PI) / DAY_H;
const ON_THE_TURN = 1e-12;

/** The engine's `Clock`: its own day, h, the hardest pull, h a day, the time zones crossed. */
export interface Clock {
  period_h: number;
  pull_h: number;
  zones: number;
}

/** The engine's `ClockFigures`. */
export interface ClockFigures {
  drift_h: number;
  habit_h: number;
  turn_h: number;
  turn_way: "east" | "west" | "both";
  forward_h: number;
  back_h: number;
  east_days: number | null;
  west_days: number | null;
  east_long: boolean;
  west_long: boolean;
}

/** The engine's bounds, which its `Clock` checks as it is made. */
function checkClock({ period_h, pull_h, zones }: Clock): void {
  if (!(PERIOD_H[0] <= period_h && period_h <= PERIOD_H[1])) throw new Error("the inner day has 23.6 to 24.9 hours");
  if (!(PULL_H[0] <= pull_h && pull_h <= PULL_H[1])) throw new Error("the day pulls by 1 to 3 hours a day");
  if (!(Number.isInteger(zones) && ZONES[0] <= zones && zones <= ZONES[1])) {
    throw new Error("a flight crosses 0 to 12 whole time zones");
  }
}

const driftH = (clock: Clock) => DAY_H * (1 - DAY_H / clock.period_h);
const habitOf = (clock: Clock) => Math.asin(driftH(clock) / clock.pull_h);
const paceOf = (clock: Clock) => clock.pull_h * TURN * Math.cos(habitOf(clock));

/** The number that only shrinks, for a clock `off` hours behind its habit; `null` on the turn. */
function measure(habit: number, off: number): number | null {
  const half = (off * TURN) / 2;
  const below = Math.cos(half + habit);
  return Math.abs(below) < ON_THE_TURN ? null : Math.sin(half) / below;
}

/** How many hours the clock is behind its habit `days` after a flight over `zones`, east positive. */
export function offH(clock: Clock, zones: number, days: number): number {
  const habit = habitOf(clock);
  const start = measure(habit, zones);
  if (start === null) return zones;
  const place = (w: number) => (2 * Math.atan2(w * Math.cos(habit), 1 + w * Math.sin(habit))) / TURN;
  return zones + place(start * Math.exp(-paceOf(clock) * days)) - place(start);
}

/** The days until the clock is within an hour of its habit after `zones`, east positive; `null` on the turn. */
export function daysNeeded(clock: Clock, zones: number): number | null {
  if (Math.abs(zones) <= NEAR_H) return 0;
  const habit = habitOf(clock);
  const start = measure(habit, zones);
  if (start === null) return null;
  const end = measure(habit, start > 0 ? NEAR_H : -NEAR_H);
  return end === null ? null : Math.log(start / end) / paceOf(clock);
}

/** How fast the clock catches up when it is `behind` hours behind its habit, h a day; below naught it falls back. */
export function catchingH(clock: Clock, behind: number): number {
  return clock.pull_h * Math.sin(behind * TURN + habitOf(clock)) - driftH(clock);
}

function longWay(clock: Clock, zones: number): boolean {
  const start = measure(habitOf(clock), zones);
  return start !== null && start * zones < 0;
}

/** The page's numbers. */
export function figures(clock: Clock): ClockFigures {
  checkClock(clock);
  const drift = driftH(clock);
  const habit = habitOf(clock) / TURN;
  return {
    drift_h: drift,
    habit_h: habit,
    turn_h: DAY_H / 2 - 2 * Math.abs(habit),
    turn_way: drift > 0 ? "east" : drift < 0 ? "west" : "both",
    forward_h: catchingH(clock, DAY_H / 4 - habit),
    back_h: -catchingH(clock, -DAY_H / 4 - habit),
    east_days: daysNeeded(clock, clock.zones),
    west_days: daysNeeded(clock, -clock.zones),
    east_long: longWay(clock, clock.zones),
    west_long: longWay(clock, -clock.zones),
  };
}
