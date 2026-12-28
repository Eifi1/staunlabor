import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The hall made audible: soft noise that swells with every clap, as loud as so many hands at once are.
 *
 * Claps that know nothing of one another add up by their power, so the noise's height follows the root of how many clap in
 * this moment. What it does not do: sound like a hall (no echo, no near and far neighbours), nor say how loud one is.
 *
 * As `useRoadNoise` of the page `noisewall`: **silent until asked** (nothing is built while `on` is false), closed when
 * turned off; **nothing stored**; where there is no Web Audio `available` is false.
 */

/** The loudest the noise gets, as a share of what the device can play: reached where all clap in one instant. */
const MASTER = 0.3;
/** How long the noise is before it begins again, s. */
const LOOP_S = 2;
/** Where a clap's sound is strongest, Hz, and how wide it is about there. */
const CLAP_HZ = 1500;
const CLAP_Q = 0.7;
/** How fast the noise follows the claps, s: smooth enough not to crackle. */
const GLIDE_S = 0.012;

/** Even noise; its values lie between −1 and 1. */
function noiseOf(context: AudioContext): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, LOOP_S * rate, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = 2 * Math.random() - 1;
  return buffer;
}

/** Plays the hall while `on`; `share` is the part of the hall that claps in this moment, 0 to 1. */
export function useApplause(on: boolean, share: number): { available: boolean } {
  const graph = useRef<{ context: AudioContext; gain: GainNode } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const source = context.createBufferSource();
    source.buffer = noiseOf(context);
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = CLAP_HZ;
    filter.Q.value = CLAP_Q;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    source.start();
    graph.current = { context, gain };
    return () => {
      graph.current = null;
      source.stop();
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that the render that turns the sound on gives it its level at once.
  useEffect(() => {
    const g = graph.current;
    g?.gain.gain.setTargetAtTime(MASTER * Math.sqrt(share), g.context.currentTime, GLIDE_S);
  }, [on, share]);

  return { available: Context !== null };
}
