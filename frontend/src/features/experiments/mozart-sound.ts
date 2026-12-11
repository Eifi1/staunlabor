import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The waltz, in the browser: each note a short tone handed to the audio clock
 * a little ahead of the page's own, so the notes keep their time while a
 * frame comes late — Mozart's dice game's sound (`mozart-page.tsx`).
 *
 * Not `useGlidingTones` (`doppler-sound.ts`), which keeps a fixed set of
 * sines and retunes them every frame: right for a car's pitch, wrong for
 * notes that start and stop on the beat. Here every note gets its own
 * oscillator, started and stopped at its time on the audio clock, with a
 * quick rise and a decay like a plucked string's, so repeated notes are heard
 * as two.
 *
 * As the site's other sounds: **silent until asked** (nothing is built while
 * `on` is false, and a browser lets audio start only after a gesture, which
 * the switch is), closed when turned off, so a forgotten tab holds no audio
 * device; **nothing stored**, the volume is the page's state; where there is
 * no Web Audio, `available` is false and the hook does nothing.
 */

/** All notes together at full volume: a quiet background, not an alarm. */
const MASTER = 0.25;
/** One note's loudest, before the master: six struck together stay under 1. */
const LEVEL = 0.16;
/** How far ahead of the page's clock the notes are handed over, s: a few frames. */
const AHEAD_S = 0.2;
/** A note's rise and its fade after its length, s: no click at either end. */
const ATTACK_S = 0.006;
const RELEASE_S = 0.05;
/** How far a note decays over its length: a plucked string's, not an organ's. */
const DECAY = 0.25;
/** How fast the master follows the volume, s. */
const GLIDE_S = 0.02;

/** A note to play: start and length on the page's clock, s, and its pitch. */
export interface Tone {
  startS: number;
  lengthS: number;
  hz: number;
}

interface Graph {
  context: AudioContext;
  master: GainNode;
  /** The oscillators handed over and not yet done, to stop them on a stop. */
  live: Set<OscillatorNode>;
}

/**
 * `tones` sorted by start; `clockS` the page's clock while `playing`. Every
 * render hands over the notes that start before `clockS + AHEAD_S` and were
 * not handed over yet; a clock that went back (a new play) starts the hand-over
 * again from the first note; a stop silences what is sounding.
 */
export function useNotes(
  on: boolean,
  volume: number,
  playing: boolean,
  clockS: number,
  tones: readonly Tone[],
): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  // The next note to hand over, and the clock it was decided at.
  const next = useRef({ index: 0, clockS: 0 });
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const built: Graph = { context, master, live: new Set() };
    graph.current = built;
    return () => {
      graph.current = null;
      for (const oscillator of built.live) oscillator.stop();
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so the render that turns the sound on sets it at once.
  useEffect(() => {
    const g = graph.current;
    if (!g) return;
    g.master.gain.setTargetAtTime(MASTER * Math.min(1, Math.max(0, volume)), g.context.currentTime, GLIDE_S);
  });

  useEffect(() => {
    const g = graph.current;
    const was = next.current;
    if (!playing || clockS < was.clockS) {
      // A stop, or a play from the start: what sounds fades at once.
      if (g) {
        const now = g.context.currentTime;
        for (const oscillator of g.live) oscillator.stop(now + RELEASE_S);
        g.live.clear();
      }
      next.current = { index: 0, clockS: playing ? clockS : 0 };
      if (!playing) return;
    }
    let index = next.current.index;
    // The notes whose time is already past are skipped: a sound turned on in
    // the middle of the waltz starts with the next note, not a heap of old ones.
    while (index < tones.length && tones[index].startS < clockS) index++;
    if (g) {
      const now = g.context.currentTime;
      while (index < tones.length && tones[index].startS < clockS + AHEAD_S) {
        const tone = tones[index];
        const at = now + Math.max(0, tone.startS - clockS);
        const oscillator = g.context.createOscillator();
        oscillator.type = "triangle";
        oscillator.frequency.value = tone.hz;
        const gain = g.context.createGain();
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(LEVEL, at + ATTACK_S);
        gain.gain.exponentialRampToValueAtTime(LEVEL * DECAY, at + Math.max(ATTACK_S * 2, tone.lengthS));
        gain.gain.linearRampToValueAtTime(0, at + tone.lengthS + RELEASE_S);
        oscillator.connect(gain);
        gain.connect(g.master);
        oscillator.start(at);
        oscillator.stop(at + tone.lengthS + RELEASE_S);
        g.live.add(oscillator);
        oscillator.onended = () => g.live.delete(oscillator);
        index++;
      }
    }
    next.current = { index, clockS };
  });

  return { available: Context !== null };
}
