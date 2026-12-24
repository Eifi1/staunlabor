/**
 * Where the sound comes from, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sound_location.py` — a click's delay
 * round a ball, a steady tone's pressure on it by the exact sum, the other place
 * one delay fits and what a turn of the head makes of the two — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the bird and the head move under the reader's finger, and the
 * chart draws the loudness over every pitch at once. Closed forms and one
 * finite sum, no time loop. A change to the model is made in Python first.
 */

import { radians } from "./python";

export const SOUND_M_S = 343.0;
export const HEAD_CM = 8.75;
export const JUST_US = 10.0;
export const JUST_DEG = 1.0;
export const WORST_DEG = 3.0;
export const WORST_HZ = 2000.0;
export const TIME_LIMIT_HZ = 1450.0;
export const JUST_DB = 1.0;
export const HELPS_DEG = 4.0;
export const SETTLES_DEG = 32.0;
export const KINDS = ["click", "tone"] as const;
export const TURN_MOST = 60.0;
export const HEAD_LEAST = 6.0;
export const HEAD_MOST = 12.0;
export const PITCH_LEAST = 50.0;
export const PITCH_MOST = 8000.0;
export const TERMS_MOST = 200;
export const TERM_LEAST = 1e-14;

export type SoundKind = (typeof KINDS)[number];

/** The engine's `Listening`: the source, the nose now and at first, the head, the sound. */
export interface Listening {
  source_deg: number;
  turn_deg: number;
  before_deg: number;
  radius_cm: number;
  kind: SoundKind;
  pitch_hz: number;
}

/** The engine's `Tone`: how much earlier and louder the right ear hears it, and both ears' pressure. */
export interface Tone {
  late_us: number;
  phase_deg: number;
  level_db: number;
  right: number;
  left: number;
}

/** The engine's `LocateFigures`. */
export interface LocateFigures {
  relative_deg: number;
  lateral_deg: number;
  click_us: number;
  first_us: number;
  extra_cm: number;
  most_us: number;
  step_deg: number;
  mirror_deg: number;
  mirror_us: number;
  clear: boolean;
  told: boolean;
  tone: Tone;
}

/** The engine's `Listening.__post_init__`: the same bounds, the same refusals. */
function checkListening(s: Listening): void {
  if (!(s.source_deg >= -180 && s.source_deg <= 180)) {
    throw new Error("the source is -180 to 180 degrees from the front");
  }
  for (const turn of [s.turn_deg, s.before_deg]) {
    if (!(turn >= -TURN_MOST && turn <= TURN_MOST)) {
      throw new Error(`the head turns up to ${TURN_MOST} degrees either way`);
    }
  }
  if (!(s.radius_cm >= HEAD_LEAST && s.radius_cm <= HEAD_MOST)) {
    throw new Error(`the head's radius is ${HEAD_LEAST} to ${HEAD_MOST} cm`);
  }
  if (!KINDS.includes(s.kind)) throw new Error("the sound is a click or a tone");
  if (!(s.pitch_hz >= PITCH_LEAST && s.pitch_hz <= PITCH_MOST)) {
    throw new Error(`the pitch is ${PITCH_LEAST} to ${PITCH_MOST} Hz`);
  }
}

export function wrappedDeg(angle: number): number {
  const turned = ((angle % 360) + 360) % 360;
  return turned > 180 ? turned - 360 : turned;
}

function lateralDeg(relative: number): number {
  const angle = wrappedDeg(relative);
  if (angle > 90) return 180 - angle;
  return angle < -90 ? -180 - angle : angle;
}

function mirrorDeg(sourceDeg: number, turnDeg: number): number {
  return wrappedDeg(2 * turnDeg + 180 - sourceDeg);
}

export function clickUs(relative: number, radiusCm: number): number {
  const theta = radians(lateralDeg(relative));
  return ((1e6 * radiusCm) / 100 / SOUND_M_S) * (theta + Math.sin(theta));
}

/** A complex number as its two parts. */
type Complex = readonly [number, number];

