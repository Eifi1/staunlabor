/**
 * More balls than hands, in the browser: a port of `backend/staunlabor/domain/experiments/juggling_theorem.py` — the beats, the
 * flight and the height of every throw, the row played out from an empty start until it crashes or for ever, and where hands and
 * balls are at a moment of it — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing moves at 60 frames a second and follows the sliders at once. Closed forms, no time loop. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";

const HANDS = 2;
export const MOST_THROWS = 7;
const RUN_BEATS = 240;
const PASS_BEATS = 0.3;
export const THROW_X_M = 0.15;
export const CATCH_X_M = 0.4;
export const DIP_M = 0.1;
const LADDER_BACK = 20;
const LADDER_AHEAD = 12;

/** The engine's `Setup`: the row of throws, throws a second out of each hand, the share of its cycle a hand holds a ball. */
export interface Setup {
  pattern: string;
  rate: number;
  dwell: number;
}

/** The engine's `Throw`. */
export interface Throw {
  beat: number;
  number: number;
  ball: number;
  fresh: boolean;
}

/** The engine's `Crash`: the beat, the throws that land on it, the moment the last of them arrives, beats. */
export interface Crash {
  beat: number;
  throws: number[];
  at: number;
}

/** The engine's `Ball`. */
export interface Ball {
  ball: number;
  flying: boolean;
  slot: number;
  x_m: number;
  y_m: number;
}

/** The engine's `JugglingFigures`. */
export interface JugglingFigures {
  beat_s: number;
  cycle_s: number;
  hold_s: number;
  empty_s: number;
  landings: number[];
  mean: number;
  crash: Crash | null;
  balls: number | null;
  top: number;
  flight_s: number;
  height_m: number;
  launch_ms: number;
  aim_m: number;
  heights_m: number[];
  end: number;
  throws: Throw[];
  now: Ball[];
  hands: [number, number][];
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!/^[0-9]+$/.test(s.pattern) || s.pattern.length > MOST_THROWS) throw new Error("a row is 1 to 7 digits");
  if (!within(s.rate, 1, 6)) throw new Error("a hand throws 1 to 6 times a second");
  if (!within(s.dwell, 0.1, 0.9)) throw new Error("a hand holds a ball for 0.1 to 0.9 of its cycle");
}

const rowOf = (s: Setup) => Array.from(s.pattern, Number);

/** `F = n·τ − D`: the beats of the throw less the hold; naught where the ball does not fly. */
const flightS = (s: Setup, number: number) =>
  number >= 2 ? Math.max(0, number / (HANDS * s.rate) - s.dwell / s.rate) : 0;

/** `h = g·F²/8`. */
const heightM = (s: Setup, number: number) => (G * flightS(s, number) ** 2) / 8;

/** The moment, in beats, a throw reaches the hand. */
function arrives(s: Setup, beat: number, number: number): number {
  if (number === 1) return beat + PASS_BEATS;
  return number === 2 ? beat : beat + number - HANDS * s.dwell;
}

/** The first beat on which two throws land, from an empty start; a 0 "lands" on its own beat. */
function crashOf(s: Setup): Crash | null {
  const row = rowOf(s);
  const landed = new Map<number, number[]>();
  for (let beat = 0; beat < row.length + 10; beat += 1) {
    const to = beat + row[beat % row.length];
    landed.set(to, [...(landed.get(to) ?? []), beat]);
  }
  const twice = [...landed].filter(([, throws]) => throws.length > 1).sort(([a], [b]) => a - b)[0];
  if (!twice) return null;
  const [beat, throws] = twice;
  const flown = throws.filter((one) => row[one % row.length] > 0);
  return { beat, throws, at: Math.max(...flown.map((one) => arrives(s, one, row[one % row.length]))) };
}

/** The throws up to beat `until` or up to the crash, each with its ball: the one that has landed, or else a new one. */
function runOf(s: Setup, crash: Crash | null, until: number): Throw[] {
  const row = rowOf(s);
  const last = crash ? Math.min(until, crash.beat - 1) : until;
  const lands = new Map<number, number>();
  const throws: Throw[] = [];
  let balls = 0;
  for (let beat = 0; beat <= last; beat += 1) {
    const number = row[beat % row.length];
    if (number === 0) continue;
    const landed = lands.get(beat);
    const fresh = landed === undefined;
    const ball = landed ?? balls;
    lands.delete(beat);
    if (fresh) balls += 1;
    lands.set(beat + number, ball);
    throws.push({ beat, number, ball, fresh });
  }
  return throws;
}

