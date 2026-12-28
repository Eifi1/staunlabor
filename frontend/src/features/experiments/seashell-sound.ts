/**
 * The room's noise as it arrives at the ear: noise, equally strong in every third of an octave, through a filter with just the
 * curve the page draws. What it does not do: say how loud the room is (its loudness is always the same, and none where nothing
 * would be heard), or let anything through above the highest frequency the page reckons with, with the vessel or without.
 *
 * As `useApplause`: **silent until asked** (nothing is built while `on` is false), closed when turned off; **nothing stored**;
 * where there is no Web Audio `available` is false.
 */

import { useEffect, useRef } from "react";
import { audioContextClass } from "@/shared/lib/use-tones";
import { boostDb, TOP_HZ, type Held } from "./simulate/seashell";

/** How loud the noise is let through: with it, even the cup's strongest tone stays well under full level. */
const MASTER = 0.9;
/** How long the noise is before it begins again, s. */
const LOOP_S = 4;
/** The filter's length in samples: long enough to tell apart tones a dozen hertz from each other. */
const TAPS = 8192;
/** The noise begins here, Hz: below, most loudspeakers give nothing. */
const FROM_HZ = 80;
/** How fast one filter gives way to the next, s, and how rarely it does while the opening rocks, ms. */
const FADE_S = 0.08;
const PAUSE_MS = 120;

/** The filter for `held`, or for the bare ear: its curve turned into an echo, the same at every frequency in time. */
function echo(context: AudioContext, held: Held | null): AudioBuffer {
  const rate = context.sampleRate;
  const step = rate / TAPS;
  const lines = Array.from({ length: Math.floor(TOP_HZ / step) }, (_, i) => i + 1).filter((k) => k * step >= FROM_HZ);
  const sizes = lines.map((k) => {
    const hz = k * step;
    // White noise falls by three decibels an octave to be equal in every third.
    return Math.sqrt(100 / hz) * (held ? 10 ** (boostDb(held, hz) / 20) : 1);
  });
  const cosines = Float64Array.from({ length: TAPS }, (_, i) => Math.cos((2 * Math.PI * i) / TAPS));
  const buffer = context.createBuffer(1, TAPS, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < TAPS; i += 1) {
    const from = i - TAPS / 2;
    let sum = 0;
    for (let n = 0; n < lines.length; n += 1) sum += sizes[n] * cosines[(((lines[n] * from) % TAPS) + TAPS) % TAPS];
    // Faded out towards both ends, or the noise would crackle.
    data[i] = ((2 * sum) / TAPS) * (0.5 - 0.5 * cosines[i]);
  }
  return buffer;
}

function noiseOf(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, LOOP_S * context.sampleRate, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = 2 * Math.random() - 1;
  return buffer;
}

interface Graph {
  context: AudioContext;
  source: AudioBufferSourceNode;
  /** The filter that plays now, its gain, and when it came, ms. */
  now: { filter: ConvolverNode; gain: GainNode; since: number } | null;
}

/** Fades out what plays now and takes it off once it is silent. */
function letGo({ context, source, now }: Graph) {
  if (!now) return;
  const { filter, gain } = now;
  gain.gain.setTargetAtTime(0, context.currentTime, FADE_S / 3);
  window.setTimeout(() => {
    if (context.state === "closed") return;
    source.disconnect(filter);
    gain.disconnect();
  }, 2000 * FADE_S);
}

/** Plays the noise at the ear while `on`: through `held`, or with nothing held (`null`); `silent` where nothing is heard. */
export function useShellNoise(on: boolean, held: Held | null, silent: boolean): { available: boolean } {
  const graph = useRef<Graph | null>(null);
  const Context = audioContextClass();

  useEffect(() => {
    if (!on || !Context) return;
    const context = new Context();
    const source = context.createBufferSource();
    source.buffer = noiseOf(context);
    source.loop = true;
    source.start();
    graph.current = { context, source, now: null };
    return () => {
      graph.current = null;
      source.stop();
      void context.close();
    };
  }, [on, Context]);

  // After the graph's effect, so that the render that turns the sound on gives it its filter at once.
  useEffect(() => {
    const g = graph.current;
    if (!on || !g) return;
    const change = () => {
      letGo(g);
      g.now = null;
      if (silent) return;
      const filter = g.context.createConvolver();
      filter.normalize = false;
      filter.buffer = echo(g.context, held);
      const gain = g.context.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(MASTER, g.context.currentTime, FADE_S / 3);
      g.source.connect(filter);
      filter.connect(gain);
      gain.connect(g.context.destination);
      g.now = { filter, gain, since: performance.now() };
    };
    const wait = g.now ? PAUSE_MS - (performance.now() - g.now.since) : 0;
    if (wait <= 0) {
      change();
      return;
    }
    const timer = window.setTimeout(change, wait);
    return () => window.clearTimeout(timer);
  }, [on, held, silent]);

  return { available: Context !== null };
}
