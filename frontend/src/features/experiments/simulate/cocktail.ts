/**
 * One voice in the crowd, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/two_ear_unmasking.py` (how exactly two ears line up a noise, the gain, both
 * delays round the head and the page's figures), held to it by `simulate.test.ts`. The tone round the head is the page
 * `locate`'s port.
 *
 * Why here: the noise walks round the listener, and both charts draw the gain over every direction and pitch. The page's
 * start comes with the defaults. A change to the model is made in Python first.
 */

import { HEAD_CM, toneAt } from "./locate";
import { radians } from "./python";

export const OFF_LEVEL = 0.25;
export const OFF_US = 105.0;
export const JUST_HEARD_DB = 15.8;
export const MEASURED: readonly (readonly [number, number])[] = [
  [100.0, 5.5],
  [200.0, 13.6],
  [500.0, 10.8],
  [1000.0, 7.6],
  [2000.0, 2.5],
  [5000.0, 2.6],
];
export const KINDS = ["room", "flipped"] as const;
export const PITCH_HZ: readonly [number, number] = [100.0, 5000.0];
export const LEVEL_DB: readonly [number, number] = [-20.0, 10.0];

export type PartyKind = (typeof KINDS)[number];

/** The engine's `Party`. */
export interface Party {
  kind: PartyKind;
  voice_deg: number;
  noise_deg: number;
  pitch_hz: number;
  level_db: number;
  alike: number;
}

/** The engine's `CocktailFigures`. */
export interface CocktailFigures {
  voice_us: number;
  noise_us: number;
  apart_deg: number;
  jitter: number;
  gain_db: number;
  most_db: number;
  weaker: number;
  spare_db: number;
}

/** The engine's `Party.__post_init__`: the same bounds, the same refusals. */
function checked(party: Party): void {
  const within = (value: number, [low, high]: readonly [number, number], what: string) => {
    if (!(low <= value && value <= high)) throw new Error(what);
  };
  if (!KINDS.includes(party.kind)) throw new Error("the sounds are in a room or in headphones, the tone flipped");
  within(party.voice_deg, [-180, 180], "a direction is -180 to 180 degrees from the nose");
  within(party.noise_deg, [-180, 180], "a direction is -180 to 180 degrees from the nose");
  within(party.pitch_hz, PITCH_HZ, "the tone is 100 to 5000 Hz");
  within(party.level_db, LEVEL_DB, "the tone is -20 to 10 dB from what one ear just hears");
  within(party.alike, [0, 1], "the noise is alike in both ears by 0 to 1");
}

/** `k`: how far the lining up of both ears misses; it grows steeply with the pitch. */
function jitter(pitchHz: number): number {
  return (1 + OFF_LEVEL ** 2) * Math.exp((2 * Math.PI * pitchHz * OFF_US * 1e-6) ** 2);
}

/** How much weaker a tone may be for both ears than for one, dB. */
export function gainDb(pitchHz: number, apartDeg: number, alike: number): number {
  const k = jitter(pitchHz);
  return Math.max(0, 10 * Math.log10((k - Math.cos(radians(apartDeg))) / (k - alike)));
}

/** How much earlier the right ear hears a steady tone from there, round the usual head, µs. */
const delayUs = (directionDeg: number, pitchHz: number) => toneAt(directionDeg, HEAD_CM, pitchHz).late_us;

/** The two delays' distance as an angle of the tone's swing, whole swings left out. */
function apartDeg(voiceUs: number, noiseUs: number, pitchHz: number): number {
  const turned = (Math.abs(voiceUs - noiseUs) * 1e-6 * pitchHz * 360) % 360;
  return Math.min(turned, 360 - turned);
}

/** Everything the page writes for one voice, one noise and one listener. */
export function figures(party: Party): CocktailFigures {
  checked(party);
  const { pitch_hz, alike } = party;
  const room = party.kind === "room";
  const voice = room ? delayUs(party.voice_deg, pitch_hz) : 0;
  const noise = room ? delayUs(party.noise_deg, pitch_hz) : 0;
  const apart = room ? apartDeg(voice, noise, pitch_hz) : 180;
  const gain = gainDb(pitch_hz, apart, alike);
  return {
    voice_us: voice,
    noise_us: noise,
    apart_deg: apart,
    jitter: jitter(pitch_hz),
    gain_db: gain,
    most_db: gainDb(pitch_hz, 180, alike),
    weaker: 10 ** (gain / 10),
    spare_db: party.level_db + gain,
  };
}
