/**
 * The tune with its hole made audible: the round the page draws, again and again, from the place its clock stands at. The hole is
 * silent, filled with noise, or filled with the note the model finds likeliest.
 *
 * The notes are pure tones: partials would lie above the noise's band, and the hole would show by their absence. The noise is the
 * one of the tone behind the noise (`bandNoise`), with nothing outside its band.
 *
 * As the site's other sounds: **silent until asked** (nothing is built while `on` is false), closed when turned off, nothing
 * stored; where there is no Web Audio `available` is false. How loud it comes out the page cannot know: only the levels against
 * each other are right.
 */

import { useEffect, useRef, type RefObject } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { BEAT_MS, heardPart } from "./missingpiece-beats";
import { hertz, NOISE_DB, NOISE_HZ, NOISE_OCT, TONE_DB, TUNES, type Setup } from "./simulate/missingpiece";
import { bandNoise } from "./tonethroughnoise-sound";

/** The noise's effective value: its peaks stay under full level. */
const NOISE_SIZE = 0.2;
/** A tone's peak, as far below the noise as the page's levels say. */
const TONE_SIZE = Math.SQRT2 * NOISE_SIZE * 10 ** ((TONE_DB - NOISE_DB) / 20);
/** The pause between two notes, s; the noise lasts the whole beat, so that it covers the note's edges too. */
const REST_S = 0.04;
/** The rise and fall of a note and of the noise, s. */
const EDGE_S = 0.008;
/** How fast a round stops or starts, s, so that a changed setting does not click. */
const FADE_S = 0.01;

/** The rise and fall of a sound `length` s long, `at` s after its start: from 0 to 1 and back. */
const edges = (at: number, length: number) => Math.max(0, Math.min(1, at / EDGE_S, (length - at) / EDGE_S));

function addTone(data: Float32Array, rate: number, startS: number, note: number): void {
  const length = BEAT_MS / 1000 - REST_S;
  const first = Math.round(startS * rate);
  for (let i = 0; i < length * rate; i += 1) {
    data[first + i] += TONE_SIZE * edges(i / rate, length) * Math.sin((2 * Math.PI * hertz(note) * i) / rate);
  }
}

function addNoise(data: Float32Array, rate: number, startS: number): void {
  const length = BEAT_MS / 1000;
  const half = 2 ** (NOISE_OCT / 2);
  const noise = bandNoise(Math.ceil(length * rate), rate, [NOISE_HZ / half, NOISE_HZ * half]);
  const first = Math.round(startS * rate);
  noise.forEach((value, i) => {
    data[first + i] += NOISE_SIZE * edges(i / rate, length) * value;
  });
}

/** One round of `setup` as samples; `guess` sounds in the hole if it is given. */
function played(context: AudioContext, setup: Setup, guess: number | null): AudioBuffer {
  const { from, to, length } = heardPart(setup);
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil((length / 1000) * rate) + 1, rate);
  const data = buffer.getChannelData(0);
  for (let place = from; place <= to; place += 1) {
    const start = ((place - from) * BEAT_MS) / 1000;
    if (place !== setup.cut - 1) addTone(data, rate, start, TUNES[setup.tune][place]);
    else if (guess !== null) addTone(data, rate, start, guess);
    else if (setup.fill === "noise") addNoise(data, rate, start);
  }
  return buffer;
}

/** Plays the rounds of `setup` while `on` and `playing`, from the page's `clock` (ms into the round). */
export function useTuneSound(
  on: boolean,
  playing: boolean,
  setup: Setup,
  guess: number | null,
  clock: RefObject<number>,
): { available: boolean } {
  const graph = useRef<AudioContext | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    graph.current = context;
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that a sound switched on in the middle of a round starts at once.
  useEffect(() => {
    const context = graph.current;
    if (!on || !playing || !context) return;
    const source = context.createBufferSource();
    source.buffer = played(context, setup, guess);
    source.loop = true;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(1, context.currentTime + FADE_S);
    source.connect(gain);
    gain.connect(context.destination);
    source.start(0, (clock.current / 1000) % source.buffer.duration);
    return () => {
      gain.gain.setTargetAtTime(0, context.currentTime, FADE_S / 3);
      source.stop(context.currentTime + 2 * FADE_S);
    };
  }, [on, playing, setup, guess, clock]);

  return { available: Context !== null };
}
