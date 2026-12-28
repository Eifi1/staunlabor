import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { STEPS } from "./simulate/musicbox";

/**
 * The music box to be heard: every pluck handed to the audio clock a little ahead of the page's own, for `musicbox-page.tsx`.
 *
 * As `splittune-sound.ts`. A tooth's tone is a sine that dies away, with a faint, faster overtone at 6.267 times its frequency, a
 * cantilever's second; how loud and how short is chosen, so that after the page's resting time a twentieth of the swing is left.
 * A pin that meets the tooth again before that cuts the tone short. What it does not do: the pin's scratch, the box around it.
 *
 * As the site's other sounds: **silent until asked**, closed when turned off, nothing stored; where there is no Web Audio,
 * `available` is false and the hook does nothing.
 */

/** One pluck: the tone, Hz, and when the same tooth meets its next pin, s. */
export interface Pluck {
  hz: number;
  until_s: number;
}

const LEVEL = 0.16;
/** The cantilever's second tone over its first, how loud it starts, and how much faster it dies. */
const OVERTONE = 6.267;
const OVERTONE_LEVEL = 0.15;
const OVERTONE_FASTER = 5;
/** A tone falls to a twentieth, e⁻³, in the resting time, and is let go of after twice that. */
const FALLS = 3;
const KEPT = 2;
/** How far ahead of the page's clock a pluck is handed over, s. */
const AHEAD_S = 0.12;
/** A tone's rise, and its fall where a pin stops it, s, so that nothing clicks. */
const EDGE_S = 0.003;
/** Farther than this from where the page's clock puts it, s, a pluck goes by the page's clock again. */
const LOST_S = 0.05;

/** `slot` counts the places passed as a running number, `stepS` apart; `plucks` has what sounds in each of the drum's places. */
export function useMusicBox(
  on: boolean,
  running: boolean,
  slot: number,
  stepS: number,
  restS: number,
  plucks: readonly (readonly Pluck[])[],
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
    // Back at the start: the places count from naught again.
    if (last.current && last.current.slot > slot + AHEAD_S / stepS + 1) last.current = null;
    // Never one that is past already: after a stalled frame they would all sound at once.
    let next = Math.max(last.current ? last.current.slot + 1 : 0, Math.ceil(slot));
    while ((next - slot) * stepS < AHEAD_S) {
      const due = context.currentTime + (next - slot) * stepS;
      const steady = last.current ? last.current.at + (next - last.current.slot) * stepS : due;
      const at = Math.max(context.currentTime, Math.abs(steady - due) < LOST_S ? steady : due);
      for (const pluck of plucks[next % STEPS] ?? []) sound(context, at, pluck, restS);
      last.current = { slot: next, at };
      next += 1;
    }
  });

  return { available: Context !== null };
}

/** One tooth let go at `at` on the audio clock. */
function sound(context: AudioContext, at: number, { hz, until_s }: Pluck, restS: number): void {
  const fall = restS / FALLS;
  const end = at + Math.min(until_s, KEPT * restS);
  for (const [pitch, level, dies] of [
    [hz, LEVEL, fall],
    [hz * OVERTONE, LEVEL * OVERTONE_LEVEL, fall / OVERTONE_FASTER],
  ]) {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = pitch;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + EDGE_S);
    gain.gain.setTargetAtTime(0, at + EDGE_S, dies);
    gain.gain.setTargetAtTime(0, end - 5 * EDGE_S, EDGE_S);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(end);
  }
}
