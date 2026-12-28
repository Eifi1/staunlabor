/**
 * The string nobody plucks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sympathetic_string.py` — which of the
 * piano's strings answer a sung note, by which of their partials and how
 * strongly, and how nearly the pitch must be met — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the bars follow the clock while the voice sounds and the strings
 * die away. A change to the model is made in Python first.
 */

import { equalHz, partialHz, stiffness } from "./pianostretch";
import { formantsHz, harmonics, preset, speedOfSoundMS, TEMPERATURE_C, type Vowel } from "./vowels";

export const VOICES = ["whistle", "a", "i", "u"] as const;
export const FREE = ["pedal", "one"] as const;
export const KEYS = [1, 88] as const;
export const SUNG = [20, 49] as const;
export const CENTS = [-50, 50] as const;
export const SING_S = [0.5, 10] as const;
export const RING_S = [0.3, 10] as const;
export const ANSWERS_DB = -20;
/** The engine's `STRINGS` and `FLOOR_DB`: kept here, they show in every level. */
const STRINGS = "grand";
const FLOOR_DB = -60;

export type Voice = (typeof VOICES)[number];
export type Free = (typeof FREE)[number];

/** The engine's `Song`: what is sung, on which key, how many cents beside it and for how long; which dampers are up, and with
 *  `one` which key is held; and how long a string rings to a tenth of its amplitude, s. */
export interface Song {
  voice: Voice;
  key: number;
  cents: number;
  sing_s: number;
  ring_s: number;
  free: Free;
  held: number;
}

/** The engine's `Answer`: one string, its swing, dB, and the pair of partials that wakes it most. */
export interface Answer {
  key: number;
  db: number;
  voice_partial: number;
  string_partial: number;
  hz: number;
  gap_cents: number;
}

/** The engine's `SongFigures`. */
export interface SongFigures {
  sung_hz: number;
  answering: number;
  loudest: Answer;
  own_db: number;
  tenth_cents: number;
  /** What the loudest string would come to, dB, if its best pair met exactly. */
  met_db: number;
}

type Bounds = readonly [number, number];

function within(name: string, value: number, [least, most]: Bounds): void {
  if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
}

/** The engine's `Song.__post_init__`: the same bounds, the same refusals. */
function checkSong(song: Song): void {
  if (!VOICES.includes(song.voice)) throw new Error("the voice is a whistle or sings a, i or u");
  if (!FREE.includes(song.free)) throw new Error("the dampers are up for all strings or for one");
  for (const [name, key, [least, most]] of [
    ["key", song.key, SUNG],
    ["held", song.held, KEYS],
  ] as const) {
    if (!Number.isInteger(key) || key < least || key > most) {
      throw new Error(`${name} is a whole number from ${least} to ${most}`);
    }
  }
  within("cents", song.cents, CENTS);
  within("sing_s", song.sing_s, SING_S);
  within("ring_s", song.ring_s, RING_S);
}

const sungHz = (song: Song) => equalHz(song.key) * 2 ** (song.cents / 1200);

/** Each vowel's formants, worked out once: the scan along the tube takes a thousand steps. */
const formantsOf = new Map<Vowel, number[]>();

function formants(vowel: Vowel): number[] {
  const known = formantsOf.get(vowel);
  if (known) return known;
  const found = formantsHz(preset("plates", vowel), speedOfSoundMS(TEMPERATURE_C), true);
  formantsOf.set(vowel, found);
  return found;
}

/** The voice's partials, from the first on, each over the strongest. */
export function voiceLevels(song: Song): number[] {
  checkSong(song);
  return song.voice === "whistle" ? [1] : harmonics(sungHz(song), formants(song.voice));
}

/** `α`, 1/s: the amplitude falls to a tenth in `ringS`. */
const fadingOf = (ringS: number) => Math.log(10) / ringS;

/** What a partial has gathered after `singS`, s: as many seconds of pushes in step. */
function gathered(fading: number, besideHz: number, singS: number): number {
  const turning = 2 * Math.PI * besideHz;
  const kept = Math.exp(-fading * singS);
  const [real, imaginary] = [1 - kept * Math.cos(turning * singS), kept * Math.sin(turning * singS)];
  return Math.hypot(real, imaginary) / Math.hypot(fading, turning);
}

