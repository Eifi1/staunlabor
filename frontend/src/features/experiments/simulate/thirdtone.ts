/**
 * The third tone, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/difference_tone.py` (two pure
 * tones through a straight line, one bent to one side and one bent on both sides alike; the tone the bend makes, its strength and
 * its level), held to it by `simulate.test.ts`.
 *
 * Why here: the sliders and the gliding flute move the drawings and the sound at once. Closed forms, no time loop. Not ported: the
 * page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export type Bend = "straight" | "one_side" | "both_sides";
export type State = "straight" | "unison" | "vanishes" | "slow" | "low" | "quiet" | "heard";

export const FIRST_HZ = [400.0, 1040.0] as const;
export const SECOND_HZ = [400.0, 2080.0] as const;
export const LEVEL_DB = [40.0, 100.0] as const;
export const MEASURED_SHARE = [0.15, 0.2] as const;
const FULL_DB = 100.0;
const ONE_SIDE_SHARE = 0.15;
const BOTH_SIDES_SHARE = 0.05;
const SLOW_HZ = 50.0;

/** The engine's `Setup`. */
export interface Setup {
  first_hz: number;
  second_hz: number;
  level_db: number;
  bend: Bend;
}

/** The engine's `Moment`. */
export interface Moment {
  both: number;
  added: number;
  mean: number;
}

/** The engine's `ThirdFigures`. */
export interface ThirdFigures {
  difference_hz: number;
  cubic_hz: number;
  third_hz: number | null;
  share: number | null;
  third_db: number | null;
  from_db: number | null;
  off_cents: number | null;
  state: State;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (!within(setup.first_hz, FIRST_HZ)) throw new Error("the first flute plays 400 to 1040 Hz");
  if (!within(setup.second_hz, SECOND_HZ)) throw new Error("the second flute plays 400 to 2080 Hz");
  if (!within(setup.level_db, LEVEL_DB)) throw new Error("the flutes are 40 to 100 dB above the threshold");
  if (!["straight", "one_side", "both_sides"].includes(setup.bend)) {
    throw new Error("the line is straight, bent to one side or on both sides");
  }
}

export function extra(bend: Bend, x: number): number {
  return bend === "straight" ? 0 : bend === "one_side" ? x * x : -x * x * x;
}

export function moment(setup: Setup, ms: number): Moment {
  check(setup);
  if (!Number.isFinite(ms)) throw new Error("a moment is a finite time");
  const turn = (2 * Math.PI * ms) / 1000;
  const both = Math.cos(turn * setup.first_hz) + Math.cos(turn * setup.second_hz);
  const mean = setup.bend === "one_side" ? 1 + Math.cos(turn * (setup.second_hz - setup.first_hz)) : 0;
  return { both, added: extra(setup.bend, both), mean };
}

function shareOf(bend: Bend, levelDb: number): number {
  const louder = 10 ** ((levelDb - FULL_DB) / 20);
  if (bend === "straight") return 0;
  return bend === "one_side" ? ONE_SIDE_SHARE * louder : BOTH_SIDES_SHARE * louder * louder;
}

export function thirdLevelDb(bend: Bend, levelDb: number): number | null {
  const part = shareOf(bend, levelDb);
  return part === 0 ? null : levelDb + 20 * Math.log10(part);
}

function fromDb(bend: Bend): number {
  const order = bend === "one_side" ? 2 : 3;
  const full = bend === "one_side" ? ONE_SIDE_SHARE : BOTH_SIDES_SHARE;
  return ((order - 1) * FULL_DB - 20 * Math.log10(full)) / order;
}

function offCents(thirdHz: number, setup: Setup): number {
  const [first, second] = [setup.first_hz, setup.second_hz].map((played) => {
    const cents = 1200 * Math.log2(thirdHz / played);
    return cents - 1200 * Math.floor(cents / 1200 + 0.5);
  });
  return Math.abs(first) <= Math.abs(second) ? first : second;
}

function stateOf(setup: Setup, differenceHz: number, thirdHz: number, thirdDb: number | null): State {
  if (setup.bend === "straight" || thirdDb === null) return "straight";
  if (differenceHz === 0) return "unison";
  if (thirdHz === 0) return "vanishes";
  if (differenceHz < SLOW_HZ) return "slow";
  if (thirdHz < SLOW_HZ) return "low";
  return thirdDb > 0 ? "heard" : "quiet";
}

export function figures(setup: Setup): ThirdFigures {
  check(setup);
  const lower = Math.min(setup.first_hz, setup.second_hz);
  const upper = Math.max(setup.first_hz, setup.second_hz);
  const difference = upper - lower;
  const cubic = Math.abs(2 * lower - upper);
  const third = setup.bend === "one_side" ? difference : cubic;
  const level = thirdLevelDb(setup.bend, setup.level_db);
  const state = stateOf(setup, difference, third, level);
  const there = state !== "straight" && state !== "unison" && state !== "vanishes";
  return {
    difference_hz: difference,
    cubic_hz: cubic,
    third_hz: there ? third : null,
    share: there ? shareOf(setup.bend, setup.level_db) : null,
    third_db: there ? level : null,
    from_db: there ? fromDb(setup.bend) : null,
    off_cents: there ? offCents(third, setup) : null,
    state,
  };
}
