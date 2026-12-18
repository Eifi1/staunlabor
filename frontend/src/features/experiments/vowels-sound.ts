import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The buzz through the tube, in the browser: one oscillator whose waveform is
 * the harmonics the port gives (`harmonics` in `simulate/vowels.ts`, each as
 * strong as source, tube and radiation make it), at the buzz's pitch — the
 * talking tubes' sound.
 *
 * Not `useTones`, a sine per voice: the buzz has up to a hundred harmonics,
 * and a periodic wave plays them all from one oscillator, every one a whole
 * multiple of the pitch, as a pulse train's are. A new tube changes the wave,
 * a new pitch glides the oscillator; neither builds the graph anew.
 *
 * As `useTones`: **silent until asked** (nothing is built while `on` is false,
 * and a browser lets audio start only after a gesture, which the switch is),
 * closed when turned off, so a forgotten tab holds no audio device; **nothing
 * stored**, the switch is the page's state; where there is no Web Audio,
 * `available` is false and the hook does nothing.
 */

/** The buzz at full level: a quiet background, not an alarm. */
const MASTER = 0.2;
/** How fast the pitch follows the slider, s. */
const GLIDE_S = 0.03;

interface Graph {
  context: AudioContext;
  oscillator: OscillatorNode;
  /** The harmonics the wave was last made of: a new array makes a new wave. */
  amplitudes: readonly number[] | null;
}

/** The waveform's sine terms: naught for the constant, then each harmonic's strength. */
function waveOf(context: AudioContext, amplitudes: readonly number[]): PeriodicWave {
  const imag = new Float32Array(amplitudes.length + 1);
  amplitudes.forEach((a, i) => (imag[i + 1] = a));
  return context.createPeriodicWave(new Float32Array(amplitudes.length + 1), imag);
}

/** `amplitudes` by identity: the page keeps one array while the tube is unchanged. */
export function useBuzz(on: boolean, pitchHz: number, amplitudes: readonly number[]): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const gain = context.createGain();
    gain.gain.value = MASTER;
    gain.connect(context.destination);
    const oscillator = context.createOscillator();
    oscillator.connect(gain);
    graph.current = { context, oscillator, amplitudes: null };
    return () => {
      if (graph.current?.amplitudes) oscillator.stop();
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so the render that turns the sound on gives it its wave at once.
  useEffect(() => {
    const g = graph.current;
    if (!g) return;
    if (g.amplitudes !== amplitudes) {
      g.oscillator.setPeriodicWave(waveOf(g.context, amplitudes));
      if (!g.amplitudes) {
        g.oscillator.frequency.value = pitchHz;
        g.oscillator.start();
      }
      g.amplitudes = amplitudes;
    }
    g.oscillator.frequency.setTargetAtTime(pitchHz, g.context.currentTime, GLIDE_S);
  });

  return { available: Context !== null };
}
