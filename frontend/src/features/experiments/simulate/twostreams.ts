/**
 * One tune becomes two, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/auditory_streaming.py` — where in van Noorden's chart a high and a low tone in turn lie,
 * and whether they are heard as a gallop or as two voices — held to it by `simulate.test.ts`.
 *
 * Why here: the tempo is changed while the tones run, and the hearing named beside them must turn at the same moment. A change to
 * the model is made in Python first.
 */

export const GAP_MS: [number, number] = [60, 400];
export const INTERVAL_ST: [number, number] = [0, 15];
export const LOW_HZ = 1000;
export const TONE_MS = 40;
export const SLOTS = 4;
export const FLAT_ST = 3;
export const FISSION_ST = 1;
/** Van Noorden measured the upper boundary up to here, ms; beyond, the whole can always be held: the page's assumption. */
export const DRAWN_MS = 200;
const SLOPE_ST_MS = 0.15;
const FOOT_MS = 100;

export type Heard = "gallop" | "voices";
type Region = Heard | "either";

/** The engine's `Tune`: ms from tone to tone, the interval, semitones, and what the listener follows. */
export interface Tune {
  gap_ms: number;
  interval_st: number;
  listen: "whole" | "voice";
}

/** The engine's `Figures`; `holds_st` is null beyond 200 ms, `splits_ms` where no tempo breaks the interval. */
export interface TuneFigures {
  per_s: number;
  low_per_s: number;
  high_hz: number;
  holds_st: number | null;
  splits_ms: number | null;
  region: Region;
  heard: Heard;
}

function checkTune(tune: Tune): void {
  const bounds: ["gap_ms" | "interval_st", [number, number]][] = [
    ["gap_ms", GAP_MS],
    ["interval_st", INTERVAL_ST],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = tune[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
  if (!["whole", "voice"].includes(tune.listen)) throw new Error("one follows the whole or one voice");
}

/** The temporal coherence boundary, semitones, as far as it was drawn. */
export function holdsSt(gapMs: number): number | null {
  return gapMs <= DRAWN_MS ? Math.max(FLAT_ST, SLOPE_ST_MS * (gapMs - FOOT_MS)) : null;
}

/** The boundary read the other way, ms. */
export function splitsMs(intervalSt: number): number | null {
  return intervalSt > FLAT_ST ? FOOT_MS + intervalSt / SLOPE_ST_MS : null;
}

function regionOf(gapMs: number, intervalSt: number): Region {
  if (intervalSt < FISSION_ST) return "gallop";
  const most = holdsSt(gapMs);
  return most !== null && intervalSt > most ? "voices" : "either";
}

/** Whether the chart allows what a listener says he heard. */
export function fits(tune: Tune, heard: Heard): boolean {
  checkTune(tune);
  const region = regionOf(tune.gap_ms, tune.interval_st);
  return region === "either" || region === heard;
}

/** The page's numbers, and what is heard in this model. */
export function figures(tune: Tune): TuneFigures {
  checkTune(tune);
  const region = regionOf(tune.gap_ms, tune.interval_st);
  const chosen: Heard = tune.listen === "whole" ? "gallop" : "voices";
  return {
    per_s: 1000 / tune.gap_ms,
    low_per_s: 1000 / (SLOTS * tune.gap_ms),
    high_hz: LOW_HZ * 2 ** (tune.interval_st / 12),
    holds_st: holdsSt(tune.gap_ms),
    splits_ms: splitsMs(tune.interval_st),
    region,
    heard: region === "either" ? chosen : region,
  };
}
