import { useCallback, useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { loudness, NOISE_MS, NOISES, type Noise } from "./simulate/boubakiki";

/**
 * Two noises without a word in them: a low, unbroken one and a high one with a gap, as `simulate/boubakiki.ts` has them.
 *
 * Not `useTones`: a band of noise is no tone. Even noise is written into a buffer under the noise's own loudness, and a band-pass takes
 * out what lies far from its middle.
 *
 * As the others: **silent until asked** (nothing is built while `on` is false), closed when turned off, **nothing stored**; where there
 * is no Web Audio, `available` is false and nothing sounds.
 */

/** How loud the noise is made before its narrow band is taken out, which leaves little of it, as a share of the loudest the device can play. */
const LEVEL = 0.8;
/** The band's middle over its width, a tenth of the middle as in the study; and how fast the loudness follows, s, so that the gap's edges do not crackle. */
const NARROW = 10;
const GLIDE_S = 0.003;

/** Even noise under `noise`'s loudness. */
function bufferOf(context: AudioContext, noise: Noise): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil((NOISE_MS / 1000 + 10 * GLIDE_S) * rate), rate);
  const data = buffer.getChannelData(0);
  const follow = 1 - Math.exp(-1 / (GLIDE_S * rate));
  let level = 0;
  for (let i = 0; i < data.length; i += 1) {
    level += (loudness(noise, (1000 * i) / rate) - level) * follow;
    data[i] = level * (2 * Math.random() - 1);
  }
  return buffer;
}

interface Graph {
  context: AudioContext;
  band: BiquadFilterNode;
  playing: AudioBufferSourceNode | null;
}

export function useNoises(on: boolean): { available: boolean; play: (noise: Noise) => void } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = NARROW;
    const gain = context.createGain();
    gain.gain.value = LEVEL;
    band.connect(gain);
    gain.connect(context.destination);
    graph.current = { context, band, playing: null };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  const play = useCallback((noise: Noise) => {
    const g = graph.current;
    if (!g) return;
    g.playing?.stop();
    g.band.frequency.value = NOISES[noise][0];
    const source = g.context.createBufferSource();
    source.buffer = bufferOf(g.context, noise);
    source.connect(g.band);
    source.start();
    g.playing = source;
  }, []);

  return { available: Context !== null, play };
}