/** Where hand 0 (right) or 1 (left) is: outwards while it is empty, inwards and through a dip with a ball. */
function handAt(s: Setup, hand: number, at: number): [number, number] {
  const side = hand === 0 ? 1 : -1;
  const turns = (at - hand) / HANDS;
  const phase = turns - Math.floor(turns);
  const empty = 1 - s.dwell;
  if (phase < empty) return [side * (THROW_X_M + ((CATCH_X_M - THROW_X_M) * phase) / empty), 0];
  const share = (phase - empty) / s.dwell;
  return [side * (CATCH_X_M + (THROW_X_M - CATCH_X_M) * share), -DIP_M * Math.sin(Math.PI * share)];
}

/** A ball between two hands: a parabola, or straight across to the other hand. */
function onItsWay(s: Setup, one: Throw, at: number): Ball {
  const side = one.beat % HANDS === 0 ? 1 : -1;
  const ball = { ball: one.ball, flying: true, slot: 0 };
  if (one.number === 1) {
    const share = (at - one.beat) / PASS_BEATS;
    const [x, y] = handAt(s, 1 - (one.beat % HANDS), at);
    return { ...ball, x_m: side * THROW_X_M * (1 - share) + x * share, y_m: y * share };
  }
  const flight = flightS(s, one.number);
  const t = (at - one.beat) / (HANDS * s.rate);
  const to = side * CATCH_X_M * (one.number % HANDS ? -1 : 1);
  return { ...ball, x_m: side * THROW_X_M + ((to - side * THROW_X_M) * t) / flight, y_m: (G * t * (flight - t)) / 2 };
}

/** Every ball at the moment `at`: waiting for its first throw, on its way, or in the hand that throws it next. */
function ballsAt(s: Setup, throws: Throw[], at: number): Ball[] {
  const balls: Ball[] = [];
  const held = throws.filter((one) => one.fresh && one.beat > at).map((one) => ({ beat: one.beat, ball: one.ball }));
  for (const one of throws) {
    if (one.beat > at || at >= one.beat + one.number) continue;
    if (at < arrives(s, one.beat, one.number)) balls.push(onItsWay(s, one, at));
    else held.push({ beat: one.beat + one.number, ball: one.ball });
  }
  held.sort((a, b) => a.beat - b.beat || a.ball - b.ball);
  const taken = [0, 0];
  for (const { beat, ball } of held) {
    const hand = beat % HANDS;
    const [x_m, y_m] = handAt(s, hand, at);
    balls.push({ ball, flying: false, slot: taken[hand], x_m, y_m });
    taken[hand] += 1;
  }
  return balls.sort((a, b) => a.ball - b.ball);
}

export function figures(s: Setup, at: number): JugglingFigures {
  checkSetup(s);
  if (!within(at, 0, RUN_BEATS)) throw new Error("a run lasts naught to 240 beats");
  const row = rowOf(s);
  const crash = crashOf(s);
  const end = crash ? crash.at : RUN_BEATS;
  const now = Math.min(at, end);
  const throws = runOf(s, crash, Math.floor(now) + LADDER_AHEAD);
  const top = Math.max(...row);
  const flight = top > 2 ? flightS(s, top) : 0;
  const height = top > 2 ? heightM(s, top) : 0;
  return {
    beat_s: 1 / (HANDS * s.rate),
    cycle_s: 1 / s.rate,
    hold_s: s.dwell / s.rate,
    empty_s: (1 - s.dwell) / s.rate,
    landings: row.map((number, i) => (i + number) % row.length),
    mean: row.reduce((sum, number) => sum + number, 0) / row.length,
    crash,
    balls: crash ? null : throws.filter((one) => one.fresh).length,
    top,
    flight_s: flight,
    height_m: height,
    launch_ms: (G * flight) / 2,
    aim_m: 2 * height * Math.sin(Math.PI / 90),
    heights_m: Array.from({ length: 10 }, (_, number) => heightM(s, number)),
    end,
    throws: throws.filter((one) => one.beat >= Math.floor(now) - LADDER_BACK),
    now: ballsAt(s, throws, now),
    hands: [0, 1].map((hand) => handAt(s, hand, now)),
  };
}
