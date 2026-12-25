import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The climbing tone, in the browser: one quiet sine that glides to the pitch the page asks for.
 *
 * Not `useGlidingTones`, which plays nothing above 4000 Hz: here the pitches above are the exhibit. As there: **silent until
 * asked**, closed when turned off, nothing stored, and without Web Audio `available` is false.
 *
 * **It ends by itself.** Who no longer hears the tone does not notice that it is still on, and others in the room may: after
 * `REST_S` without a new pitch `onRest` is called, and the page turns it off.
 */

/** How loud it is, of the device's full scale: quiet, and the same at every pitch and whatever the page's strength says. */
const LOUDNESS = 0.05;
/** How fast it swells and follows its pitch, s: no click at the start, smooth across a frame. */
const GLIDE_S = 0.03;
/** How long an unmoved tone sounds, s. */
const REST_S = 20;

interface Graph {
  context: AudioContext;
  oscillator: OscillatorNode;
}

export function useClimbingTone(on: boolean, hz: number, onRest: () => void): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(LOUDNESS, context.currentTime, GLIDE_S);
    gain.connect(context.destination);
    const oscillator = context.createOscillator();
    oscillator.type = "sine";
    oscillator.connect(gain);
    oscillator.start();
    graph.current = { context, oscillator };
    return () => {
      graph.current = null;
      oscillator.stop();
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so the switch that turns the sound on tunes it at once.
  useEffect(() => {
    const g = graph.current;
    if (g) g.oscillator.frequency.setTargetAtTime(hz, g.context.currentTime, GLIDE_S);
  }, [on, hz]);

  const rest = useRef(onRest);
  useEffect(() => {
    rest.current = onRest;
  });
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => rest.current(), REST_S * 1000);
    return () => clearTimeout(timer);
  }, [on, hz]);

  return { available: Context !== null };
}