/** The string's partials just below and just above `hz`. */
function nearest(firstHz: number, b: number, hz: number): number[] {
  const ratio = hz / firstHz;
  const below = Math.floor(Math.sqrt((Math.sqrt(1 + 4 * b * (1 + b) * ratio * ratio) - 1) / (2 * b)));
  return below > 0 ? [below, below + 1] : [1];
}

function answerOf(song: Song, key: number, levels: readonly number[], timeS: number): Answer {
  const firstHz = equalHz(key);
  const b = stiffness(STRINGS, key);
  const fading = fadingOf(song.ring_s);
  const voiceHz = sungHz(song);
  const sungS = Math.min(timeS, song.sing_s);
  let total = 0;
  let most = -1;
  let pair = { voice_partial: 1, string_partial: 1, hz: firstHz, gap_cents: 0 };
  levels.forEach((level, index) => {
    const toneHz = (index + 1) * voiceHz;
    for (const number of nearest(firstHz, b, toneHz)) {
      const hz = partialHz(firstHz, b, number);
      const swing = level * gathered(fading, hz - toneHz, sungS);
      total += swing * swing;
      if (swing > most) {
        most = swing;
        pair = { voice_partial: index + 1, string_partial: number, hz, gap_cents: 1200 * Math.log2(hz / toneHz) };
      }
    }
  });
  // 0 dB: a string of the sung pitch, exactly met by the strongest partial for the whole time.
  const met = (Math.sqrt(total) * firstHz) / (voiceHz * gathered(fading, 0, song.sing_s));
  const share = met * Math.exp(-fading * (timeS - sungS));
  return { key, db: share > 0 ? Math.max(FLOOR_DB, 20 * Math.log10(share)) : FLOOR_DB, ...pair };
}

/** Every string whose damper is up, from the lowest on, `timeS` after the voice began. */
export function answers(song: Song, timeS: number): Answer[] {
  if (!(Number.isFinite(timeS) && timeS >= 0)) throw new Error("the time is naught or more");
  const levels = voiceLevels(song);
  const keys = song.free === "pedal" ? Array.from({ length: KEYS[1] }, (_, i) => i + 1) : [song.held];
  return keys.map((key) => answerOf(song, key, levels, timeS));
}

/** How much weaker, dB, the sung key's own string swings after a pure tone `cents` beside it than after one that meets it. */
export function besideDb(song: Song, cents: number): number {
  checkSong(song);
  const fading = fadingOf(song.ring_s);
  const besideHz = equalHz(song.key) * (2 ** (cents / 1200) - 1);
  return 20 * Math.log10(gathered(fading, besideHz, song.sing_s) / gathered(fading, 0, song.sing_s));
}

/** The first place above its string where a pure tone leaves a tenth of the intensity, -10 dB. */
function tenthCents(song: Song): number {
  let [low, high] = [0, 0.05];
  while (besideDb(song, high) > -10) [low, high] = [high, high + 0.05];
  for (let i = 0; i < 50; i += 1) {
    const middle = (low + high) / 2;
    if (besideDb(song, middle) > -10) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The level of `answer` as the voice stops, had its best pair met exactly: that pair's share taken out and put in whole. */
function metDb(song: Song, answer: Answer): number {
  const fading = fadingOf(song.ring_s);
  const voiceHz = sungHz(song);
  const besideHz = answer.hz - answer.voice_partial * voiceHz;
  const kept = gathered(fading, besideHz, song.sing_s) / gathered(fading, 0, song.sing_s);
  const whole = (voiceLevels(song)[answer.voice_partial - 1] * equalHz(answer.key)) / voiceHz;
  return 10 * Math.log10(10 ** (answer.db / 10) + whole * whole * (1 - kept * kept));
}

/** What the page shows of `song` at the moment the voice stops. */
export function figures(song: Song): SongFigures {
  const found = answers(song, song.sing_s);
  const loudest = found.reduce((best, answer) => (answer.db > best.db ? answer : best));
  return {
    sung_hz: sungHz(song),
    answering: found.filter((answer) => answer.db >= ANSWERS_DB).length,
    loudest,
    own_db: answerOf(song, song.key, voiceLevels(song), song.sing_s).db,
    tenth_cents: tenthCents(song),
    met_db: metDb(song, loudest),
  };
}
