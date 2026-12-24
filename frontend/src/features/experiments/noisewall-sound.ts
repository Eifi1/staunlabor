import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { FILTERS_PER_OCTAVE, OCTAVE_Q, octaveGains } from "./noisewall-filters";
import { BANDS_HZ } from "./simulate/noisewall";

/**
 * The road's noise made audible: eight even noises, each sent through the filters of its octave, every octave as strong
 * as the port says it is before or behind the wall (`noisewall-filters.ts` has the gains).
 *
 * What it does not do: sound like one lorry (no engine beats, no gear, no driving past), nor say how loud a road is: the
 * noise without the wall is always played at the same strength, and the wall takes its decibels from there. A small
 * loudspeaker hardly gives the two deepest octaves; the page says so.
 *
 * As `useClapEcho`: **silent until asked** (nothing is built while `on` is false, and a browser lets audio start only
 * after a gesture, which the switch is), closed when turned off; **nothing stored**; where there is no Web Audio
 * `available` is false.
 */

/** The noise without the wall, as a share of the loudest the device can play: a quiet background. */
const MASTER = 0.12;
/** How long the noise is before it begins again, s. */
const LOOP_S = 3;
/** How fast an octave follows the wall, s: smooth enough not to click. */
const GLIDE_S = 0.05;

interface Graph {
  context: AudioContext;
  gains: GainNode[];
}

/** Even noise; its values lie between −1 and 1. */
function noiseOf(context: AudioContext): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, LOOP_S * rate, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = 2 * Math.random() - 1;
  return buffer;
}

/** Plays noise with `levels`, dB in each octave, while `on`; `loud` is the whole noise without the wall, dB. */
export function useRoadNoise(on: boolean, levels: readonly number[], loud: number): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const buffer = noiseOf(context);
    const sources: AudioBufferSourceNode[] = [];
    const gains = BANDS_HZ.map((hz, i) => {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = context.createGain();
      gain.gain.value = 0;
      let last: AudioNode = source;
      for (let k = 0; k < FILTERS_PER_OCTAVE; k += 1) {
        const filter = context.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = Math.min(hz, context.sampleRate / 2);
        filter.Q.value = OCTAVE_Q;
        last.connect(filter);
        last = filter;
      }
      last.connect(gain);
      gain.connect(context.destination);
      // Each from another place in the noise: independent, so that where two octaves meet their powers add.
      source.start(0, (i * LOOP_S) / BANDS_HZ.length);
      sources.push(source);
      return gain;
    });
    graph.current = { context, gains };
    return () => {
      graph.current = null;
      sources.forEach((source) => source.stop());
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that the render that turns the sound on gives it its levels at once.
  useEffect(() => {
    const g = graph.current;
    if (!g) return;
    octaveGains(levels, loud, g.context.sampleRate, MASTER).forEach((value, i) => {
      g.gains[i].gain.setTargetAtTime(value, g.context.currentTime, GLIDE_S);
    });
  }, [on, levels, loud]);

  return { available: Context !== null };
}
