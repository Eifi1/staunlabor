import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { figures, TONES, type Listener, type Tone } from "./simulate/ringingearth";

/**
 * The Earth's tones in the browser, a million times faster: microhertz become hertz, a day 0.09 seconds. A sine for each tone, each fading as
 * the engine says, a million times faster too.
 *
 * Not `useTones`, whose voices sound on at a level the page sets: these begin together and die away at their own rates.
 *
 * As the others: **silent until asked** (nothing is built while `on` is false), closed when turned off, **nothing stored**; where there is no Web
 * Audio, `available` is false and nothing sounds.
 */

/** All tones together at the blow, a full swing being 1. */
const LEVEL = 0.35;
const ATTACK_S = 0.004;
const FASTER = 1e6;
const DAY_S = 86400;
/** After so many of its time constants a tone is 52 dB down: gone. */
const CONSTANTS = 6;

interface Graph {
  context: AudioContext;
  playing: OscillatorNode[];
}

export function useEarthTones(on: boolean): {
  available: boolean;
  ring: (listener: Listener, tones: readonly Tone[]) => void;
} {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    graph.current = { context, playing: [] };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  const ring = useCallback((listener: Listener, tones: readonly Tone[]) => {
    const g = graph.current;
    if (!g) return;
    for (const oscillator of g.playing) oscillator.stop();
    const now = g.context.currentTime;
    g.playing = tones.map((tone) => {
      const constant = (figures({ ...listener, tone }).half_days * DAY_S) / Math.LN2 / FASTER;
      const oscillator = g.context.createOscillator();
      const gain = g.context.createGain();
      // µHz, a million times faster: the same number in Hz.
      oscillator.frequency.value = TONES[tone][1];
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(LEVEL / tones.length, now + ATTACK_S);
      gain.gain.setTargetAtTime(0, now + ATTACK_S, constant);
      oscillator.connect(gain);
      gain.connect(g.context.destination);
      oscillator.start(now);
      oscillator.stop(now + CONSTANTS * constant);
      return oscillator;
    });
  }, []);

  return { available: Context !== null, ring };
}
