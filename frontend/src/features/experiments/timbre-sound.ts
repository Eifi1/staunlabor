import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The mixed tone, in the browser: one oscillator whose waveform is the page's
 * partials with their phases (`oscillatorTerms` in `simulate/timbre.ts`).
 *
 * Not `useTones`, a sine per voice, whose phases against each other are not
 * the page's to set; and not the talking tubes' `useBuzz`, which has sines
 * alone and lets the browser scale a wave to its highest point: then a change
 * of phases alone would be louder or softer, the very thing the page says it
 * is not. Here the browser scales nothing, and the port keeps the strength.
 *
 * As both: **silent until asked** (nothing is built while `on` is false, and a
 * browser lets audio start only after a gesture, which the switch is), closed
 * when turned off; **nothing stored**; where there is no Web Audio,
 * `available` is false and the hook does nothing.
 */

/** How fast the pitch follows the slider, s. */
const GLIDE_S = 0.03;

interface Wave {
  cosines: readonly number[];
  sines: readonly number[];
}

interface Graph {
  context: AudioContext;
  oscillator: OscillatorNode;
  /** The wave it was last given: a new object makes a new one. */
  wave: Wave | null;
}

/** `wave` by identity: the page keeps one object while the mix is unchanged. */
export function useMixedTone(on: boolean, pitchHz: number, wave: Wave): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const oscillator = context.createOscillator();
    oscillator.connect(context.destination);
    graph.current = { context, oscillator, wave: null };
    return () => {
      if (graph.current?.wave) oscillator.stop();
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so the render that turns the sound on gives it its wave at once.
  useEffect(() => {
    const g = graph.current;
    if (!g) return;
    if (g.wave !== wave) {
      const terms = [Float32Array.from(wave.cosines), Float32Array.from(wave.sines)] as const;
      g.oscillator.setPeriodicWave(g.context.createPeriodicWave(...terms, { disableNormalization: true }));
      if (!g.wave) {
        g.oscillator.frequency.value = pitchHz;
        g.oscillator.start();
      }
      g.wave = wave;
    }
    g.oscillator.frequency.setTargetAtTime(pitchHz, g.context.currentTime, GLIDE_S);
  });

  return { available: Context !== null };
}
