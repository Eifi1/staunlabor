import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { pressure, SYLLABLE_S, voices, type Setup } from "./simulate/birdduet";

/**
 * The bird's syllable in the browser: the very sum of sines the page draws,
 * reckoned sample by sample from the port and played once.
 *
 * Not `useTones`, whose pitches stand still: here they glide, and where the
 * sides change over the swing must go on without a click.
 *
 * As the others: **silent until asked** (nothing is built while `on` is
 * false), closed when turned off, **nothing stored**; where there is no Web
 * Audio, `available` is false and nothing sounds.
 */

/** One side's loudness, and how softly the syllable begins and ends, s. */
const LEVEL = 0.1;
const EDGE_S = 0.015;

export function useSyllable(on: boolean): { available: boolean; sing: (setup: Setup) => void } {
  const graph = useRef<{ context: AudioContext; playing: AudioBufferSourceNode | null } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    graph.current = { context, playing: null };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  const sing = useCallback((setup: Setup) => {
    const g = graph.current;
    if (!g) return;
    g.playing?.stop();
    const rate = g.context.sampleRate;
    const sung = voices(setup);
    const buffer = g.context.createBuffer(1, Math.floor(SYLLABLE_S * rate), rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      const time = i / rate;
      data[i] = LEVEL * Math.min(1, time / EDGE_S, (SYLLABLE_S - time) / EDGE_S) * pressure(sung, time);
    }
    const source = g.context.createBufferSource();
    source.buffer = buffer;
    source.connect(g.context.destination);
    source.start();
    g.playing = source;
  }, []);

  return { available: Context !== null, sing };
}
