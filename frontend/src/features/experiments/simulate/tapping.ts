/**
 * The browser's port of the beat in the head (`domain/experiments/beat_keeping.py`, the page `tapping`), held
 * to the engine by `simulate.test.ts` over `engine-cases.json`: Wing and Kristofferson's timekeeper and hand,
 * what the click takes back and what adds up without it, the model's drawn taps, and the reading of the
 * visitor's own. What it leaves out stands in the engine's docstring.
 */

import { draw } from "./stroop";

/** The visitor's run: beats with the click, the first of them not counted, and beats alone. */
export const WITH_CLICK = 16;
export const SETTLE = 4;
export const ALONE = 30;
/** Fewer intervals or offsets than this say nothing. */
export const FEWEST = 6;
/** Baer et al. 2013: the beat, ms, and the mean interval alone at it, without musical training. */
export const MEASURED_MS = 700;
export const UNTRAINED_MS = 675.18;

const MASK = 0xffffffff;

export interface Tapper {
  /** T: from click to click, ms. */
  beat_ms: number;
  /** The timekeeper's scatter, per cent of the beat. */
  clock_pct: number;
  /** σ_D: the scatter of the hand's delay, ms. */
  hand_ms: number;
  /** α: the share of an offset taken back at the next tap while the click is heard. */
  catch: number;
  /** How much longer (below naught: shorter) than the click's a beat alone is, per cent. */
  tempo_pct: number;
}

/** The engine's `TappingFigures`. */
export interface TappingFigures {
  clock_ms: number;
  interval_ms: number;
  /** How neighbouring intervals are related; `null` where nothing scatters. */
  related: number | null;
  pace_ms: number;
  together_ms: number;
  alone_ms: number;
  lost_ms: number;
  untrained_ms: number;
}

/** One tap: which beat it belongs to (the first click's is 0), and how long after it it fell, ms. */
export interface Place {
  beat: number;
  off_ms: number;
}

/** What a run says; `null` where there are too few taps for it. */
export interface Reading {
  places: Place[];
  double: number;
  missed: number;
  lead_ms: number | null;
  together_ms: number | null;
  pace_ms: number | null;
  interval_ms: number | null;
  beats: number;
  drift_ms: number | null;
}

const within = (v: number, low: number, high: number) => Number.isFinite(v) && v >= low && v <= high;

function check(t: Tapper): void {
  if (!within(t.beat_ms, 400, 1500)) throw new Error("a beat lasts 400 to 1500 ms");
  if (!within(t.clock_pct, 0, 10)) throw new Error("the timekeeper scatters by naught to 10 per cent");
  if (!within(t.hand_ms, 0, 20)) throw new Error("the hand scatters by naught to 20 ms");
  if (!within(t.catch, 0.1, 1)) throw new Error("a tenth to the whole of an offset is taken back");
  if (!within(t.tempo_pct, -8, 8)) throw new Error("the tempo is kept within 8 per cent");
}

const clockMs = (t: Tapper) => (t.beat_ms * t.clock_pct) / 100;

/** The scatter of the taps about the click `beats` beats after the last one: `√(S₀² + n·σ_C²)`. */
export function wanderMs(t: Tapper, beats: number): number {
  check(t);
  if (!Number.isInteger(beats) || beats < 0 || beats > 1000) throw new Error("naught to 1000 whole beats alone");
  const clock = clockMs(t) ** 2;
  const hand = t.hand_ms ** 2;
  const kept = (clock + t.catch ** 2 * hand) / (1 - (1 - t.catch) ** 2);
  return Math.sqrt(kept + hand + beats * clock);
}

/** Where a tempo kept wrongly leads in `beats` beats, ms. */
export function lostMs(t: Tapper, beats: number): number {
  return (beats * t.beat_ms * t.tempo_pct) / 100;
}

