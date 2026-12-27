import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";

/**
 * The kettle's noise made audible: even noise through one broad filter, as high as a bubble's life is short and as loud
 * as the port says all the collapsing bubbles are.
 *
 * What it does not do: sound like one real kettle (its walls ring, its first dissolved air crackles, the boil itself
 * bubbles); the page says so. **Silent until asked**, closed when turned off, nothing stored; where there is no Web Audio
 * `available` is false.
 */

/** The loudest moment at 2000 W, as a share of the loudest the device can play. */
const MASTER = 0.2;
const MOST = 0.5;
/** How long the noise is before it begins again, s, and how fast it follows the water, s. */
const LOOP_S = 3;
const GLIDE_S = 0.08;
/** The lowest pitch the filter is set to, Hz: below it a small loudspeaker gives nothing. */
const LOWEST_HZ = 60;

interface Graph {
  context: AudioContext;
  filter: BiquadFilterNode;
  gain: GainNode;
}

/** Even noise; its values lie between −1 and 1. */
function noiseOf(context: AudioContext): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, LOOP_S * rate, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = 2 * Math.random() - 1;
  return buffer;
}

/** Plays the collapsing bubbles while `on`: `levelDb` against the loudest moment at 2000 W, `null` for silence. */
export function useKettleNoise(on: boolean, levelDb: number | null, pitchHz: number | null): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const source = context.createBufferSource();
    source.buffer = noiseOf(context);
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.6;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    source.start();
    graph.current = { context, filter, gain };
    return () => {
      graph.current = null;
      source.stop();
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that the render that turns the sound on gives it its strength at once.
  useEffect(() => {
    const g = graph.current;
    if (!g) return;
    const now = g.context.currentTime;
    const strength = levelDb === null ? 0 : Math.min(MOST, MASTER * 10 ** (levelDb / 20));
    g.gain.gain.setTargetAtTime(strength, now, GLIDE_S);
    if (pitchHz !== null) g.filter.frequency.setTargetAtTime(Math.max(LOWEST_HZ, pitchHz), now, GLIDE_S);
  }, [on, levelDb, pitchHz]);

  return { available: Context !== null };
}
