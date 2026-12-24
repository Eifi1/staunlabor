import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { bridgeForceN, IMPEDANCE_KG_S, STEPS, TONE_HZ, type Bowing, type Motion } from "./simulate/bowedstring";

/**
 * The bowed string as a sound, in the browser: the force on the bridge over the rounds the port kept
 * (`simulate/bowedstring.ts`), played round and round at its own speed. No violin or cello body colours it.
 *
 * As the site's other sounds: **silent until asked** (nothing is built while `on` is false, and a browser lets audio
 * start only after a gesture, which the switch is), closed when turned off; **nothing stored**; where there is no Web
 * Audio, `available` is false and the hook does nothing.
 */

/** The whole at full level. */
const MASTER = 0.18;
/** How fast it swells and dies away, s: a cut would click. */
const SWELL_S = 0.02;

/** The kept rounds as samples from −1 to 1. A string that shakes the bridge less than a full tone would at this place
 *  and speed is as much quieter; one that shakes it more is not made louder, for the ear's sake. */
function samples(bowing: Bowing, run: Motion): Float32Array<ArrayBuffer> {
  const force = bridgeForceN(run);
  const [low, high] = force.reduce(([a, b], f) => [Math.min(a, f), Math.max(b, f)], [Infinity, -Infinity]);
  const full = (2 * IMPEDANCE_KG_S * bowing.speed_m_s) / bowing.place;
  const scale = 2 / Math.max(high - low, full);
  return Float32Array.from(force, (f) => (f - (low + high) / 2) * scale);
}

/** Plays `run` while `on` and `playing`; a new run takes the old one's place. */
export function useBowSound(
  on: boolean,
  playing: boolean,
  bowing: Bowing,
  run: Motion,
  volume: number,
): { available: boolean } {
  const graph = useRef<{ context: AudioContext; master: GainNode } | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    graph.current = { context, master };
    return () => {
      graph.current = null;
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that the sound switched on while the bow moves starts at once.
  useEffect(() => {
    const g = graph.current;
    if (!on || !playing || !g) return;
    const data = samples(bowing, run);
    const buffer = g.context.createBuffer(1, data.length, STEPS * TONE_HZ);
    buffer.copyToChannel(data, 0);
    const source = g.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = g.context.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(1, g.context.currentTime, SWELL_S);
    source.connect(gain);
    gain.connect(g.master);
    source.start();
    return () => {
      gain.gain.setTargetAtTime(0, g.context.currentTime, SWELL_S);
      source.stop(g.context.currentTime + 5 * SWELL_S);
    };
  }, [on, playing, bowing, run]);

  useEffect(() => {
    const g = graph.current;
    if (g) g.master.gain.setTargetAtTime(MASTER * volume, g.context.currentTime, SWELL_S);
  }, [on, volume]);

  return { available: Context !== null };
}
