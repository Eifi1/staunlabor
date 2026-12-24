import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * A cricket's chirp in the browser: a row of short pulses of one high tone, as many and as fast as
 * the port says (`simulate/cricket.ts`), begun when the page's cricket chirps.
 *
 * As `useClicks`: **silent until asked** (nothing is built while `on` is false, and a browser lets
 * audio start only after a gesture, which the switch is), closed when turned off, so a forgotten tab
 * holds no audio device; **nothing stored**; where there is no Web Audio, `available` is false and
 * `chirp` does nothing.
 */

/** The snowy tree cricket's tone at 25 °C, Hz (Walker, "Singing Insects of North America"); one for every evening. */
const TONE_HZ = 2700;
/** At full level: so high a tone is piercing long before it is loud. */
const MASTER = 0.08;
/** How much of a pulse's time it sounds; the rest is the gap to the next. */
const SOUNDING = 0.7;

export function useCricketSound(on: boolean): {
  available: boolean;
  chirp: (pulses: number, pulseRateS: number) => void;
} {
  const graph = useRef<{ context: AudioContext; master: GainNode } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    graph.current = { context, master };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  const chirp = useCallback((pulses: number, pulseRateS: number) => {
    const g = graph.current;
    if (!g || pulses === 0) return;
    const now = g.context.currentTime;
    const tone = g.context.createOscillator();
    tone.type = "sine";
    tone.frequency.value = TONE_HZ;
    const gain = g.context.createGain();
    gain.gain.setValueAtTime(0, now);
    // Each pulse swells and fades: a hard edge would click.
    for (let k = 0; k < pulses; k++) {
      const from = now + k / pulseRateS;
      const long = SOUNDING / pulseRateS;
      gain.gain.setValueAtTime(0, from);
      gain.gain.linearRampToValueAtTime(1, from + long / 3);
      gain.gain.linearRampToValueAtTime(0, from + long);
    }
    tone.connect(gain);
    gain.connect(g.master);
    tone.start(now);
    tone.stop(now + pulses / pulseRateS);
  }, []);

  return { available: Context !== null, chirp };
}
