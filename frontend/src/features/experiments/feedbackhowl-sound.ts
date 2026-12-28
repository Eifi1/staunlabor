import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The howl made audible: the loop's strongest tones, each a sine as loud as the page reckons it at this moment.
 *
 * Not `useSlidingTones`, which shares one full level among its voices whatever they are: here a rustle has to be sixty decibels below
 * the howl. The full level is low, for the ear is keenest just where a howl lies.
 *
 * As the others: **silent until asked** (nothing is built while `on` is false), closed when turned off, **nothing stored**; where there
 * is no Web Audio, `available` is false and nothing sounds.
 */

/** The loudspeaker's limit, as a share of the loudest the device can play. */
const MASTER = 0.05;
/** How fast a voice follows its level and its pitch, s: smooth enough not to click. */
const GLIDE_S = 0.03;
/** How many tones sound. */
export const VOICES = 5;

/** Plays `voices` (always `VOICES` of them; a `share` of 1 is the loudspeaker's limit) while `on`. */
export function useHowl(on: boolean, voices: readonly { hz: number; share: number }[]): { available: boolean } {
  const graph = useRef<{ context: AudioContext; made: { oscillator: OscillatorNode; gain: GainNode }[] } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const made = Array.from({ length: VOICES }, () => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0;
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      return { oscillator, gain };
    });
    graph.current = { context, made };
    return () => {
      graph.current = null;
      for (const { oscillator } of made) oscillator.stop();
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that the render that turns the sound on gives it its levels at once.
  useEffect(() => {
    const g = graph.current;
    if (!g) return;
    // All together never over the limit.
    const together = Math.max(
      1,
      voices.reduce((sum, voice) => sum + voice.share, 0),
    );
    voices.forEach(({ hz, share }, i) => {
      const { oscillator, gain } = g.made[i];
      oscillator.frequency.setTargetAtTime(hz, g.context.currentTime, GLIDE_S);
      gain.gain.setTargetAtTime((MASTER * share) / together, g.context.currentTime, GLIDE_S);
    });
  }, [on, voices]);

  return { available: Context !== null };
}
