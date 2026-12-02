/**
 * Doppler and the sonic boom, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/doppler.py` — the fronts a moving
 * horn sends out, when what the listener hears left the horn, the pitch it is
 * heard at, and the figures — held to it by `simulate.test.ts`.
 *
 * Why here: the car drives and its fronts spread while the reader watches,
 * the pitch heard is drawn and played every frame, and the speed slider moves
 * all of it at once. There is no route; a change to the physics is made in
 * Python first.
 */

import { degrees } from "./python";

export const SOUND_M_S = 343.0;
export const KMH_PER_M_S = 3.6;
export const EXHIBIT_SPEED_M_S = 100 / KMH_PER_M_S;
export const ROAD_M = 150.0;
export const LONGEST_HALF_S = 15.0;
export const FRONT_EVERY_S = 0.04;
export const NEAR_M = 10.0;

/** The engine's `Pass`. */
export interface Pass {
  speed_m_s: number;
  tone_hz: number;
  distance_m: number;
  sound_m_s: number;
}

/** The engine's `Heard`: one bit of the horn's sound as it reaches the listener. */
export interface Heard {
  emitted_s: number;
  hz: number;
  distance_m: number;
  reversed: boolean;
  level: number;
}

export function mach(p: Pass): number {
  return p.speed_m_s / p.sound_m_s;
}

export function pitchHz(p: Pass, cosTheta: number): number {
  if (!(cosTheta >= -1 && cosTheta <= 1)) throw new RangeError("a cosine lies between −1 and 1");
  const gap = p.sound_m_s - p.speed_m_s * cosTheta;
  if (gap === 0) throw new RangeError("the fronts pile up: no pitch");
  return (p.tone_hz * p.sound_m_s) / Math.abs(gap);
}

export function positionM(p: Pass, t: number): number {
  return p.speed_m_s * t;
}

export function arrivalS(p: Pass, emitted: number): number {
  return emitted + Math.hypot(p.speed_m_s * emitted, p.distance_m) / p.sound_m_s;
}

/** The engine's `emitted_s`: none, one or two times, the earlier first. */
export function emittedS(p: Pass, t: number): number[] {
  const c = p.sound_m_s;
  const v = p.speed_m_s;
  const d = p.distance_m;
  const a = c * c - v * v;
  const disc = c * c * v * v * t * t + a * d * d;
  if (disc < 0) return [];
  const root = Math.sqrt(disc);
  if (t === 0 && d === 0) return [0];
  if (a > 0) {
    if (t < 0) return [(c * c * t - root) / a];
    return [(c * c * t * t - d * d) / (c * c * t + root)];
  }
  if (t <= 0) return [];
  const later = (c * c * t * t - d * d) / (c * c * t + root);
  if (a === 0) return [later];
  return [(c * c * t + root) / a, later];
}

export function heard(p: Pass, t: number): Heard[] {
  const c = p.sound_m_s;
  const v = p.speed_m_s;
  const d = p.distance_m;
  const out: Heard[] = [];
  for (const tau of emittedS(p, t)) {
    const r = Math.hypot(v * tau, d);
    if (r === 0) continue;
    const stretch = 1 + (v * v * tau) / (c * r);
    if (stretch === 0) continue;
    out.push({
      emitted_s: tau,
      hz: p.tone_hz / Math.abs(stretch),
      distance_m: r,
      reversed: stretch < 0,
      level: Math.min(1.0, NEAR_M / r),
    });
  }
  return out;
}

/** The engine's `fronts`: [centre, radius] in metres, the newest first. */
export function fronts(p: Pass, t: number, reachM: number, everyS: number = FRONT_EVERY_S): [number, number][] {
  if (!(everyS > 0) || !(reachM >= 0)) {
    throw new RangeError("fronts come at a positive interval, out to a reach of at least nothing");
  }
  const newest = Math.floor(t / everyS);
  const oldest = Math.ceil((t - reachM / p.sound_m_s) / everyS);
  const out: [number, number][] = [];
  for (let k = newest; k >= oldest; k--) out.push([p.speed_m_s * k * everyS, p.sound_m_s * (t - k * everyS)]);
  return out;
}

export function windowS(p: Pass): [number, number] {
  const half = p.speed_m_s > 0 ? Math.min(ROAD_M / p.speed_m_s, LONGEST_HALF_S) : LONGEST_HALF_S;
  return [-half, arrivalS(p, half)];
}

/** The engine's `DopplerFigures`. */
export interface DopplerFigures {
  mach: number;
  approach_hz: number | null;
  approach_reversed: boolean;
  recede_hz: number;
  ratio: number | null;
  cents: number | null;
  passing_hz: number | null;
  own_pitch_s: number;
  own_pitch_m: number;
  cone_deg: number | null;
  boom_s: number | null;
  boom_m: number | null;
}

export function figures(p: Pass): DopplerFigures {
  const c = p.sound_m_s;
  const v = p.speed_m_s;
  const d = p.distance_m;
  const f = p.tone_hz;
  const m = v / c;
  const below = v < c;
  const boom = v >= c ? (d * Math.sqrt(v * v - c * c)) / (c * v) : null;
  const ratio = below ? (c + v) / (c - v) : null;
  return {
    mach: m,
    approach_hz: v !== c ? (f * c) / Math.abs(c - v) : null,
    approach_reversed: v > c,
    recede_hz: (f * c) / (c + v),
    ratio,
    cents: ratio !== null ? 1200 * Math.log2(ratio) : null,
    passing_hz: below ? f / (1 - m * m) : null,
    own_pitch_s: d / c,
    own_pitch_m: (v * d) / c,
    cone_deg: v >= c ? degrees(Math.asin(c / v)) : null,
    boom_s: boom,
    boom_m: boom !== null ? v * boom : null,
  };
}