/** The model's numbers for the page. */
export function figures(t: Tapper): TappingFigures {
  check(t);
  const hand = t.hand_ms ** 2;
  const interval = clockMs(t) ** 2 + 2 * hand;
  return {
    clock_ms: clockMs(t),
    interval_ms: Math.sqrt(interval),
    related: interval > 0 ? -hand / interval : null,
    pace_ms: t.beat_ms + lostMs(t, 1),
    together_ms: wanderMs(t, 0),
    alone_ms: wanderMs(t, ALONE),
    lost_ms: lostMs(t, ALONE),
    untrained_ms: ALONE * (UNTRAINED_MS - MEASURED_MS),
  };
}

/** A draw from the bell curve (Box and Muller) out of two even ones. */
const normal = (seed: number, index: number) =>
  Math.sqrt(-2 * Math.log(1 - draw(seed, 2 * index))) * Math.cos(2 * Math.PI * draw(seed, 2 * index + 1));

/** The model's taps, ms after the first click: `WITH_CLICK` with it, `ALONE` without. */
export function taps(t: Tapper, seed: number): number[] {
  check(t);
  if (!Number.isInteger(seed) || seed < 0 || seed > MASK) throw new Error("a seed is a whole number of 32 bits");
  const out: number[] = [];
  let own = 0;
  for (let i = 0; i < WITH_CLICK + ALONE; i++) {
    const at = i * t.beat_ms + own + t.hand_ms * normal(seed, 2 * i + 1);
    out.push(at);
    own += clockMs(t) * normal(seed, 2 * i);
    own += i + 1 < WITH_CLICK ? -t.catch * (at - i * t.beat_ms) : lostMs(t, 1);
  }
  return out;
}

const mean = (row: number[]) => row.reduce((sum, v) => sum + v, 0) / row.length;

function scatter(row: number[]): number {
  const middle = mean(row);
  return Math.sqrt(row.reduce((sum, v) => sum + (v - middle) ** 2, 0) / (row.length - 1));
}

/** Every tap's beat and offset, the intervals alone, and how many were double or missing. */
function placed(beatMs: number, times: number[]) {
  const places: Place[] = [];
  const alone: number[] = [];
  let double = 0;
  let missed = 0;
  let last: number | null = null;
  for (const time of times) {
    if (time < -beatMs / 2) continue;
    if (last !== null && time - last < beatMs / 2) {
      double += 1;
      continue;
    }
    let beat = Math.floor(time / beatMs + 0.5);
    if (last !== null) {
      const before = places[places.length - 1].beat;
      const step = Math.max(1, Math.floor((time - last) / beatMs + 0.5));
      // Alone the beats are counted on from the last tap: a drift may well pass half a beat.
      beat = beat < WITH_CLICK ? Math.max(before + 1, beat) : before + step;
      missed += beat - before - 1;
      if (beat >= WITH_CLICK && beat === before + 1) alone.push(time - last);
    }
    places.push({ beat, off_ms: time - beat * beatMs });
    last = time;
  }
  return { places, alone, double, missed };
}

/** What the taps at `times` (ms after the first click, in order) say of the one who tapped. */
export function read(beatMs: number, times: number[]): Reading {
  if (!within(beatMs, 400, 1500)) throw new Error("a beat lasts 400 to 1500 ms");
  if (times.some((time, i) => !Number.isFinite(time) || (i > 0 && time < times[i - 1]))) {
    throw new Error("the taps come one after another");
  }
  const { places, alone, double, missed } = placed(beatMs, times);
  const kept = places.filter((p) => p.beat >= SETTLE && p.beat < WITH_CLICK).map((p) => p.off_ms);
  const lead = kept.length >= FEWEST ? mean(kept) : null;
  const enough = alone.length >= FEWEST;
  const last = places.at(-1);
  return {
    places,
    double,
    missed,
    lead_ms: lead,
    together_ms: lead === null ? null : scatter(kept),
    pace_ms: enough ? mean(alone) : null,
    interval_ms: enough ? scatter(alone) : null,
    beats: last ? Math.max(0, last.beat - WITH_CLICK + 1) : 0,
    drift_ms: last && lead !== null && enough ? last.off_ms - lead : null,
  };
}
