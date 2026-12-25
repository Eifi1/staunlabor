/**
 * The beeps of the page "One flash, two beeps": short high tones laid on the audio clock ahead of time, since a beep
 * started from a picture's frame would come up to a frame late, and two of them 60 ms apart must not wander.
 *
 * Silent until asked, by the rules of `useTones`: no audio graph while `on` is false, the context closed when it is
 * turned off, nothing stored and nothing sent.
 */

import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/** A quiet beep, as high and as long as the studies' (3.5 kHz, 10 ms), its ends rounded so that it does not click. */
const MASTER = 0.15;
const PITCH_HZ = 3500;
const LONG_S = 0.01;
const EDGE_S = 0.001;
/** No loudspeaker is trusted to be later than this, s. */
const LATEST_S = 0.3;

interface Graph {
  context: AudioContext;
  master: GainNode;
  waiting: OscillatorNode[];
}

export function useBeeps(on: boolean): {
  available: boolean;
  beep: (inMs: readonly number[]) => void;
  hush: () => void;
} {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    graph.current = { context, master, waiting: [] };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  const hush = useCallback(() => {
    const g = graph.current;
    if (!g) return;
    for (const tone of g.waiting) tone.stop();
    g.waiting = [];
  }, []);

  /** Beeps so many milliseconds from now, as far ahead as the browser says its loudspeaker is late. */
  const beep = useCallback(
    (inMs: readonly number[]) => {
      const g = graph.current;
      if (!g) return;
      hush();
      if (g.context.state === "suspended") void g.context.resume();
      const now = g.context.currentTime - Math.min(LATEST_S, g.context.outputLatency || 0);
      for (const ms of inMs) {
        const at = now + ms / 1000;
        const tone = g.context.createOscillator();
        tone.type = "sine";
        tone.frequency.value = PITCH_HZ;
        const gain = g.context.createGain();
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(1, at + EDGE_S);
        gain.gain.setValueAtTime(1, at + LONG_S - EDGE_S);
        gain.gain.linearRampToValueAtTime(0, at + LONG_S);
        tone.connect(gain);
        gain.connect(g.master);
        tone.start(at);
        tone.stop(at + LONG_S);
        g.waiting.push(tone);
      }
    },
    [hush],
  );

  return { available: Context !== null, beep, hush };
}
