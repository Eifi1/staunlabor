import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { LOW_HZ, SLOTS, TONE_MS } from "./simulate/twostreams";

/**
 * High, low, high, rest, in the browser: van Noorden's short sines, each handed to the audio clock a little ahead of the page's
 * own, for `twostreams-page.tsx`.
 *
 * Not Mozart's `useNotes`, which plays a finished list once: here the tones go on without end and their tempo and pitch change
 * under the reader's hand, so each tone is worked out when it is due. The next one is set from the last one's own time on the
 * audio clock, not from the frame that asked for it: a frame comes a few milliseconds early or late, and at ten tones a second
 * the ear would hear that as a limp.
 *
 * As the site's other sounds: **silent until asked**, closed when turned off, nothing stored; where there is no Web Audio,
 * `available` is false and the hook does nothing.
 */

/** Every tone at this level: 1000 to 2400 Hz are where the ear is keen. */
const LEVEL = 0.12;
/** How far ahead of the page's clock a tone is handed over, s: a few frames. */
const AHEAD_S = 0.12;
/** A tone's rise and fall, s: van Noorden's 5 ms, so that nothing clicks. */
const EDGE_S = 0.005;
/** Farther than this from where the page's clock puts it, s, a tone goes by the page's clock again: after a pause, a stalled frame. */
const LOST_S = 0.05;

/** `slot` counts the places passed, a tone or a rest each, as a running number; they are `gapMs` apart. */
export function useTwoTones(
  on: boolean,
  running: boolean,
  slot: number,
  gapMs: number,
  highHz: number,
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
      const place = next % SLOTS;
      if (place !== SLOTS - 1) sound(context, at, place === 1 ? LOW_HZ : highHz);
      last.current = { slot: next, at };
      next += 1;
    }
  });

  return { available: Context !== null };
}

/** One tone at `at` on the audio clock. */
function sound(context: AudioContext, at: number, hz: number): void {
  const end = at + TONE_MS / 1000;
  const oscillator = context.createOscillator();
  oscillator.frequency.value = hz;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(LEVEL, at + EDGE_S);
  gain.gain.setValueAtTime(LEVEL, end - EDGE_S);
  gain.gain.linearRampToValueAtTime(0, end);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(at);
  oscillator.stop(end);
}
