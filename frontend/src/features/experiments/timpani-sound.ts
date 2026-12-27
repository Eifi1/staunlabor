import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { TIMES_S } from "./simulate/timpani";

/**
 * The drum in the browser: a sine for each of its six swings, as loud as the
 * engine gives it at the blow and dying as fast as it says.
 *
 * Not `useTones`, whose voices sound on at a level the page sets: a blow is six
 * tones that begin together and die away at their own rates.
 *
 * As the others: **silent until asked** (nothing is built while `on` is false),
 * closed when turned off, **nothing stored**; where there is no Web Audio,
 * `available` is false and nothing sounds.
 */

/** All swings together at the blow, a full swing being 1. */
const BLOW_LEVEL = 0.6;
const ATTACK_S = 0.003;
/** The model's high swings ring for longer than the page looks: faded out at the end of its time. */
const END_S = 0.4;

/** What a blow sounds: each swing's tone, its level in dB and the time until it is 60 dB down. */
interface Blow {
  tones_hz: readonly number[];
  level_db: readonly (number | null)[];
  ring_s: readonly (number | null)[];
}

interface Graph {
  context: AudioContext;
  playing: OscillatorNode[];
}

export function useDrum(on: boolean): { available: boolean; strike: (blow: Blow) => void; damp: () => void } {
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

  const damp = useCallback(() => {
    const g = graph.current;
    if (!g) return;
    for (const oscillator of g.playing) oscillator.stop();
    g.playing = [];
  }, []);

  const strike = useCallback(
    ({ tones_hz, level_db, ring_s }: Blow) => {
      const g = graph.current;
      if (!g) return;
      damp();
      const levels = level_db.map((db) => (db === null ? 0 : 10 ** (db / 20)));
      const together = levels.reduce((sum, level) => sum + level, 0);
      if (together === 0) return;
      const { context } = g;
      const now = context.currentTime;
      const end = now + TIMES_S[1];
      const all = context.createGain();
      all.gain.setValueAtTime(BLOW_LEVEL / together, now);
      all.gain.setValueAtTime(BLOW_LEVEL / together, end - END_S);
      all.gain.linearRampToValueAtTime(0, end);
      all.connect(context.destination);
      tones_hz.forEach((hz, i) => {
        const ring = ring_s[i];
        if (levels[i] === 0 || ring === null) return;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = hz;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(levels[i], now + ATTACK_S);
        gain.gain.setTargetAtTime(0, now + ATTACK_S, ring / Math.log(1000));
        oscillator.connect(gain);
        gain.connect(all);
        oscillator.start(now);
        oscillator.stop(end);
        g.playing.push(oscillator);
      });
    },
    [damp],
  );

  return { available: Context !== null, strike, damp };
}
