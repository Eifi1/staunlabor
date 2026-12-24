import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { FADE, FADE_S, HUM_FADE_S } from "./simulate/churchbell";

/**
 * The bell in the browser: a sine for each partial, each fading by itself, and
 * a plain tone to compare the note with.
 *
 * Not `useTones`, whose voices sound on at a level the page sets: a stroke is
 * twelve tones that begin together and die away at their own rates, which the
 * audio clock does better than sixty steps a second.
 *
 * As the others: **silent until asked** (nothing is built while `on` is false),
 * closed when turned off, **nothing stored**; where there is no Web Audio,
 * `available` is false and nothing sounds.
 */

/** All partials together at the stroke, and the plain tone: a full swing being 1. */
const STROKE_LEVEL = 0.4;
const TONE_LEVEL = 0.12;
/** The plain tone's length and how softly it begins and ends, s. */
const TONE_S = 1.6;
const EDGE_S = 0.02;
/** After this many of its fadings to 60 % a partial is 62 dB down: gone. */
const FADINGS = 14;

/** What a stroke sounds: each partial's pitch and its level, dB under the nominal's; null where silent. */
interface Stroke {
  partials_hz: readonly (number | null)[];
  levels_db: readonly (number | null)[];
}

interface Graph {
  context: AudioContext;
  playing: OscillatorNode[];
}

export function useBell(on: boolean): {
  available: boolean;
  strike: (stroke: Stroke) => void;
  tone: (hz: number) => void;
  damp: () => void;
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

  const damp = useCallback(() => {
    const g = graph.current;
    if (!g) return;
    for (const oscillator of g.playing) oscillator.stop();
    g.playing = [];
  }, []);

  /** One sine from now on for `lasts` seconds, its level shaped by `shape`. */
  const sine = useCallback((g: Graph, hz: number, lasts: number, shape: (gain: AudioParam, now: number) => void) => {
    const now = g.context.currentTime;
    const oscillator = g.context.createOscillator();
    const gain = g.context.createGain();
    oscillator.frequency.value = hz;
    gain.gain.setValueAtTime(0, now);
    shape(gain.gain, now);
    oscillator.connect(gain);
    gain.connect(g.context.destination);
    oscillator.start(now);
    oscillator.stop(now + lasts);
    g.playing.push(oscillator);
  }, []);

  const strike = useCallback(
    ({ partials_hz, levels_db }: Stroke) => {
      const g = graph.current;
      if (!g) return;
      damp();
      const levels = levels_db.map((db) => (db === null ? 0 : 10 ** (db / 20)));
      const together = levels.reduce((sum, level) => sum + level, 0);
      partials_hz.forEach((hz, i) => {
        if (hz === null || levels[i] === 0) return;
        const fadeS = i === 0 ? HUM_FADE_S : FADE_S;
        sine(g, hz, FADINGS * fadeS, (gain, now) => {
          gain.linearRampToValueAtTime((STROKE_LEVEL * levels[i]) / together, now + 0.004);
          gain.setTargetAtTime(0, now + 0.004, fadeS / Math.log(1 / FADE));
        });
      });
    },
    [damp, sine],
  );

  const tone = useCallback(
    (hz: number) => {
      const g = graph.current;
      if (!g) return;
      damp();
      sine(g, hz, TONE_S, (gain, now) => {
        gain.linearRampToValueAtTime(TONE_LEVEL, now + EDGE_S);
        gain.setValueAtTime(TONE_LEVEL, now + TONE_S - EDGE_S);
        gain.linearRampToValueAtTime(0, now + TONE_S);
      });
    },
    [damp, sine],
  );

  return { available: Context !== null, strike, tone, damp };
}
