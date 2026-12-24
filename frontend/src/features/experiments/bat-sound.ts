import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The bat's calls and their echoes made audible: each the sine the port says, slowed as
 * the picture is, so its pitch is divided and its length multiplied by the same number.
 *
 * What it does not do: play the sweep of a real call (the model's is one tone), or tell
 * how loud things are: an echo is far too faint beside its call, so it is played at a
 * fixed share of it.
 *
 * As `useClapEcho`: **silent until asked** (nothing is built while `on` is false, and a
 * browser lets audio start only after a gesture, which the switch is), closed when turned
 * off; **nothing stored**; where there is no Web Audio `available` is false and `play`
 * does nothing.
 */

const MASTER = 0.25;
const ECHO = 0.35;
/** Up and down, s: no click at either end. */
const EDGE_S = 0.004;

export type PlayTone = (hz: number, seconds: number, echo: boolean) => void;

export function useBatSound(on: boolean): { available: boolean; play: PlayTone } {
  const graph = useRef<{ context: AudioContext; master: GainNode } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = MASTER;
    master.connect(context.destination);
    graph.current = { context, master };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  const play = useCallback<PlayTone>((hz, seconds, echo) => {
    const g = graph.current;
    if (!g) return;
    const start = g.context.currentTime;
    const end = start + Math.max(seconds, 3 * EDGE_S);
    const oscillator = g.context.createOscillator();
    const gain = g.context.createGain();
    const level = echo ? ECHO : 1;
    oscillator.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + EDGE_S);
    gain.gain.setValueAtTime(level, end - EDGE_S);
    gain.gain.linearRampToValueAtTime(0, end);
    oscillator.connect(gain);
    gain.connect(g.master);
    oscillator.start(start);
    oscillator.stop(end);
  }, []);

  return { available: Context !== null, play };
}
