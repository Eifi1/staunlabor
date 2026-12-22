import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The clap and its echoes, in the browser: one buffer, a short crack of noise
 * at the start and a copy of it at every moment the port says a step's echo is
 * back (`arrivalsS` in `simulate/stairs.ts`), played in real time. Nothing is
 * tuned: the tone the reader hears is only the echoes' spacing, as at the
 * stairs (Bilsen's repetition pitch).
 *
 * As `useClicks`: **silent until asked** (nothing is built while `on` is
 * false, and a browser lets audio start only after a gesture, which the switch
 * and the clap are), closed when turned off, so a forgotten tab holds no audio
 * device; **nothing stored**, the switch is the page's state; where there is
 * no Web Audio, `available` is false and `play` does nothing.
 */

/** The whole at full level: a clap, not a bang. */
const MASTER = 0.5;
/** Each echo against the clap: every one as strong, as the model takes them. */
const ECHO = 0.3;
/** The crack's length and how fast it dies away, s: shorter than the closest echoes' spacing. */
const CRACK_S = 0.004;
const FADE_S = 0.0004;
/** Silence before the clap and after the last echo, s. */
const LEAD_S = 0.02;
const TAIL_S = 0.08;

/** The crack: noise from a fixed seed (the same clap every time), dying away. */
function crack(rate: number): Float32Array {
  const out = new Float32Array(Math.max(1, Math.round(CRACK_S * rate)));
  // Park and Miller's minimal standard: exact in a double, unlike a 32-bit multiplier.
  let seed = 12345;
  for (let i = 0; i < out.length; i++) {
    seed = (seed * 16807) % 2147483647;
    out[i] = (2 * (seed / 2147483647) - 1) * Math.exp(-i / (FADE_S * rate));
  }
  return out;
}

/** The clap at the start and a weaker copy at every arrival, s after it. */
function clapWithEchoes(context: AudioContext, arrivals: readonly number[]): AudioBuffer {
  const rate = context.sampleRate;
  const last = arrivals.length ? arrivals[arrivals.length - 1] : 0;
  const buffer = context.createBuffer(1, Math.ceil((LEAD_S + last + TAIL_S) * rate) + 1, rate);
  const data = buffer.getChannelData(0);
  const one = crack(rate);
  const add = (at: number, gain: number) => {
    const start = Math.round((LEAD_S + at) * rate);
    for (let i = 0; i < one.length && start + i < data.length; i++) data[start + i] += gain * one[i];
  };
  add(0, 1);
  for (const a of arrivals) add(a, ECHO);
  return buffer;
}

export function useClapEcho(on: boolean): { available: boolean; play: (arrivals: readonly number[]) => void } {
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

  const play = useCallback((arrivals: readonly number[]) => {
    const g = graph.current;
    if (!g) return;
    const source = g.context.createBufferSource();
    source.buffer = clapWithEchoes(g.context, arrivals);
    source.connect(g.master);
    source.start();
  }, []);

  return { available: Context !== null, play };
}
