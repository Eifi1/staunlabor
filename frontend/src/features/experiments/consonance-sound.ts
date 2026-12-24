import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * Two notes that sound on while one of them slides, in the browser: a sine for
 * every partial, each following its pitch without a break.
 *
 * Not `useTones`, which builds its voices anew when a pitch changes: the slide
 * would be a row of clicks. As there: **silent until asked** (nothing is built
 * while `on` is false, and a browser lets audio start only after a gesture, which
 * the switch is), closed when turned off, so a forgotten tab holds no audio
 * device; **nothing stored**; where there is no Web Audio, `available` is false and
 * the hook does nothing.
 */

/** All partials together at full level: a quiet background, not an alarm. */
const MASTER = 0.2;
/** How fast a voice follows its pitch and its level, s: smooth enough not to click. */
const GLIDE_S = 0.03;

export interface Voice {
  hz: number;
  /** Its strength, the first partial's being 1; naught for a voice this tone has no use for. */
  level: number;
}

interface Graph {
  context: AudioContext;
  voices: { oscillator: OscillatorNode; gain: GainNode }[];
}

/** `voices` always has the same length: a tone with fewer partials leaves some at naught. */
export function useSlidingTones(on: boolean, voices: readonly Voice[]): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();
  const count = voices.length;

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    const made = Array.from({ length: count }, () => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0;
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start();
      return { oscillator, gain };
    });
    graph.current = { context, voices: made };
    return () => {
      graph.current = null;
      for (const { oscillator } of made) oscillator.stop();
      void context.close();
    };
  }, [on, Context, count]);

  // After the graph's effect, so the render that turns the sound on gives it its pitches at once.
  useEffect(() => {
    const g = graph.current;
    if (!g) return;
    const together = voices.reduce((sum, voice) => sum + voice.level, 0);
    voices.forEach(({ hz, level }, i) => {
      const { oscillator, gain } = g.voices[i];
      oscillator.frequency.setTargetAtTime(hz, g.context.currentTime, GLIDE_S);
      gain.gain.setTargetAtTime(together > 0 ? level / together : 0, g.context.currentTime, GLIDE_S);
    });
  }, [on, voices]);

  return { available: Context !== null };
}
