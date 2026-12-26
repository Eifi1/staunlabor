import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { BEATS } from "./simulate/splittune";

/**
 * Two songs in one line, in the browser: a tone of the one, a tone of the other, each handed to the audio clock a little ahead of the
 * page's own, for `splittune-page.tsx`.
 *
 * As `twostreams-sound.ts`, whose tones are van Noorden's short sines with their gallop's rest; here the pitches are a list that is
 * played over and over with a pause, and the timbre is hollow, as Dowling's was ("very much like the low register of a clarinet"):
 * a triangle wave, which like his square wave has the odd overtones only, but softer ones.
 *
 * As the site's other sounds: **silent until asked**, closed when turned off, nothing stored; where there is no Web Audio,
 * `available` is false and the hook does nothing.
 */

/** Both songs once, and a pause of eight places before they come again. */
export const ROUND = 2 * BEATS + 8;

const LEVEL = 0.22;
/** How far ahead of the page's clock a tone is handed over, s: a few frames. */
const AHEAD_S = 0.12;
/** A tone's rise and fall, s, so that nothing clicks. */
const EDGE_S = 0.006;
/** The share of its place a tone fills: a held note is struck again on every beat, and this gap parts the strokes. */
const FILLS = 0.9;
/** Farther than this from where the page's clock puts it, s, a tone goes by the page's clock again: after a pause, a stalled frame. */
const LOST_S = 0.05;

/** `slot` counts the places passed as a running number, `gapMs` apart; `pitches` has a frequency, Hz, or null for silence, for each
 *  of the songs' places. */
export function useSongs(
  on: boolean,
  running: boolean,
  slot: number,
  gapMs: number,
  pitches: readonly (number | null)[],
): { available: boolean } {
  const graph = useRef<AudioContext | null>(null);
  /** The last place handed over, and its time on the audio clock. */
  const last = useRef<{ slot: number; at: number } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    graph.current = context;
    last.current = null;
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  useEffect(() => {
    const context = graph.current;
    if (!context || !running) {
      last.current = null;
      return;
    }
    const gap = gapMs / 1000;
    // Never one that is past already: after a stalled frame they would all sound at once.
    let next = Math.max(last.current ? last.current.slot + 1 : 0, Math.ceil(slot));
    while ((next - slot) * gap < AHEAD_S) {
      const due = context.currentTime + (next - slot) * gap;
      const steady = last.current ? last.current.at + gap : due;
      const at = Math.max(context.currentTime, Math.abs(steady - due) < LOST_S ? steady : due);
      const pitch = pitches[next % ROUND] ?? null;
      if (pitch !== null) sound(context, at, pitch, FILLS * gap);
      last.current = { slot: next, at };
      next += 1;
    }
  });

  return { available: Context !== null };
}

/** One tone at `at` on the audio clock, `lasts` s long. */
function sound(context: AudioContext, at: number, pitchHz: number, lasts: number): void {
  const oscillator = context.createOscillator();
  oscillator.type = "triangle";
  oscillator.frequency.value = pitchHz;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(LEVEL, at + EDGE_S);
  gain.gain.setValueAtTime(LEVEL, at + lasts - EDGE_S);
  gain.gain.linearRampToValueAtTime(0, at + lasts);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + lasts);
}
