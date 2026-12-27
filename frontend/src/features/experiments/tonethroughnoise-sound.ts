/**
 * The tone, its gaps and the noise in them made audible: the rounds the page draws, again and again, from the place its clock
 * stands at. The noise is made of many tones at random pitches inside its band and nowhere else: a noise cut out by a
 * filter would leak across its edges, and the page's question is just what sounds at the tone's own pitch.
 *
 * As `useRoomSound`: **silent until asked** (nothing is built while `on` is false, and a browser lets audio start only after a
 * gesture, which the switch is), closed when turned off; **nothing stored**; where there is no Web Audio `available` is false.
 * How loud it comes out the page cannot know: only the levels against each other are right.
 */

import { useEffect, useRef, type RefObject } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { bandHz, NOISE_DB, TONE_HZ, type Setup } from "./simulate/tonethroughnoise";
import { rounds } from "./tonethroughnoise-rounds";

/** The effective value of the loudest noise the page has: its peaks stay under full level. */
const LOUDEST = 0.2;
/** How many tones make the noise. */
const VOICES = 160;
/** The rise and fall of tone and noise, s, as in the experiment of 1972. */
const EDGE_S = 0.005;
/** How fast a round stops or starts, s, so that a moved slider does not click. */
const FADE_S = 0.01;

const sizeOf = (db: number) => LOUDEST * 10 ** ((db - NOISE_DB[1]) / 20);

/** `length` samples of noise between the band's edges, its effective value 1. */
export function bandNoise(length: number, rate: number, [low, high]: [number, number]): Float32Array {
  const out = new Float32Array(length);
  const size = Math.sqrt(2 / VOICES);
  for (let v = 0; v < VOICES; v += 1) {
    const turn = (2 * Math.PI * (low + (high - low) * Math.random())) / rate;
    const twice = 2 * Math.cos(turn);
    const phase = 2 * Math.PI * Math.random();
    let [before, now] = [Math.sin(phase - turn), Math.sin(phase)];
    for (let i = 0; i < length; i += 1) {
      out[i] += size * now;
      [before, now] = [now, twice * now - before];
    }
  }
  return out;
}

/** How far `at` is inside the gap that starts at `from`, from 0 outside to 1, over the edges' time. */
function inside(at: number, from: number, gap: number): number {
  return Math.max(0, Math.min(1, (at - from) / EDGE_S, (from + gap - at) / EDGE_S));
}

/** All rounds of `setup` as samples; the tone goes on under the noise if `through`. */
function played(context: AudioContext, setup: Setup, through: boolean): AudioBuffer {
  const { gaps, length } = rounds(setup.gap_ms);
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.round((length / 1000) * rate), rate);
  const data = buffer.getChannelData(0);
  const gap = setup.gap_ms / 1000;
  const noise = setup.fill === "noise" ? bandNoise(Math.ceil(gap * rate) + 1, rate, bandHz(setup)) : null;
  const [tone, loud] = [Math.SQRT2 * sizeOf(setup.tone_db), sizeOf(setup.noise_db)];
  // A whole number of waves in the rounds, or their seam would click.
  const turns = Math.round((TONE_HZ * data.length) / rate);
  let at = 0;
  for (let i = 0; i < data.length; i += 1) {
    const t = i / rate;
    if (at + 1 < gaps.length && t >= gaps[at + 1] / 1000) at += 1;
    const from = gaps[at] / 1000;
    const cut = inside(t, from, gap);
    data[i] = tone * (through ? 1 : 1 - cut) * Math.sin((2 * Math.PI * turns * i) / data.length);
    if (noise && cut > 0) data[i] += loud * cut * (noise[Math.floor((t - from) * rate)] ?? 0);
  }
  return buffer;
}

/** Plays the rounds of `setup` while `on` and `playing`, from the page's `clock` (ms into the rounds). */
export function useGapSound(
  on: boolean,
  playing: boolean,
  setup: Setup,
  through: boolean,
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
    source.buffer = played(context, setup, through);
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
  }, [on, playing, setup, through, clock]);

  return { available: Context !== null };
}
