/**
 * The samples the page draws, made audible: the recording or what is played of it, again and again with a pause between, from
 * the place its clock stands at. Nothing is added: what sounds torn is torn in the samples.
 *
 * As the site's other sounds: **silent until asked** (nothing is built while `on` is false), closed when turned off, nothing
 * stored; where there is no Web Audio `available` is false.
 */

import { useEffect, useRef, type RefObject } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { RATE_HZ } from "./simulate/speedyvoice";

/** The pause after each round, s. */
export const REST_S = 0.5;
/** How fast a round stops or starts, s, so that a changed setting does not click. */
const FADE_S = 0.01;

/** Plays `samples` round and round while `on` and `playing`, from `clock` (s into the round); a new `take` starts it again. */
export function useVoiceSound(
  on: boolean,
  playing: boolean,
  samples: Float64Array,
  take: number,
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
    const buffer = context.createBuffer(1, samples.length + Math.round(REST_S * RATE_HZ), RATE_HZ);
    buffer.getChannelData(0).set(samples);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(1, context.currentTime + FADE_S);
    source.connect(gain);
    gain.connect(context.destination);
    source.start(0, clock.current % buffer.duration);
    return () => {
      gain.gain.setTargetAtTime(0, context.currentTime, FADE_S / 3);
      source.stop(context.currentTime + 2 * FADE_S);
    };
  }, [on, playing, samples, take, clock]);

  return { available: Context !== null };
}
