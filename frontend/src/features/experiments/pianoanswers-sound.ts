import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The song and the piano's answer in the browser: a sine for each of the
 * voice's partials while it sings, and one for each string that swings, which
 * grows under the voice and dies away after it.
 *
 * Not `useTones`, whose voices sound on at a level the page sets: here every
 * tone begins, turns and ends at its own moment, which the audio clock keeps
 * better than sixty steps a second.
 *
 * As the others: **silent until asked** (nothing is built while `on` is
 * false), closed when turned off, **nothing stored**; where there is no Web
 * Audio, `available` is false and nothing sounds.
 */

/** The voice's partials together at full level; the strings' together at most. */
const VOICE_LEVEL = 0.16;
const ECHO_LEVEL = 0.16;
/** How softly the voice begins and ends, s. */
const EDGE_S = 0.04;
/** A tone weaker than this share of the strongest is left out. */
const LEAST = 0.01;

export interface Tone {
  hz: number;
  /** Its amplitude, no unit. */
  level: number;
}

interface Graph {
  context: AudioContext;
  playing: OscillatorNode[];
}

export function useSong(on: boolean): {
  available: boolean;
  sing: (voice: readonly Tone[], strings: readonly Tone[], singS: number, ringS: number) => void;
  hush: () => void;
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

  const hush = useCallback(() => {
    const g = graph.current;
    if (!g) return;
    for (const oscillator of g.playing) oscillator.stop();
    g.playing = [];
  }, []);

  const sing = useCallback(
    (voice: readonly Tone[], strings: readonly Tone[], singS: number, ringS: number) => {
      const g = graph.current;
      if (!g) return;
      hush();
      const now = g.context.currentTime;
      const start = (
        tones: readonly Tone[],
        full: number,
        until: number,
        shape: (gain: AudioParam, level: number) => void,
      ) => {
        const strongest = Math.max(...tones.map((tone) => tone.level), 0);
        const heard = tones.filter((tone) => tone.level > LEAST * strongest);
        const together = heard.reduce((sum, tone) => sum + tone.level, 0);
        for (const { hz, level } of heard) {
          const oscillator = g.context.createOscillator();
          const gain = g.context.createGain();
          oscillator.frequency.value = hz;
          gain.gain.setValueAtTime(0, now);
          // Few and faint tones stay faint: only a sum above one is brought down to it.
          shape(gain.gain, (full * level) / Math.max(1, together));
          oscillator.connect(gain);
          gain.connect(g.context.destination);
          oscillator.start(now);
          oscillator.stop(now + until);
          g.playing.push(oscillator);
        }
      };
      start(voice, VOICE_LEVEL, singS, (gain, level) => {
        gain.linearRampToValueAtTime(level, now + EDGE_S);
        gain.setValueAtTime(level, now + singS - EDGE_S);
        gain.linearRampToValueAtTime(0, now + singS);
      });
      start(strings, ECHO_LEVEL, singS + 3 * ringS, (gain, level) => {
        gain.linearRampToValueAtTime(level, now + singS);
        gain.setTargetAtTime(0, now + singS, ringS / Math.log(10));
      });
    },
    [hush],
  );

  return { available: Context !== null, sing, hush };
}
