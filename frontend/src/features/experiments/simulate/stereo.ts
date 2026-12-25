/**
 * The voice between the speakers, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stereo_panning.py` — the ways to both
 * loudspeakers, the differences in level and time at the seat, where they put
 * the voice, what brings it back, and the trick's low tone at both ears — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the seat moves under the reader's finger, and the chart asks for
 * every seat at once. Closed forms and one halving, no time loop. A change to the
 * model is made in Python first.
 */

import { degrees, radians } from "./python";

export const SOUND_M_S = 343.0;
const HEAD_CM = 8.75;
const SPEAKER_DEG = 30.0;
export const PER_DB = 7.5;
const PER_MS = 130.0;
export const STRAIGHT_PERCENT = 75.0;
const FIRST_MS = 1.0;
export const TONE_HZ = 300.0;
export const BASE_LEAST = 1.0;
export const BASE_MOST = 4.0;
export const SEAT_MOST = 100.0;
export const LEVEL_MOST = 10.0;
export const LEAD_MOST = 3.0;
const HALVINGS = 60;

/** The engine's `Stereo`: the loudspeakers' distance, the seat right of the middle, the right one's lead in level and time. */
export interface Stereo {
  base_m: number;
  seat_cm: number;
  level_db: number;
  lead_ms: number;
}

/** The engine's `Ears`: the trick's low tone at both ears. */
export interface Ears {
  apart_us: number;
  late_us: number;
  angle_deg: number;
}

/** The engine's `StereoFigures`. */
export interface StereoFigures {
  left_m: number;
  right_m: number;
  level_db: number;
  lead_ms: number;
  by_level: number;
  by_time: number;
  shift: number;
  place_cm: number;
  first: boolean;
  balance_db: number | null;
  even_db: number;
  even_ms: number;
  edge_cm: number;
  tangent: number;
}

/** The engine's `Stereo.__post_init__`: the same bounds, the same refusals. */
function checkStereo(s: Stereo): void {
  if (!(s.base_m >= BASE_LEAST && s.base_m <= BASE_MOST)) {
    throw new Error(`the loudspeakers stand ${BASE_LEAST} to ${BASE_MOST} m apart`);
  }
  if (!(Math.abs(s.seat_cm) <= SEAT_MOST)) throw new Error(`the seat is up to ${SEAT_MOST} cm off the middle`);
  if (!(Math.abs(s.level_db) <= LEVEL_MOST)) throw new Error(`one loudspeaker is up to ${LEVEL_MOST} dB louder`);
  if (!(Math.abs(s.lead_ms) <= LEAD_MOST)) throw new Error(`one loudspeaker is up to ${LEAD_MOST} ms earlier`);
}

function distances(baseM: number, seatCm: number): readonly [number, number] {
  const x = seatCm / 100;
  const deep = (baseM * Math.sqrt(3)) / 2;
  return [Math.hypot(x + baseM / 2, deep), Math.hypot(x - baseM / 2, deep)];
}

function nearer(baseM: number, seatCm: number): readonly [number, number] {
  const [left, right] = distances(baseM, seatCm);
  return [20 * Math.log10(left / right), ((left - right) / SOUND_M_S) * 1000];
}

function placed(levelDb: number, leadMs: number): number {
  if (Math.abs(leadMs) > FIRST_MS) return leadMs > 0 ? 100 : -100;
  return Math.max(-100, Math.min(100, PER_DB * levelDb + PER_MS * leadMs));
}

function edgeCm(baseM: number): number {
  let [low, high] = [0, SEAT_MOST];
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (placed(...nearer(baseM, middle)) < 100) low = middle;
    else high = middle;
  }
  return high;
}

function tangentPercent(levelDb: number): number {
  const ratio = 10 ** (levelDb / 20);
  return (100 * (ratio - 1)) / (ratio + 1);
}

export function ears(levelDb: number): Ears {
  const spanS = HEAD_CM / 100 / SOUND_M_S;
  const halfS = spanS * Math.sin(radians(SPEAKER_DEG));
  const omega = 2 * Math.PI * TONE_HZ;
  const lateS = (2 / omega) * Math.atan((tangentPercent(levelDb) / 100) * Math.tan(omega * halfS));
  return { apart_us: 2e6 * halfS, late_us: 1e6 * lateS, angle_deg: degrees(Math.asin(lateS / (2 * spanS))) };
}

export function figures(s: Stereo): StereoFigures {
  checkStereo(s);
  const [left, right] = distances(s.base_m, s.seat_cm);
  const [seatDb, seatMs] = nearer(s.base_m, s.seat_cm);
  const [level, lead] = [s.level_db + seatDb, s.lead_ms + seatMs];
  const shift = placed(level, lead);
  const first = Math.abs(lead) > FIRST_MS;
  // Written from naught, so that the middle seat has no negative naught.
  const balance = 0 - (lead * PER_MS) / PER_DB - seatDb;
  return {
    left_m: left,
    right_m: right,
    level_db: level,
    lead_ms: lead,
    by_level: PER_DB * level,
    by_time: PER_MS * lead,
    shift,
    place_cm: (((shift / 100) * s.base_m) / 2) * 100,
    first,
    balance_db: first || Math.abs(balance) > LEVEL_MOST ? null : balance,
    even_db: 0 - seatDb,
    even_ms: 0 - seatMs,
    edge_cm: edgeCm(s.base_m),
    tangent: tangentPercent(level),
  };
}
