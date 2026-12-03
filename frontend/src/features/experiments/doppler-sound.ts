import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The tone a listener beside the road hears, in the browser: one sine per note,
 * gliding to the pitch the page asks each frame, as loud as the note's level
 * times the reader's volume — the Doppler exhibit's sound.
 *
 * Not `useTones`, which builds its audio graph anew for every new set of
 * pitches: right for forks that keep theirs, a click sixty times a second for
 * a car whose pitch moves every frame. Here the graph is built once when the
 * sound is turned on and its oscillators are retuned.
 *
 * As `useTones`: **silent until asked** (nothing is built while `on` is false,
 * and a browser lets audio start only after a gesture, which the switch is),
 * closed when turned off, so a forgotten tab holds no audio device; **nothing
 * stored**, the volume is the page's state; where there is no Web Audio,
 * `available` is false and the hook does nothing.
 */

/** Both notes together at full volume and level: a quiet background, not an alarm. */
const MASTER = 0.2;
/** How fast a note follows its pitch and level, s: smooth across a frame, quick enough for the drop. */
const GLIDE_S = 0.02;
/** The notes a listener hears at once: two, after a cone has passed. */
export const VOICES = 2;
/** The highest pitch played, Hz: where the fronts pile up the pitch heard has
 *  no bound, and a speaker stops here. */
export const HIGHEST_PLAYED_HZ = 4000;
/** The lowest, Hz: the bottom of hearing. */
export const LOWEST_PLAYED_HZ = 20;

export interface Voice {
  hz: number;
  /** 0 to 1. */
  level: number;
}

interface Graph {
  context: AudioContext;
  master: GainNode;
  oscillators: OscillatorNode[];
  gains: GainNode[];
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** A note's pitch as the speaker plays it. */
export function playedHz(hz: number): number {
  return clamp(hz, LOWEST_PLAYED_HZ, HIGHEST_PLAYED_HZ);
}

/** `count`: the sines built, `VOICES` unless a page asks for more — the
 *  endless scale's ten partials (`shepard-page.tsx`), each a sine of its own
 *  under the one master gain; a new count builds the graph anew. */
export function useGlidingTones(
  on: boolean,
  voices: readonly Voice[],
  volume: number,
  count: number = VOICES,
): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const oscillators: OscillatorNode[] = [];
    const gains: GainNode[] = [];
    for (let i = 0; i < count; i++) {
      const oscillator = context.createOscillator();
      oscillator.type = "sine";
      const gain = context.createGain();
      gain.gain.value = 0;
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start();
      oscillators.push(oscillator);
      gains.push(gain);
    }
    graph.current = { context, master, oscillators, gains };
    return () => {
      graph.current = null;
      for (const oscillator of oscillators) oscillator.stop();
      void context.close();
    };
  }, [on, Context, count]);

  // After the graph's effect, so the frame that turns the sound on tunes it at once.
  useEffect(() => {
    const g = graph.current;
    if (!g) return;
    const now = g.context.currentTime;
    g.master.gain.setTargetAtTime((MASTER * clamp(volume, 0, 1)) / g.oscillators.length, now, GLIDE_S);
    g.oscillators.forEach((oscillator, i) => {
      const voice = voices[i];
      if (voice) oscillator.frequency.setTargetAtTime(playedHz(voice.hz), now, GLIDE_S);
      g.gains[i].gain.setTargetAtTime(voice ? clamp(voice.level, 0, 1) : 0, now, GLIDE_S);
    });
  });

  return { available: Context !== null };
}