/** The engine's `surface`: the pressure on the rigid ball, its complex sums written out in both parts. */
export function surface(ka: number, cosGamma: number): Complex {
  const [c, s] = [Math.cos(ka), Math.sin(ka)];
  // e^(ix)/(ix) and −e^(ix)·(1/x + i/x²).
  let here: Complex = [s / ka, -c / ka];
  let after: Complex = [s / ka ** 2 - c / ka, -c / ka ** 2 - s / ka];
  let [legendreBefore, legendre] = [0, 1];
  let [re, im] = [0, 0];
  let factor: Complex = [0, 1];
  for (let m = 0; m < TERMS_MOST; m += 1) {
    const slope: Complex = [(m / ka) * here[0] - after[0], (m / ka) * here[1] - after[1]];
    const size = Math.hypot(slope[0], slope[1]);
    // Divided by the size twice, not by its square, which overflows long before the size does.
    const scale = ((2 * m + 1) * legendre) / size;
    const [ux, uy] = [slope[0] / size, slope[1] / size];
    re += scale * (factor[0] * ux + factor[1] * uy);
    im += scale * (factor[1] * ux - factor[0] * uy);
    if (m > ka && (2 * m + 1) / size < TERM_LEAST) break;
    const step = (2 * m + 3) / ka;
    [here, after] = [after, [step * after[0] - here[0], step * after[1] - here[1]]];
    [legendreBefore, legendre] = [legendre, ((2 * m + 1) * cosGamma * legendre - m * legendreBefore) / (m + 1)];
    factor = [factor[1], -factor[0]];
  }
  return [re / ka ** 2, im / ka ** 2];
}

export function toneAt(relative: number, radiusCm: number, pitchHz: number): Tone {
  const ka = (2 * Math.PI * pitchHz * radiusCm) / 100 / SOUND_M_S;
  const side = Math.sin(radians(lateralDeg(relative)));
  const [right, left] = [surface(ka, side), surface(ka, -side)];
  // The angle of left/right, which is left times right's mirror image.
  const angle = Math.atan2(left[1] * right[0] - left[0] * right[1], left[0] * right[0] + left[1] * right[1]);
  let swings = angle / (2 * Math.PI);
  const guess = clickUs(relative, radiusCm) * 1e-6 * pitchHz;
  swings += Math.floor(guess - swings + 0.5);
  const [near, far] = [Math.hypot(right[0], right[1]), Math.hypot(left[0], left[1])];
  return {
    late_us: (1e6 * swings) / pitchHz,
    phase_deg: 360 * swings,
    level_db: 20 * Math.log10(near / far),
    right: near,
    left: far,
  };
}

/** The engine's `_reads`: a pitch at which the delay is heard, and at most half a swing. */
const reads = (heard: Tone, pitchHz: number) => pitchHz <= TIME_LIMIT_HZ && Math.abs(heard.phase_deg) <= 180;

/** The engine's `_tones_apart_us`: two tones' delays apart, whole swings left out. */
function tonesApartUs(one: Tone, other: Tone, pitchHz: number): number {
  const swing = 1e6 / pitchHz;
  const apart = Math.abs(one.late_us - other.late_us) % swing;
  return Math.min(apart, swing - apart);
}

export function figures(s: Listening): LocateFigures {
  checkListening(s);
  const relative = wrappedDeg(s.source_deg - s.turn_deg);
  const lateral = lateralDeg(relative);
  const now = clickUs(relative, s.radius_cm);
  const mirror = mirrorDeg(s.source_deg, s.before_deg);
  const mirrored = clickUs(mirror - s.turn_deg, s.radius_cm);
  const pitch = s.pitch_hz;
  const heard = toneAt(relative, s.radius_cm, pitch);
  let [clear, apart] = [true, Math.abs(mirrored - now)];
  if (s.kind === "tone") {
    clear = reads(heard, pitch) && reads(toneAt(s.source_deg - s.before_deg, s.radius_cm, pitch), pitch);
    apart = tonesApartUs(heard, toneAt(mirror - s.turn_deg, s.radius_cm, pitch), pitch);
  }
  const perDegree = radians(((1e6 * s.radius_cm) / 100 / SOUND_M_S) * (1 + Math.cos(radians(lateral))));
  return {
    relative_deg: relative,
    lateral_deg: lateral,
    click_us: now,
    first_us: clickUs(s.source_deg - s.before_deg, s.radius_cm),
    extra_cm: Math.abs(now) * 1e-6 * SOUND_M_S * 100,
    most_us: clickUs(90, s.radius_cm),
    step_deg: JUST_US / perDegree,
    mirror_deg: mirror,
    mirror_us: mirrored,
    clear,
    told: clear && apart >= JUST_US,
    tone: heard,
  };
}
